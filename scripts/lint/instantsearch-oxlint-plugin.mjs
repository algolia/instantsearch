function isIdentifier(node, name) {
  return node && node.type === 'Identifier' && node.name === name;
}

function isPropertyKeyNamed(node, name) {
  if (!node) {
    return false;
  }

  if (node.type === 'Identifier') {
    return node.name === name;
  }

  return node.type === 'Literal' && node.value === name;
}

function someDescendant(node, visitorKeys, predicate) {
  if (!node || typeof node !== 'object') {
    return false;
  }

  if (predicate(node)) {
    return true;
  }

  const keys = visitorKeys[node.type] || [];

  for (const key of keys) {
    const value = node[key];

    if (Array.isArray(value)) {
      for (const item of value) {
        if (someDescendant(item, visitorKeys, predicate)) {
          return true;
        }
      }
    } else if (someDescendant(value, visitorKeys, predicate)) {
      return true;
    }
  }

  return false;
}

function stripLeadingSigils(name) {
  return name.replace(/^[_$]+/, '');
}

function isCamelCase(name) {
  return /^[a-z][a-zA-Z0-9]*$/.test(name);
}

function isPascalCase(name) {
  return /^[A-Z][a-zA-Z0-9]*$/.test(name);
}

function isUpperCase(name) {
  return /^[A-Z][A-Z0-9_]*$/.test(name);
}

function isAllowedVariableName(name) {
  if (
    name.startsWith('EXPERIMENTAL_') ||
    name === '__DEV__' ||
    name === '__APP_INITIAL_STATE__' ||
    name === '__SERVER_STATE__' ||
    name === 'free_shipping'
  ) {
    return true;
  }

  const normalizedName = stripLeadingSigils(name);

  if (normalizedName === '') {
    return true;
  }

  return (
    isCamelCase(normalizedName) ||
    isPascalCase(normalizedName) ||
    isUpperCase(normalizedName)
  );
}

function isAllowedTypeParameterName(name) {
  return name === 'T' || name === 'K' || /^[TK][A-Z][a-zA-Z0-9]*$/.test(name);
}

function isAllowedInterfaceName(name) {
  return isPascalCase(name) && !/^I[A-Z]/.test(name);
}

const reactExportsAfter17 = new Set([
  'use',
  'useActionState',
  'useDeferredValue',
  'useEffectEvent',
  'useId',
  'useInsertionEffect',
  'useOptimistic',
  'useSyncExternalStore',
  'useTransition',
  'startTransition',
  'cache',
]);

