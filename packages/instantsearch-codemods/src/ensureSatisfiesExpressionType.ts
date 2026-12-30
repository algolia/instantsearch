import type { Collection, JSCodeshift, Options } from 'jscodeshift';

/**
 * Older `ast-types` versions used by jscodeshift cannot traverse or print
 * TypeScript `satisfies` expressions. Register the node type when it's
 * missing so files containing `satisfies` don't fail during traversal.
 */
export const ensureSatisfiesExpressionType = (j: JSCodeshift) => {
  const types = (j as any).types;
  if (!types || types.Type.hasDef('TSSatisfiesExpression')) {
    return;
  }

  const def = types.Type.def('TSSatisfiesExpression')
    .bases('Expression')
    .field('expression', types.Type.def('Expression'))
    .field('typeAnnotation', types.Type.def('TSType'));

  def.build('expression', 'typeAnnotation');
  def.finalize();
};

/** `satisfies` expressions parsed into nodes recast cannot print. */
const isSatisfiesExpression = (node: any) =>
  node && node.type === 'TSSatisfiesExpression';

/**
 * Prints the transformed AST, working around recast not knowing how to print
 * `TSSatisfiesExpression`. Each `satisfies` is temporarily replaced by an
 * `as` cast with a placeholder type and restored to `satisfies` in the output.
 */
export const printSource = (
  root: Collection<any>,
  j: JSCodeshift,
  printOptions: Options,
  source: string
): string => {
  // Pick a prefix that doesn't occur in the original source, so restoring the
  // generated markers can't match string literals or comments from the file.
  let marker = '__AIS_SATISFIES_';
  while (source.includes(marker)) {
    marker = `_${marker}`;
  }

  const typeSources: string[] = [];
  const satisfiesPaths = root
    .find(j.Node)
    .paths()
    .filter((path: any) => isSatisfiesExpression(path.node))
    .sort((a: any, b: any) => {
      const depth = (path: any) => {
        let result = 0;
        for (let current = path; current; current = current.parent) result++;
        return result;
      };
      return depth(b) - depth(a);
    });

  satisfiesPaths.forEach((path: any) => {
    const node = path.node;
    const index = typeSources.length;
    typeSources.push(j(node.typeAnnotation).toSource(printOptions));

    const placeholder = j.identifier(`${marker}${index}__`);
    const replacement = j.tsAsExpression(
      node.expression,
      j.tsTypeReference(placeholder)
    );
    if (node.comments) replacement.comments = node.comments;
    if (node.loc) replacement.loc = node.loc;
    if (node.extra) replacement.extra = node.extra;
    path.replace(replacement);
  });

  const markerPattern = marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return root
    .toSource(printOptions)
    .replace(new RegExp(` as ${markerPattern}(\\d+)__`, 'g'), (_, index) => {
      return ` satisfies ${typeSources[Number(index)]}`;
    });
};
