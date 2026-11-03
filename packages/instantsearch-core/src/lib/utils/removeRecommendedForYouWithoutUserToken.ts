import algoliasearchHelper from 'algoliasearch-helper';

import { isUserTokenSet } from './isUserTokenSet';

import type {
  PlainSearchParameters,
  RecommendParameters,
} from 'algoliasearch-helper';

/**
 * Holds back the recommended-for-you queries that have no user token.
 *
 * The Recommend API rejects such a query, and the error fails every other
 * Recommend query sent in the same request. The widget renders its empty state
 * until a token is set.
 *
 * Returns the same instance when nothing is held back, so callers can tell.
 */
export function removeRecommendedForYouWithoutUserToken(
  recommendParameters: RecommendParameters
): RecommendParameters {
  const params = recommendParameters.params.filter((param) => {
    const { model, queryParameters } = param as {
      model?: string;
      queryParameters?: PlainSearchParameters;
    };

    return (
      model !== 'recommended-for-you' ||
      isUserTokenSet(queryParameters?.userToken)
    );
  });

  if (params.length === recommendParameters.params.length) {
    return recommendParameters;
  }

  return new algoliasearchHelper.RecommendParameters({ params });
}