const plugin = {
  meta: {
    name: 'instantsearch',
  },
  rules: {
    'naming-convention': {
      meta: {
        docs: {
          description:
            'Enforce the repo naming conventions for variables, interfaces, and type parameters.',
        },
        messages: {
          interface:
            'Interface names must be PascalCase and must not use an `I` prefix.',
          typeParameter:
            'Type parameter names must be `T`, `K`, or start with `T`/`K` followed by PascalCase.',
          variable:
            'Variable names must be camelCase, PascalCase, or UPPER_CASE. Leading underscores are allowed.',
        },
        schema: [],
        type: 'suggestion',
      },
      create(context) {
        return {
          TSInterfaceDeclaration(node) {
            if (!isAllowedInterfaceName(node.id.name)) {
              context.report({
                messageId: 'interface',
                node: node.id,
              });
            }
          },
          TSTypeParameter(node) {
            if (node.parent?.type === 'TSInferType') {
              return;
            }

            const name =
              typeof node.name === 'string' ? node.name : node.name?.name;

            if (!name || isAllowedTypeParameterName(name)) {
              return;
            }

            context.report({
              messageId: 'typeParameter',
              node,
            });
          },
          VariableDeclarator(node) {
            if (node.id.type !== 'Identifier') {
              return;
            }

            if (isAllowedVariableName(node.id.name)) {
              return;
            }

            context.report({
              messageId: 'variable',
              node: node.id,
            });
          },
        };
      },
    },
    'no-default-props-assignment': {
      meta: {
        docs: {
          description:
            'Disallow assigning to defaultProps and prefer function defaults.',
        },
        messages: {
          forbidden:
            'defaultProps are not allowed, use function defaults instead.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        return {
          AssignmentExpression(node) {
            if (
              node.left.type === 'MemberExpression' &&
              !node.left.computed &&
              isIdentifier(node.left.property, 'defaultProps')
            ) {
              context.report({
                messageId: 'forbidden',
                node: node.left.property,
              });
            }
          },
        };
      },
    },
    'no-committed-run-test-suites-only': {
      meta: {
        docs: {
          description: 'Disallow committed runTestSuites({ only: ... }) calls.',
        },
        messages: {
          forbidden: 'Do not commit a restricted test',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        return {
          CallExpression(node) {
            if (!isIdentifier(node.callee, 'runTestSuites')) {
              return;
            }

            const firstArgument = node.arguments[0];

            if (!firstArgument || firstArgument.type !== 'ObjectExpression') {
              return;
            }

            for (const property of firstArgument.properties) {
              if (
                property.type === 'Property' &&
                isPropertyKeyNamed(property.key, 'only')
              ) {
                context.report({
                  messageId: 'forbidden',
                  node: property.key,
                });
              }
            }
          },
        };
      },
    },
    'no-async-functions': {
      meta: {
        docs: {
          description: 'Disallow async functions in package source files.',
        },
        messages: {
          forbidden:
            'The polyfill for async/await is very large, which is why we use promise chains',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        function reportIfAsync(node) {
          if (node.async) {
            context.report({
              messageId: 'forbidden',
              node,
            });
          }
        }

        return {
          ArrowFunctionExpression: reportIfAsync,
          FunctionDeclaration: reportIfAsync,
          FunctionExpression: reportIfAsync,
        };
      },
    },
    'no-for-in': {
      meta: {
        docs: {
          description: 'Disallow for..in loops in package source files.',
        },
        messages: {
          forbidden:
            'for..in loops iterate over the entire prototype chain, which is virtually never what you want. Use Object.{keys,values,entries}, and iterate over the resulting array.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        return {
          ForInStatement(node) {
            context.report({
              messageId: 'forbidden',
              node,
            });
          },
        };
      },
    },
    'no-for-of': {
      meta: {
        docs: {
          description: 'Disallow for..of loops in package source files.',
        },
        messages: {
          forbidden:
            'iterators/generators require regenerator-runtime, which is too heavyweight for this guide to allow them. Separately, loops should be avoided in favor of array iterations.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        return {
          ForOfStatement(node) {
            context.report({
              messageId: 'forbidden',
              node,
            });
          },
        };
      },
    },
    'no-labels': {
      meta: {
        docs: {
          description: 'Disallow labeled statements in package source files.',
        },
        messages: {
          forbidden:
            'Labels are a form of GOTO; using them makes code confusing and hard to maintain and understand.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        return {
          LabeledStatement(node) {
            context.report({
              messageId: 'forbidden',
              node,
            });
          },
        };
      },
    },
    'no-with': {
      meta: {
        docs: {
          description: 'Disallow with statements in package source files.',
        },
        messages: {
          forbidden:
            '`with` is disallowed in strict mode because it makes code impossible to predict and optimize.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        return {
          WithStatement(node) {
            context.report({
              messageId: 'forbidden',
              node,
            });
          },
        };
      },
    },
    'require-get-render-state-return-type': {
      meta: {
        docs: {
          description:
            'Require an explicit return type for getRenderState when renderState is used inside a satisfies/as connector object.',
        },
        messages: {
          forbidden:
            'Connectors using `satisfies` that use `renderState` must explicitly annotate the return type of `getRenderState`.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        const { sourceCode } = context;

        function hasRestrictedRenderStateUsage(functionExpression) {
          return someDescendant(
            functionExpression.body,
            sourceCode.visitorKeys,
            (node) => {
              if (
                node.type === 'MemberExpression' &&
                isIdentifier(node.object, 'renderState')
              ) {
                return true;
              }

              return (
                node.type === 'SpreadElement' &&
                isIdentifier(node.argument, 'renderState')
              );
            }
          );
        }

        return {
          Property(node) {
            if (
              !node.method ||
              !isPropertyKeyNamed(node.key, 'getRenderState') ||
              !node.value ||
              node.value.type !== 'FunctionExpression' ||
              node.value.returnType
            ) {
              return;
            }

            const objectExpression = node.parent;
            const wrapper = objectExpression && objectExpression.parent;

            if (
              !objectExpression ||
              objectExpression.type !== 'ObjectExpression' ||
              !wrapper ||
              (wrapper.type !== 'TSAsExpression' &&
                wrapper.type !== 'TSSatisfiesExpression')
            ) {
              return;
            }

            if (!hasRestrictedRenderStateUsage(node.value)) {
              return;
            }

            context.report({
              messageId: 'forbidden',
              node: node.value,
            });
          },
        };
      },
    },
    'no-unsafe-default-templates': {
      meta: {
        docs: {
          description:
            'Disallow JSON.stringify or raw object returns in default templates to prevent XSS.',
        },
        messages: {
          forbidden:
            'Do not use JSON.stringify() or raw objects in default templates. Wrap string output in a Fragment: `<Fragment>{dataString}</Fragment>`.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        function isInsideDefaultTemplatesObject(node) {
          let current = node;

          while (current) {
            if (
              current.type === 'ObjectExpression' &&
              current.parent?.type === 'VariableDeclarator' &&
              current.parent.id?.type === 'Identifier' &&
              current.parent.id.name === 'defaultTemplates'
            ) {
              return true;
            }

            current = current.parent;
          }

          return false;
        }

        return {
          ReturnStatement(node) {
            if (!node.argument) {
              return;
            }

            if (!isInsideDefaultTemplatesObject(node)) {
              return;
            }

            const arg = node.argument;

            // Allowed: JSX element or Fragment
            if (arg.type === 'JSXElement' || arg.type === 'JSXFragment') {
              return;
            }

            // Allowed: htm template literal
            if (arg.type === 'TaggedTemplateExpression') {
              if (
                arg.tag.type === 'Identifier' &&
                (arg.tag.name === 'html' || arg.tag.name === 'htm')
              ) {
                return;
              }
            }

            // Flag JSON.stringify - the key XSS vector
            if (arg.type === 'CallExpression') {
              if (
                arg.callee.type === 'MemberExpression' &&
                arg.callee.object.name === 'JSON' &&
                arg.callee.property.name === 'stringify'
              ) {
                context.report({
                  messageId: 'forbidden',
                  node,
                });
                return;
              }
            }
          },
        };
      },
    },
    'require-null-prototype-dictionaries': {
      meta: {
        docs: {
          description:
            'Require null-prototype objects for facet-name and facet-value keyed dictionaries in algoliasearch-helper.',
        },
        messages: {
          forbidden:
            'Use Object.create(null) or copyToNullObject() for facet-name or facet-value keyed dictionaries. Plain objects inherit from Object.prototype, so a lookup with "__proto__" can resolve to Object.prototype and lead to prototype pollution.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        const { sourceCode } = context;
        const reported = new WeakSet();
        const dictionaryNames = new Set([
          'data',
          'mainFacets',
          'newRefinementList',
          'reverseOrder',
        ]);
        const dictionaryReturnFunctions = new Set(['clearRefinement']);

        function isDictionaryName(name) {
          return (
            typeof name === 'string' &&
            (dictionaryNames.has(name) ||
              /(?:Refinements|Excludes|Indices|Facets)$/.test(name))
          );
        }

        function isEmptyObjectExpression(node) {
          return (
            node &&
            node.type === 'ObjectExpression' &&
            node.properties.length === 0
          );
        }

        function getStaticPropertyName(node) {
          if (!node || node.type !== 'MemberExpression') {
            return null;
          }

          if (!node.computed && node.property.type === 'Identifier') {
            return node.property.name;
          }

          if (
            node.computed &&
            node.property.type === 'Literal' &&
            typeof node.property.value === 'string'
          ) {
            return node.property.value;
          }

          return null;
        }

        function referencesDictionaryName(node) {
          return someDescendant(node, sourceCode.visitorKeys, (current) => {
            if (
              current.type === 'Identifier' &&
              isDictionaryName(current.name)
            ) {
              return true;
            }

            if (
              current.type === 'MemberExpression' &&
              isDictionaryName(getStaticPropertyName(current))
            ) {
              return true;
            }

            return false;
          });
        }

        function report(node) {
          if (reported.has(node)) {
            return;
          }

          reported.add(node);
          context.report({
            messageId: 'forbidden',
            node: node,
          });
        }

        function checkValue(node) {
          if (!node) {
            return;
          }

          if (isEmptyObjectExpression(node)) {
            report(node);
            return;
          }

          if (
            node.type === 'LogicalExpression' &&
            node.operator === '||' &&
            isEmptyObjectExpression(node.right)
          ) {
            report(node.right);
            return;
          }

          if (node.type === 'ConditionalExpression') {
            checkValue(node.consequent);
            checkValue(node.alternate);
            return;
          }

          if (node.type === 'CallExpression') {
            const callee = node.callee;
            const args = node.arguments;

            if (callee && callee.type === 'MemberExpression') {
              const method = getStaticPropertyName(callee);

              if (
                (method === 'reduce' || method === 'reduceRight') &&
                args.length >= 2
              ) {
                checkValue(args[1]);
              } else if (
                method === 'assign' &&
                callee.object.type === 'Identifier' &&
                callee.object.name === 'Object' &&
                args.length > 0
              ) {
                checkValue(args[0]);
              }
            }
          }
        }

        function getPatternNames(pattern) {
          if (!pattern) {
            return [];
          }

          if (pattern.type === 'Identifier') {
            return [pattern.name];
          }

          if (pattern.type === 'AssignmentPattern') {
            return getPatternNames(pattern.left);
          }

          return [];
        }

        function getEnclosingFunctionName(node) {
          let current = node.parent;

          while (current) {
            if (current.type === 'FunctionDeclaration') {
              return current.id && current.id.type === 'Identifier'
                ? current.id.name
                : null;
            }

            if (
              current.type === 'FunctionExpression' ||
              current.type === 'ArrowFunctionExpression'
            ) {
              if (current.id && current.id.type === 'Identifier') {
                return current.id.name;
              }

              if (
                current.parent &&
                current.parent.type === 'Property' &&
                current.parent.value === current
              ) {
                return getPropertyKeyName(current.parent.key);
              }

              if (
                current.parent &&
                current.parent.type === 'VariableDeclarator'
              ) {
                return getPatternNames(current.parent.id)[0] || null;
              }

              return null;
            }

            current = current.parent;
          }

          return null;
        }

        function getPropertyKeyName(node) {
          if (!node) {
            return null;
          }

          if (node.type === 'Identifier') {
            return node.name;
          }

          if (node.type === 'Literal' && typeof node.value === 'string') {
            return node.value;
          }

          return getStaticPropertyName(node);
        }

        return {
          VariableDeclarator(node) {
            const names = getPatternNames(node.id);

            if (names.some(isDictionaryName)) {
              checkValue(node.init);
            }
          },
          AssignmentExpression(node) {
            const targetName = getPropertyKeyName(node.left);

            if (
              (targetName && isDictionaryName(targetName)) ||
              (node.left.type === 'Identifier' &&
                isDictionaryName(node.left.name)) ||
              referencesDictionaryName(node.left)
            ) {
              checkValue(node.right);
            }
          },
          Property(node) {
            if (isDictionaryName(getPropertyKeyName(node.key))) {
              checkValue(node.value);
            }
          },
          LogicalExpression(node) {
            if (
              node.operator === '||' &&
              isEmptyObjectExpression(node.right) &&
              referencesDictionaryName(node.left)
            ) {
              report(node.right);
            }
          },
          ReturnStatement(node) {
            if (!node.argument || !isEmptyObjectExpression(node.argument)) {
              return;
            }

            const functionName = getEnclosingFunctionName(node);

            if (
              isDictionaryName(functionName) ||
              dictionaryReturnFunctions.has(functionName)
            ) {
              report(node.argument);
            }
          },
        };
      },
    },
    'no-static-react-exports': {
      meta: {
        docs: {
          description:
            'Disallow statically reading React exports that are missing from React 16 and 17.',
        },
        messages: {
          forbidden:
            '`{{name}}` does not exist in every supported React version, and bundlers such as webpack 5 fail the build when a statically linked export is missing. Read it from the default import (`import React from "react"`) instead.',
        },
        schema: [],
        type: 'problem',
      },
      create(context) {
        const namespaces = new Set();

        return {
          ImportDeclaration(node) {
            if (node.source.value !== 'react') {
              return;
            }

            for (const specifier of node.specifiers) {
              if (specifier.type === 'ImportNamespaceSpecifier') {
                namespaces.add(specifier.local.name);
              } else if (
                specifier.type === 'ImportSpecifier' &&
                node.importKind !== 'type' &&
                specifier.importKind !== 'type' &&
                reactExportsAfter17.has(specifier.imported.name)
              ) {
                context.report({
                  messageId: 'forbidden',
                  data: { name: specifier.imported.name },
                  node: specifier,
                });
              }
            }
          },
          MemberExpression(node) {
            if (
              node.object.type !== 'Identifier' ||
              !namespaces.has(node.object.name)
            ) {
              return;
            }

            // Bundlers resolve `React.useId` and `React['useId']` alike.
            const name = node.computed
              ? node.property.type === 'Literal' && node.property.value
              : node.property.type === 'Identifier' && node.property.name;

            if (reactExportsAfter17.has(name)) {
              context.report({
                messageId: 'forbidden',
                data: { name },
                node,
              });
            }
          },
        };
      },
    },
  },
};

export default plugin;
