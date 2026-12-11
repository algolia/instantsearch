/** @jsx h */
import {
  getHighlightedPartsForAttribute,
  warning,
} from 'instantsearch-core/internal';
import { h } from 'preact';

import { Snippet as SnippetUiComponent } from '../../components/Highlights';

import type { SnippetProps as SnippetUiComponentProps } from '../../components/Highlights';
import type { BaseHit, Hit, PartialKeys } from 'instantsearch-core';

export type SnippetProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
  cssClasses?: SnippetUiComponentProps['classNames'];
} & PartialKeys<
  Omit<SnippetUiComponentProps, 'parts' | 'classNames'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function Snippet<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  cssClasses,
  ...props
}: SnippetProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_snippetResult',
  });

  warning(
    Boolean(parts.length),
    `Could not enable snippet for "${attribute.toString()}", will display an empty string.
Please check whether this attribute exists and is specified in \`attributesToSnippet\`.

See: https://alg.li/highlighting
`
  );

  return (
    <SnippetUiComponent {...props} parts={parts} classNames={cssClasses} />
  );
}
