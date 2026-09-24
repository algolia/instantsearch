import {
  checkRendering,
  createDocumentationMessageGenerator,
  getRefinements,
  noop,
} from '../../lib/utils';

import type {
  Connector,
  IndexRenderState,
  InitOptions,
  RenderOptions,
  WidgetRenderState,
} from '../../types';
import type { SearchResults } from 'algoliasearch-helper';

const withUsage = createDocumentationMessageGenerator({
  name: 'no-results',
  connector: true,
});

/**
 * POC C/E: a dedicated "no results" connector.
 *
 * Owns the one piece of logic every app re-implements (`nbHits === 0`, but
 * not for the artificial results rendered before the first response). It
 * knows nothing about what to *do* about no results: that's composed in the
 * widget's fallback (chat trigger, clear refinements, …).
 */
// No options yet. `Record<string, never>` would turn every intersected widget
// param into `never`.
export type NoResultsConnectorParams = Record<never, never>;

export type NoResultsRenderState = {
  /**
   * Whether the last search returned no hits. `false` until the first
   * response arrives.
   */
  hasNoResults: boolean;
  /**
   * The query that produced the current results.
   */
  query: string;
  /**
   * Whether refinements (other than the query) are applied, so the UI can
   * offer "clear filters".
   */
  hasRefinements: boolean;
  /**
   * The results of the index, `null` before the first search.
   */
  results: SearchResults | null;
  widgetParams: NoResultsConnectorParams;
};

export type NoResultsWidgetDescription = {
  $$type: 'ais.noResults';
  renderState: NoResultsRenderState;
  indexRenderState: {
    noResults: WidgetRenderState<
      NoResultsRenderState,
      NoResultsConnectorParams
    >;
  };
};

export type NoResultsConnector = Connector<
  NoResultsWidgetDescription,
  NoResultsConnectorParams
>;

const connectNoResults: NoResultsConnector = function connectNoResults(
  renderFn,
  unmountFn = noop
) {
  checkRendering(renderFn, withUsage());

  return (widgetParams) => {
    return {
      $$type: 'ais.noResults',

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
        renderFn(
          {
            ...this.getWidgetRenderState(renderOptions),
            instantSearchInstance: renderOptions.instantSearchInstance,
          },
          false
        );
      },

      dispose() {
        unmountFn();
      },

      getWidgetRenderState(renderOptions) {
        const results =
          'results' in renderOptions ? renderOptions.results : null;
        const hasResponse = Boolean(results && !results.__isArtificial);

        return {
          hasNoResults: hasResponse && results!.nbHits === 0,
          query: results?.query ?? '',
          hasRefinements: hasResponse
            ? getRefinements(results!, renderOptions.state, false).length > 0
            : false,
          results: results ?? null,
          widgetParams: widgetParams ?? {},
        };
      },

      getRenderState(
        renderState: IndexRenderState,
        renderOptions: InitOptions | RenderOptions
      ) {
        return {
          ...renderState,
          noResults: this.getWidgetRenderState(renderOptions),
        };
      },
    };
  };
};

export default connectNoResults;
