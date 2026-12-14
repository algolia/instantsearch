import { getHighlightedPartsForAttribute } from 'instantsearch-core/internal';
import React from 'react';

import { ReverseSnippet as ReverseSnippetUiComponent } from '../ui/Highlights';

import type { PartialKeys } from '../types';
import type { ReverseSnippetProps as ReverseSnippetUiComponentProps } from '../ui/Highlights';
import type { BaseHit, Hit } from 'instantsearch-core';

export type ReverseSnippetProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
} & PartialKeys<
  Omit<ReverseSnippetUiComponentProps, 'parts'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function ReverseSnippet<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  highlightedTagName,
  nonHighlightedTagName,
  separator,
  ...props
}: ReverseSnippetProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_snippetResult',
    reversed: true,
  });

  return (
    <ReverseSnippetUiComponent
      {...props}
      parts={parts}
      highlightedTagName={highlightedTagName}
      nonHighlightedTagName={nonHighlightedTagName}
      separator={separator}
    />
  );
}
