/* eslint-disable @typescript-eslint/no-explicit-any */
import addWidgetToAddWidgets from './addWidget-to-addWidgets';
import {
  ensureSatisfiesExpressionType,
  printSource,
} from './ensureSatisfiesExpressionType';
import { INSTANTSEARCH_JS_ONLY_EXPORTS } from './instantsearchJsOnlyExports';
import {
  getProjectFlavorSource,
  listsInstantSearchJs,
  parseFlavor,
} from './projectFlavor';

import type { API, Collection, FileInfo, Options } from 'jscodeshift';

// `tsx` is a superset of what the other parsers accept (JS, JSX, TS, TSX).
export const parser = 'tsx';

/** Identifiers that are renamed one-to-one, whatever the flavor. */
const IDENTIFIER_RENAMES: Record<string, string> = {
  EXPERIMENTAL_autocomplete: 'autocomplete',
  EXPERIMENTAL_Autocomplete: 'Autocomplete',
  EXPERIMENTAL_dynamicWidgets: 'dynamicWidgets',
  EXPERIMENTAL_DynamicWidgets: 'DynamicWidgets',
  EXPERIMENTAL_use: 'use',
  EXPERIMENTAL_isolated: 'isolated',
  // Vue InstantSearch
  AisExperimentalAutocomplete: 'AisAutocomplete',
  getWidgetState: 'getWidgetUiState',
  hasMapMoveSinceLastRefine: 'hasMapMovedSinceLastRefine',
  // helper methods
  addDisjunctiveRefine: 'addDisjunctiveFacetRefinement',
  removeDisjunctiveRefine: 'removeDisjunctiveFacetRefinement',
  addRefine: 'addFacetRefinement',
  removeRefine: 'removeFacetRefinement',
  addExclude: 'addFacetExclusion',
  removeExclude: 'removeFacetExclusion',
  toggleExclude: 'toggleFacetExclusion',
  toggleRefine: 'toggleFacetRefinement',
};

/** Namespaces of the v4 `instantsearch` default export, now named exports of the root. */
const NAMESPACES = [
  'widgets',
  'connectors',
  'middlewares',
  'routers',
  'stateMappings',
  'templates',
];

/** Properties of the v4 `instantsearch` default export, now named exports of the root. */
const TOP_LEVEL_EXPORTS = ['version', 'createInfiniteHitsSessionStorageCache'];

/** Router and state mapping exports renamed in v5, by namespace. */
const RENAMED_EXPORTS: Record<string, Record<string, string>> = {
  routers: { history: 'historyRouter' },
  stateMappings: {
    simple: 'simpleStateMapping',
    singleIndex: 'singleIndexStateMapping',
  },
};

/** v4 deep import paths (relative to `instantsearch.js/es`) and the name of their default export. */
const DEEP_DEFAULT_EXPORTS: Record<string, string> = {
  '': 'instantsearch',
  'lib/main': 'instantsearch',
  'lib/routers/history': 'historyRouter',
  'lib/stateMappings/simple': 'simpleStateMapping',
  'lib/stateMappings/singleIndex': 'singleIndexStateMapping',
  'lib/infiniteHitsCache/sessionStorage':
    'createInfiniteHitsSessionStorageCache',
};

/**
 * Name of the default export of a widget, connector or middleware entry module
 * (`widgets/hits/hits`, `connectors/hits/connectHits`,
 * `middlewares/createInsightsMiddleware`). Other files in these folders, like
 * `widgets/hits/defaultTemplates`, aren't exported from the root.
 */
function entryModuleExport(deepPath: string) {
  const [folder, dir = '', file, ...rest] = deepPath.split('/');
  const name = dir.replace(/-(\w)/g, (_, char) => char.toUpperCase());
  if (rest.length > 0) return undefined;
  if (folder === 'middlewares' && dir && !file) return dir;
  if (folder === 'widgets' && file === dir) return name;
  if (
    folder === 'connectors' &&
    file === `connect${name.charAt(0).toUpperCase()}${name.slice(1)}`
  ) {
    return file;
  }
  return undefined;
}

/** Deep import paths only `instantsearch.js` exports: React and Vue don't depend on it anymore. */
const JS_ONLY_PATHS = /^(widgets|templates|helpers\/components)(\/|$)/;

/**
 * Names the flavor package exports as values that shadow the core type of the
 * same name, so imports of them must stay on `instantsearch.js`.
 */
const FLAVOR_SHADOWED_TYPES: Record<string, Set<string>> = {
  'react-instantsearch': new Set(['InstantSearch', 'SortBy']),
  'react-instantsearch-core': new Set(['InstantSearch']),
};

/**
 * The path of an `instantsearch.js` import below its root: `''` for the root,
 * `connectors` for `instantsearch.js/es/connectors/index.js`.
 */
const deepImportPath = (source: string) =>
  source
    .replace(/^instantsearch\.js(\/(es|cjs))?\/?/, '')
    .replace(/\.js$/, '')
    .replace(/(^|\/)index$/, '');

/** Deep import paths of internal modules, which have no public equivalent to point to. */
const INTERNAL_PATHS =
  /^lib\/(?!(routers|stateMappings|infiniteHitsCache|server|main)(\/|$))/;

/** Exports that no longer exist in v5. */
const REMOVED_EXPORTS =
  /^(places|answers|analytics|filterSuggestions|connectAnswers|connectFilterSuggestions|useFilterSuggestions|FilterSuggestions|EXPERIMENTAL_[cC]onfigureRelatedItems|connectConfigureRelatedItems|DisplayResultsToolType|ChatEmptyProps|getInsightsAnonymousUserToken|highlight|snippet|reverseHighlight|reverseSnippet|insights)$/;

const highlightWorkaround = (name: string, component: string) =>
  `\`${name}\` is removed, use \`components.${component}\` in templates instead (\`components\` is in the second argument of the template function).`;

/**
 * Removed exports whose replacement is specific enough to spell out, rather
 * than pointing at the migration guide. Also matched on `instantsearch.<name>`,
 * which used to be the way to reach them. Lines after the first are printed as
 * plain comment lines, so a workaround can read as a list of options.
 */
