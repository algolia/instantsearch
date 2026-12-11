import { createHighlightComponent } from 'instantsearch-ui-components';
import { createElement, Fragment } from 'react';

import type {
  HighlightClassNames as SharedHighlightClassNames,
  HighlightProps as SharedHighlightProps,
  Pragma,
} from 'instantsearch-ui-components';

export type HighlightClassNames = SharedHighlightClassNames;
export type SnippetClassNames = SharedHighlightClassNames;
export type ReverseHighlightClassNames = SharedHighlightClassNames;
export type ReverseSnippetClassNames = SharedHighlightClassNames;

export type HighlightProps = SharedHighlightProps;
export type SnippetProps = SharedHighlightProps;
export type ReverseHighlightProps = SharedHighlightProps;
export type ReverseSnippetProps = SharedHighlightProps;

const renderer = { createElement: createElement as Pragma, Fragment };

export const Highlight = createHighlightComponent(renderer, 'Highlight');
export const Snippet = createHighlightComponent(renderer, 'Snippet');
export const ReverseHighlight = createHighlightComponent(
  renderer,
  'ReverseHighlight'
);
export const ReverseSnippet = createHighlightComponent(
  renderer,
  'ReverseSnippet'
);
