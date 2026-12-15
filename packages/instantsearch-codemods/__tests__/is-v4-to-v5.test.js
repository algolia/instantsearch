/* eslint-disable import/no-commonjs */
const define = require('jscodeshift/dist/testUtils').defineTest;

define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/renames');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/prototype-keys', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/hits-component', {
  parser: 'tsx',
});
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/hits-type-and-component',
  {
    parser: 'tsx',
  }
);
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/helpers');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/stats');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/routing');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/imports');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/imports-react');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/imports-vue');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/imports-edge-cases');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/imports-namespace');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/todos', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/vue-autocomplete');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/vue-autocomplete-old');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/vue-autocomplete-both');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/satisfies', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/hits-unrelated', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/hits-declaration-key', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/satisfies-hits', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/satisfies-marker', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/hits-shadowed', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/hits-alias-collision', {
  parser: 'tsx',
});
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/hits-component-collision',
  {
    parser: 'tsx',
  }
);
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/hits-alias-component', {
  parser: 'tsx',
});