const REMOVED_EXPORT_WORKAROUNDS: Record<string, string> = {
  getInsightsAnonymousUserToken: [
    '`getInsightsAnonymousUserToken` is removed. What to do depends on what you did with the token:',
    '- to get the token onto your searches: delete the call, `createInsightsMiddleware` already sends it as the `userToken` search parameter;',
    '- to use the value in your own code (send it to your API, log it, etc.): read it from the insights client, which now owns it: `aa("getUserToken", null, (err, userToken) => { ... })`;',
    '- to get it on the server (SSR), where there is no insights client: read the `_ALGOLIA` cookie (insights only writes it when initialized with `useCookie: true`) and pass it as `userToken` yourself.',
  ].join('\n'),
  highlight: highlightWorkaround('highlight', 'Highlight'),
  snippet: highlightWorkaround('snippet', 'Snippet'),
  reverseHighlight: highlightWorkaround('reverseHighlight', 'ReverseHighlight'),
  reverseSnippet: highlightWorkaround('reverseSnippet', 'ReverseSnippet'),
};

const REMOVED_WIDGETS = ['places', 'answers', 'analytics', 'filterSuggestions'];

/**
 * Connectors that dropped `hasNoResults` in favor of `canRefine`. The Stats
 * template data still has `hasNoResults` (`nbHits === 0`), so it is left alone.
 */
const HAS_NO_RESULTS_CONNECTORS =
  /(HitsPerPage|NumericMenu|RatingMenu|hitsPerPage|numericMenu|ratingMenu)/;

const todo = (text: string) => `TODO(instantsearch v5): ${text}`;

const hasOwn = (object: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key);

