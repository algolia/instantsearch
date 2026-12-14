import algoliasearchHelper from 'algoliasearch-helper';

import {
  addInsightsToRecommendParameters,
  removeRecommendedForYouWithoutUserToken,
  checkIndexUiState,
  createDocumentationMessageGenerator,
  resolveSearchParameters,
  mergeSearchParameters,
  warning,
  isIndexWidget,
  createInitArgs,
  createRenderArgs,
  storeRenderState,
  defer,
  isPlainObject,
} from '../../lib/utils';
import { addWidgetId } from '../../lib/utils/addWidgetId';

import type {
  InstantSearch,
  UiState,
  IndexUiState,
  Widget,
  ScopedResult,
  RenderOptions,
  RecommendResponse,
  SearchClient,
  IndexWidgetType,
} from '../../types';
import type {
  AlgoliaSearchHelper as Helper,
  DerivedHelper,
  SearchParameters,
  SearchResults,
  AlgoliaSearchHelper,
  RecommendParameters,
} from 'algoliasearch-helper';

const withUsage = createDocumentationMessageGenerator({
  name: 'index-widget',
});

export type IndexWidgetParams =
  | {
      /**
       * The index or composition id to target.
       */
      indexName: string;
      /**
       * Id to use for the index if there are multiple indices with the same name.
       * This will be used to create the URL and the render state.
       */
      indexId?: string;
      /**
       * If `true`, the index will not be merged with the main helper's state.
       * This means that the index will not be part of the main search request.
       *
       * @default false
       */
      isolated?: false;
      /**
       * @deprecated Use `isolated` instead.
       */
      EXPERIMENTAL_isolated?: false;
    }
  | {
      /**
       * If `true`, the index will not be merged with the main helper's state.
       * This means that the index will not be part of the main search request.
       *
       * When `isolated` is `true`:
       * - the index searches on its own instead of within the main search request;
       * - the index is not included in the URL / UiState;
       * - the index is not included in server-side rendering.
       *
       * @default false
       */
      isolated: true;
      /**
       * @deprecated Use `isolated` instead.
       */
      EXPERIMENTAL_isolated?: boolean;
      /**
       * The index or composition id to target.
       */
      indexName?: string;
      /**
       * Id to use for the index if there are multiple indices with the same name.
       * This will be used to create the URL and the render state.
       */
      indexId?: string;
    }
  | {
      /**
       * @deprecated Use `isolated` instead.
       */
      EXPERIMENTAL_isolated: true;
      /**
       * If `true`, the index will not be merged with the main helper's state.
       * This means that the index will not be part of the main search request.
       *
       * @default false
       */
      isolated?: boolean;
      /**
       * The index or composition id to target.
       */
      indexName?: string;
      /**
       * Id to use for the index if there are multiple indices with the same name.
       * This will be used to create the URL and the render state.
       */
      indexId?: string;
    };

export type IndexInitOptions = {
  instantSearchInstance: InstantSearch;
  parent: IndexWidget | null;
  uiState: UiState;
};

export type IndexRenderOptions = {
  instantSearchInstance: InstantSearch;
};

type WidgetSearchParametersOptions = Parameters<
  NonNullable<Widget['getWidgetSearchParameters']>
>[1];
type LocalWidgetSearchParametersOptions = WidgetSearchParametersOptions & {
  initialSearchParameters: SearchParameters;
};
type LocalWidgetRecommendParametersOptions = WidgetSearchParametersOptions & {
  initialRecommendParameters: RecommendParameters;
};

export type IndexWidgetDescription = {
  $$type: IndexWidgetType;
  $$widgetType: IndexWidgetType;
};

export type IndexWidget<TUiState extends UiState = UiState> = Omit<
  Widget<IndexWidgetDescription & { widgetParams: IndexWidgetParams }>,
  'getWidgetUiState' | 'getWidgetState'
> & {
  getIndexName: () => string;
  getIndexId: () => string;
  getHelper: () => Helper | null;
  getResults: () => SearchResults | null;
  getResultsForWidget: (
    widget: IndexWidget | Widget
  ) => SearchResults | RecommendResponse<any> | null;
  getPreviousState: () => SearchParameters | null;
  getScopedResults: () => ScopedResult[];
  getParent: () => IndexWidget | null;
  getWidgets: () => Array<Widget | IndexWidget>;
  createURL: (
    nextState: SearchParameters | ((state: IndexUiState) => IndexUiState)
  ) => string;

  addWidgets: (
    widgets: Array<Widget | IndexWidget | Array<IndexWidget | Widget>>
  ) => IndexWidget;
  removeWidgets: (
    widgets: Array<Widget | IndexWidget | Widget[]>
  ) => IndexWidget;
  /**
   * Replaces a widget by another one, in place.
   *
   * Unlike a `removeWidgets` + `addWidgets` pair, the previous widget's `uiState`
   * is handed over to the next one, so that state owned by a widget whose
   * parameters changed is preserved, as long as the replacing widget still claims
   * the same `uiState` keys. State that a mounted widget owned and that no widget
   * claims anymore is dropped, like on a regular unmount. State that no widget had
   * claimed before (for widgets that aren't mounted yet) is kept. The widget also
   * keeps its position among the index' widgets, which a remove/add pair doesn't.
   */
  updateWidget: (
    previousWidget: Widget | IndexWidget,
    nextWidget: Widget | IndexWidget
  ) => IndexWidget;

  init: (options: IndexInitOptions) => void;
  render: (options: IndexRenderOptions) => void;
  dispose: () => void;
  /**
   * @deprecated
   */
  getWidgetState: (uiState: UiState) => UiState;
  getWidgetUiState: <TSpecificUiState extends UiState = TUiState>(
    uiState: TSpecificUiState
  ) => TSpecificUiState;
  getWidgetSearchParameters: (
    searchParameters: SearchParameters,
    searchParametersOptions: { uiState: IndexUiState }
  ) => SearchParameters;
  /**
   * Set this index' UI state back to the state defined by the widgets.
   * Can only be called after `init`.
   */
  refreshUiState: () => void;
  /**
   * Set this index' UI state and search. This is the equivalent of calling
   * a spread `setUiState` on the InstantSearch instance.
   * Can only be called after `init`.
   */
  setIndexUiState: (
    indexUiState:
      | TUiState[string]
      | ((previousIndexUiState: TUiState[string]) => TUiState[string])
  ) => void;
  /**
   * This index is isolated, meaning it will not be merged with the main
   * helper's state.
   * @private
   */
  _isolated: boolean;
  /**
   * Schedules a search for this index only.
   * @private
   */
  scheduleLocalSearch: () => void;
};

