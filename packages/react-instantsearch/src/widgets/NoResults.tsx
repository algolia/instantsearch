import React from 'react';
import { useNoResults } from 'react-instantsearch-core';

import type { UseNoResultsProps } from 'react-instantsearch-core';

export type NoResultsProps = UseNoResultsProps & {
  /**
   * Replaces the default empty state. Receives the connector's render state.
   */
  children?: (state: ReturnType<typeof useNoResults>) => React.ReactNode;
};

// POC C/E: minimal markup. A real widget would get its layout from
// `instantsearch-ui-components` so JS/Vue share it.
export function NoResults({ children, ...props }: NoResultsProps) {
  const state = useNoResults(props, { $$widgetType: 'ais.noResults' });

  if (!state.hasNoResults) {
    return null;
  }

  if (children) {
    return <>{children(state)}</>;
  }

  return <DefaultText {...state} />;
}

function DefaultText({ query }: ReturnType<typeof useNoResults>) {
  return <p className="ais-NoResults-text">No results for “{query}”.</p>;
}

export type NoResultsBoundaryProps = UseNoResultsProps & {
  /**
   * The results column. Hidden, never unmounted, when there are no results:
   * unmounting would dispose the widgets and drop their search state.
   */
  children: React.ReactNode;
  /**
   * POC E: what to offer instead — any widgets (`<ChatTrigger>`,
   * `<ClearRefinements>`, …) or markup. Defaults to a "No results" text.
   */
  fallback?: React.ReactNode;
  /**
   * POC E: when to mount `fallback`.
   * - `'always'`: mounted and hidden while there are results.
   * - `'onNoResults'`: mounted on no results only.
   * @default 'always'
   */
  mountFallback?: 'always' | 'onNoResults';
};

// POC D3/E: boundary with two slots. Wrappers are `display: contents` so they
// don't break grid/flex layouts, and hide with an inline style rather than
// `hidden`, which any author `display` rule overrides.
export function NoResultsBoundary({
  children,
  fallback,
  mountFallback = 'always',
  ...props
}: NoResultsBoundaryProps) {
  const state = useNoResults(props, {
    $$widgetType: 'ais.noResultsBoundary',
  });
  const { hasNoResults } = state;
  const fallbackContent = fallback ?? <DefaultText {...state} />;

  return (
    <>
      {(mountFallback === 'always' || hasNoResults) && (
        <div
          className="ais-NoResults-fallback"
          style={{ display: hasNoResults ? 'contents' : 'none' }}
        >
          {fallbackContent}
        </div>
      )}
      <div
        className="ais-NoResults-content"
        style={{ display: hasNoResults ? 'none' : 'contents' }}
      >
        {children}
      </div>
    </>
  );
}
