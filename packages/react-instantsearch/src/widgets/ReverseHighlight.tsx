import { getHighlightedPartsForAttribute } from 'instantsearch-core/internal';
import React from 'react';

import { ReverseHighlight as ReverseHighlightUiComponent } from '../ui/Highlights';

import type { PartialKeys } from '../types';
import type { ReverseHighlightProps as ReverseHighlightUiComponentProps } from '../ui/Highlights';
import type { BaseHit, Hit } from 'instantsearch-core';

export type ReverseHighlightProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
} & PartialKeys<
  Omit<ReverseHighlightUiComponentProps, 'parts'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function ReverseHighlight<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  highlightedTagName,
  nonHighlightedTagName,
  separator,
  ...props
}: ReverseHighlightProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_highlightResult',
    reversed: true,
  });

  return (
    <ReverseHighlightUiComponent
      {...props}
      parts={parts}
      highlightedTagName={highlightedTagName}
      nonHighlightedTagName={nonHighlightedTagName}
      separator={separator}
    />
  );
}
