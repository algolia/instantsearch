/** @jsx h */
import {
  getHighlightedPartsForAttribute,
  warning,
} from 'instantsearch-core/internal';
import { h } from 'preact';

import { ReverseHighlight as ReverseHighlightUiComponent } from '../../components/Highlights';

import type { ReverseHighlightProps as ReverseHighlightUiComponentProps } from '../../components/Highlights';
import type { BaseHit, Hit, PartialKeys } from 'instantsearch-core';

export type ReverseHighlightProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
  cssClasses?: ReverseHighlightUiComponentProps['classNames'];
} & PartialKeys<
  Omit<ReverseHighlightUiComponentProps, 'parts' | 'classNames'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function ReverseHighlight<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  cssClasses,
  ...props
}: ReverseHighlightProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_highlightResult',
    reversed: true,
  });

  warning(
    Boolean(parts.length),
    `Could not enable highlight for "${attribute.toString()}", will display an empty string.
Please check whether this attribute exists and is either searchable or specified in \`attributesToHighlight\`.

See: https://alg.li/highlighting
`
  );

  return (
    <ReverseHighlightUiComponent
      {...props}
      parts={parts}
      classNames={cssClasses}
    />
  );
}
