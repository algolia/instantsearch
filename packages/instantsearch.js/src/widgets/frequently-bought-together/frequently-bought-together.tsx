/** @jsx h */

import { createFrequentlyBoughtTogetherComponent } from 'instantsearch-ui-components';
import { Fragment, h, render } from 'preact';

import TemplateComponent from '../../components/Template/Template';
import connectFrequentlyBoughtTogether from '../../connectors/frequently-bought-together/connectFrequentlyBoughtTogether';
import { prepareTemplateProps } from '../../lib/templating';
import {
  getContainerNode,
  createDocumentationMessageGenerator,
} from '../../lib/utils';

import type {
  FrequentlyBoughtTogetherWidgetDescription,
  FrequentlyBoughtTogetherConnectorParams,
  FrequentlyBoughtTogetherRenderState,
} from '../../connectors/frequently-bought-together/connectFrequentlyBoughtTogether';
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
  FrequentlyBoughtTogetherProps as FrequentlyBoughtTogetherUiProps,
} from 'instantsearch-ui-components';

const withUsage = createDocumentationMessageGenerator({
  name: 'frequently-bought-together',
});

const FrequentlyBoughtTogether = createFrequentlyBoughtTogetherComponent({
  createElement: h,
  Fragment,
});

const renderer =
  <THit extends NonNullable<object> = BaseHit>({
    renderState,
    cssClasses,
    containerNode,
    templates,
  }: {
    containerNode: HTMLElement;
    cssClasses: FrequentlyBoughtTogetherCSSClasses;
    renderState: {
      templateProps?: PreparedTemplateProps<
        Required<FrequentlyBoughtTogetherTemplates<THit>>
      >;
      components?: {
        headerComponent: FrequentlyBoughtTogetherUiProps<Hit>['headerComponent'];
        itemComponent: FrequentlyBoughtTogetherUiProps<Hit>['itemComponent'];
        emptyComponent: FrequentlyBoughtTogetherUiProps<Hit>['emptyComponent'];
        layoutComponent: FrequentlyBoughtTogetherUiProps<Hit<THit>>['layout'];
      };
    };
    templates: FrequentlyBoughtTogetherTemplates<THit>;
  }): Renderer<
    FrequentlyBoughtTogetherRenderState,
    Partial<FrequentlyBoughtTogetherWidgetParams>
  > =>
  ({ items, instantSearchInstance, sendEvent }, isFirstRendering) => {
    if (isFirstRendering) {
      renderState.templateProps = prepareTemplateProps({
        defaultTemplates: {} as unknown as Required<
          FrequentlyBoughtTogetherTemplates<THit>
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
                data={{ cssClasses: data.classNames, items: data.items }}
              />
            )
          : undefined
      ) as FrequentlyBoughtTogetherUiProps<Hit>['headerComponent'];

      const itemComponent: FrequentlyBoughtTogetherUiProps<Hit>['itemComponent'] =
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
      ) as FrequentlyBoughtTogetherUiProps<Hit>['emptyComponent'];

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
      ) as FrequentlyBoughtTogetherUiProps<Hit<THit>>['layout'];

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
      <FrequentlyBoughtTogether
        items={items as Array<Hit<THit>>}
        headerComponent={headerComponent}
        itemComponent={itemComponent}
        sendEvent={sendEvent}
        classNames={cssClasses}
        emptyComponent={emptyComponent}
        layout={layoutComponent}
        status={instantSearchInstance.status}
      />,
      containerNode
    );
  };

export type FrequentlyBoughtTogetherCSSClasses = Partial<RecommendClassNames>;

export type FrequentlyBoughtTogetherTemplates<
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
        NonNullable<
          FrequentlyBoughtTogetherUiProps<Hit<THit>>['headerComponent']
        >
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
      Parameters<
        NonNullable<FrequentlyBoughtTogetherUiProps<Hit<THit>>['layout']>
      >[0],
      'items'
    > & {
      templates: {
        item: FrequentlyBoughtTogetherUiProps<Hit<THit>>['itemComponent'];
      };
      cssClasses: Pick<FrequentlyBoughtTogetherCSSClasses, 'list' | 'item'>;
    }
  >;
}>;

type FrequentlyBoughtTogetherWidgetParams<
  THit extends NonNullable<object> = BaseHit,
> = {
  /**
   * CSS Selector or HTMLElement to insert the widget.
   */
  container: string | HTMLElement;

  /**
   * Templates to use for the widget.
   */
  templates?: FrequentlyBoughtTogetherTemplates<THit>;

  /**
   * CSS classes to add.
   */
  cssClasses?: FrequentlyBoughtTogetherCSSClasses;
};

export type FrequentlyBoughtTogetherWidget = WidgetFactory<
  FrequentlyBoughtTogetherWidgetDescription & {
    $$widgetType: 'ais.frequentlyBoughtTogether';
  },
  FrequentlyBoughtTogetherConnectorParams,
  FrequentlyBoughtTogetherWidgetParams
>;

export default (function frequentlyBoughtTogether<
  THit extends NonNullable<object> = BaseHit,
>(
  widgetParams: FrequentlyBoughtTogetherWidgetParams<THit> &
    FrequentlyBoughtTogetherConnectorParams<THit>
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

  const specializedRenderer = renderer({
    containerNode,
    cssClasses,
    renderState: {},
    templates,
  });

  const makeWidget = connectFrequentlyBoughtTogether(specializedRenderer, () =>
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
    $$widgetType: 'ais.frequentlyBoughtTogether',
  };
} satisfies FrequentlyBoughtTogetherWidget);
