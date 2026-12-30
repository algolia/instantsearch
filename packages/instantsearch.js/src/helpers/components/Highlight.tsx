/** @jsx h */
import {
  getHighlightedPartsForAttribute,
  warning,
} from 'instantsearch-core/internal';
import { h } from 'preact';

import { Highlight as HighlightUiComponent } from '../../components/Highlights';

import type { HighlightProps as HighlightUiComponentProps } from '../../components/Highlights';
import type { BaseHit, Hit, PartialKeys } from 'instantsearch-core';

export type HighlightProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
  cssClasses?: HighlightUiComponentProps['classNames'];
} & PartialKeys<
  Omit<HighlightUiComponentProps, 'parts' | 'classNames'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function Highlight<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  cssClasses,
  ...props
}: HighlightProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_highlightResult',
  });

  warning(
    Boolean(parts.length),
    `Could not enable highlight for "${attribute.toString()}", will display an empty string.
Please check whether this attribute exists and is either searchable or specified in \`attributesToHighlight\`.

See: https://alg.li/highlighting
`
  );

  return (
    <HighlightUiComponent {...props} parts={parts} classNames={cssClasses} />
  );
}
