/** @jsx createElement */

import { cx } from '../lib';

import {
  createDefaultEmptyComponent,
  createDefaultHeaderComponent,
  createDefaultItemComponent,
  createListComponent,
} from './recommend-shared';

import type {
  ComponentProps,
  RecommendClassNames,
  RecommendComponentProps,
  RecommendTranslations,
  Renderer,
} from '../types';

export type RecommendedForYouProps<
  TObject,
  TComponentProps extends Record<string, unknown> = Record<string, unknown>,
> = ComponentProps<'div'> & RecommendComponentProps<TObject, TComponentProps>;

export function createRecommendedForYouComponent({
  createElement,
  Fragment,
}: Renderer) {
  return function RecommendedForYou<TObject>(
    userProps: RecommendedForYouProps<TObject>
  ) {
    const {
      classNames = {},
      emptyComponent: EmptyComponent = createDefaultEmptyComponent({
        createElement,
        Fragment,
      }),
      headerComponent: HeaderComponent = createDefaultHeaderComponent({
        createElement,
        Fragment,
      }),
      itemComponent: ItemComponent = createDefaultItemComponent({
        createElement,
        Fragment,
      }),
      layout: Layout = createListComponent({ createElement, Fragment }),
      items,
      status,
      translations: userTranslations,
      sendEvent,
      ...props
    } = userProps;

    const translations: Required<RecommendTranslations> = {
      title: 'Recommended for you',
      sliderLabel: 'Recommended for you',
      ...userTranslations,
    };

    const cssClasses: RecommendClassNames = {
      root: cx('ais-RecommendedForYou', classNames.root, props.className),
      emptyRoot: cx(
        'ais-RecommendedForYou',
        classNames.root,
        'ais-RecommendedForYou--empty',
        classNames.emptyRoot,
        props.className
      ),
      title: cx('ais-RecommendedForYou-title', classNames.title),
      container: cx('ais-RecommendedForYou-container', classNames.container),
      list: cx('ais-RecommendedForYou-list', classNames.list),
      item: cx('ais-RecommendedForYou-item', classNames.item),
    };

    if (items.length === 0 && status === 'idle') {
      return (
        <section {...props} className={cssClasses.emptyRoot}>
          <EmptyComponent />
        </section>
      );
    }

    return (
      <section {...props} className={cssClasses.root}>
        <HeaderComponent
          classNames={cssClasses}
          items={items}
          translations={translations}
        />

        <Layout
          classNames={cssClasses}
          itemComponent={ItemComponent}
          items={items}
          sendEvent={sendEvent}
        />
      </section>
    );
  };
}
