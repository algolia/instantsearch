/** @jsx h */
import {
  getHighlightedPartsForAttribute,
  warning,
} from 'instantsearch-core/internal';
import { h } from 'preact';

import { ReverseSnippet as ReverseSnippetUiComponent } from '../../components/Highlights';

import type { ReverseSnippetProps as ReverseSnippetUiComponentProps } from '../../components/Highlights';
import type { BaseHit, Hit, PartialKeys } from 'instantsearch-core';

export type ReverseSnippetProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
  cssClasses?: ReverseSnippetUiComponentProps['classNames'];
} & PartialKeys<
  Omit<ReverseSnippetUiComponentProps, 'parts' | 'classNames'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function ReverseSnippet<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  cssClasses,
  ...props
}: ReverseSnippetProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_snippetResult',
    reversed: true,
  });

  warning(
    Boolean(parts.length),
    `Could not enable snippet for "${attribute.toString()}", will display an empty string.
Please check whether this attribute exists and is specified in \`attributesToSnippet\`.

See: https://alg.li/highlighting
`
  );

  return (
    <ReverseSnippetUiComponent
      {...props}
      parts={parts}
      classNames={cssClasses}
    />
  );
}