/**
 * This is the same content as helper._change / setState, but allowing for extra
 * UiState to be synchronized.
 * see: https://github.com/algolia/algoliasearch-helper-js/blob/6b835ffd07742f2d6b314022cce6848f5cfecd4a/src/algoliasearch.helper.js#L1311-L1324
 */
function privateHelperSetState(
  helper: AlgoliaSearchHelper,
  {
    state,
    recommendState,
    isPageReset,
    _uiState,
  }: {
    state: SearchParameters;
    recommendState: RecommendParameters;
    isPageReset?: boolean;
    _uiState?: IndexUiState;
  }
) {
  if (state !== helper.state) {
    helper.state = state;

    helper.emit('change', {
      state: helper.state,
      results: helper.lastResults,
      isPageReset,
      _uiState,
    });
  }

  if (recommendState !== helper.recommendState) {
    helper.recommendState = recommendState;

    // eslint-disable-next-line no-warning-comments
    // TODO: emit "change" event when events for Recommend are implemented
  }
}

type WidgetUiStateOptions = Parameters<
  NonNullable<Widget['getWidgetUiState']>
>[1];

function getLocalWidgetsUiState(
  widgets: Array<Widget | IndexWidget>,
  widgetStateOptions: WidgetUiStateOptions,
  initialUiState: IndexUiState = {}
) {
  return widgets.reduce((uiState, widget) => {
    if (isIndexWidget(widget)) {
      return uiState;
    }

    if (!widget.getWidgetUiState && !widget.getWidgetState) {
      return uiState;
    }

    if (widget.getWidgetUiState) {
      return widget.getWidgetUiState(uiState, widgetStateOptions);
    }

    return widget.getWidgetState!(uiState, widgetStateOptions);
  }, initialUiState);
}

/**
 * Returns the part of `uiState` that isn't described by `claimedUiState`.
 *
 * `claimedUiState` is what the widgets that are currently mounted describe. What
 * is left over is state that no widget has picked up (yet), like state read from
 * the URL for widgets that only mount after the first results (for example the
 * ones rendered by `DynamicWidgets`).
 */
function getUnclaimedUiState(
  uiState: IndexUiState,
  claimedUiState: IndexUiState
): IndexUiState {
  return Object.keys(uiState).reduce<Record<string, unknown>>(
    (unclaimed, key) => {
      const value = (uiState as Record<string, unknown>)[key];
      const claimed = (claimedUiState as Record<string, unknown>)[key];

      if (claimed === undefined) {
        unclaimed[key] = value;
      } else if (isPlainObject(value) && isPlainObject(claimed)) {
        const rest = getUnclaimedUiState(
          value as IndexUiState,
          claimed as IndexUiState
        );

        if (Object.keys(rest).length > 0) {
          unclaimed[key] = rest;
        }
      }

      return unclaimed;
    },
    {}
  ) as IndexUiState;
}

function getLocalWidgetsSearchParameters(
  widgets: Array<Widget | IndexWidget>,
  widgetSearchParametersOptions: LocalWidgetSearchParametersOptions
): SearchParameters {
  const { initialSearchParameters, ...rest } = widgetSearchParametersOptions;

  return widgets.reduce<SearchParameters>((state, widget) => {
    if (!widget.getWidgetSearchParameters || isIndexWidget(widget)) {
      return state;
    }

    if (widget.dependsOn === 'search' && widget.getWidgetParameters) {
      return widget.getWidgetParameters(state, rest);
    }

    return widget.getWidgetSearchParameters(state, rest);
  }, initialSearchParameters);
}

function getLocalWidgetsRecommendParameters(
  widgets: Array<Widget | IndexWidget>,
  widgetRecommendParametersOptions: LocalWidgetRecommendParametersOptions
): RecommendParameters {
  const { initialRecommendParameters, ...rest } =
    widgetRecommendParametersOptions;

  return widgets.reduce((state, widget) => {
    if (
      !isIndexWidget(widget) &&
      widget.dependsOn === 'recommend' &&
      widget.getWidgetParameters
    ) {
      return widget.getWidgetParameters(state, rest);
    }
    return state;
  }, initialRecommendParameters);
}

