/* eslint-disable import/no-commonjs */
const fs = require('fs');
const os = require('os');
const path = require('path');

const {
  defineTest: define,
  applyTransform,
} = require('jscodeshift/dist/testUtils');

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

// Files that don't import a flavor take the one of the closest `package.json`
// listing one (`__testfixtures__/is-v4-to-v5/package.json` is InstantSearch.js).
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/imports-react-js-only',
  { parser: 'tsx' }
);
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/project-react/routing');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/project-react/types', {
  parser: 'tsx',
});
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/project-react/widgets');
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react/side-effect'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react/removed-js-only'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react/namespace-root'
);
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/project-react/index');
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react/lib-main'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react/types-namespace',
  { parser: 'tsx' }
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react/types-collision',
  { parser: 'tsx' }
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react-core/routing'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-react-core/types-collision',
  { parser: 'tsx' }
);
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/project-vue2/routing');
define(__dirname, 'src/is-v4-to-v5', null, 'is-v4-to-v5/project-nuxt3/routing');
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-monorepo/packages/app/routing'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  null,
  'is-v4-to-v5/project-monorepo-vue/packages/app/routing'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  { flavor: 'vue' },
  'is-v4-to-v5/flavor-option'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  { flavor: 'react' },
  'is-v4-to-v5/flavor-option-mixed'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  { flavor: 'react' },
  'is-v4-to-v5/flavor-default-mixed'
);
define(
  __dirname,
  'src/is-v4-to-v5',
  { flavor: 'react' },
  'is-v4-to-v5/flavor-namespace'
);

describe('flavor option', () => {
  const transform = require('../src/is-v4-to-v5');
  const run = (options, source = null, file = 'x.js') =>
    applyTransform(transform, options, {
      path: path.resolve(__dirname, '../__testfixtures__/is-v4-to-v5/', file),
      source:
        source ??
        "import { connectHits } from 'instantsearch.js/es/connectors';",
    });
  const reactFile = 'project-react/x.js';

  afterEach(() => {
    delete process.env.INSTANTSEARCH_FLAVOR;
  });

  it('rejects an unknown flavor', () => {
    expect(() => run({ flavor: 'angular' })).toThrow(
      'Unknown flavor "angular", use one of: js, react, vue.'
    );
  });

  it('rejects an unknown flavor even in files that import a flavor package', () => {
    expect(() =>
      run(
        { flavor: 'angular' },
        "import { useConnector } from 'react-instantsearch';",
        reactFile
      )
    ).toThrow('Unknown flavor "angular", use one of: js, react, vue.');
  });

  it('rejects an unknown INSTANTSEARCH_FLAVOR', () => {
    process.env.INSTANTSEARCH_FLAVOR = 'angular';
    expect(() => run({})).toThrow(
      'Unknown flavor "angular", use one of: js, react, vue.'
    );
  });

  it('reads the flavor from INSTANTSEARCH_FLAVOR', () => {
    process.env.INSTANTSEARCH_FLAVOR = 'react';
    expect(run({})).toBe("import { connectHits } from 'react-instantsearch';");
  });

  it('prefers the flavor option over INSTANTSEARCH_FLAVOR', () => {
    process.env.INSTANTSEARCH_FLAVOR = 'react';
    expect(run({ flavor: 'js' })).toBe(
      "import { connectHits } from 'instantsearch.js';"
    );
  });

  it('keeps a side-effect deep import on the flavor package', () => {
    expect(run({}, "import 'instantsearch.js/es/connectors';", reactFile)).toBe(
      "import 'react-instantsearch';"
    );
  });

  it('keeps the detected vue version with an explicit flavor and no flavor package', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'is-codemod-flavor-'));
    fs.writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ dependencies: { vue: '^2.7.0' } })
    );
    try {
      expect(
        run(
          { flavor: 'vue' },
          "import { connectHits } from 'instantsearch.js/es/connectors';",
          path.join(dir, 'x.js')
        )
      ).toBe("import { connectHits } from 'vue-instantsearch';");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
