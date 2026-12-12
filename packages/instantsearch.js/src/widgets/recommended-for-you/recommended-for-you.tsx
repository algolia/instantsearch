/** @jsx h */

import { createRecommendedForYouComponent } from 'instantsearch-ui-components';
import { Fragment, h, render } from 'preact';

import TemplateComponent from '../../components/Template/Template';
import connectRecommendedForYou from '../../connectors/recommended-for-you/connectRecommendedForYou';
import { prepareTemplateProps } from '../../lib/templating';
import {
  getContainerNode,
  createDocumentationMessageGenerator,
} from '../../lib/utils';

import type {
  RecommendedForYouWidgetDescription,
  RecommendedForYouConnectorParams,
  RecommendedForYouRenderState,
} from '../../connectors/recommended-for-you/connectRecommendedForYou';
import type { PreparedTemplateProps } from '../../lib/templating';
import type {
  Template,
  WidgetFactory,
  Renderer,
  BaseHit,
  Hit,
  TemplateWithBindEvent,
} from '../../types';
import type {
  RecommendClassNames,
  RecommendedForYouProps as RecommendedForYouUiProps,
} from 'instantsearch-ui-components';

const withUsage = createDocumentationMessageGenerator({
  name: 'recommended-for-you',
});

const RecommendedForYou = createRecommendedForYouComponent({
  createElement: h,
  Fragment,
});

type CreateRendererProps<THit extends NonNullable<object> = BaseHit> = {
  containerNode: HTMLElement;
  cssClasses: RecommendedForYouCSSClasses;
  renderState: {
    templateProps?: PreparedTemplateProps<RecommendedForYouTemplates<THit>>;
    components?: {
      headerComponent: RecommendedForYouUiProps<Hit>['headerComponent'];
      itemComponent: RecommendedForYouUiProps<Hit>['itemComponent'];
      emptyComponent: RecommendedForYouUiProps<Hit>['emptyComponent'];
      layoutComponent: RecommendedForYouUiProps<Hit<THit>>['layout'];
    };
  };
  templates: RecommendedForYouTemplates<THit>;
};

function createRenderer<THit extends NonNullable<object> = BaseHit>({
  renderState,
  cssClasses,
  containerNode,
  templates,
}: CreateRendererProps<THit>): Renderer<
  RecommendedForYouRenderState,
  Partial<RecommendedForYouWidgetParams>
> {
  return function renderer(
    { items, instantSearchInstance, sendEvent },
    isFirstRendering
  ) {
    if (isFirstRendering) {
      renderState.templateProps = prepareTemplateProps({
        defaultTemplates: {} as unknown as Required<
          RecommendedForYouTemplates<THit>
        >,
        templatesConfig: instantSearchInstance.templatesConfig,
        templates,
      });

      return;
    }

    // Created once and reused: new components on each render would remount
    // the layout, and a carousel would lose its scroll position.
    if (!renderState.components) {
      const headerComponent = (
        templates.header
          ? (data) => (
              <TemplateComponent
                {...renderState.templateProps}
                templateKey="header"
                rootTagName="fragment"
                data={{
                  cssClasses: data.classNames,
                  items: data.items,
                }}
              />
            )
          : undefined
      ) as RecommendedForYouUiProps<Hit>['headerComponent'];

      const itemComponent: RecommendedForYouUiProps<Hit>['itemComponent'] =
        templates.item
          ? ({ item, sendEvent: _sendEvent, ...rootProps }) => {
              return (
                <TemplateComponent
                  {...renderState.templateProps}
                  templateKey="item"
                  rootTagName="fragment"
                  data={item}
                  sendEvent={_sendEvent}
                  rootProps={{ ...rootProps }}
                />
              );
            }
          : undefined;

      const emptyComponent = (
        templates.empty
          ? () => (
              <TemplateComponent
                {...renderState.templateProps}
                templateKey="empty"
                rootTagName="fragment"
              />
            )
          : undefined
      ) as RecommendedForYouUiProps<Hit>['emptyComponent'];

      // The layout renders this as a component, so it needs the same identity
      // on every render to keep the items mounted.
      const layoutItemComponent = templates.item
        ? ({ item }: { item: Hit<THit> }) => (
            <TemplateComponent
              {...renderState.templateProps}
              templateKey="item"
              rootTagName="fragment"
              data={item}
              sendEvent={sendEvent}
            />
          )
        : undefined;

      const layoutComponent = (
        templates.layout
          ? (data) => (
              <TemplateComponent
                {...renderState.templateProps}
                templateKey="layout"
                rootTagName="fragment"
                data={{
                  sendEvent,
                  items: data.items,
                  templates: { item: layoutItemComponent },
                  cssClasses: {
                    list: data.classNames.list,
                    item: data.classNames.item,
                  },
                }}
                sendEvent={sendEvent}
              />
            )
          : undefined
      ) as RecommendedForYouUiProps<Hit<THit>>['layout'];

      renderState.components = {
        headerComponent,
        itemComponent,
        emptyComponent,
        layoutComponent,
      };
    }

    const { headerComponent, itemComponent, emptyComponent, layoutComponent } =
      renderState.components;

    render(
      <RecommendedForYou
        items={items as Array<Hit<THit>>}
        sendEvent={sendEvent}
        classNames={cssClasses}
        headerComponent={headerComponent}
        itemComponent={itemComponent}
        emptyComponent={emptyComponent}
        layout={layoutComponent}
        status={instantSearchInstance.status}
      />,
      containerNode
    );
  };
}

