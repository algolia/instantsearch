/** @jsx h */

import { createDocumentationMessageGenerator } from 'instantsearch-core';
import { createRelatedProductsComponent } from 'instantsearch-ui-components';
import { Fragment, h, render } from 'preact';

import TemplateComponent from '../../components/Template/Template';
import { connectRelatedProducts } from '../../connectors';
import { prepareTemplateProps } from '../../lib/templating';
import { getContainerNode } from '../../lib/utils';

import type {
  RelatedProductsWidgetDescription,
  RelatedProductsConnectorParams,
  RelatedProductsRenderState,
} from '../../connectors';
import type { PreparedTemplateProps } from '../../lib/templating';
import type { Template, TemplateWithBindEvent } from '../../types';
import type {
  WidgetFactory,
  Hit,
  Renderer,
  BaseHit,
  RecommendResponse,
} from 'instantsearch-core';
import type {
  RecommendClassNames,
  RelatedProductsProps as RelatedProductsUiProps,
} from 'instantsearch-ui-components';

const withUsage = createDocumentationMessageGenerator({
  name: 'related-products',
});

const RelatedProducts = createRelatedProductsComponent({
  createElement: h,
  Fragment,
});

type CreateRendererProps<THit extends NonNullable<object> = BaseHit> = {
  containerNode: HTMLElement;
  cssClasses: RelatedProductsCSSClasses;
  renderState: {
    templateProps?: PreparedTemplateProps<RelatedProductsTemplates<THit>>;
    components?: {
      headerComponent: RelatedProductsUiProps<Hit>['headerComponent'];
      itemComponent: RelatedProductsUiProps<Hit>['itemComponent'];
      emptyComponent: RelatedProductsUiProps<Hit>['emptyComponent'];
      layoutComponent: RelatedProductsUiProps<Hit<THit>>['layout'];
    };
  };
  templates: RelatedProductsTemplates<THit>;
};

function createRenderer<THit extends NonNullable<object> = BaseHit>({
  renderState,
  cssClasses,
  containerNode,
  templates,
}: CreateRendererProps<THit>): Renderer<
  RelatedProductsRenderState,
  Partial<RelatedProductsWidgetParams>
> {
  return function renderer(
    { items, instantSearchInstance, sendEvent },
    isFirstRendering
  ) {
    if (isFirstRendering) {
      renderState.templateProps = prepareTemplateProps({
        defaultTemplates: {} as unknown as Required<
          RelatedProductsTemplates<THit>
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
      ) as RelatedProductsUiProps<Hit>['headerComponent'];

      const itemComponent: RelatedProductsUiProps<Hit>['itemComponent'] =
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
      ) as RelatedProductsUiProps<Hit>['emptyComponent'];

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
      ) as RelatedProductsUiProps<Hit<THit>>['layout'];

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
      <RelatedProducts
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

export type RelatedProductsCSSClasses = Partial<RecommendClassNames>;

export type RelatedProductsTemplates<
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
        NonNullable<RelatedProductsUiProps<Hit<THit>>['headerComponent']>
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
      Parameters<NonNullable<RelatedProductsUiProps<Hit<THit>>['layout']>>[0],
      'items'
    > & {
      templates: {
        item: RelatedProductsUiProps<Hit<THit>>['itemComponent'];
      };
      cssClasses: Pick<RelatedProductsCSSClasses, 'list' | 'item'>;
    }
  >;
}>;

type RelatedProductsWidgetParams<THit extends NonNullable<object> = BaseHit> = {
  /**
   * CSS selector or `HTMLElement` to insert the widget into.
   */
  container: string | HTMLElement;

  /**
   * Templates to customize the widget.
   */
  templates?: RelatedProductsTemplates<THit>;

  /**
   * CSS classes to add to the widget elements.
   */
  cssClasses?: RelatedProductsCSSClasses;
};

export type RelatedProductsWidget = WidgetFactory<
  RelatedProductsWidgetDescription & {
    $$widgetType: 'ais.relatedProducts';
  },
  RelatedProductsConnectorParams,
  RelatedProductsWidgetParams
>;

export default (function relatedProducts<
  THit extends NonNullable<object> = BaseHit,
>(
  widgetParams: RelatedProductsWidgetParams<THit> &
    RelatedProductsConnectorParams<THit>
) {
  const {
    container,
    objectIDs,
    limit,
    queryParameters,
    fallbackParameters,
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

  const makeWidget = connectRelatedProducts(specializedRenderer, () =>
    render(null, containerNode)
  );

  return {
    ...makeWidget({
      objectIDs,
      limit,
      queryParameters,
      fallbackParameters,
      threshold,
      escapeHTML,
      transformItems,
    }),
    $$widgetType: 'ais.relatedProducts',
  };
} satisfies RelatedProductsWidget);
