import algoliasearchHelper from 'algoliasearch-helper';

import { isUserTokenSet } from './isUserTokenSet';

import type {
  PlainSearchParameters,
  RecommendParameters,
} from 'algoliasearch-helper';

/**
 * Forwards the insights-related search parameters to every Recommend query.
 *
 * The insights middleware writes `userToken` and `clickAnalytics` on the main
 * helper's search state, which only feeds search queries: Recommend queries are
 * built from their own parameters and never read the search state. Without this,
 * recommendations can't be personalized, and their responses carry no `queryID`
 * for the connectors to attribute click and conversion events with.
 *
 * Parameters set on a widget win, so an explicit `queryParameters.userToken`
 * keeps overriding the middleware.
 *
 * The fallback query is a regular search, so it gets the same treatment — but
 * only merged into a `fallbackParameters` the widget already set. See below.
 */
export function addInsightsToRecommendParameters(
  recommendParameters: RecommendParameters,
  { userToken, clickAnalytics }: PlainSearchParameters
): RecommendParameters {
  if (userToken === undefined && clickAnalytics === undefined) {
    return recommendParameters;
  }

  const insightsParameters = {
    ...(clickAnalytics === undefined ? {} : { clickAnalytics }),
    ...(userToken === undefined ? {} : { userToken }),
  };

  return new algoliasearchHelper.RecommendParameters({
    params: recommendParameters.params.map((params) => {
      // v4 `TrendingFacetsQuery` doesn't include `queryParameters` or
      // `fallbackParameters`, but the v5 API and the helper support them, like
      // `connectTrendingFacets` does.
      const { model, queryParameters, fallbackParameters } = params as {
        model?: string;
        queryParameters?: PlainSearchParameters;
        fallbackParameters?: PlainSearchParameters;
      };

      // recommended-for-you is held back without a token, so a widget token
      // left unset (`userToken: user?.id` for a signed-out user) doesn't hide
      // the middleware's. Other models run fine without one, so they keep
      // the widget's value as is.
      const keepsInsightsUserToken =
        model === 'recommended-for-you' &&
        insightsParameters.userToken !== undefined &&
        !isUserTokenSet(queryParameters?.userToken);

      return {
        ...params,
        queryParameters: {
          ...insightsParameters,
          ...queryParameters,
          ...(keepsInsightsUserToken && {
            userToken: insightsParameters.userToken,
          }),
        },
        // Merged into a fallback the widget configured, never introduced: a
        // widget without `fallbackParameters` sends none today, and adding the
        // parameter would change the request for every one of them.
        ...(fallbackParameters && {
          fallbackParameters: {
            ...insightsParameters,
            ...fallbackParameters,
          },
        }),
      } as RecommendParameters['params'][number];
    }),
  });
}