export type RecommendedForYouCSSClasses = Partial<RecommendClassNames>;

export type RecommendedForYouTemplates<
  THit extends NonNullable<object> = BaseHit,
> = Partial<{
  /**
   * Template to use when there are no results.
   */
  empty: Template;

  /**
   * Template to use for the header of the widget.
   */
  header: Template<
    Pick<
      Parameters<
        NonNullable<RecommendedForYouUiProps<Hit<THit>>['headerComponent']>
      >[0],
      'items'
    > & { cssClasses: RecommendClassNames }
  >;

  /**
   * Template to use for each result. This template will receive an object containing a single record.
   */
  item: TemplateWithBindEvent<Hit<THit>>;

  /**
   * Template to use to wrap all items.
   */
  layout: Template<
    Pick<
      Parameters<NonNullable<RecommendedForYouUiProps<Hit<THit>>['layout']>>[0],
      'items'
    > & {
      templates: {
        item: RecommendedForYouUiProps<Hit<THit>>['itemComponent'];
      };
      cssClasses: Pick<RecommendedForYouCSSClasses, 'list' | 'item'>;
    }
  >;
}>;

type RecommendedForYouWidgetParams<THit extends NonNullable<object> = BaseHit> =
  {
    /**
     * CSS selector or `HTMLElement` to insert the widget into.
     */
    container: string | HTMLElement;

    /**
     * Templates to customize the widget.
     */
    templates?: RecommendedForYouTemplates<THit>;

    /**
     * CSS classes to add to the widget elements.
     */
    cssClasses?: RecommendedForYouCSSClasses;
  };

export type RecommendedForYouWidget = WidgetFactory<
  RecommendedForYouWidgetDescription & {
    $$widgetType: 'ais.recommendedForYou';
  },
  RecommendedForYouConnectorParams,
  RecommendedForYouWidgetParams
>;

export default (function recommendedForYou<
  THit extends NonNullable<object> = BaseHit,
>(
  widgetParams: RecommendedForYouWidgetParams<THit> &
    RecommendedForYouConnectorParams<THit>
) {
  const {
    container,
    limit,
    queryParameters,
    threshold,
    escapeHTML,
    transformItems,
    templates = {},
    cssClasses = {},
  } = widgetParams || {};

  if (!container) {
    throw new Error(withUsage('The `container` option is required.'));
  }

  const containerNode = getContainerNode(container);

  const specializedRenderer = createRenderer({
    containerNode,
    cssClasses,
    renderState: {},
    templates,
  });

  const makeWidget = connectRecommendedForYou(specializedRenderer, () =>
    render(null, containerNode)
  );

  return {
    ...makeWidget({
      limit,
      queryParameters,
      threshold,
      escapeHTML,
      transformItems,
    }),
    $$widgetType: 'ais.recommendedForYou',
  };
} satisfies RecommendedForYouWidget);