function resetPageFromWidgets(widgets: Array<Widget | IndexWidget>): void {
  const indexWidgets = widgets.filter(isIndexWidget);

  if (indexWidgets.length === 0) {
    return;
  }

  indexWidgets.forEach((widget) => {
    const widgetHelper = widget.getHelper()!;

    privateHelperSetState(widgetHelper, {
      state: widgetHelper.state.resetPage(),
      recommendState: widgetHelper.recommendState,
      isPageReset: true,
    });

    resetPageFromWidgets(widget.getWidgets());
  });
}

function resolveScopedResultsFromWidgets(
  widgets: Array<Widget | IndexWidget>
): ScopedResult[] {
  const indexWidgets = widgets.filter(isIndexWidget);

  return indexWidgets.reduce<ScopedResult[]>((scopedResults, current) => {
    return scopedResults.concat(
      {
        indexId: current.getIndexId(),
        results: current.getResults()!,
        helper: current.getHelper()!,
      },
      ...resolveScopedResultsFromWidgets(current.getWidgets())
    );
  }, []);
}

function getWidgetsRequestDependencies(widgets: Array<Widget | IndexWidget>): {
  hasSearchWidget: boolean;
  hasRecommendWidget: boolean;
} {
  return widgets.reduce<{
    hasSearchWidget: boolean;
    hasRecommendWidget: boolean;
  }>(
    (dependencies, widget) => {
      if (isIndexWidget(widget)) {
        if (widget._isolated) {
          return dependencies;
        }

        const childDependencies = getWidgetsRequestDependencies(
          widget.getWidgets()
        );

        return {
          hasSearchWidget:
            dependencies.hasSearchWidget || childDependencies.hasSearchWidget,
          hasRecommendWidget:
            dependencies.hasRecommendWidget ||
            childDependencies.hasRecommendWidget,
        };
      }

      if (widget.dependsOn === 'recommend') {
        return { ...dependencies, hasRecommendWidget: true };
      }

      if (widget.dependsOn === 'none') {
        return dependencies;
      }

      return { ...dependencies, hasSearchWidget: true };
    },
    {
      hasSearchWidget: false,
      hasRecommendWidget: false,
    }
  );
}

function recomputeInstantSearchRequestDependencies(
  instantSearchInstance: InstantSearch
) {
  const { hasSearchWidget, hasRecommendWidget } = getWidgetsRequestDependencies(
    instantSearchInstance.mainIndex.getWidgets()
  );

  instantSearchInstance._hasSearchWidget = hasSearchWidget;
  instantSearchInstance._hasRecommendWidget = hasRecommendWidget;
}

