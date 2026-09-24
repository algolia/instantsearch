import { isChatBusy, openChat } from '../../lib/chat/openChat';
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
import type { ChatRenderState } from '../chat/connectChat';
import type { ChatTriggerOpenChatOptions } from '../chat/connectChatTrigger';
import type { SearchResults } from 'algoliasearch-helper';

const withUsage = createDocumentationMessageGenerator({
  name: 'no-results',
  connector: true,
});

/**
 * POC C: a dedicated "no results" connector.
 *
 * Owns the one piece of logic every app re-implements (`nbHits === 0`, but
 * not for the artificial results rendered before the first response), and —
 * when a sibling `chat` widget is mounted — the hand-off into it with the
 * query that returned nothing.
 */
export type NoResultsConnectorParams = {
  /**
   * Referer sent with `askChat`, for attribution.
   * @default 'no-results'
   */
  referer?: string;
};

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
   * offer "clear filters" instead of (or next to) asking the chat.
   */
  hasRefinements: boolean;
  /**
   * The results of the index, `null` before the first search.
   */
  results: SearchResults | null;
  /**
   * Whether a sibling chat widget is mounted and ready to receive a message.
   */
  canAskChat: boolean;
  /**
   * Whether the chat is busy submitting or streaming.
   */
  isChatBusy: boolean;
  /**
   * Opens the sibling chat and sends the query that returned nothing. Pass
   * `message` (a string or a function of the search state) to override.
   * Returns `true` when a message was submitted.
   */
  askChat: (options?: ChatTriggerOpenChatOptions) => boolean;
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

function getChatRenderState(
  options: InitOptions | RenderOptions
): ChatRenderState | undefined {
  const indexId = options.parent?.getIndexId();
  if (!indexId) return undefined;
  return options.instantSearchInstance.renderState[indexId]?.chat;
}

const connectNoResults: NoResultsConnector = function connectNoResults(
  renderFn,
  unmountFn = noop
) {
  checkRendering(renderFn, withUsage());

  return (widgetParams) => {
    const { referer = 'no-results' } = widgetParams || {};
    let lastOptions: InitOptions | RenderOptions | null = null;

    function askChat({ message, ...options }: ChatTriggerOpenChatOptions = {}) {
      if (!lastOptions) return false;
      const { parent, instantSearchInstance } = lastOptions;
      const results = parent.getResults();
      const searchState = {
        // The query that returned nothing, not what's being typed since.
        query: results?.query ?? parent.getHelper()?.state.query ?? '',
        results,
        uiState: instantSearchInstance.getUiState()[parent.getIndexId()] ?? {},
      };

      return openChat(getChatRenderState(lastOptions), {
        referer,
        ...options,
        message:
          typeof message === 'function'
            ? message(searchState)
            : (message ?? searchState.query),
      });
    }

    return {
      $$type: 'ais.noResults',

      init(initOptions) {
        lastOptions = initOptions;
        renderFn(
          {
            ...this.getWidgetRenderState(initOptions),
            instantSearchInstance: initOptions.instantSearchInstance,
          },
          true
        );
      },

      render(renderOptions) {
        lastOptions = renderOptions;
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
        const chatState = getChatRenderState(renderOptions);
        const hasResponse = Boolean(results && !results.__isArtificial);

        return {
          hasNoResults: hasResponse && results!.nbHits === 0,
          query: results?.query ?? '',
          hasRefinements: hasResponse
            ? getRefinements(results!, renderOptions.state, false).length > 0
            : false,
          results: results ?? null,
          canAskChat: Boolean(chatState?.sendMessage),
          isChatBusy: chatState ? isChatBusy(chatState) : false,
          askChat,
          widgetParams,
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
