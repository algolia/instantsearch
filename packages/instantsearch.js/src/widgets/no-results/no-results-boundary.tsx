/** @jsx h */

import { h, render } from 'preact';

import connectNoResults from '../../connectors/no-results/connectNoResults';
import { component } from '../../lib/suit';
import {
  createDocumentationMessageGenerator,
  getContainerNode,
} from '../../lib/utils';

import type {
  NoResultsConnectorParams,
  NoResultsRenderState,
} from '../../connectors/no-results/connectNoResults';
import type {
  DisposeOptions,
  IndexWidget,
  InitOptions,
  Widget,
} from '../../types';

const withUsage = createDocumentationMessageGenerator({
  name: 'no-results-boundary',
});
const suit = component('NoResults');

export type NoResultsBoundaryWidgetParams = NoResultsConnectorParams & {
  container: string | HTMLElement;
  /**
   * The results column: widgets hidden (never unmounted) when there are no
   * results. Same shape as `dynamicWidgets`' `widgets`.
   */
  widgets: Array<(container: HTMLElement) => Widget | IndexWidget>;
  /**
   * Renders the fallback into `container`. Defaults to the "Ask AI" CTA.
   */
  fallback?: (state: NoResultsRenderState, container: HTMLElement) => void;
};

function defaultFallback(
  { query, canAskChat, isChatBusy, askChat }: NoResultsRenderState,
  container: HTMLElement
) {
  render(
    <div>
      <p className={suit({ descendantName: 'text' })}>
        No results for “{query}”.
      </p>
      {canAskChat && (
        <button
          type="button"
          className={suit({ descendantName: 'askChatButton' })}
          disabled={isChatBusy}
          onClick={() => askChat()}
        >
          Ask AI about “{query}”
        </button>
      )}
    </div>,
    container
  );
}

// POC D2: a compound, `dynamicWidgets`-style. It owns its children's
// containers and toggles `hidden` on them, so the children keep their
// search parameters and UI state through a no-results state.
export default function noResultsBoundary(
  widgetParams: NoResultsBoundaryWidgetParams
) {
  const {
    container,
    widgets = [],
    fallback = defaultFallback,
    ...connectorParams
  } = widgetParams || {};

  if (!container) {
    throw new Error(withUsage('The `container` option is required.'));
  }

  const rootNode = getContainerNode(container);
  const fallbackNode = document.createElement('div');
  fallbackNode.className = suit({ descendantName: 'fallback' });
  fallbackNode.style.display = 'none';
  const contentNode = document.createElement('div');
  contentNode.className = suit({ descendantName: 'content' });
  // Layout-transparent, so children stay grid/flex items of the page layout.
  contentNode.style.display = 'contents';
  rootNode.appendChild(fallbackNode);
  rootNode.appendChild(contentNode);

  const children = widgets.map((createWidget) => {
    const node = document.createElement('div');
    node.className = suit({ descendantName: 'widget' });
    contentNode.appendChild(node);
    return createWidget(node);
  });

  const makeWidget = connectNoResults(
    (state) => {
      // Inline styles, not `hidden`: `[hidden]` is a UA rule that any author
      // `display` overrides (see the POC D tests).
      fallbackNode.style.display = state.hasNoResults ? '' : 'none';
      contentNode.style.display = state.hasNoResults ? 'none' : 'contents';
      if (state.hasNoResults) {
        fallback(state, fallbackNode);
      } else {
        render(null, fallbackNode);
      }
    },
    () => {
      render(null, fallbackNode);
      rootNode.removeChild(fallbackNode);
      rootNode.removeChild(contentNode);
    }
  );

  const widget = makeWidget(connectorParams);

  return {
    ...widget,
    $$widgetType: 'ais.noResultsBoundary' as const,
    init(initOptions: InitOptions) {
      // Children join the parent index before its first search.
      initOptions.parent.addWidgets(children);
      widget.init!.call(this, initOptions);
    },
    dispose(disposeOptions: DisposeOptions) {
      // `index.removeWidgets` reduces over a snapshot of `helper.state`, so a
      // nested removal's cleanup would be overwritten by the outer one (the
      // same bug exists in `dynamicWidgets`). Hand the cleaned state back.
      // Still wrong if widgets disposed earlier in the same batch changed the
      // state: the real fix belongs in `index` (see NO_RESULTS_CHAT.md).
      disposeOptions.parent.removeWidgets(children);
      widget.dispose!.call(this, disposeOptions);
      return disposeOptions.parent.getHelper()!.state;
    },
  };
}
