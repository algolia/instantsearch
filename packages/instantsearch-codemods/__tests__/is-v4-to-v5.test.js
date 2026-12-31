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
      'Unknown flavor "angular", use one of: js, react, vue, vue2, vue3.'
    );
  });

  it('rejects an unknown flavor even in files that import a flavor package', () => {
    expect(() =>
      run(
        { flavor: 'angular' },
        "import { useConnector } from 'react-instantsearch';",
        reactFile
      )
    ).toThrow(
      'Unknown flavor "angular", use one of: js, react, vue, vue2, vue3.'
    );
  });

  it('rejects an unknown INSTANTSEARCH_FLAVOR', () => {
    process.env.INSTANTSEARCH_FLAVOR = 'angular';
    expect(() => run({})).toThrow(
      'Unknown flavor "angular", use one of: js, react, vue, vue2, vue3.'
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

  describe('with a package.json', () => {
    let dir;
    beforeEach(() => {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'is-codemod-flavor-'));
    });
    afterEach(() => {
      fs.rmSync(dir, { recursive: true, force: true });
    });
    const runIn = (pkg, options = {}, source = null) => {
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
      return run(options, source, path.join(dir, 'x.js'));
    };
    const vue2 = "import { connectHits } from 'vue-instantsearch';";
    const vue3 = "import { connectHits } from 'vue-instantsearch/vue3/es';";

    it('keeps the detected vue version with an explicit flavor and no flavor package', () => {
      expect(
        runIn({ dependencies: { vue: '^2.7.0' } }, { flavor: 'vue' })
      ).toBe(vue2);
    });

    it.each([
      ['^2.7.0', vue2],
      ['2.x', vue2],
      ['>=2.6 <3', vue2],
      ['>=2.6.0 <3.0.0-0', vue2],
      ['>=2.6.0 <3.0.0', vue2],
      ['<3.0.0 || ^2.7.0', vue2],
      ['npm:^2.7.0', vue2],
      ['npm:2.7.16', vue2],
      ['npm:vue@^2.7.0', vue2],
      ['npm:vue@npm:^2.7.0', vue2],
      ['patch:vue@npm%3A2.7.16#~/.yarn/patches/vue.patch', vue2],
      ['patch:vue@2.7.16#./vue.patch', vue2],
      ['workspace:^2.7.0', vue2],
      ['^2.7.0 <4', vue2],
      ['^2.7.0 >=2.7.10', vue2],
      ['~2.7 <3.5', vue2],
      ['^3.2.0', vue3],
      ['^2.7.0 || ^3.2.0', vue3],
      ['^3.2.0 || ^2.7.0', vue3],
      ['>=2.6', vue3],
      ['>= 2.6', vue3],
      ['>=2.6 <3.3', vue3],
      ['>=2 <4', vue3],
      ['2.6 - 3.2', vue3],
      ['>=3.0.0-rc.0', vue3],
      ['3.0.0-rc.1', vue3],
      ['<=3.0.0-rc.2', vue3],
      ['npm:^3.2.0', vue3],
      ['npm:vue', vue3],
      ['patch:vue@npm%3A3.4.0#~/.yarn/patches/vue.patch', vue3],
      ['^2.7.0 || 3.0.0-rc.1', vue3],
      ['3.0.0-rc.1 || ^2.7.0', vue3],
      ['^2.6.0 || ^2.7.0-beta.1', vue2],
      ['^2.7.0 || *', vue3],
      ['^2.7.0 || latest', vue3],
      ['npm:@vue/compat@^3.1.0', vue3],
      ['*', vue3],
      ['latest', vue3],
    ])('resolves the vue entry of "%s"', (vue, expected) => {
      expect(
        runIn({ dependencies: { 'vue-instantsearch': '^4.0.0', vue } })
      ).toBe(expected);
    });

    it.each([
      ['vue2', '^3.0.0', vue2],
      ['vue3', '^2.7.0', vue3],
    ])('forces the vue version with "%s"', (flavor, vue, expected) => {
      expect(runIn({ dependencies: { vue } }, { flavor })).toBe(expected);
    });

    it.each([
      ['^2.15.0', vue2],
      ['npm:^2.15.0', vue2],
      ['^3.0.0', vue3],
      ['^2.15.0 || ^3.0.0', vue3],
    ])('resolves the vue entry of nuxt "%s"', (nuxt, expected) => {
      expect(
        runIn({ dependencies: { 'vue-instantsearch': '^4.0.0', nuxt } })
      ).toBe(expected);
    });

    it('reads optional dependencies', () => {
      expect(
        runIn({ optionalDependencies: { 'react-instantsearch': '^7.0.0' } })
      ).toBe("import { connectHits } from 'react-instantsearch';");
    });

    describe('that does not list instantsearch.js', () => {
      const source = "import { searchBox } from 'instantsearch.js';";
      const comment =
        "`react-instantsearch` doesn't depend on `instantsearch.js` anymore";

      it('flags the imports left on it', () => {
        const react = { dependencies: { 'react-instantsearch': '^7.0.0' } };
        expect(runIn(react, {}, source)).toContain(comment);
      });

      it('flags the side-effect imports left on it', () => {
        const react = { dependencies: { 'react-instantsearch': '^7.0.0' } };
        const output = runIn(
          react,
          {},
          "import 'instantsearch.js/es/widgets';"
        );
        expect(output).toContain(comment);
        expect(output).toContain("import 'instantsearch.js';");
      });

      it('does not flag imports of removed exports only', () => {
        const react = { dependencies: { 'react-instantsearch': '^7.0.0' } };
        expect(
          runIn(
            react,
            {},
            "import { getInsightsAnonymousUserToken } from 'instantsearch.js/es/helpers';"
          )
        ).not.toContain(comment);
      });

      it('does not flag them with the js flavor', () => {
        const react = { dependencies: { 'react-instantsearch': '^7.0.0' } };
        expect(runIn(react, { flavor: 'js' }, source)).not.toContain('TODO');
      });
    });

    it('does not flag imports from a listed instantsearch.js', () => {
      expect(
        runIn(
          {
            dependencies: {
              'instantsearch.js': '^4.0.0',
              'react-instantsearch': '^7.0.0',
            },
          },
          {},
          "import { searchBox } from 'instantsearch.js';"
        )
      ).not.toContain('TODO');
    });
  });
});
