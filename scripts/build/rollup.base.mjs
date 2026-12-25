/**
 * Shared Rollup configuration factories for InstantSearch packages.
 *
 * Usage in package rollup.config.mjs:
 *
 * import { createESMConfig, createCJSConfig, createUMDConfig, collectSourceEntries } from '../../scripts/build/rollup.base.mjs';
 * import pkg from './package.json' with { type: 'json' };
 *
 * const input = collectSourceEntries();
 *
 * export default [
 *   createESMConfig({ input, pkg }),
 *   createCJSConfig({ input, pkg }),
 *   createUMDConfig({
 *     input: 'src/index.ts',
 *     pkg,
 *     name: 'MyGlobalName',
 *     banner: createBanner({ name: 'My Package', version: pkg.version }),
 *   }),
 * ];
 */

import { readdirSync } from 'node:fs';
import { extname, join } from 'node:path';

import { extensionResolver } from './rollup-plugin-extension-resolver.mjs';
import {
  createStripCommentsPlugin,
  createSwcMinifyPlugin,
  createSwcPlugin,
  createCommonjsPlugin,
  createPackageJsonPlugin,
  createReplacePlugin,
  createResolvePlugin,
  createStripJsxPragmaPlugin,
  createAnnotatePureCallsPlugin,
  createWrapWarningsWithDevCheckPlugin,
  createTerserPlugin,
  onWarn,
} from './rollup.plugins.mjs';

/**
 * Creates an ESM (ES Modules) configuration.
 * @param {Object} options
 * @param {string} options.input - Entry point file
 * @param {Object} options.pkg - package.json contents
 * @param {string} [options.outputDir='dist/es'] - Output directory
 * @param {string[]} [options.external] - External dependencies (auto-detected from pkg if not provided)
 * @param {Object[]} [options.plugins] - Additional plugins to append
 * @param {boolean} [options.preserveModules=true] - Whether to preserve module structure
 * @returns Rollup configuration object
 */
export function createESMConfig({
  input,
  pkg,
  outputDir = 'dist/es',
  external,
  plugins = [],
  preserveModules = true,
  swc = {},
  preSwcPlugins = [],
}) {
  const externalDeps = external || getExternalDeps(pkg);

  return {
    input,
    external: externalDeps,
    output: {
      dir: outputDir,
      format: 'es',
      sourcemap: false,
      preserveModules,
      ...(preserveModules ? { preserveModulesRoot: 'src' } : {}),
    },
    onwarn: onWarn,
    plugins: [
      createResolvePlugin(),
      createCommonjsPlugin(),
      ...preSwcPlugins,
      createSwcPlugin(swc),
      createWrapWarningsWithDevCheckPlugin(),
      createAnnotatePureCallsPlugin(),
      createReplacePlugin({ mode: 'production' }),
      createStripJsxPragmaPlugin(),
      extensionResolver({
        modulesToResolve: [
          'instantsearch.js',
          'react-dom',
          'use-sync-external-store',
          '@swc/helpers',
          'next',
        ],
      }),
      createPackageJsonPlugin({ type: 'module', sideEffects: false }),
      ...plugins,
    ],
  };
}

/**
 * Creates a CJS (CommonJS) configuration.
 * @param {Object} options
 * @param {string} options.input - Entry point file
 * @param {Object} options.pkg - package.json contents
 * @param {string} [options.outputDir='dist/cjs'] - Output directory
 * @param {string[]} [options.external] - External dependencies (auto-detected from pkg if not provided)
 * @param {Object[]} [options.plugins] - Additional plugins to append
 * @param {Object} [options.replaceImports] - Import path replacements (e.g., { 'pkg/es': 'pkg/cjs' })
 * @param {boolean} [options.preserveModules=true] - Whether to preserve module structure
 * @returns Rollup configuration object
 */
export function createCJSConfig({
  input,
  pkg,
  outputDir = 'dist/cjs',
  external,
  plugins = [],
  replaceImports = {},
  preserveModules = true,
  swc = {},
  preSwcPlugins = [],
}) {
  const externalDeps = external || getExternalDeps(pkg);

  return {
    input,
    external: externalDeps,
    output: {
      dir: outputDir,
      format: 'cjs',
      sourcemap: false,
      exports: 'named',
      preserveModules,
      ...(preserveModules ? { preserveModulesRoot: 'src' } : {}),
    },
    onwarn: onWarn,
    plugins: [
      createResolvePlugin(),
      createCommonjsPlugin(),
      ...preSwcPlugins,
      createSwcPlugin({
        module: {
          type: 'commonjs',
          noInterop: false,
        },
        ...swc,
      }),
      createWrapWarningsWithDevCheckPlugin(),
      createAnnotatePureCallsPlugin(),
      createReplacePlugin({ mode: 'production', additional: replaceImports }),
      createStripJsxPragmaPlugin(),
      createPackageJsonPlugin({ type: 'commonjs', sideEffects: false }),
      ...plugins,
    ],
  };
}