const index = (widgetParams: IndexWidgetParams): IndexWidget => {
  if (
    widgetParams === undefined ||
    (widgetParams.indexName === undefined &&
      !widgetParams.isolated &&
      !widgetParams.EXPERIMENTAL_isolated)
  ) {
    throw new Error(withUsage('The `indexName` option is required.'));
  }

  if (__DEV__ && widgetParams.EXPERIMENTAL_isolated !== undefined) {
    warning(
      false,
      'The `EXPERIMENTAL_isolated` option is no longer experimental and has been renamed. Please use `isolated` instead.'
    );
  }

  // When isolated=true, we use an empty string as the default indexName.
  // This is intentional: isolated indices do not require a real index name.
  const {
    indexName = '',
    indexId = indexName,
    isolated = widgetParams.EXPERIMENTAL_isolated ?? false,
  } = widgetParams;

  let localWidgets: Array<Widget | IndexWidget> = [];
  let localUiState: IndexUiState = {};
  let localInstantSearchInstance: InstantSearch | null = null;
  let localParent: IndexWidget | null = null;
  let helper: Helper | null = null;
  let derivedHelper: DerivedHelper | null = null;
  let lastValidSearchParameters: SearchParameters | null = null;
  // The search parameters as they were right before the most recent processed
  // `change`, used to tell `uiState` that a widget owns from `uiState` that
  // nobody has claimed yet, on an ordinary state change (see the `change`
  // listener below).
  let previousChangeSearchParameters: SearchParameters | null = null;
  // The error this index has already rolled back for. Renders also happen for
  // reasons unrelated to a search (a chat panel opening, a recommend result,
  // the stalled timer), and rolling back on every one of them would discard
  // state written after the failed search.
  let restoredForError: Error | undefined;

  const recomputeLocalRequestDependencies = () => {
    if (localInstantSearchInstance) {
      recomputeInstantSearchRequestDependencies(localInstantSearchInstance);
    }
  };

  return {
    $$type: 'ais.index',
    $$widgetType: 'ais.index',

    _isolated: isolated,

    getIndexName() {
      return indexName;
    },

    getIndexId() {
      return indexId;
    },

    getHelper() {
      return helper;
    },

    getResults() {
      if (!derivedHelper?.lastResults) return null;

      // To make the UI optimistic, we patch the state to display to the current
      // one instead of the one associated with the latest results.
      // This means user-driven UI changes (e.g., checked checkbox) are reflected
      // immediately instead of waiting for Algolia to respond, regardless of
      // the status of the network request.
      derivedHelper.lastResults._state = helper!.state;

      return derivedHelper.lastResults;
    },

    getResultsForWidget(widget) {
      if (
        widget.dependsOn !== 'recommend' ||
        isIndexWidget(widget) ||
        widget.$$id === undefined
      ) {
        return this.getResults();
      }

      if (!helper?.lastRecommendResults) {
        return null;
      }

      return helper.lastRecommendResults[widget.$$id];
    },

    getPreviousState() {
      return lastValidSearchParameters;
    },

    getScopedResults() {
      const widgetParent = this.getParent();
      let widgetSiblings;

      if (widgetParent) {
        widgetSiblings = widgetParent.getWidgets();
      } else if (indexName.length === 0) {
        // The widget is the root but has no index name:
        // we resolve results from its children index widgets
        widgetSiblings = this.getWidgets();
      } else {
        // The widget is the root and has an index name:
        // we consider itself as the only sibling
        widgetSiblings = [this];
      }

      return resolveScopedResultsFromWidgets(widgetSiblings);
    },

    getParent() {
      return isolated ? null : localParent;
    },

    createURL(
      nextState: SearchParameters | ((state: IndexUiState) => IndexUiState)
    ) {
      if (typeof nextState === 'function') {
        return localInstantSearchInstance!._createURL({
          [indexId]: nextState(localUiState),
        });
      }
      return localInstantSearchInstance!._createURL({
        [indexId]: getLocalWidgetsUiState(localWidgets, {
          searchParameters: nextState,
          helper: helper!,
        }),
      });
    },

    scheduleLocalSearch: defer(() => {
      if (isolated) {
        helper?.search();
      }
    }),

    getWidgets() {
      return localWidgets;
    },

    addWidgets(widgets) {
      if (!Array.isArray(widgets)) {
        throw new Error(
          withUsage('The `addWidgets` method expects an array of widgets.')
        );
      }
      const flatWidgets = widgets.reduce<Array<Widget | IndexWidget>>(
        (acc, w) => acc.concat(Array.isArray(w) ? w : [w]),
        []
      );

      if (
        flatWidgets.some(
          (widget) =>
            typeof widget.init !== 'function' &&
            typeof widget.render !== 'function'
        )
      ) {
        throw new Error(
          withUsage(
            'The widget definition expects a `render` and/or an `init` method.'
          )
        );
      }

      flatWidgets.forEach((widget) => {
        widget.parent = this;
        if (!isIndexWidget(widget)) {
          addWidgetId(widget);
        }
      });

      localWidgets = localWidgets.concat(flatWidgets);
      recomputeLocalRequestDependencies();

      if (localInstantSearchInstance && Boolean(flatWidgets.length)) {
        privateHelperSetState(helper!, {
          state: getLocalWidgetsSearchParameters(localWidgets, {
            uiState: localUiState,
            initialSearchParameters: helper!.state,
          }),
          recommendState: getLocalWidgetsRecommendParameters(localWidgets, {
            uiState: localUiState,
            initialRecommendParameters: helper!.recommendState,
          }),
          _uiState: localUiState,
        });

        // We compute the render state before calling `init` in a separate loop
        // to construct the whole render state object that is then passed to
        // `init`.
        flatWidgets.forEach((widget) => {
          if (widget.getRenderState) {
            const renderState = widget.getRenderState(
              localInstantSearchInstance!.renderState[this.getIndexId()] || {},
              createInitArgs(
                localInstantSearchInstance!,
                this,
                localInstantSearchInstance!._initialUiState
              )
            );

            storeRenderState({
              renderState,
              instantSearchInstance: localInstantSearchInstance!,
              parent: this,
            });
          }
        });

        flatWidgets.forEach((widget) => {
          if (widget.init) {
            widget.init(
              createInitArgs(
                localInstantSearchInstance!,
                this,
                localInstantSearchInstance!._initialUiState
              )
            );
          }
        });

        if (isolated) {
          this.scheduleLocalSearch();
        } else {
          localInstantSearchInstance.scheduleSearch();
        }
      }

      return this;
    },

    updateWidget(previousWidget, nextWidget) {
      if (typeof previousWidget.dispose !== 'function') {
        throw new Error(
          withUsage('The widget definition expects a `dispose` method.')
        );
      }

      if (
        typeof nextWidget.init !== 'function' &&
        typeof nextWidget.render !== 'function'
      ) {
        throw new Error(
          withUsage(
            'The widget definition expects a `render` and/or an `init` method.'
          )
        );
      }

      // The `uiState` as it is before the previous widget is detached, so that
      // the state it owns can be handed over to the next widget.
      const previousUiState = localUiState;
      // What the mounted widgets describe before the swap, to tell the state they
      // own from the state nobody has claimed yet.
      const claimedUiState = helper
        ? getLocalWidgetsUiState(localWidgets, {
            searchParameters: helper.state,
            helper,
          })
        : {};

      previousWidget.parent = undefined;
      nextWidget.parent = this;
      if (!isIndexWidget(nextWidget)) {
        addWidgetId(nextWidget);
      }

      // The next widget takes the place of the previous one, so that the order
      // in which widgets contribute to the search parameters is unchanged.
      const nextWidgets = localWidgets.slice();
      const position = nextWidgets.indexOf(previousWidget);
      if (position === -1) {
        nextWidgets.push(nextWidget);
      } else {
        nextWidgets[position] = nextWidget;
      }
      localWidgets = nextWidgets;

      recomputeLocalRequestDependencies();

      if (!localInstantSearchInstance) {
        return this;
      }

      // We still dispose the previous widget, for its side effects. The search
      // state it returns is only used as a base when shared state isn't preserved
      // on unmount, like in `removeWidgets`.
      const disposedState = previousWidget.dispose({
        helper: helper!,
        state: helper!.state,
        recommendState: helper!.recommendState,
        parent: this,
      });
      const cleanedRecommendState =
        disposedState instanceof algoliasearchHelper.RecommendParameters
          ? disposedState
          : helper!.recommendState;
      const cleanedSearchState =
        disposedState &&
        !(disposedState instanceof algoliasearchHelper.RecommendParameters)
          ? disposedState
          : helper!.state;

      const initialSearchParameters = localInstantSearchInstance.future
        .preserveSharedStateOnUnmount
        ? new algoliasearchHelper.SearchParameters({
            index: this.getIndexName(),
          })
        : cleanedSearchState;

      // We hand the previous `uiState` over to the next widgets, then read the
      // `uiState` back from them. Widgets only pick up the state they claim, so
      // this drops state that a mounted widget owned and that no widget owns
      // anymore (an attribute that changed, for instance). State that no widget
      // had claimed before the update (widgets that aren't mounted yet) is kept,
      // like it is when the `uiState` is refreshed on a regular state change.
      localUiState = getLocalWidgetsUiState(
        localWidgets,
        {
          searchParameters: getLocalWidgetsSearchParameters(localWidgets, {
            uiState: previousUiState,
            initialSearchParameters,
          }),
          helper: helper!,
        },
        getUnclaimedUiState(previousUiState, claimedUiState)
      );

      // The search parameters are then computed again from that narrowed
      // `uiState`, so that they can't hold state the `uiState` doesn't describe.
      const newState = getLocalWidgetsSearchParameters(localWidgets, {
        uiState: localUiState,
        initialSearchParameters,
      });

      privateHelperSetState(helper!, {
        state: newState,
        recommendState: getLocalWidgetsRecommendParameters(localWidgets, {
          uiState: localUiState,
          initialRecommendParameters: cleanedRecommendState,
        }),
        _uiState: localUiState,
      });

      if (nextWidget.getRenderState) {
        const renderState = nextWidget.getRenderState(
          localInstantSearchInstance.renderState[this.getIndexId()] || {},
          createInitArgs(
            localInstantSearchInstance,
            this,
            localInstantSearchInstance._initialUiState
          )
        );

        storeRenderState({
          renderState,
          instantSearchInstance: localInstantSearchInstance,
          parent: this,
        });
      }

      if (nextWidget.init) {
        nextWidget.init(
          createInitArgs(
            localInstantSearchInstance,
            this,
            localInstantSearchInstance._initialUiState
          )
        );
      }

      if (isolated) {
        this.scheduleLocalSearch();
      } else {
        localInstantSearchInstance.scheduleSearch();
      }

      return this;
    },

    removeWidgets(widgets) {
      if (!Array.isArray(widgets)) {
        throw new Error(
          withUsage('The `removeWidgets` method expects an array of widgets.')
        );
      }
      const flatWidgets = widgets.reduce<Array<Widget | IndexWidget>>(
        (acc, w) => acc.concat(Array.isArray(w) ? w : [w]),
        []
      );

      if (flatWidgets.some((widget) => typeof widget.dispose !== 'function')) {
        throw new Error(
          withUsage('The widget definition expects a `dispose` method.')
        );
      }

      // What the mounted widgets describe before the removal, to tell the state
      // they own from the state nobody has claimed yet.
      const claimedUiState = helper
        ? getLocalWidgetsUiState(localWidgets, {
            searchParameters: helper.state,
            helper,
          })
        : {};

      localWidgets = localWidgets.filter(
        (widget) => flatWidgets.indexOf(widget) === -1
      );

      flatWidgets.forEach((widget) => {
        widget.parent = undefined;
      });
      recomputeLocalRequestDependencies();

      if (localInstantSearchInstance && Boolean(flatWidgets.length)) {
        const { cleanedSearchState, cleanedRecommendState } =
          flatWidgets.reduce(
            (states, widget) => {
              // the `dispose` method exists at this point we already assert it
              const next = widget.dispose!({
                helper: helper!,
                state: states.cleanedSearchState,
                recommendState: states.cleanedRecommendState,
                parent: this,
              });

              if (next instanceof algoliasearchHelper.RecommendParameters) {
                states.cleanedRecommendState = next;
              } else if (next) {
                states.cleanedSearchState = next;
              }

              return states;
            },
            {
              cleanedSearchState: helper!.state,
              cleanedRecommendState: helper!.recommendState,
            }
          );

        const newState = localInstantSearchInstance.future
          .preserveSharedStateOnUnmount
          ? getLocalWidgetsSearchParameters(localWidgets, {
              uiState: localUiState,
              initialSearchParameters: new algoliasearchHelper.SearchParameters(
                {
                  index: this.getIndexName(),
                }
              ),
            })
          : getLocalWidgetsSearchParameters(localWidgets, {
              uiState: getLocalWidgetsUiState(localWidgets, {
                searchParameters: cleanedSearchState,
                helper: helper!,
              }),
              initialSearchParameters: cleanedSearchState,
            });

        // State that no widget had claimed before the removal (widgets that aren't
        // mounted yet) is kept, only the state of the removed widgets is dropped.
        localUiState = getLocalWidgetsUiState(
          localWidgets,
          {
            searchParameters: newState,
            helper: helper!,
          },
          getUnclaimedUiState(localUiState, claimedUiState)
        );

        // The `uiState` is handed over to the `change` event, so that it isn't
        // derived from scratch (and narrowed) again by the listener.
        privateHelperSetState(helper!, {
          state: newState,
          recommendState: cleanedRecommendState,
          _uiState: localUiState,
        });

        if (localWidgets.length) {
          if (isolated) {
            this.scheduleLocalSearch();
          } else {
            localInstantSearchInstance.scheduleSearch();
          }
        }
      }

      return this;
    },

    init({ instantSearchInstance, parent, uiState }: IndexInitOptions) {
      if (helper !== null) {
        // helper is already initialized, therefore we do not need to set up
        // any listeners
        return;
      }

      localInstantSearchInstance = instantSearchInstance;
      localParent = parent;
      localUiState = uiState[indexId] || {};

      // The `mainHelper` is already defined at this point. The instance is created
      // inside InstantSearch at the `start` method, which occurs before the `init`
      // step.
      const mainHelper = instantSearchInstance.mainHelper!;
      const parameters = getLocalWidgetsSearchParameters(localWidgets, {
        uiState: localUiState,
        initialSearchParameters: new algoliasearchHelper.SearchParameters({
          index: indexName,
        }),
      });
      const recommendParameters = getLocalWidgetsRecommendParameters(
        localWidgets,
        {
          uiState: localUiState,
          initialRecommendParameters:
            new algoliasearchHelper.RecommendParameters(),
        }
      );

      // This Helper is only used for state management we do not care about the
      // `searchClient`. Only the "main" Helper created at the `InstantSearch`
      // level is aware of the client.
      helper = algoliasearchHelper(
        mainHelper.getClient(),
        parameters.index,
        parameters
      );
      helper.recommendState = recommendParameters;
      previousChangeSearchParameters = parameters;

      // We forward the call to `search` to the "main" instance of the Helper
      // which is responsible for managing the queries (it's the only one that is
      // aware of the `searchClient`).
      helper.search = () => {
        if (isolated) {
          instantSearchInstance.status = 'loading';
          this.render({ instantSearchInstance });
          return instantSearchInstance.compositionID
            ? helper!.searchWithComposition()
            : helper!.searchOnlyWithDerivedHelpers();
        }

        if (instantSearchInstance.onStateChange) {
          instantSearchInstance.onStateChange({
            uiState: instantSearchInstance.mainIndex.getWidgetUiState({}),
            setUiState: (nextState) =>
              instantSearchInstance.setUiState(nextState, false),
          });

          // We don't trigger a search when controlled because it becomes the
          // responsibility of `setUiState`.
          return mainHelper;
        }

        return mainHelper.search();
      };

      helper.searchWithoutTriggeringOnStateChange = () => {
        return mainHelper.search();
      };

      // We use the same pattern for the `searchForFacetValues`.
      helper.searchForFacetValues = (
        facetName,
        facetValue,
        maxFacetHits,
        userState
      ) => {
        const state = mergeSearchParameters(
          mainHelper.state,
          ...resolveSearchParameters(this)
        ).setQueryParameters(userState!);

        return mainHelper.searchForFacetValues(
          facetName,
          facetValue,
          maxFacetHits,
          state
        );
      };

      const isolatedHelper = indexName
        ? helper
        : algoliasearchHelper({} as SearchClient, '__empty_index__', {});
      const derivingHelper = isolated
        ? isolatedHelper
        : nearestIsolatedHelper(parent, mainHelper);

      derivedHelper = derivingHelper.derive(
        () =>
          mergeSearchParameters(
            mainHelper.state,
            ...resolveSearchParameters(this)
          ),
        () => {
          const recommendState = addInsightsToRecommendParameters(
            this.getHelper()!.recommendState,
            mainHelper.state
          );
          const sentRecommendState =
            removeRecommendedForYouWithoutUserToken(recommendState);

          if (sentRecommendState !== recommendState) {
            instantSearchInstance._hasHeldBackRecommendedForYou = true;

            // A widget whose token went away (logout, consent withdrawn) would
            // otherwise keep rendering the previous user's recommendations. A
            // response to a request still in flight fills them in again: the
            // spec page tells users to reload on logout instead.
            const sentIds = sentRecommendState.params.map(({ $$id }) => $$id);
            recommendState.params.forEach(({ $$id }) => {
              if (sentIds.indexOf($$id) !== -1) {
                return;
              }
              delete derivingHelper._recommendCache[$$id];
              [helper, derivedHelper].forEach((target) => {
                if (target?.lastRecommendResults) {
                  delete target.lastRecommendResults[$$id];
                }
              });
            });

            warning(
              false,
              'The RecommendedForYou widget has no user token, so it renders its empty state and sends no request until one is set. Pass the token of the signed-in user in `insights: { insightsInitParams: { userToken } }` on InstantSearch, or in `queryParameters.userToken` on the widget.'
            );
          }

          return sentRecommendState;
        }
      );

      const indexInitialResults =
        instantSearchInstance._initialResults?.[this.getIndexId()];

      if (indexInitialResults?.results) {
        // We restore the shape of the results provided to the instance to respect
        // the helper's structure.
        const results = new algoliasearchHelper.SearchResults(
          new algoliasearchHelper.SearchParameters(indexInitialResults.state),
          indexInitialResults.results
        );

        derivedHelper.lastResults = results;
        helper.lastResults = results;
      }

      if (indexInitialResults?.recommendResults) {
        const recommendResults = new algoliasearchHelper.RecommendResults(
          new algoliasearchHelper.RecommendParameters({
            params: indexInitialResults.recommendResults.params,
          }),
          indexInitialResults.recommendResults.results
        );
        derivedHelper.lastRecommendResults = recommendResults;
        helper.lastRecommendResults = recommendResults;
      }

      // Subscribe to the Helper state changes for the page before widgets
      // are initialized. This behavior mimics the original one of the Helper.
      // It makes sense to replicate it at the `init` step. We have another
      // listener on `change` below, once `init` is done.
      helper.on('change', ({ isPageReset }) => {
        if (isPageReset) {
          resetPageFromWidgets(localWidgets);
        }
      });

      derivedHelper.on('search', () => {
        // The index does not manage the "staleness" of the search. This is the
        // responsibility of the main instance. It does not make sense to manage
        // it at the index level because it's either: all of them or none of them
        // that are stalled. The queries are performed into a single network request.
        instantSearchInstance.scheduleStalledRender();

        if (__DEV__) {
          checkIndexUiState({ index: this, indexUiState: localUiState });
        }
      });

      derivedHelper.on('result', ({ results }) => {
        // The index does not render the results it schedules a new render
        // to let all the other indices emit their own results. It allows us to
        // run the render process in one pass.
        instantSearchInstance.scheduleRender();

        // the derived helper is the one which actually searches, but the helper
        // which is exposed e.g. via instance.helper, doesn't search, and thus
        // does not have access to lastResults, which it used to in pre-federated
        // search behavior.
        helper!.lastResults = results;
        lastValidSearchParameters = results?._state;
      });

      // eslint-disable-next-line no-warning-comments
      // TODO: listen to "result" event when events for Recommend are implemented
      derivedHelper.on('recommend:result', ({ recommend }) => {
        // The index does not render the results it schedules a new render
        // to let all the other indices emit their own results. It allows us to
        // run the render process in one pass.
        instantSearchInstance.scheduleRender();

        // the derived helper is the one which actually searches, but the helper
        // which is exposed e.g. via instance.helper, doesn't search, and thus
        // does not have access to lastRecommendResults.
        helper!.lastRecommendResults = recommend.results;
      });

      // We compute the render state before calling `init` in a separate loop
      // to construct the whole render state object that is then passed to
      // `init`.
      localWidgets.forEach((widget) => {
        if (widget.getRenderState) {
          const renderState = widget.getRenderState(
            instantSearchInstance.renderState[this.getIndexId()] || {},
            createInitArgs(instantSearchInstance, this, uiState)
          );

          storeRenderState({
            renderState,
            instantSearchInstance,
            parent: this,
          });
        }
      });

      localWidgets.forEach((widget) => {
        warning(
          // if it has NO getWidgetState or if it has getWidgetUiState, we don't warn
          // aka we warn if there's _only_ getWidgetState
          !widget.getWidgetState || Boolean(widget.getWidgetUiState),
          'The `getWidgetState` method is renamed `getWidgetUiState` and will no longer exist under that name in InstantSearch.js 5.x. Please use `getWidgetUiState` instead.'
        );

        if (widget.init) {
          widget.init(createInitArgs(instantSearchInstance, this, uiState));
        }
      });

      // Subscribe to the Helper state changes for the `uiState` once widgets
      // are initialized. Until the first render, state changes are part of the
      // configuration step. This is mainly for backward compatibility with custom
      // widgets. When the subscription happens before the `init` step, the (static)
      // configuration of the widget is pushed in the URL. That's what we want to avoid.
      // https://github.com/algolia/instantsearch/pull/994/commits/4a672ae3fd78809e213de0368549ef12e9dc9454
      helper.on('change', (event) => {
        const { state } = event;

        const _uiState = (event as any)._uiState;

        // Callers that intentionally narrow the `uiState` (`updateWidget`,
        // `removeWidgets`) compute and pass their own `_uiState`. An ordinary
        // state change, triggered by a widget calling the helper directly (most
        // connectors' `refine` do this), doesn't pass one. It never intends to
        // drop `uiState` that no widget has claimed yet (an attribute read from
        // the URL for a widget that hasn't mounted, for instance), so that part
        // is kept. It also never intends to keep stale state that a widget
        // legitimately stops claiming on this very change (an attribute going
        // back to its default value, for instance), so only the state that was
        // already unclaimed right before this change is carried over, not the
        // whole of the previous `uiState`.
        const uiStateSeed =
          _uiState ||
          getUnclaimedUiState(
            localUiState,
            previousChangeSearchParameters
              ? getLocalWidgetsUiState(localWidgets, {
                  searchParameters: previousChangeSearchParameters,
                  helper: helper!,
                })
              : {}
          );

        localUiState = getLocalWidgetsUiState(
          localWidgets,
          {
            searchParameters: state,
            helper: helper!,
          },
          uiStateSeed
        );
        previousChangeSearchParameters = state;

        // While `setUiState` applies a state, the change is part of it, also
        // when controlled: a state partially applied before a widget throws is
        // still notified. Otherwise, we don't trigger an internal change when
        // controlled because it becomes the responsibility of `setUiState`.
        const applyingUiState = instantSearchInstance._applyingUiState;
        if (!instantSearchInstance.onStateChange || applyingUiState) {
          instantSearchInstance.onInternalStateChange(
            applyingUiState && applyingUiState.onApply
          );
        }
      });

      if (indexInitialResults) {
        // If there are initial results, we're not notified of the next results
        // because we don't trigger an initial search. We therefore need to directly
        // schedule a render that will render the results injected on the helper.
        instantSearchInstance.scheduleRender();
      }

      recomputeLocalRequestDependencies();
    },

    render({ instantSearchInstance }: IndexRenderOptions) {
      // we can't attach a listener to the error event of search, as the error
      // then would no longer be thrown for global handlers.
      if (instantSearchInstance.status !== 'error') {
        restoredForError = undefined;
      } else if (
        instantSearchInstance.error !== restoredForError &&
        !instantSearchInstance.mainHelper!.hasPendingRequests() &&
        lastValidSearchParameters
      ) {
        restoredForError = instantSearchInstance.error;
        helper!.setState(lastValidSearchParameters);
      }

      // We only render index widgets if there are no results.
      // This makes sure `render` is never called with `results` being `null`.
      // If it's an isolated index without an index name, we render all widgets,
      // as there are no results to display for the isolated index itself.
      let widgetsToRender =
        this.getResults() ||
        derivedHelper?.lastRecommendResults ||
        (isolated && !indexName)
          ? localWidgets
          : localWidgets.filter((widget) => widget.shouldRender);

      widgetsToRender = widgetsToRender.filter((widget) => {
        if (!widget.shouldRender) {
          return true;
        }

        return widget.shouldRender({ instantSearchInstance });
      });

      widgetsToRender.forEach((widget) => {
        if (widget.getRenderState) {
          const renderState = widget.getRenderState(
            instantSearchInstance.renderState[this.getIndexId()] || {},
            createRenderArgs(
              instantSearchInstance,
              this,
              widget
            ) as RenderOptions
          );

          storeRenderState({
            renderState,
            instantSearchInstance,
            parent: this,
          });
        }
      });

      widgetsToRender.forEach((widget) => {
        // At this point, all the variables used below are set. Both `helper`
        // and `derivedHelper` have been created at the `init` step. The attribute
        // `lastResults` might be `null` though. It's possible that a stalled render
        // happens before the result e.g with a dynamically added index the request might
        // be delayed. The render is triggered for the complete tree but some parts do
        // not have results yet.

        if (widget.render) {
          widget.render(
            createRenderArgs(
              instantSearchInstance,
              this,
              widget
            ) as RenderOptions
          );
        }
      });
    },

    dispose() {
      localWidgets.forEach((widget) => {
        if (widget.dispose && helper) {
          // The dispose function is always called once the instance is started
          // (it's an effect of `removeWidgets`). The index is initialized and
          // the Helper is available. We don't care about the return value of
          // `dispose` because the index is removed. We can't call `removeWidgets`
          // because we want to keep the widgets on the instance, to allow idempotent
          // operations on `add` & `remove`.
          widget.dispose({
            helper,
            state: helper.state,
            recommendState: helper.recommendState,
            parent: this,
          });
        }
      });

      localInstantSearchInstance = null;
      localParent = null;
      helper?.removeAllListeners();
      helper = null;

      derivedHelper?.detach();
      derivedHelper = null;
    },

    getWidgetUiState<TUiState extends UiState = UiState>(uiState: TUiState) {
      return localWidgets
        .filter(isIndexWidget)
        .filter((w) => !w._isolated)
        .reduce<TUiState>(
          (previousUiState, innerIndex) =>
            innerIndex.getWidgetUiState(previousUiState),
          {
            ...uiState,
            [indexId]: {
              ...uiState[indexId],
              ...localUiState,
            },
          }
        );
    },

    getWidgetState(uiState: UiState) {
      warning(
        false,
        'The `getWidgetState` method is renamed `getWidgetUiState` and will no longer exist under that name in InstantSearch.js 5.x. Please use `getWidgetUiState` instead.'
      );

      return this.getWidgetUiState(uiState);
    },

    getWidgetSearchParameters(searchParameters, { uiState }) {
      return getLocalWidgetsSearchParameters(localWidgets, {
        uiState,
        initialSearchParameters: searchParameters,
      });
    },

    shouldRender() {
      return true;
    },

    refreshUiState() {
      localUiState = getLocalWidgetsUiState(
        localWidgets,
        {
          searchParameters: this.getHelper()!.state,
          helper: this.getHelper()!,
        },
        localUiState
      );
    },

    setIndexUiState<TIndexUiState extends IndexUiState = IndexUiState>(
      indexUiState:
        | TIndexUiState
        | ((previousIndexUiState: TIndexUiState) => TIndexUiState)
    ) {
      const nextIndexUiState =
        typeof indexUiState === 'function'
          ? indexUiState(localUiState as TIndexUiState)
          : indexUiState;

      localInstantSearchInstance!.setUiState((state) => ({
        ...state,
        [indexId]: nextIndexUiState,
      }));
    },
  };
};

export default index;

/**
 * Walk up the parent chain to find the closest isolated index, or fall back to mainHelper
 */
function nearestIsolatedHelper(
  current: IndexWidget | null,
  mainHelper: Helper
): Helper {
  while (current) {
    if (current._isolated) {
      return current.getHelper()!;
    }
    current = current.getParent();
  }
  return mainHelper;
}
