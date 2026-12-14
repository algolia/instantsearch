import type { JSCodeshift } from 'jscodeshift';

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