/**
 * Creates a UMD (Universal Module Definition) configuration for browser bundles.
 * Returns an array with both development and production (minified) builds.
 * @param {Object} options
 * @param {string} options.input - Entry point file
 * @param {Object} options.pkg - package.json contents
 * @param {string} options.name - UMD global variable name
 * @param {string} options.banner - License banner
 * @param {string} [options.outputDir='dist/umd'] - Output directory
 * @param {string} [options.fileName] - Base filename (defaults to lowercase name)
 * @param {boolean} [options.legacyFileNames=false] - Use .js/.min.js names (no dev/prod suffix)
 * @param {Object} [options.globals={}] - External globals mapping (e.g., { react: 'React' })
 * @param {string[]} [options.external=[]] - External dependencies for UMD
 * @param {Object[]} [options.plugins] - Additional plugins to append
 * @returns Array of Rollup configuration objects [development, production]
 */
export function createUMDConfig({
  input,
  // Accepted for symmetry with the ESM/CJS factories, which emit a package.json from it.
  pkg: _pkg,
  name,
  banner,
  outputDir = 'dist/umd',
  fileName,
  legacyFileNames = false,
  globals = {},
  external = [],
  plugins = [],
  swc = {},
  preSwcPlugins = [],
}) {
  const baseName = fileName || name.toLowerCase().replace(/\s+/g, '');
  const devFileName = legacyFileNames
    ? `${baseName}.js`
    : `${baseName}.development.js`;
  const prodFileName = legacyFileNames
    ? `${baseName}.min.js`
    : `${baseName}.production.min.js`;

  const baseConfig = {
    input,
    external: Object.keys(globals).length > 0 ? Object.keys(globals) : external,
    onwarn: onWarn,
  };

  const basePlugins = [
    createResolvePlugin(),
    createCommonjsPlugin(),
    ...preSwcPlugins,
    createSwcPlugin(swc),
    createWrapWarningsWithDevCheckPlugin(),
    createAnnotatePureCallsPlugin(),
  ];

  // Development build (unminified)
  const devConfig = {
    ...baseConfig,
    output: {
      file: `${outputDir}/${devFileName}`,
      format: 'umd',
      name,
      globals,
      banner,
      sourcemap: false,
    },
    plugins: [
      ...basePlugins,
      createReplacePlugin({ mode: 'development' }),
      createStripCommentsPlugin({ banner }),
      ...plugins,
    ],
  };

  // Production build (minified)
  const prodConfig = {
    ...baseConfig,
    output: {
      file: `${outputDir}/${prodFileName}`,
      format: 'umd',
      name,
      globals,
      banner,
      sourcemap: false,
    },
    plugins: [
      ...basePlugins,
      createReplacePlugin({ mode: 'production' }),
      createSwcMinifyPlugin(),
      createTerserPlugin({
        banner,
        compress: {
          passes: 4,
          toplevel: true,
          pure_getters: true,
        },
        mangle: { toplevel: true, reserved: [name] },
      }),
      ...plugins,
    ],
  };

  return [devConfig, prodConfig];
}

const DEFAULT_SOURCE_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx']);
const DEFAULT_IGNORED_DIRS = new Set(['__tests__', '__mocks__']);

/**
 * Collects all source files from a directory recursively.
 * @param {Object} [options] - Configuration options
 * @param {string} [options.sourceRoot='src'] - Root directory to scan
 * @param {Set<string>} [options.extensions] - File extensions to include
 * @param {Set<string>} [options.ignoredDirs] - Directory names to skip
 * @param {string[]} [options.exclude] - File paths (relative to sourceRoot) to exclude
 * @returns {string[]} Array of file paths
 */
export function collectSourceEntries({
  sourceRoot = 'src',
  extensions = DEFAULT_SOURCE_EXTENSIONS,
  ignoredDirs = DEFAULT_IGNORED_DIRS,
  exclude = [],
} = {}) {
  const excludeSet = new Set(exclude);
  const entries = [];

  function walk(dir) {
    const dirEntries = readdirSync(dir, { withFileTypes: true });

    for (const entry of dirEntries) {
      const filePath = join(dir, entry.name);

      if (entry.isDirectory()) {
        if (!ignoredDirs.has(entry.name)) {
          walk(filePath);
        }
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      if (!extensions.has(extname(entry.name))) {
        continue;
      }

      // Check if this file should be excluded
      const relativePath = filePath.slice(sourceRoot.length + 1);
      if (excludeSet.has(relativePath)) {
        continue;
      }

      entries.push(filePath);
    }
  }

  walk(sourceRoot);
  return entries;
}

/**
 * Extracts external dependencies from package.json.
 * Includes dependencies, peerDependencies, and optionalDependencies.
 * @param {Object} pkg - package.json contents
 * @returns {Function} External function for Rollup
 */
function getExternalDeps(pkg) {
  const deps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.peerDependencies || {}),
    ...Object.keys(pkg.optionalDependencies || {}),
  ];

  // Return a function that checks if an import is external
  // This handles subpath imports like 'lodash/merge'
  return (id) => {
    if (id.startsWith('.') || id.startsWith('/')) {
      return false;
    }
    return deps.some((dep) => id === dep || id.startsWith(`${dep}/`));
  };
}

/**
 * Re-export utilities for convenience
 */
export { createBanner } from './banner.mjs';
export {
  createStripCommentsPlugin,
  createSwcPlugin,
  createCommonjsPlugin,
  createJsxPragmaFixPlugins,
  createSwcMinifyPlugin,
  createPackageJsonPlugin,
  createReplacePlugin,
  createResolvePlugin,
  createStripJsxPragmaPlugin,
  createTerserPlugin,
  onWarn,
} from './rollup.plugins.mjs';
