import fs from 'node:fs';
import path from 'node:path';

type Dependencies = Record<string, string | undefined>;

const hasOwn = (object: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key);

export const FLAVORS = ['js', 'react', 'vue', 'vue2', 'vue3'] as const;
type Flavor = (typeof FLAVORS)[number];

/**
 * The flavor packages, in the order they win when a project lists several:
 * React and Vue apps used to depend on `instantsearch.js` too.
 */
const FLAVOR_PACKAGES: Array<[string, Flavor]> = [
  ['react-instantsearch', 'react'],
  ['react-instantsearch-core', 'react'],
  ['vue-instantsearch', 'vue'],
  ['instantsearch.js', 'js'],
];

const isFlavor = (value: unknown): value is Flavor =>
  FLAVORS.includes(value as Flavor);

/**
 * Validates the flavor option or `INSTANTSEARCH_FLAVOR` without reading the
 * project, so a bad value fails before the transform writes anything.
 */
export function parseFlavor(value: unknown): Flavor | undefined {
  if (value === undefined || isFlavor(value)) {
    return value;
  }
  throw new Error(
    `Unknown flavor "${String(value)}", use one of: ${FLAVORS.join(', ')}.`
  );
}

// The transform runs once per file: read each folder's `package.json` once.
const dependenciesCache = new Map<string, Dependencies | null>();

function readDependencies(dir: string): Dependencies | null {
  if (dependenciesCache.has(dir)) return dependenciesCache.get(dir)!;
  let dependencies: Dependencies | null = null;
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(dir, 'package.json'), 'utf8')
    );
    dependencies = {
      ...pkg.peerDependencies,
      ...pkg.devDependencies,
      ...pkg.dependencies,
      ...pkg.optionalDependencies,
    };
  } catch (error) {
    // No `package.json` in this folder, or one that can't be read.
  }
  dependenciesCache.set(dir, dependencies);
  return dependencies;
}

/**
 * The dependencies of the closest `package.json` above the file that lists an
 * InstantSearch flavor. A workspace package without one is skipped, since its
 * dependencies can be declared at the root of the monorepo, but its `vue` and
 * `nuxt` versions still win when it declares either.
 */
function findProjectDependencies(dir: string): Dependencies | undefined {
  let versions: Pick<Dependencies, 'vue' | 'nuxt'> | undefined;
  const find = (current: string): Dependencies | undefined => {
    const dependencies = readDependencies(current);
    if (dependencies) {
      if (
        !versions &&
        (dependencies.vue !== undefined || dependencies.nuxt !== undefined)
      ) {
        versions = { vue: dependencies.vue, nuxt: dependencies.nuxt };
      }
      if (FLAVOR_PACKAGES.some(([name]) => hasOwn(dependencies, name))) {
        return versions ? { ...dependencies, ...versions } : dependencies;
      }
    }
    const parent = path.dirname(current);
    return parent === current ? versions : find(parent);
  };
  return find(dir);
}

/** Whether a `package.json` above the file lists `instantsearch.js`. */
export function listsInstantSearchJs(filePath: string): boolean {
  const find = (dir: string): boolean => {
    const dependencies = readDependencies(dir);
    if (dependencies && hasOwn(dependencies, 'instantsearch.js')) return true;
    const parent = path.dirname(dir);
    return parent !== dir && find(parent);
  };
  return find(path.dirname(path.resolve(filePath)));
}

/**
 * The highest major version a range allows: `3` for `^2.7.0 || ^3.2.0`,
 * `Infinity` for `>=2.6`, `undefined` when the range doesn't have a version
 * (`*`, `latest`).
 */
const highestMajor = (range: string | undefined) => {
  const majors = (range || '')
    // `npm:@vue/compat@^3.1.0` -> `^3.1.0`
    .replace(/^npm:.*@/, '')
    .split('||')
    .map((alternative) => {
      const comparators = Array.from(
        alternative.matchAll(
          /([<>]=?)?\s*v?(\d+)((?:\.[\dx*]+)*)(?:-[\w.-]+)?/gi
        )
      ).map(([, operator = '', major, rest]) => ({
        operator,
        // `<3.0.0` excludes 3, `<3.3.0` doesn't.
        major:
          operator === '<' && !/[1-9]/.test(rest)
            ? Number(major) - 1
            : Number(major),
      }));
      const upperBounds = comparators.filter(({ operator }) =>
        operator.startsWith('<')
      );
      if (upperBounds.length > 0) {
        return Math.min(...upperBounds.map(({ major }) => major));
      }
      return comparators.some(({ operator }) => operator.startsWith('>'))
        ? Infinity
        : Math.max(...comparators.map(({ major }) => major));
    })
    // An alternative without a version: `Math.max()` is `-Infinity`.
    .filter((major) => major !== -Infinity);
  return majors.length > 0 ? Math.max(...majors) : undefined;
};

const VUE_2_SOURCE = 'vue-instantsearch';
const VUE_3_SOURCE = 'vue-instantsearch/vue3/es';

/**
 * The root of `vue-instantsearch` is its Vue 2 build, Vue 3 imports from
 * `vue-instantsearch/vue3/es`. Vue 3 is assumed unless the project's `vue` (or
 * Nuxt) version only allows Vue 2.
 */
function vueSource(dependencies: Dependencies | undefined) {
  // Nuxt 2 is on Vue 2, and Nuxt 3 and later on Vue 3.
  const major =
    highestMajor(dependencies?.vue) ?? highestMajor(dependencies?.nuxt) ?? 3;
  return major < 3 ? VUE_2_SOURCE : VUE_3_SOURCE;
}

function reactSource(dependencies: Dependencies | undefined) {
  return dependencies &&
    hasOwn(dependencies, 'react-instantsearch-core') &&
    !hasOwn(dependencies, 'react-instantsearch')
    ? 'react-instantsearch-core'
    : 'react-instantsearch';
}

/**
 * The package a file whose own imports don't say its flavor imports
 * InstantSearch from: the `flavor` option if it's given, else the flavor of
 * the project the file is in.
 */
export function getProjectFlavorSource(
  filePath: string,
  flavorOption: unknown
): string | undefined {
  const flavor = parseFlavor(flavorOption);
  if (flavor === 'vue2') return VUE_2_SOURCE;
  if (flavor === 'vue3') return VUE_3_SOURCE;
  const dependencies = findProjectDependencies(
    path.dirname(path.resolve(filePath))
  );
  const projectFlavor =
    flavor ||
    (dependencies &&
      FLAVOR_PACKAGES.find(([name]) => hasOwn(dependencies, name))?.[1]);

  if (projectFlavor === 'react') return reactSource(dependencies);
  if (projectFlavor === 'vue') return vueSource(dependencies);
  if (projectFlavor === 'js') return 'instantsearch.js';
  return undefined;
}