export default function transform(
  file: FileInfo,
  api: API,
  options: Options
): string | undefined {
  const { jscodeshift: j } = api;
  const printOptions = options.printOptions || { quote: 'single' };

  ensureSatisfiesExpressionType(j);

  // Only touch files that look like they use InstantSearch.
  if (!/instantsearch|algoliasearch/i.test(file.source)) {
    return undefined;
  }

  const flavor = parseFlavor(
    // `@codeshift/cli` doesn't pass its unknown flags to the transform.
    options.flavor ?? (process.env.INSTANTSEARCH_FLAVOR || undefined)
  );

  // addWidget/removeWidget -> addWidgets/removeWidgets
  const root = j(addWidgetToAddWidgets(file, api, options));

  const addComment = (node: any, text: string) => {
    // Only the first line carries the `TODO` prefix, the rest read as its body.
    const values = text
      .split('\n')
      .map((line, index) => (index === 0 ? ` ${todo(line)}` : ` ${line}`));
    const comments = node.comments || [];
    if (comments.some((c: any) => c.value === values[0])) {
      return;
    }
    node.comments = [
      ...comments,
      ...values.map((value) => j.commentLine(value, true, false)),
    ];
  };

  const enclosingStatement = (path: any) => {
    let current = path;
    while (
      current &&
      !(j.Statement.check(current.node) || j.Declaration.check(current.node))
    ) {
      current = current.parent;
    }
    return current ? current.node : path.node;
  };

  const isInstantSearchSource = (value: unknown) =>
    typeof value === 'string' && /instantsearch/i.test(value);

  const propertyName = (node: any): string | undefined => {
    const key = node.key;
    if (!key || node.computed) return undefined;
    return key.type === 'Identifier' ? key.name : key.value;
  };

  /** Finds object properties (`Property` or `ObjectProperty`, depending on the parser). */
  const findProperties = (collection: Collection<any>, name: string) =>
    [
      ...collection.find(j.ObjectProperty).paths(),
      ...collection.find(j.Property).paths(),
      ...collection.find(j.ObjectMethod).paths(),
    ].filter((path: any) => propertyName(path.node) === name);

  const importSpecifier = (imported: string, local: string) =>
    imported === local
      ? j.importSpecifier(j.identifier(imported))
      : j.importSpecifier(j.identifier(imported), j.identifier(local));

  /** Names are `imported` or `[imported, local]`. */
  const addNamedImport = (
    names: Array<string | [string, string]>,
    source: string
  ) => {
    const existing = root.find(j.ImportDeclaration).filter(
      (path) =>
        path.node.source.value === source &&
        path.node.importKind !== 'type' &&
        // `import * as x` can't take named specifiers.
        !(path.node.specifiers || []).some(
          (s) => s.type === 'ImportNamespaceSpecifier'
        )
    );
    const declared = new Set<string>();
    root.find(j.ImportSpecifier).forEach((path) => {
      declared.add((path.node.local || path.node.imported).name);
    });
    const pairs = names.map((name) =>
      typeof name === 'string' ? [name, name] : name
    );
    const missing = pairs.filter(
      ([, local], index) =>
        !declared.has(local) &&
        pairs.findIndex((pair) => pair[1] === local) === index
    );
    if (missing.length === 0) return;
    const specifiers = missing.map(([imported, local]) =>
      importSpecifier(imported, local)
    );

    if (existing.size() > 0) {
      const node = existing.paths()[0].node;
      node.specifiers = [...(node.specifiers || []), ...specifiers];
      return;
    }
    const declaration = j.importDeclaration(specifiers, j.literal(source));
    const imports = root.find(j.ImportDeclaration);
    if (imports.size() > 0) {
      imports.at(imports.size() - 1).insertAfter(declaration);
    } else {
      root.get().node.program.body.unshift(declaration);
    }
  };

  // ---------------------------------------------------------------------------
  // 0. Vue: the old renderless `AisAutocomplete` is gone. The name now belongs
  // to the former `AisExperimentalAutocomplete`, so this has to run before the
  // rename below, and a plain rename can't be applied to it.
  // ---------------------------------------------------------------------------
  // When a file imports both, renaming would create two `AisAutocomplete`
  // bindings. Keep the local name of the experimental one by aliasing the
  // import instead, so no usage has to be rewritten.
  let keepExperimentalAutocompleteName = false;
  root
    .find(j.ImportDeclaration)
    .filter((path) => /vue-instantsearch/.test(String(path.node.source.value)))
    .forEach((path) => {
      const specifiers: any[] = path.node.specifiers || [];
      const importsOld = specifiers.some(
        (specifier) =>
          specifier.type === 'ImportSpecifier' &&
          specifier.imported.name === 'AisAutocomplete'
      );
      specifiers.forEach((specifier) => {
        if (
          specifier.type === 'ImportSpecifier' &&
          specifier.imported.name === 'AisAutocomplete'
        ) {
          addComment(
            path.node,
            '`AisAutocomplete` (`<ais-autocomplete>`) is now the full autocomplete UI, formerly `AisExperimentalAutocomplete`. The renderless slot wrapper (`refine`, `currentRefinement`, `indices`) was removed: build it with `connectAutocomplete` and `createWidgetMixin` instead. If you meant the new component, there is nothing to change.'
          );
        }
        if (
          importsOld &&
          specifier.type === 'ImportSpecifier' &&
          specifier.imported.name === 'AisExperimentalAutocomplete' &&
          (!specifier.local ||
            specifier.local.name === 'AisExperimentalAutocomplete')
        ) {
          path.node.specifiers![path.node.specifiers!.indexOf(specifier)] =
            j.importSpecifier(
              j.identifier('AisAutocomplete'),
              j.identifier('AisExperimentalAutocomplete')
            );
          keepExperimentalAutocompleteName = true;
        }
      });
    });

  // ---------------------------------------------------------------------------
  // 1. One-to-one renames
  // ---------------------------------------------------------------------------
  const rename = (collection: Collection<any>) =>
    collection
      .filter(
        (path: any) =>
          hasOwn(IDENTIFIER_RENAMES, path.node.name) &&
          !(
            keepExperimentalAutocompleteName &&
            path.node.name === 'AisExperimentalAutocomplete'
          )
      )
      .forEach((path: any) => {
        path.node.name = IDENTIFIER_RENAMES[path.node.name];
      });
  rename(root.find(j.Identifier));
  rename(root.find(j.JSXIdentifier));

  // `hasRefinements` is only renamed in connector render state (to
  // `canRefine`). The helper method was removed and has no direct replacement.
  const isHelperCall = (path: any) =>
    path.parent.node.type === 'MemberExpression' &&
    path.parent.node.property === path.node &&
    !path.parent.node.computed &&
    path.parent.parent.node.type === 'CallExpression' &&
    path.parent.parent.node.callee === path.parent.node;
  root.find(j.Identifier, { name: 'hasRefinements' }).forEach((path: any) => {
    if (isHelperCall(path)) {
      addComment(
        enclosingStatement(path),
        '`helper.hasRefinements` was removed, use `helper.state.isFacetRefined`, `isDisjunctiveFacetRefined`, `isHierarchicalFacetRefined`, `isExcludeRefined` or `isNumericRefined` instead.'
      );
    } else {
      path.node.name = 'canRefine';
    }
  });

  // ---------------------------------------------------------------------------
  // 2. hasNoResults -> !canRefine (the meaning is inverted, so no plain rename)
  // ---------------------------------------------------------------------------
  if (HAS_NO_RESULTS_CONNECTORS.test(file.source)) {
    root
      .find(j.MemberExpression, {
        property: { type: 'Identifier', name: 'hasNoResults' },
        computed: false,
      })
      .forEach((path) => {
        const canRefine = j.memberExpression(
          path.node.object,
          j.identifier('canRefine')
        );
        const parent: any = path.parent.node;
        if (parent.type === 'UnaryExpression' && parent.operator === '!') {
          j(path.parent).replaceWith(canRefine);
        } else {
          j(path).replaceWith(j.unaryExpression('!', canRefine));
        }
      });
    findProperties(root.find(j.ObjectPattern), 'hasNoResults').forEach(
      (path) => {
        addComment(
          path.node,
          '`hasNoResults` is replaced by `canRefine`, which has the opposite meaning (`hasNoResults === !canRefine`).'
        );
      }
    );
  }

  // ---------------------------------------------------------------------------
  // 3. hits -> items for useHits / useInfiniteHits
  // ---------------------------------------------------------------------------
  root
    .find(j.VariableDeclarator)
    .filter((path) => {
      const init: any = path.node.init;
      return (
        path.node.id.type === 'ObjectPattern' &&
        init?.type === 'CallExpression' &&
        init.callee.type === 'Identifier' &&
        ['useHits', 'useInfiniteHits'].includes(init.callee.name)
      );
    })
    .forEach((path) => {
      findProperties(j(path.node.id as any), 'hits').forEach((prop: any) => {
        const local = prop.node.value;
        prop.node.key = j.identifier('items');
        prop.node.shorthand = false;
        prop.node.value = local;
      });
    });
  root
    .find(j.MemberExpression, {
      object: {
        type: 'CallExpression',
        callee: { type: 'Identifier' },
      },
      property: { type: 'Identifier', name: 'hits' },
      computed: false,
    })
    .filter((path: any) =>
      ['useHits', 'useInfiniteHits'].includes(path.node.object.callee.name)
    )
    .forEach((path) => {
      (path.node.property as any).name = 'items';
    });

  // ---------------------------------------------------------------------------
  // 4. `Hits` type -> `Hit[]`. `Hits` is also a React component, so only
  //    replace the import when it is used as a type, and keep it when the
  //    component is still rendered.
  // ---------------------------------------------------------------------------
  const hitsImports: Array<{
    declaration: any;
    specifier: any;
    localName: string;
  }> = [];
  let existingHitLocalName: string | undefined;
  root
    .find(j.ImportDeclaration)
    .filter((path) => isInstantSearchSource(path.node.source.value))
    .forEach((path) => {
      (path.node.specifiers || []).forEach((specifier: any) => {
        if (specifier.type !== 'ImportSpecifier') return;
        if (specifier.imported.name === 'Hits') {
          hitsImports.push({
            declaration: path.node,
            specifier,
            localName: (specifier.local || specifier.imported).name,
          });
        } else if (specifier.imported.name === 'Hit' && !existingHitLocalName) {
          existingHitLocalName = (specifier.local || specifier.imported).name;
        }
      });
    });

  if (hitsImports.length > 0) {
    const localNames = new Set(hitsImports.map((entry) => entry.localName));

    // Names already bound in the file, so generating a `Hit` import can't
    // shadow or duplicate an existing binding.
    const bindingNames = new Set<string>();
    const collectPatternNames = (pattern: any) => {
      if (!pattern) return;
      if (pattern.type === 'Identifier') {
        bindingNames.add(pattern.name);
      } else if (pattern.type === 'ObjectPattern') {
        pattern.properties.forEach((prop: any) =>
          collectPatternNames(
            prop.type === 'RestElement' ? prop.argument : prop.value
          )
        );
      } else if (pattern.type === 'ArrayPattern') {
        pattern.elements.forEach(collectPatternNames);
      } else if (
        pattern.type === 'AssignmentPattern' ||
        pattern.type === 'RestElement'
      ) {
        collectPatternNames(
          pattern.type === 'AssignmentPattern' ? pattern.left : pattern.argument
        );
      }
    };
    root.find(j.ImportDeclaration).forEach((path) => {
      (path.node.specifiers || []).forEach((specifier: any) => {
        bindingNames.add((specifier.local || specifier.imported).name);
      });
    });
    root.find(j.VariableDeclarator).forEach((path) => {
      collectPatternNames(path.node.id);
    });
    [
      j.FunctionDeclaration,
      j.FunctionExpression,
      j.ArrowFunctionExpression,
    ].forEach((type) => {
      (root as any).find(type).forEach((path: any) => {
        if (path.node.id) collectPatternNames(path.node.id);
        path.node.params.forEach(collectPatternNames);
      });
    });
    [j.ClassDeclaration, j.ClassExpression].forEach((type) => {
      (root as any).find(type).forEach((path: any) => {
        if (path.node.id) bindingNames.add(path.node.id.name);
      });
    });
    [j.TSTypeAliasDeclaration, j.TSInterfaceDeclaration, j.TSEnumDeclaration]
      .filter(Boolean)
      .forEach((type: any) => {
        root.find(type).forEach((path: any) => {
          if (path.node.id) bindingNames.add(path.node.id.name);
        });
      });
    if (j.TSTypeParameter) {
      root.find(j.TSTypeParameter as any).forEach((path: any) => {
        if (typeof path.node.name === 'string') {
          bindingNames.add(path.node.name);
        } else if (path.node.name?.name) {
          bindingNames.add(path.node.name.name);
        }
      });
    }

    const pickLocalName = (base: string) => {
      if (!bindingNames.has(base)) {
        bindingNames.add(base);
        return base;
      }
      let suffix = 1;
      let candidate = `${base}_`;
      while (bindingNames.has(candidate)) {
        suffix += 1;
        candidate = `${base}_${suffix}`;
      }
      bindingNames.add(candidate);
      return candidate;
    };

    /** Whether `name` is shadowed by a type parameter enclosing `path`. */
    const isShadowedByTypeParameter = (path: any, name: string) => {
      for (let current = path.parent; current; current = current.parent) {
        const node = current.node;
        if (!node) continue;
        const params =
          node.type === 'TSTypeParameterDeclaration'
            ? node.params
            : node.typeParameters?.type === 'TSTypeParameterDeclaration'
              ? node.typeParameters.params
              : undefined;
        if (
          params &&
          params.some(
            (param: any) =>
              (typeof param.name === 'string'
                ? param.name
                : param.name?.name) === name
          )
        ) {
          return true;
        }
      }
      return false;
    };

    /** Whether `name` is referenced as a runtime value rather than a type or key. */
    const isUsedAsValue = (name: string) => {
      const isJsxUse =
        root
          .find(j.JSXIdentifier, { name })
          .filter((p: any) => p.parent.node.type !== 'JSXAttribute')
          .size() > 0;
      if (isJsxUse) return true;

      const isKeyOrDeclarationName = (parent: any, node: any) => {
        if (parent.type === 'TSQualifiedName') return true;
        if (parent.type === 'TSTypeReference' && parent.typeName === node) {
          return true;
        }
        if (
          (parent.type === 'TSPropertySignature' ||
            parent.type === 'TSMethodSignature' ||
            parent.type === 'TSEnumMember') &&
          parent.key === node &&
          !parent.computed
        ) {
          return true;
        }
        if (
          (parent.type === 'ClassDeclaration' ||
            parent.type === 'ClassExpression' ||
            parent.type === 'FunctionDeclaration' ||
            parent.type === 'FunctionExpression' ||
            parent.type === 'TSInterfaceDeclaration' ||
            parent.type === 'TSTypeAliasDeclaration' ||
            parent.type === 'TSEnumDeclaration') &&
          parent.id === node
        ) {
          return true;
        }
        if (
          parent.type === 'TSTypeParameter' &&
          (parent.name === node || parent.id === node)
        ) {
          return true;
        }
        if (
          parent.type === 'TSTypeParameterDeclaration' &&
          parent.params.includes(node)
        ) {
          return true;
        }
        if (parent.type === 'VariableDeclarator' && parent.id === node) {
          return true;
        }
        if (
          parent.type === 'TSExpressionWithTypeArguments' &&
          parent.expression === node
        ) {
          return true;
        }
        return false;
      };

      return (
        root
          .find(j.Identifier, { name })
          .filter((p: any) => {
            const parent = p.parent.node;
            if (
              parent.type === 'ImportSpecifier' ||
              parent.type === 'ImportDefaultSpecifier' ||
              parent.type === 'ImportNamespaceSpecifier'
            ) {
              return false;
            }
            if (
              (parent.type === 'MemberExpression' ||
                parent.type === 'OptionalMemberExpression') &&
              parent.property === p.node &&
              !parent.computed
            ) {
              return false;
            }
            if (
              (parent.type === 'Property' ||
                parent.type === 'ObjectProperty' ||
                parent.type === 'ObjectMethod' ||
                parent.type === 'ClassMethod' ||
                parent.type === 'ClassProperty' ||
                parent.type === 'MethodDefinition' ||
                parent.type === 'PropertyDefinition') &&
              parent.key === p.node &&
              !parent.computed &&
              !parent.shorthand
            ) {
              return false;
            }
            return !isKeyOrDeclarationName(parent, p.node);
          })
          .size() > 0
      );
    };

    const componentLocalNames = new Set<string>();
    localNames.forEach((name) => {
      if (isUsedAsValue(name)) componentLocalNames.add(name);
    });

    const hitTargets = new Map<string, string>();
    const getHitTarget = (localName: string) => {
      if (hitTargets.has(localName)) return hitTargets.get(localName)!;
      let target: string;
      if (existingHitLocalName) {
        target = existingHitLocalName;
      } else if (localName !== 'Hits' && !componentLocalNames.has(localName)) {
        // Replace the import specifier, keeping the alias:
        // `Hits as SearchHits` -> `Hit as SearchHits`.
        target = localName;
      } else {
        // `Hits` itself, or the import is kept for the component, so the
        // `Hit` import needs a name that doesn't collide with it.
        target = pickLocalName('Hit');
      }
      hitTargets.set(localName, target);
      return target;
    };

    const replacedLocalNames = new Set<string>();
    root
      .find(j.TSTypeReference)
      .filter((path: any) => {
        const typeName = path.node.typeName;
        return (
          typeName.type === 'Identifier' &&
          localNames.has(typeName.name) &&
          !isShadowedByTypeParameter(path, typeName.name)
        );
      })
      .forEach((path: any) => {
        const name = path.node.typeName.name;
        const target = getHitTarget(name);
        replacedLocalNames.add(name);
        path.replace(j.tsArrayType(j.tsTypeReference(j.identifier(target))));
      });

    hitsImports.forEach(({ declaration, specifier, localName }) => {
      if (!replacedLocalNames.has(localName)) return;
      const specifiers = declaration.specifiers || [];
      if (!specifiers.includes(specifier)) return;
      const target = getHitTarget(localName);
      const hitSpecifier = (local: string) =>
        local === 'Hit'
          ? j.importSpecifier(j.identifier('Hit'))
          : j.importSpecifier(j.identifier('Hit'), j.identifier(local));
      if (componentLocalNames.has(localName)) {
        // Keep the `Hits` component import and add `Hit` for the type.
        if (!existingHitLocalName) {
          specifiers.splice(
            specifiers.indexOf(specifier) + 1,
            0,
            hitSpecifier(target)
          );
        }
      } else {
        const local = localName === 'Hits' ? target : localName;
        declaration.specifiers = existingHitLocalName
          ? specifiers.filter((s: any) => s !== specifier)
          : specifiers.map((s: any) =>
              s === specifier ? hitSpecifier(local) : s
            );
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Deep imports: `instantsearch.js` only exposes its root. React and Vue
  //    don't depend on it anymore, so they import from their own package.
  // ---------------------------------------------------------------------------
  // Local names of the history router: aliased imports, or destructured from
  // a namespace import.
  const historyRouterLocals = new Set<string>();
  const routersLocals = new Set<string>(['routers']);
  const instantSearchJsImports = root
    .find(j.ImportDeclaration)
    .filter((path) =>
      /^instantsearch\.js(\/(es|cjs)(\/|$)|$)/.test(
        String(path.node.source.value)
      )
    );
  const importSources = root
    .find(j.ImportDeclaration)
    .nodes()
    .map((node) => String(node.source.value));
  const fileFlavorSource =
    importSources.find((s) => s === 'react-instantsearch') ||
    importSources.find((s) => s === 'react-instantsearch-core') ||
    importSources
      .find((s) => /^vue-instantsearch(\/|$)/.test(s))
      // The widgets-only entry only exports the `Ais*` components.
      ?.replace(/\/es\/src\/widgets\.js$/, '/es');
  // Without a flavor import, a file that uses the widgets or `instantsearch`
  // of InstantSearch.js belongs to an InstantSearch.js app (or to its part of
  // a project that has several flavors).
  const usesInstantSearchJs = instantSearchJsImports.paths().some((path) => {
    const deepPath = deepImportPath(String(path.node.source.value));
    const defaultExport = hasOwn(DEEP_DEFAULT_EXPORTS, deepPath)
      ? DEEP_DEFAULT_EXPORTS[deepPath]
      : undefined;
    return (
      JS_ONLY_PATHS.test(deepPath) ||
      (path.node.specifiers || []).some((s: any) =>
        s.type === 'ImportSpecifier'
          ? INSTANTSEARCH_JS_ONLY_EXPORTS.has(s.imported.name)
          : s.type === 'ImportDefaultSpecifier'
            ? defaultExport === 'instantsearch'
            : deepPath === '' && s.type === 'ImportNamespaceSpecifier'
      )
    );
  });
  // Files that don't say their flavor, like a `routing.js` that only imports
  // from `instantsearch.js`, take the flavor of the project they're in. An
  // explicit flavor option overrides the InstantSearch.js inference, so it
  // can split those files, while a file's own flavor import always wins.
  const flavorSource =
    fileFlavorSource ||
    (usesInstantSearchJs && !flavor
      ? undefined
      : getProjectFlavorSource(file.path, flavor)) ||
    'instantsearch.js';

  instantSearchJsImports
    .filter(
      (path) =>
        path.node.source.value !== 'instantsearch.js' ||
        flavorSource !== 'instantsearch.js'
    )
    .forEach((path) => {
      const deepPath = deepImportPath(String(path.node.source.value));
      const renameKey = deepPath.replace(/^lib\//, '');
      const renames = hasOwn(RENAMED_EXPORTS, renameKey)
        ? RENAMED_EXPORTS[renameKey]
        : {};
      const defaultName =
        (hasOwn(DEEP_DEFAULT_EXPORTS, deepPath)
          ? DEEP_DEFAULT_EXPORTS[deepPath]
          : undefined) || entryModuleExport(deepPath);
      const specifiers: any[] = path.node.specifiers || [];
      const source =
        JS_ONLY_PATHS.test(deepPath) ||
        (specifiers.some((s) => s.type === 'ImportNamespaceSpecifier') &&
          (deepPath === '' || /^types(\/|$)/.test(deepPath)))
          ? 'instantsearch.js'
          : flavorSource;

      if (
        INTERNAL_PATHS.test(deepPath) ||
        (!defaultName &&
          specifiers.some((s) => s.type === 'ImportDefaultSpecifier'))
      ) {
        addComment(
          path.node,
          `\`instantsearch.js\` only exposes its root now, import this by name from \`${source}\` if it's still exported (internal modules are not).`
        );
        return;
      }
      // `routers.history()` -> `routers.historyRouter()`,
      // `const { history } = routers` -> `const { historyRouter: history } = routers`
      specifiers
        .filter((s) => s.type === 'ImportNamespaceSpecifier')
        .forEach((s) => {
          if (hasOwn(renames, 'history')) {
            routersLocals.add(s.local.name);
          }
          root
            .find(j.MemberExpression, {
              object: { type: 'Identifier', name: s.local.name },
              computed: false,
            })
            .filter((member: any) => hasOwn(renames, member.node.property.name))
            .forEach((member: any) => {
              member.node.property = j.identifier(
                renames[member.node.property.name]
              );
            });
          root
            .find(j.VariableDeclarator, {
              id: { type: 'ObjectPattern' },
              init: { type: 'Identifier', name: s.local.name },
            })
            .forEach((declarator: any) => {
              declarator.node.id.properties
                .filter((prop: any) => {
                  const name = propertyName(prop);
                  return name !== undefined && hasOwn(renames, name);
                })
                .forEach((prop: any) => {
                  const name = renames[propertyName(prop)!];
                  if (
                    name === 'historyRouter' &&
                    prop.value.type === 'Identifier'
                  ) {
                    historyRouterLocals.add(prop.value.name);
                  }
                  prop.key = j.identifier(name);
                  prop.shorthand = false;
                });
            });
        });
      path.node.specifiers = specifiers.map((s) => {
        if (s.type === 'ImportDefaultSpecifier') {
          return importSpecifier(defaultName!, s.local.name);
        }
        if (s.type === 'ImportSpecifier' && hasOwn(renames, s.imported.name)) {
          return importSpecifier(
            renames[s.imported.name],
            (s.local || s.imported).name
          );
        }
        return s;
      });
      path.node.source = j.literal(source);

      // Widgets, templates and their types are only in `instantsearch.js`.
      // Removed exports stay where they were imported from, since no flavor
      // package exports them either, and so do names whose type the flavor
      // package shadows with a value.
      if (source !== 'instantsearch.js') {
        const shadowedTypes = FLAVOR_SHADOWED_TYPES[source];
        const isJsOnly = (s: any) =>
          s.type === 'ImportSpecifier' &&
          (INSTANTSEARCH_JS_ONLY_EXPORTS.has(s.imported.name) ||
            REMOVED_EXPORTS.test(s.imported.name) ||
            Boolean(shadowedTypes?.has(s.imported.name)));
        const jsOnlySpecifiers = path.node.specifiers.filter(isJsOnly);
        if (
          jsOnlySpecifiers.length > 0 &&
          jsOnlySpecifiers.length === path.node.specifiers.length
        ) {
          path.node.source = j.literal('instantsearch.js');
        } else if (jsOnlySpecifiers.length > 0) {
          path.node.specifiers = path.node.specifiers.filter(
            (s: any) => !isJsOnly(s)
          );
          const declaration = j.importDeclaration(
            jsOnlySpecifiers,
            j.literal('instantsearch.js')
          );
          declaration.importKind = path.node.importKind;
          j(path).insertAfter(declaration);
        }
      }
    });

  // ---------------------------------------------------------------------------
  // 6. The `instantsearch` default export is a named export without namespaces
  //    (the UMD build keeps them, so the global is left alone).
  // ---------------------------------------------------------------------------
  root
    .find(j.ImportDeclaration, { source: { value: 'instantsearch.js' } })
    .forEach((path) => {
      path.node.specifiers = (path.node.specifiers || []).map((s: any) =>
        s.type === 'ImportDefaultSpecifier'
          ? importSpecifier('instantsearch', s.local.name)
          : s
      );
    });
  const instantsearchLocal = root
    .find(j.ImportSpecifier, { imported: { name: 'instantsearch' } })
    .filter((path: any) => path.parent.node.source.value === 'instantsearch.js')
    .nodes()
    .map((node: any) => (node.local || node.imported).name)[0];

  if (instantsearchLocal) {
    const importsToAdd: Array<string | [string, string]> = [];
    const importedNames = new Set(
      root
        .find(j.ImportSpecifier)
        .filter((path: any) =>
          isInstantSearchSource(path.parent.node.source.value)
        )
        .nodes()
        .map((node: any) => (node.local || node.imported).name)
    );
    const usedNames = new Set(
      root
        .find(j.Identifier)
        .filter((path: any) => {
          const parent = path.parent.node;
          return !(
            (j.MemberExpression.check(parent) &&
              parent.property === path.node &&
              !parent.computed) ||
            ((parent.type === 'Property' || parent.type === 'ObjectProperty') &&
              parent.key === path.node &&
              !parent.shorthand)
          );
        })
        .nodes()
        .map((node) => node.name)
        .filter((name) => !importedNames.has(name))
    );
    const isNamespace = (node: any) =>
      Boolean(node) &&
      node.type === 'MemberExpression' &&
      !node.computed &&
      node.object.type === 'Identifier' &&
      node.object.name === instantsearchLocal &&
      NAMESPACES.includes(node.property.name);
    const exportName = (namespace: string, name: string) => {
      const renames = hasOwn(RENAMED_EXPORTS, namespace)
        ? RENAMED_EXPORTS[namespace]
        : {};
      return hasOwn(renames, name) ? renames[name] : name;
    };

    // `instantsearch.widgets.searchBox` -> `searchBox`
    root
      .find(j.MemberExpression, { computed: false })
      .filter((path: any) => isNamespace(path.node.object))
      .forEach((path: any) => {
        const name = exportName(
          path.node.object.property.name,
          path.node.property.name
        );
        // Left for the TODO below, to not shadow a local binding.
        if (usedNames.has(name)) return;
        importsToAdd.push(name);
        j(path).replaceWith(j.identifier(name));
      });

    // `const { searchBox } = instantsearch.widgets` -> `import { searchBox }`.
    // Only at the module level: imports can't keep the scope of a function.
    root
      .find(j.VariableDeclarator)
      .filter(
        (path: any) =>
          path.parent.parent.node.type === 'Program' &&
          path.node.id.type === 'ObjectPattern' &&
          isNamespace(path.node.init) &&
          path.node.id.properties.every(
            (prop: any) =>
              (prop.type === 'Property' || prop.type === 'ObjectProperty') &&
              propertyName(prop) &&
              prop.value.type === 'Identifier'
          )
      )
      .forEach((path: any) => {
        path.node.id.properties.forEach((prop: any) =>
          importsToAdd.push([
            exportName(path.node.init.property.name, propertyName(prop)!),
            prop.value.name,
          ])
        );
        j(path).remove();
      });

    // `instantsearch.version` -> `version`
    root
      .find(j.MemberExpression, {
        object: { type: 'Identifier', name: instantsearchLocal },
        computed: false,
      })
      .filter((path: any) =>
        TOP_LEVEL_EXPORTS.includes(path.node.property.name)
      )
      .forEach((path: any) => {
        const name = path.node.property.name;
        if (usedNames.has(name)) {
          addComment(
            enclosingStatement(path),
            `\`${instantsearchLocal}.${name}\` is removed, import \`${name}\` by name from \`instantsearch.js\` (the name is already taken in this file).`
          );
          return;
        }
        importsToAdd.push(name);
        j(path).replaceWith(j.identifier(name));
      });

    root
      .find(j.MemberExpression)
      .filter((path: any) => isNamespace(path.node))
      .forEach((path: any) => {
        addComment(
          enclosingStatement(path),
          `\`${instantsearchLocal}.${path.node.property.name}\` is removed, import its exports by name from \`instantsearch.js\`.`
        );
      });

    addNamedImport(importsToAdd, 'instantsearch.js');
  }

  // Merge the imports that now share a source.
  const mergeableImports: Record<string, any> = {};
  root
    .find(j.ImportDeclaration)
    .filter((path) => {
      const specifiers = path.node.specifiers || [];
      return (
        isInstantSearchSource(path.node.source.value) &&
        specifiers.length > 0 &&
        specifiers.every((s) => s.type === 'ImportSpecifier')
      );
    })
    .forEach((path) => {
      const key = `${path.node.importKind} ${path.node.source.value}`;
      const first = mergeableImports[key];
      if (!first) {
        mergeableImports[key] = path.node;
        return;
      }
      first.specifiers = [
        ...first.specifiers,
        ...(path.node.specifiers || []).filter(
          (s: any) =>
            !first.specifiers.some(
              (f: any) =>
                (f.local || f.imported).name === (s.local || s.imported).name
            )
        ),
      ];
      first.comments = [
        ...(first.comments || []),
        ...(path.node.comments || []),
      ];
      j(path).remove();
    });

  // React and Vue InstantSearch used to bring `instantsearch.js` along: what's
  // still imported from it doesn't resolve unless the project lists it.
  const projectSource =
    fileFlavorSource || getProjectFlavorSource(file.path, flavor);
  if (
    projectSource &&
    projectSource !== 'instantsearch.js' &&
    !listsInstantSearchJs(file.path)
  ) {
    root
      .find(j.ImportDeclaration, { source: { value: 'instantsearch.js' } })
      // Removed exports have their own comment. A side-effect import doesn't have
      // any specifier.
      .filter(
        ({ node: { specifiers = [] } }) =>
          specifiers.length === 0 ||
          !specifiers.every(
            (s: any) =>
              s.type === 'ImportSpecifier' &&
              REMOVED_EXPORTS.test(s.imported.name)
          )
      )
      .forEach((path) => {
        addComment(
          path.node,
          `\`${projectSource.replace(/\/.*$/, '')}\` doesn't depend on \`instantsearch.js\` anymore, add it to your dependencies or replace this import with an equivalent.`
        );
      });
  }

  // The UMD global, or the local name of the migrated import.
  const isInstantSearchReceiver = (node: any) =>
    node.type === 'Identifier' &&
    (node.name === 'instantsearch' || node.name === instantsearchLocal);
  root
    .find(j.MemberExpression, {
      property: { type: 'Identifier', name: 'insights' },
      computed: false,
    })
    .filter((path) => isInstantSearchReceiver(path.node.object))
    .forEach((path) => {
      addComment(
        enclosingStatement(path),
        '`instantsearch.insights` is removed, use `createInsightsMiddleware` and `instantSearchInstance.use(...)`.'
      );
    });
  // …and the helpers that used to hang off it, which no longer have an import
  // to point at either.
  Object.keys(REMOVED_EXPORT_WORKAROUNDS).forEach((name) => {
    root
      .find(j.MemberExpression, {
        property: { type: 'Identifier', name },
        computed: false,
      })
      .filter((path) => isInstantSearchReceiver(path.node.object))
      .forEach((path) => {
        addComment(enclosingStatement(path), REMOVED_EXPORT_WORKAROUNDS[name]);
      });
  });

  // ---------------------------------------------------------------------------
  // 7. History router: getLocation -> getCurrentURL, location -> currentURL,
  //    and keep the v4 default of `cleanUrlOnDispose`
  // ---------------------------------------------------------------------------
  findProperties(root, 'getLocation').forEach((path: any) => {
    path.node.key.name = 'getCurrentURL';
    addComment(
      path.node,
      '`getCurrentURL` must return a `URL` instead of a `Location` (e.g. `new URL(href)`).'
    );
  });
  // custom routers: createURL({ location }) / parseURL({ location })
  const renameLocationParam = (fn: any) => {
    const param = fn.params && fn.params[0];
    if (!param || param.type !== 'ObjectPattern') return;
    const locationProp = param.properties.find(
      (prop: any) =>
        (prop.type === 'Property' || prop.type === 'ObjectProperty') &&
        propertyName(prop) === 'location'
    );
    if (!locationProp) return;
    const local = locationProp.value;
    const localName =
      local.type === 'AssignmentPattern' ? local.left.name : local.name;
    if (localName !== 'location') {
      // aliased: only the key changes
      locationProp.key = j.identifier('currentURL');
      return;
    }
    j(fn)
      .find(j.Identifier, { name: 'location' })
      .filter((p: any) => {
        const parent = p.parent.node;
        // skip `foo.location`
        return !(
          parent.type === 'MemberExpression' &&
          parent.property === p.node &&
          !parent.computed
        );
      })
      .forEach((p: any) => {
        p.node.name = 'currentURL';
      });
  };
  ['createURL', 'parseURL'].forEach((name) => {
    findProperties(root, name).forEach((path: any) => {
      const fn =
        path.node.type === 'ObjectMethod' ? path.node : path.node.value;
      if (
        fn &&
        [
          'ObjectMethod',
          'FunctionExpression',
          'ArrowFunctionExpression',
        ].includes(fn.type)
      ) {
        renameLocationParam(fn);
      }
    });
  });

  root
    .find(j.ImportDeclaration)
    .filter((path) => isInstantSearchSource(path.node.source.value))
    .forEach((path) => {
      (path.node.specifiers || []).forEach((s: any) => {
        if (
          s.type === 'ImportSpecifier' &&
          ['history', 'historyRouter'].includes(s.imported.name)
        ) {
          historyRouterLocals.add((s.local || s.imported).name);
        }
      });
    });

  const cleanUrlProperty = () => {
    const property = j.objectProperty(
      j.identifier('cleanUrlOnDispose'),
      j.booleanLiteral(true)
    );
    addComment(
      property,
      'the default of `cleanUrlOnDispose` is now `false`. This keeps the v4 behavior; remove it to adopt the new default.'
    );
    return property;
  };

  const isHistoryCall = (callee: any) => {
    if (callee.type === 'Identifier') {
      return historyRouterLocals.has(callee.name);
    }
    return (
      callee.type === 'MemberExpression' &&
      !callee.computed &&
      ['history', 'historyRouter'].includes(callee.property.name) &&
      ((callee.object.type === 'Identifier' &&
        routersLocals.has(callee.object.name)) ||
        (callee.object.type === 'MemberExpression' &&
          callee.object.property.name === 'routers'))
    );
  };

  root
    .find(j.CallExpression)
    .filter((path) => isHistoryCall(path.node.callee))
    .forEach((path) => {
      const [first] = path.node.arguments as any[];
      if (!first) {
        path.node.arguments = [j.objectExpression([cleanUrlProperty()])];
      } else if (
        first.type === 'ObjectExpression' &&
        !first.properties.some(
          (prop: any) => propertyName(prop) === 'cleanUrlOnDispose'
        )
      ) {
        first.properties.push(cleanUrlProperty());
      }
    });

  // createInstantSearchRouterNext({ routerOptions })
  root
    .find(j.CallExpression, {
      callee: { type: 'Identifier', name: 'createInstantSearchRouterNext' },
    })
    .forEach((path) => {
      const [first] = path.node.arguments as any[];
      if (!first) {
        path.node.arguments = [
          j.objectExpression([
            j.objectProperty(
              j.identifier('routerOptions'),
              j.objectExpression([cleanUrlProperty()])
            ),
          ]),
        ];
        return;
      }
      if (first.type !== 'ObjectExpression') return;
      const routerOptions = first.properties.find(
        (prop: any) => propertyName(prop) === 'routerOptions'
      );
      if (!routerOptions) {
        first.properties.push(
          j.objectProperty(
            j.identifier('routerOptions'),
            j.objectExpression([cleanUrlProperty()])
          )
        );
      } else if (
        routerOptions.value.type === 'ObjectExpression' &&
        !routerOptions.value.properties.some(
          (prop: any) => propertyName(prop) === 'cleanUrlOnDispose'
        )
      ) {
        routerOptions.value.properties.push(cleanUrlProperty());
      }
    });

  // `routing: true` / `routing` with no router uses the default history router
  const routingMessage =
    'the default history router no longer cleans the URL on dispose. Pass `router: historyRouter({ cleanUrlOnDispose: true })` to keep the v4 behavior.';
  findProperties(root, 'routing').forEach((path: any) => {
    if (path.node.value.type === 'BooleanLiteral' && path.node.value.value) {
      addComment(path.node, routingMessage);
    }
  });
  root
    .find(j.JSXAttribute, { name: { name: 'routing' } })
    .forEach((path: any) => {
      const value = path.node.value;
      // `routing` or `routing={true}`
      if (
        value === null ||
        (value.type === 'JSXExpressionContainer' &&
          value.expression.type === 'BooleanLiteral' &&
          value.expression.value)
      ) {
        addComment(enclosingStatement(path), routingMessage);
      }
    });

  // ---------------------------------------------------------------------------
  // 8. __hitIndex -> __position - 1 in hits / infiniteHits item templates
  //    (`__position` starts at 1, so no plain rename)
  // ---------------------------------------------------------------------------
  root
    .find(j.MemberExpression)
    .filter(
      (path: any) =>
        // In an optional chain, `- 1` would turn a missing hit into `NaN`.
        path.node.type !== 'OptionalMemberExpression' &&
        !path.node.optional &&
        (path.node.computed
          ? j.Literal.check(path.node.property) &&
            path.node.property.value === '__hitIndex'
          : path.node.property.name === '__hitIndex')
    )
    .forEach((path: any) => {
      path.node.property = path.node.computed
        ? j.stringLiteral('__position')
        : j.identifier('__position');
      const parent = path.parent.node;
      if (
        parent.type === 'BinaryExpression' &&
        parent.operator === '+' &&
        parent.left === path.node &&
        j.NumericLiteral.check(parent.right) &&
        parent.right.value === 1
      ) {
        j(path.parent).replaceWith(path.node);
      } else {
        j(path).replaceWith(
          j.binaryExpression('-', path.node, j.numericLiteral(1))
        );
      }
    });
  // What is left can't be rewritten in place (destructuring, keys, types,
  // optional chains).
  [
    ...root.find(j.Identifier, { name: '__hitIndex' }).paths(),
    ...root
      .find(j.Literal)
      .filter((path: any) => path.node.value === '__hitIndex')
      .paths(),
  ].forEach((path) => {
    addComment(
      enclosingStatement(path),
      '`__hitIndex` is removed from the `hits` and `infiniteHits` item templates, use `__position - 1` instead (`__position` is the position across pages, starting at 1).'
    );
  });

  // ---------------------------------------------------------------------------
  // 9. Things that need a human: leave a TODO
  // ---------------------------------------------------------------------------
  // searchFunction -> onStateChange
  findProperties(root, 'searchFunction').forEach((path: any) => {
    addComment(
      path.node,
      '`searchFunction` is removed, use `onStateChange` (it receives `{ uiState, setUiState }` instead of the helper).'
    );
  });
  root
    .find(j.JSXAttribute, { name: { name: 'searchFunction' } })
    .forEach((path: any) => {
      addComment(
        enclosingStatement(path),
        '`searchFunction` is removed, use `onStateChange` (it receives `{ uiState, setUiState }` instead of the helper).'
      );
    });

  // isSearchStalled / searchMetadata
  root
    .find(j.Identifier)
    .filter((path: any) =>
      ['isSearchStalled', '_isSearchStalled', 'searchMetadata'].includes(
        path.node.name
      )
    )
    .forEach((path) => {
      addComment(
        enclosingStatement(path),
        `\`${path.node.name}\` is removed, use \`status === 'stalled'\` (\`useInstantSearch().status\` in React).`
      );
    });

  // escapeHTML / escapeFacetValues
  ['escapeHTML', 'escapeFacetValues'].forEach((name) =>
    findProperties(root, name).forEach((path: any) =>
      addComment(
        path.node,
        `\`${name}\` is removed: highlighted values are not escaped by the connectors anymore, and the \`Highlight\`/\`Snippet\` components escape their own output.`
      )
    )
  );

  // range `start` -> `currentRefinement`
  root
    .find(j.VariableDeclarator)
    .filter((path) => {
      const init: any = path.node.init;
      return (
        path.node.id.type === 'ObjectPattern' &&
        init?.type === 'CallExpression' &&
        init.callee.type === 'Identifier' &&
        init.callee.name === 'useRange'
      );
    })
    .forEach((path) => {
      findProperties(j(path.node.id as any), 'start').forEach((prop: any) =>
        addComment(
          prop.node,
          '`start` is replaced by `currentRefinement`, an object `{ min, max }` (unset values are `undefined` instead of `-Infinity`/`Infinity`), and `refine` takes `{ min, max }`.'
        )
      );
    });

  // removed exports (widgets, connectors, types)
  root
    .find(j.ImportDeclaration)
    .filter((path) => isInstantSearchSource(path.node.source.value))
    .forEach((path) => {
      const removed = (path.node.specifiers || []).filter(
        (s: any) =>
          s.type === 'ImportSpecifier' && REMOVED_EXPORTS.test(s.imported.name)
      );
      const generic = removed.filter(
        (s: any) => !hasOwn(REMOVED_EXPORT_WORKAROUNDS, s.imported.name)
      );
      if (generic.length > 0) {
        addComment(
          path.node,
          `${generic
            .map((s: any) => `\`${s.imported.name}\``)
            .join(', ')} no longer exist${
            generic.length === 1 ? 's' : ''
          } in v5, see the migration guide.`
        );
      }
      removed
        .filter((s: any) => hasOwn(REMOVED_EXPORT_WORKAROUNDS, s.imported.name))
        .forEach((s: any) =>
          addComment(path.node, REMOVED_EXPORT_WORKAROUNDS[s.imported.name])
        );
    });
  root
    .find(j.MemberExpression, {
      object: { type: 'MemberExpression', property: { name: 'widgets' } },
      computed: false,
    })
    .filter((path: any) => REMOVED_WIDGETS.includes(path.node.property.name))
    .forEach((path: any) => {
      addComment(
        enclosingStatement(path),
        `\`widgets.${path.node.property.name}\` no longer exists in v5, see the migration guide.`
      );
    });

  return printSource(root, j, printOptions, file.source);
}
