import React from 'react';
import { useNoResults } from 'react-instantsearch-core';

import type { UseNoResultsProps } from 'react-instantsearch-core';

export type NoResultsProps = UseNoResultsProps & {
  /**
   * Replaces the default empty state. Receives the connector's render state.
   */
  children?: (state: ReturnType<typeof useNoResults>) => React.ReactNode;
};

// POC C: minimal markup. A real widget would get its layout from
// `instantsearch-ui-components` so JS/Vue share it.
export function NoResults({ children, ...props }: NoResultsProps) {
  const state = useNoResults(props, { $$widgetType: 'ais.noResults' });
  if (!state.hasNoResults) {
    return null;
  }

  if (children) {
    return <>{children(state)}</>;
  }

  return <DefaultFallback {...state} />;
}

function DefaultFallback({
  query,
  canAskChat,
  isChatBusy,
  askChat,
}: ReturnType<typeof useNoResults>) {
  return (
    <div className="ais-NoResults">
      <p className="ais-NoResults-text">No results for “{query}”.</p>
      {canAskChat && (
        <button
          type="button"
          className="ais-NoResults-askChatButton"
          disabled={isChatBusy}
          onClick={() => askChat()}
        >
          Ask AI about “{query}”
        </button>
      )}
    </div>
  );
}

export type NoResultsBoundaryProps = UseNoResultsProps & {
  /**
   * The results column. Hidden, never unmounted, when there are no results:
   * unmounting would dispose the widgets and drop their search state.
   */
  children: React.ReactNode;
  /**
   * Rendered instead of `children` on no results. Defaults to `<NoResults />`.
   */
  fallback?: React.ReactNode;
};

// POC D3: boundary. The wrapper is `display: contents` so it doesn't break
// grid/flex layouts, and hides with an inline style rather than `hidden`,
// which any author `display` rule overrides.
export function NoResultsBoundary({
  children,
  fallback,
  ...props
}: NoResultsBoundaryProps) {
  const state = useNoResults(props, {
    $$widgetType: 'ais.noResultsBoundary',
  });
  const { hasNoResults } = state;

  return (
    <>
      {hasNoResults && (fallback ?? <DefaultFallback {...state} />)}
      <div
        className="ais-NoResults-content"
        style={{ display: hasNoResults ? 'none' : 'contents' }}
      >
        {children}
      </div>
    </>
  );
}
