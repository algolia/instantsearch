import { getHighlightedPartsForAttribute } from 'instantsearch-core/internal';
import React from 'react';

import { Highlight as HighlightUiComponent } from '../ui/Highlights';

import type { PartialKeys } from '../types';
import type { HighlightProps as HighlightUiComponentProps } from '../ui/Highlights';
import type { BaseHit, Hit } from 'instantsearch-core';

export type HighlightProps<THit extends Hit<BaseHit>> = {
  hit: THit;
  attribute: keyof THit | string[];
} & PartialKeys<
  Omit<HighlightUiComponentProps, 'parts'>,
  'highlightedTagName' | 'nonHighlightedTagName' | 'separator'
>;

export function Highlight<THit extends Hit<BaseHit>>({
  hit,
  attribute,
  highlightedTagName,
  nonHighlightedTagName,
  separator,
  ...props
}: HighlightProps<THit>) {
  const parts = getHighlightedPartsForAttribute({
    hit,
    attribute: attribute as string,
    resultAttribute: '_highlightResult',
  });

  return (
    <HighlightUiComponent
      {...props}
      parts={parts}
      highlightedTagName={highlightedTagName}
      nonHighlightedTagName={nonHighlightedTagName}
      separator={separator}
    />
  );
}
