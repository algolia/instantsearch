import fs from 'node:fs';
import path from 'node:path';

type Dependencies = Record<string, string | undefined>;

const hasOwn = (object: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key);

export const FLAVORS = ['js', 'react', 'vue'] as const;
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
    return parent === current ? undefined : find(parent);
  };
  return find(dir);
}

const majorVersion = (range: string | undefined) => {
  const match = range && /\d+/.exec(range);
  return match ? Number(match[0]) : undefined;
};

/**
 * The root of `vue-instantsearch` is its Vue 2 build, Vue 3 imports from
 * `vue-instantsearch/vue3/es`. Vue 3 is assumed unless the project's `vue` (or
 * Nuxt) version says otherwise.
 */
function vueSource(dependencies: Dependencies | undefined) {
  const vue = majorVersion(dependencies?.vue);
  const nuxt = majorVersion(dependencies?.nuxt);
  const major = vue ?? (nuxt === undefined ? undefined : nuxt >= 3 ? 3 : 2);
  return major === 2 ? 'vue-instantsearch' : 'vue-instantsearch/vue3/es';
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
