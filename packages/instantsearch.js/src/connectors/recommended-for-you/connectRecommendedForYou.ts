import {
  createDocumentationMessageGenerator,
  checkRendering,
  noop,
  escapeHits,
  createSendEventForHits,
  addAbsolutePosition,
  addQueryID,
  warning,
} from '../../lib/utils';

import type { SendEventForHits } from '../../lib/utils';
import type {
  Connector,
  TransformItems,
  BaseHit,
  Renderer,
  Unmounter,
  UnknownWidgetParams,
  RecommendResponse,
  Hit,
  AlgoliaHit,
  RecommendedForYouQuery,
} from '../../types';

const withUsage = createDocumentationMessageGenerator({
  name: 'recommended-for-you',
  connector: true,
});

// The Recommend API rejects any other key, and the error fails every Recommend
// query sent in the same request.
const SUPPORTED_QUERY_PARAMETERS = [
  'userToken',
  'analytics',
  'clickAnalytics',
  'analyticsTags',
  'filters',
  'facetFilters',
  'numericFilters',
  'tagFilters',
  'attributesToRetrieve',
  'enableRules',
  'ruleContexts',
  'getRankingInfo',
];

export type RecommendedForYouRenderState<
  THit extends NonNullable<object> = BaseHit,
> = {
  /**
   * The matched recommendations from the Algolia API.
   */
  items: Array<Hit<THit>>;

  /**
   * Sends an event to the Insights middleware.
   */
  sendEvent: SendEventForHits;
};

export type RecommendedForYouConnectorParams<
  THit extends NonNullable<object> = BaseHit,
> = {
  /**
   * The number of recommendations to retrieve.
   */
  limit?: number;
  /**
   * The threshold for the recommendations confidence score (between 0 and 100).
   */
  threshold?: number;
  /**
   * List of search parameters to send.
   *
   * The `userToken` defaults to the one from the Insights middleware. Without a
   * user token, no request is sent and the widget renders its empty state.
   */
  queryParameters?: RecommendedForYouQuery['queryParameters'];
  /**
   * Whether to escape HTML tags from items string values.
   *
   * @default true
   */
  escapeHTML?: boolean;
  /**
   * Function to transform the items passed to the templates.
   */
  transformItems?: TransformItems<
    Hit<THit>,
    { results: RecommendResponse<AlgoliaHit<THit>> }
  >;
};

export type RecommendedForYouWidgetDescription<
  THit extends NonNullable<object> = BaseHit,
> = {
  $$type: 'ais.recommendedForYou';
  renderState: RecommendedForYouRenderState<THit>;
};

export type RecommendedForYouConnector<
  THit extends NonNullable<object> = BaseHit,
> = Connector<
  RecommendedForYouWidgetDescription<THit>,
  RecommendedForYouConnectorParams<THit>
>;

export default (function connectRecommendedForYou<
  TWidgetParams extends UnknownWidgetParams,
>(
  renderFn: Renderer<
    RecommendedForYouRenderState,
    TWidgetParams & RecommendedForYouConnectorParams
  >,
  unmountFn: Unmounter = noop
) {
  checkRendering(renderFn, withUsage());

  return <THit extends NonNullable<object> = BaseHit>(
    widgetParams: TWidgetParams & RecommendedForYouConnectorParams<THit>
  ) => {
    const {
      limit,
      threshold,
      queryParameters,
      // @MAJOR: this can default to false
      escapeHTML = true,
      transformItems = ((items) => items) as NonNullable<
        RecommendedForYouConnectorParams<THit>['transformItems']
      >,
    } = widgetParams || {};

    if (__DEV__ && queryParameters) {
      const unsupportedKeys = Object.keys(queryParameters).filter(
        (key) => SUPPORTED_QUERY_PARAMETERS.indexOf(key) === -1
      );

      warning(
        unsupportedKeys.length === 0,
        withUsage(
          `The Recommend API doesn't support these \`queryParameters\` for recommended-for-you, and rejects the request: ${unsupportedKeys
            .map((key) => `\`${key}\``)
            .join(', ')}.`
        )
      );
    }

    let sendEvent: SendEventForHits;

    return {
      dependsOn: 'recommend',
      $$type: 'ais.recommendedForYou',

      init(initOptions) {
        renderFn(
          {
            ...this.getWidgetRenderState(initOptions),
            instantSearchInstance: initOptions.instantSearchInstance,
          },
          true
        );
      },

      render(renderOptions) {
        const renderState = this.getWidgetRenderState(renderOptions);

        renderFn(
          {
            ...renderState,
            instantSearchInstance: renderOptions.instantSearchInstance,
          },
          false
        );
      },

      getRenderState(renderState) {
        return renderState;
      },

      // An index without Recommend results only renders the widgets that define
      // this. A query held back for lack of a user token never gets results, so
      // the widget renders once the instance stops loading, to show its empty
      // state. The status follows search requests only: with search widgets on
      // the page, it can be idle while a Recommend request is still in flight,
      // as for the other Recommend widgets.
      shouldRender({ instantSearchInstance }) {
        return (
          instantSearchInstance.status !== 'loading' &&
          instantSearchInstance.status !== 'stalled'
        );
      },

      getWidgetRenderState({ results, helper, instantSearchInstance }) {
        if (!sendEvent) {
          sendEvent = createSendEventForHits({
            instantSearchInstance,
            helper,
            widgetType: this.$$type,
          });
        }
        if (results === null || results === undefined) {
          return { items: [], widgetParams, sendEvent };
        }

        // Highlight tags can't be requested for this model, so only the hits are
        // escaped.
        if (escapeHTML && results.hits.length > 0) {
          results.hits = escapeHits(results.hits);
        }

        const itemsWithAbsolutePosition = addAbsolutePosition(
          results.hits,
          0,
          1
        );

        const itemsWithAbsolutePositionAndQueryID = addQueryID(
          itemsWithAbsolutePosition,
          results.queryID
        );

        const transformedItems = transformItems(
          itemsWithAbsolutePositionAndQueryID as unknown as Hit<THit>[],
          {
            results: results as RecommendResponse<AlgoliaHit<THit>>,
          }
        );

        return {
          items: transformedItems,
          widgetParams,
          sendEvent,
        };
      },

      dispose({ recommendState }) {
        unmountFn();
        return recommendState.removeParams(this.$$id!);
      },

      getWidgetParameters(state) {
        return state.removeParams(this.$$id!).addRecommendedForYou({
          maxRecommendations: limit,
          threshold,
          queryParameters,
          $$id: this.$$id!,
        });
      },
    };
  };
} satisfies RecommendedForYouConnector);
