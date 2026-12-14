import {
  useInstantSearchContext,
  useRSCContext,
} from 'react-instantsearch-core';

export function TriggerSearch() {
  const instantsearch = useInstantSearchContext();
  const { waitForResultsRef, resolveWaitForResultsRef } = useRSCContext();

  if (waitForResultsRef?.current?.status === 'pending') {
    if (instantsearch._hasSearchWidget) {
      if (instantsearch.compositionID) {
        instantsearch.mainHelper?.searchWithComposition();
      } else {
        instantsearch.mainHelper?.searchOnlyWithDerivedHelpers();
      }
    }
    instantsearch._hasRecommendWidget && instantsearch.mainHelper?.recommend();

    // No Recommend request is sent when every Recommend query is held back or
    // cached, so no result would come to resolve the wait.
    const waitsForRecommend =
      instantsearch._hasRecommendWidget &&
      instantsearch.mainHelper!._currentNbRecommendQueries > 0;

    if (!instantsearch._hasSearchWidget && !waitsForRecommend) {
      resolveWaitForResultsRef?.current?.();
    }
  }

  return null;
}
