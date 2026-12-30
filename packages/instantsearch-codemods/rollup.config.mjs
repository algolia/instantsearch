import {
  collectSourceEntries,
  createCJSConfig,
} from '../../scripts/build/rollup.base.mjs';

import pkg from './package.json' with { type: 'json' };

export default createCJSConfig({
  input: collectSourceEntries(),
  pkg,
  outputDir: 'dist',
});
