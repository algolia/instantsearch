import { useMemo, useRef, useState } from 'react';

import { dequal } from '../lib/dequal';
import { getIndexSearchResults } from '../lib/getIndexSearchResults';
import { useIndexContext } from '../lib/useIndexContext';
import { useInstantSearchContext } from '../lib/useInstantSearchContext';
import { useInstantSearchServerContext } from '../lib/useInstantSearchServerContext';
import { useInstantSearchSSRContext } from '../lib/useInstantSearchSSRContext';
import { useStableValue } from '../lib/useStableValue';
import { useWidget } from '../lib/useWidget';

import type { SearchResults } from 'algoliasearch-helper';
import type {
  Connector,
  UiState,
  Widget,
  WidgetDescription,
} from 'instantsearch.js';

export type AdditionalWidgetProperties = Partial<Widget<WidgetDescription>> & {
  skipSuspense?: boolean;
  opensChat?: boolean;
};

export function useConnector<
  TProps extends Record<string, unknown>,
  TDescription extends WidgetDescription,
>(
  connector: Connector<TDescription, TProps>,
  props: TProps = {} as TProps,
  {
    skipSuspense = false,
    ...additionalWidgetProperties
  }: AdditionalWidgetProperties = {}
): TDescription['renderState'] {
  const serverContext = useInstantSearchServerContext();
  const ssrContext = useInstantSearchSSRContext();
  const search = useInstantSearchContext();
  const parentIndex = useIndexContext();
  const stableProps = useStableValue(props);
  const stableAdditionalWidgetProperties = useStableValue(
    additionalWidgetProperties
  );
  const shouldSetStateRef = useRef(true);
  const previousRenderStateRef = useRef<TDescription['renderState'] | null>(
    null
  );
  const previousStatusRef = useRef(search.status);
  // Strict Mode calls the `useState` initializer twice, so the widget keeps
  // the server Recommend results slot it took the first time.
  const recommendIdxRef = useRef<number | null>(null);

  const widget = useMemo(() => {
    // The comparison below ignores functions, so a replaced widget would
    // otherwise keep exposing the disposed widget's callbacks.
    previousRenderStateRef.current = null;
    const createWidget = connector(
      (connectorState, isFirstRender) => {
        // We skip the `init` widget render because:
        // - We rely on `getWidgetRenderState` to compute the initial state before
        //   the InstantSearch.js lifecycle starts.
        // - It prevents UI flashes when updating the widget props.
        if (isFirstRender) {
          shouldSetStateRef.current = true;
          return;
        }

        // There are situations where InstantSearch.js may render widgets slightly
        // after they're removed by React, and thus try to update the React state
        // on unmounted components. React 16 and 17 consider them as memory leaks
        // and display a warning.
        // This happens in <DynamicWidgets> when `attributesToRender` contains a
        // value without an attribute previously mounted. React will unmount the
        // component controlled by that attribute, but InstantSearch.js will stay
        // unaware of this change until the render pass finishes, and therefore
        // notifies of a state change.
        // This ref lets us track this situation and ignore these state updates.
        if (shouldSetStateRef.current) {
          const { instantSearchInstance, widgetParams, ...renderState } =
            connectorState;

          // We only update the state when a widget render state param changes,
          // except for functions. We ignore function reference changes to avoid
          // infinite loops. It's safe to omit them because they get updated
          // every time another render param changes.
          if (
            !dequal(
              renderState,
              previousRenderStateRef.current,
              (a, b) =>
                a?.constructor === Function && b?.constructor === Function
            ) ||
            instantSearchInstance.status !== previousStatusRef.current
          ) {
            // eslint-disable-next-line @typescript-eslint/no-use-before-define
            setState(renderState);
            previousRenderStateRef.current = renderState;
            previousStatusRef.current = instantSearchInstance.status;
          }
        }
      },
      () => {
        // We'll ignore the next state update until we know for sure that
        // InstantSearch.js re-inits the component.
        shouldSetStateRef.current = false;
      }
    );

    return {
      ...createWidget(stableProps),
      ...stableAdditionalWidgetProperties,
    };
  }, [connector, stableProps, stableAdditionalWidgetProperties]);

  const getInitialRenderState = (
    isReplacing = false
  ): TDescription['renderState'] => {
    if (widget.getWidgetRenderState) {
      // The helper exists because we've started InstantSearch.
      const helper = parentIndex.getHelper()!;
      const uiState = parentIndex.getWidgetUiState<UiState>({})[
        parentIndex.getIndexId()
      ];
      if (!isReplacing) {
        helper.state =
          widget.getWidgetSearchParameters?.(helper.state, { uiState }) ||
          helper.state;
      }
      const { results, scopedResults, recommendResults } =
        getIndexSearchResults(parentIndex);
      if (
        widget.dependsOn === 'recommend' &&
        recommendResults &&
        ssrContext &&
        recommendIdxRef.current === null
      ) {
        recommendIdxRef.current = ssrContext.recommendIdx.current++;
      }

      // We get the widget render state by providing the same parameters as
      // InstantSearch provides to the widget's `render` method.
      // See https://github.com/algolia/instantsearch/blob/019cd18d0de6dd320284aa4890541b7fe2198c65/src/widgets/index/index.ts#L604-L617
      const { widgetParams, ...renderState } = widget.getWidgetRenderState({
        helper,
        parent: parentIndex,
        instantSearchInstance: search,
        // Without Recommend results, a Recommend widget gets none rather than
        // the search results: a RecommendedForYou query held back for lack of
        // a user token would otherwise render the search hits.
        results:
          widget.dependsOn === 'recommend'
            ? recommendResults && ssrContext
              ? (recommendResults[
                  recommendIdxRef.current!
                ] as unknown as SearchResults)
              : null
            : results,
        scopedResults,
        state: helper.state,
        renderState: search.renderState,
        templatesConfig: search.templatesConfig,
        createURL: parentIndex.createURL,
        searchMetadata: {
          isSearchStalled: search.status === 'stalled',
        },
        status: search.status,
        error: search.error,
      });

      return renderState;
    }

    return {};
  };

  const [state, setState] = useState(() => getInitialRenderState());
  const [stateWidget, setStateWidget] = useState(widget);

  // Consumer effects run before the replaced widget renders, so they would
  // otherwise call the disposed widget's callbacks. Only callbacks are swapped:
  // the rest waits for the widget's render, to avoid showing stale results.
  if (stateWidget !== widget) {
    setStateWidget(widget);
    const nextState: Record<string, unknown> =
      getInitialRenderState(true) || {};
    setState(
      Object.keys(nextState).reduce<TDescription['renderState']>(
        (acc, key) =>
          typeof nextState[key] === 'function'
            ? { ...acc, [key]: nextState[key] }
            : acc,
        state
      )
    );
  }

  useWidget({
    widget,
    parentIndex,
    props: [stableProps, stableAdditionalWidgetProperties],
    shouldSsr: Boolean(serverContext),
    skipSuspense,
  });

  return state;
}
