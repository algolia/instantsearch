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
  const { hasNoResults, query, canAskChat, isChatBusy, askChat } = state;

  if (!hasNoResults) {
    return null;
  }

  if (children) {
    return <>{children(state)}</>;
  }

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
