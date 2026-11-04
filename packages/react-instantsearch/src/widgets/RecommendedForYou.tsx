import { createRecommendedForYouComponent } from 'instantsearch-ui-components';
import React, { createElement, Fragment, useMemo } from 'react';
import {
  useInstantSearch,
  useRecommendedForYou,
} from 'react-instantsearch-core';

import type { BaseHit } from 'instantsearch-core';
import type {
  RecommendedForYouProps as RecommendedForYouUiComponentProps,
  Pragma,
} from 'instantsearch-ui-components';
import type { UseRecommendedForYouProps } from 'react-instantsearch-core';

type UiProps<TItem extends BaseHit> = Pick<
  RecommendedForYouUiComponentProps<TItem>,
  | 'items'
  | 'itemComponent'
  | 'headerComponent'
  | 'emptyComponent'
  | 'layout'
  | 'status'
  | 'sendEvent'
>;

export type RecommendedForYouProps<TItem extends BaseHit> = Omit<
  RecommendedForYouUiComponentProps<TItem>,
  keyof UiProps<TItem>
> &
  UseRecommendedForYouProps<TItem> & {
    itemComponent?: RecommendedForYouUiComponentProps<TItem>['itemComponent'];
    headerComponent?: RecommendedForYouUiComponentProps<TItem>['headerComponent'];
    emptyComponent?: RecommendedForYouUiComponentProps<TItem>['emptyComponent'];
    layoutComponent?: RecommendedForYouUiComponentProps<TItem>['layout'];
  };

const RecommendedForYouUiComponent = createRecommendedForYouComponent({
  createElement: createElement as Pragma,
  Fragment,
});

export function RecommendedForYou<TItem extends BaseHit = BaseHit>({
  limit,
  threshold,
  queryParameters,
  escapeHTML,
  transformItems,
  itemComponent,
  headerComponent,
  emptyComponent,
  layoutComponent,
  ...props
}: RecommendedForYouProps<TItem>) {
  const { status } = useInstantSearch();
  const { items, sendEvent } = useRecommendedForYou<TItem>(
    {
      limit,
      threshold,
      queryParameters,
      escapeHTML,
      transformItems,
    },
    { $$widgetType: 'ais.recommendedForYou' }
  );

  // Memoized: a new function each render would be a new component type, and
  // React would remount the layout, losing a carousel's scroll position.
  const layout: typeof layoutComponent = useMemo(
    () =>
      layoutComponent
        ? (layoutProps) =>
            layoutComponent({
              ...layoutProps,
              classNames: {
                list: layoutProps.classNames.list,
                item: layoutProps.classNames.item,
              },
            })
        : undefined,
    [layoutComponent]
  );

  const _itemComponent: typeof itemComponent = useMemo(
    () =>
      itemComponent
        ? (itemProps) => itemComponent({ ...itemProps, sendEvent })
        : undefined,
    [itemComponent, sendEvent]
  );

  const uiProps: UiProps<TItem> = {
    items,
    itemComponent: _itemComponent,
    headerComponent,
    emptyComponent,
    layout,
    status,
    sendEvent,
  };

  return <RecommendedForYouUiComponent {...props} {...uiProps} />;
}
