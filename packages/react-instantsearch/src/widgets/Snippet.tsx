import { getHighlightedPartsForAttribute } from 'instantsearch-core/internal';
import React from 'react';

import { Snippet as SnippetUiComponent } from '../ui/Highlights';

import type { PartialKeys } from '../types';
import type { SnippetProps as SnippetUiComponentProps } from '../ui/Highlights';
import type { BaseHit, Hit } from 'instantsearch-core';

export type SnippetProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
} & PartialKeys<
  Omit<SnippetUiComponentProps, 'parts'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function Snippet<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  highlightedTagName,
  nonHighlightedTagName,
  separator,
  ...props
}: SnippetProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_snippetResult',
  });

  return (
    <SnippetUiComponent
      {...props}
      parts={parts}
      highlightedTagName={highlightedTagName}
      nonHighlightedTagName={nonHighlightedTagName}
      separator={separator}
    />
  );
}
