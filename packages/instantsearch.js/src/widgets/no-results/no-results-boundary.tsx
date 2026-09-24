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
  RenderOptions,
  Widget,
} from '../../types';

const withUsage = createDocumentationMessageGenerator({
  name: 'no-results-boundary',
});
const suit = component('NoResults');

type WidgetCallback = (container: HTMLElement) => Widget | IndexWidget;

export type NoResultsBoundaryWidgetParams = NoResultsConnectorParams & {
  container: string | HTMLElement;
  /**
   * The results column: widgets hidden (never unmounted) when there are no
   * results. Same shape as `dynamicWidgets`' `widgets`.
   */
  widgets: WidgetCallback[];
  /**
   * POC E: what to offer instead — any widgets (chat trigger, clear
   * refinements, current refinements, trending items, …). The boundary knows
   * nothing about them.
   */
  fallbackWidgets?: WidgetCallback[];
  /**
   * POC E: when to mount `fallbackWidgets`.
   * - `'always'`: mounted with the boundary and hidden while there are
   *   results. No extra searches on toggle, but they are always active.
   * - `'onNoResults'`: mounted on no results, removed when results return.
   * @default 'always'
   */
  mountFallback?: 'always' | 'onNoResults';
  /**
   * Renders the text above the fallback widgets.
   */
  fallback?: (state: NoResultsRenderState, container: HTMLElement) => void;
};

function defaultFallback(
  { query }: NoResultsRenderState,
  container: HTMLElement
) {
  render(
    <p className={suit({ descendantName: 'text' })}>
      No results for “{query}”.
    </p>,
    container
  );
}

function createWidgets(callbacks: WidgetCallback[], parentNode: HTMLElement) {
  return callbacks.map((createWidget) => {
    const node = document.createElement('div');
    node.className = suit({ descendantName: 'widget' });
    parentNode.appendChild(node);
    return createWidget(node);
  });
}

// POC D2/E: a compound, `dynamicWidgets`-style, with two slots. It owns its
// children's containers and toggles their display, so the results column
// keeps its search parameters and UI state through a no-results state.
export default function noResultsBoundary(
  widgetParams: NoResultsBoundaryWidgetParams
) {
  const {
    container,
    widgets = [],
    fallbackWidgets = [],
    mountFallback = 'always',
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
  const fallbackTextNode = document.createElement('div');
  fallbackNode.appendChild(fallbackTextNode);
  const contentNode = document.createElement('div');
  contentNode.className = suit({ descendantName: 'content' });
  // Layout-transparent, so children stay grid/flex items of the page layout.
  contentNode.style.display = 'contents';
  rootNode.appendChild(fallbackNode);
  rootNode.appendChild(contentNode);

  const children = createWidgets(widgets, contentNode);
  const fallbackChildren = createWidgets(fallbackWidgets, fallbackNode);
  let fallbackMounted = false;
  let parent: IndexWidget | null = null;

  const makeWidget = connectNoResults(
    (state) => {
      // Inline styles, not `hidden`: `[hidden]` is a UA rule that any author
      // `display` overrides (see the POC D tests).
      fallbackNode.style.display = state.hasNoResults ? '' : 'none';
      contentNode.style.display = state.hasNoResults ? 'none' : 'contents';
      if (state.hasNoResults) {
        fallback(state, fallbackTextNode);
      } else {
        render(null, fallbackTextNode);
      }

      if (mountFallback === 'onNoResults' && parent) {
        if (state.hasNoResults && !fallbackMounted) {
          fallbackMounted = true;
          parent.addWidgets(fallbackChildren);
        } else if (!state.hasNoResults && fallbackMounted) {
          fallbackMounted = false;
          const toRemove = parent;
          // Same deferral as `dynamicWidgets`: removing during a render
          // would dispose widgets that are still rendering.
          setTimeout(() => toRemove.removeWidgets(fallbackChildren), 0);
        }
      }
    },
    () => {
      render(null, fallbackTextNode);
      rootNode.removeChild(fallbackNode);
      rootNode.removeChild(contentNode);
    }
  );

  const widget = makeWidget(connectorParams as NoResultsConnectorParams);

  return {
    ...widget,
    $$widgetType: 'ais.noResultsBoundary' as const,
    init(initOptions: InitOptions) {
      parent = initOptions.parent;
      // Children join the parent index before its first search.
      if (mountFallback === 'always') {
        fallbackMounted = true;
        initOptions.parent.addWidgets([...children, ...fallbackChildren]);
      } else {
        initOptions.parent.addWidgets(children);
      }
      widget.init!.call(this, initOptions);
    },
    render(renderOptions: RenderOptions) {
      parent = renderOptions.parent;
      widget.render!.call(this, renderOptions);
    },
    dispose(disposeOptions: DisposeOptions) {
      // `index.removeWidgets` reduces over a snapshot of `helper.state`, so a
      // nested removal's cleanup would be overwritten by the outer one (the
      // same bug exists in `dynamicWidgets`). Hand the cleaned state back.
      // Still wrong if widgets disposed earlier in the same batch changed the
      // state: the real fix belongs in `index` (see NO_RESULTS_CHAT.md).
      disposeOptions.parent.removeWidgets(
        fallbackMounted ? [...children, ...fallbackChildren] : children
      );
      widget.dispose!.call(this, disposeOptions);
      return disposeOptions.parent.getHelper()!.state;
    },
  };
}
