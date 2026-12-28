import { readFileSync } from 'fs';
import { resolve as resolvePath } from 'path';

import { JSDOM } from 'jsdom';

type InstantSearchUmd = {
  version: string;
  widgets: Record<string, unknown>;
  connectors: Record<string, unknown>;
  routers: Record<string, unknown>;
  stateMappings: Record<string, unknown>;
  templates: unknown;
};

type UmdBundle = {
  name: string;
  bundle: string;
  globalName: string;
  dependencies?: string[];
  assertions?: (global: unknown) => void;
};

function assertInstantSearch(global: unknown) {
  const instantsearch = global as InstantSearchUmd;

  expect(typeof instantsearch.version).toBe('string');
  expect(instantsearch.widgets.searchBox).toBeDefined();
  expect(instantsearch.connectors.connectSearchBox).toBeDefined();
  expect(instantsearch.routers.history).toBeDefined();
  expect(instantsearch.stateMappings.simple).toBeDefined();
  expect(instantsearch.templates).toBeDefined();
}

const bundles: UmdBundle[] = [
  {
    name: 'algoliasearch-helper',
    bundle: 'dist/algoliasearch.helper.min.js',
    globalName: 'algoliasearchHelper',
  },
  {
    name: 'instantsearch.js',
    bundle: 'dist/instantsearch.production.min.js',
    globalName: 'instantsearch',
    assertions: assertInstantSearch,
  },
  {
    name: 'instantsearch.js',
    bundle: 'dist/instantsearch.development.js',
    globalName: 'instantsearch',
    assertions: assertInstantSearch,
  },
  {
    name: 'react-instantsearch-core',
    bundle: 'dist/umd/ReactInstantSearchCore.min.js',
    globalName: 'ReactInstantSearchCore',
    dependencies: [
      'https://cdn.jsdelivr.net/npm/react@17/umd/react.production.min.js',
    ],
  },
  {
    name: 'react-instantsearch',
    bundle: 'dist/umd/ReactInstantSearch.min.js',
    globalName: 'ReactInstantSearch',
    dependencies: [
      'https://cdn.jsdelivr.net/npm/react@17/umd/react.production.min.js',
    ],
  },
  {
    name: 'vue-instantsearch',
    bundle: 'vue2/umd/index.js',
    globalName: 'VueInstantSearch',
    dependencies: ['https://cdn.jsdelivr.net/npm/vue@2/dist/vue.min.js'],
  },
  {
    name: 'vue-instantsearch',
    bundle: 'vue3/umd/index.js',
    globalName: 'VueInstantSearch',
    dependencies: [
      'https://cdn.jsdelivr.net/npm/vue@3/dist/vue.global.prod.js',
    ],
  },
];

describe('UMD bundle', () => {
  describe.each(bundles)(
    '$bundle',
    ({ name, bundle, globalName, dependencies, assertions }) => {
      test('loads successfully', async () => {
        const { window, error } = await createEnvironment(
          `packages/${name}/${bundle}`,
          dependencies
        );

        expect(error).not.toHaveBeenCalled();
        expect(window[globalName]).toBeDefined();

        if (assertions) {
          assertions(window[globalName]);
        }
      });
    }
  );
});

describe('instantsearch.js UMD comment and banner pipeline', () => {
  test.each([
    [
      'development',
      'packages/instantsearch.js/dist/instantsearch.development.js',
    ],
    [
      'production',
      'packages/instantsearch.js/dist/instantsearch.production.min.js',
    ],
  ])(
    '%s bundle has comments removed and exactly one license banner',
    (_, bundle) => {
      const code = readFileSync(resolvePath(process.cwd(), bundle), 'utf8');

      expect(code.startsWith('/*! InstantSearch.js ')).toBe(true);
      expect(code.match(/\/\*/g)).toHaveLength(1);
      expect(code).toMatch(/['"]use strict['"]/);
      expect(code).not.toMatch(/eslint-disable|@param|@example/);
    }
  );
});

/**
 * Adds a UMD script to the JSDOM window
 * @param window Reference to the window provided by JSDOM
 * @param pathOrUrl Path to the bundle relative to the project's root or URL
 */
function addScript(
  window: JSDOM['window'],
  pathOrUrl: string
): Promise<void> | void {
  const script = window.document.createElement('script');

  if (pathOrUrl.startsWith('https')) {
    return new Promise((resolve, reject) => {
      script.src = pathOrUrl;
      script.onload = () => resolve();
      script.onerror = () =>
        reject(new Error(`Failed to load script: ${pathOrUrl}`));

      window.document.head.appendChild(script);
    });
  }

  const bundle = readFileSync(resolvePath(process.cwd(), pathOrUrl), 'utf8');
  script.textContent = bundle;

  window.document.body.appendChild(script);
  return Promise.resolve();
}

/**
 * Creates a JSDOM environment with the given bundle and dependencies
 * @param bundle Path to the bundle relative to the project's root
 * @param dependencies Array of dependencies
 */
async function createEnvironment(
  bundle: string,
  dependencies?: string[]
): Promise<{ window: JSDOM['window']; error: jest.Mock }> {
  const { window } = new JSDOM('', {
    runScripts: 'dangerously',
    resources: 'usable',
  });

  const error = jest.fn();
  window.addEventListener('error', error);

  if (dependencies) {
    for (const dependency of dependencies) {
      await addScript(window, dependency);
    }
  }

  await addScript(window, bundle);

  return new Promise((resolve) => {
    window.addEventListener('load', () => resolve({ window, error }));
  });
}
