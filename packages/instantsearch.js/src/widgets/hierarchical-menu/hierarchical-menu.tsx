/** @jsx h */

import { connectHierarchicalMenu } from 'instantsearch-core';
import { createDocumentationMessageGenerator } from 'instantsearch-core/internal';
import { suitComponent as component } from 'instantsearch-core/internal';
import {
  createHierarchicalMenuComponent,
  cx,
} from 'instantsearch-ui-components';
import { Fragment, h, render } from 'preact';

import TemplateComponent from '../../components/Template/Template';
import { prepareTemplateProps } from '../../lib/templating';
import {
  focusInputByValue,
  getContainerNode,
  shouldRefineFromItemClick,
} from '../../lib/utils';

import defaultTemplates from './defaultTemplates';

import type { PreparedTemplateProps } from '../../lib/templating';
import type { Template, ComponentCSSClasses } from '../../types';
import type {
  HierarchicalMenuItem,
  HierarchicalMenuConnectorParams,
  HierarchicalMenuRenderState,
  HierarchicalMenuWidgetDescription,
} from 'instantsearch-core';
import type {
  TransformItems,
  WidgetFactory,
  RendererOptions,
  SortBy,
} from 'instantsearch-core';
import type { HierarchicalMenuItemComponentProps } from 'instantsearch-ui-components';

const withUsage = createDocumentationMessageGenerator({
  name: 'hierarchical-menu',
});
const suit = component('HierarchicalMenu');

export type HierarchicalMenuTemplates = Partial<{
  /**
   * Item template, provided with `name`, `count`, `isRefined`, `url` data properties.
   */
  item: Template<{
    name: string;
    count: number;
    isRefined: boolean;
    url: string;
    label: string;
    cssClasses: HierarchicalMenuCSSClasses;
  }>;
  /**
   * Template used for the show more text, provided with `isShowingMore` data property.
   */
  showMoreText: Template<{ isShowingMore: boolean }>;
}>;

export type HierarchicalMenuCSSClasses = Partial<{
  /**
   * CSS class to add to the root element.
   */
  root: string | string[];
  /**
   * CSS class to add to the root element when no refinements.
   */
  noRefinementRoot: string | string[];
  /**
   * CSS class to add to the list element.
   */
  list: string | string[];
  /**
   * CSS class to add to the child list element.
   */
  childList: string | string[];
  /**
   * CSS class to add to each item element.
   */
  item: string | string[];
  /**
   * CSS class to add to each selected item element.
   */
  selectedItem: string | string[];
  /**
   * CSS class to add to each parent item element.
   */
  parentItem: string | string[];
  /**
   * CSS class to add to each link (when using the default template).
   */
  link: string | string[];
  /**
   * CSS class to add to the link of each selected item element (when using the default template).
   */
  selectedItemLink: string | string[];
  /**
   * CSS class to add to each label (when using the default template).
   */
  label: string | string[];
  /**
   * CSS class to add to each count element (when using the default template).
   */
  count: string | string[];
  /**
   * CSS class to add to the show more element.
   */
  showMore: string | string[];
  /**
   * CSS class to add to the disabled show more element.
   */
  disabledShowMore: string | string[];
}>;

export type HierarchicalMenuComponentCSSClasses =
  ComponentCSSClasses<HierarchicalMenuCSSClasses>;

export type HierarchicalMenuComponentTemplates =
  Required<HierarchicalMenuTemplates>;

export type HierarchicalMenuWidgetParams = {
  /**
   * CSS Selector or HTMLElement to insert the widget.
   */
  container: string | HTMLElement;
  /**
   * Array of attributes to use to generate the hierarchy of the menu.
   */
  attributes: string[];
  /**
   * Separator used in the attributes to separate level values.
   */
  separator?: string;
  /**
   * Prefix path to use if the first level is not the root level.
   */
  rootPath?: string;
  /**
   * Show the siblings of the selected parent level of the current refined value.
   *
   * With `showParentLevel` set to `true` (default):
   * - Parent lvl0
   *   - **lvl1**
   *     - **lvl2**
   *     - lvl2
   *     - lvl2
   *   - lvl 1
   *   - lvl 1
   * - Parent lvl0
   * - Parent lvl0
   *
   * With `showParentLevel` set to `false`:
   * - Parent lvl0
   *   - **lvl1**
   *     - **lvl2**
   * - Parent lvl0
   * - Parent lvl0
   */
  showParentLevel?: boolean;
  /**
   * Max number of values to display.
   */
  limit?: number;
  /**
   * Whether to display the "show more" button.
   */
  showMore?: boolean;
  /**
   * Max number of values to display when showing more.
   * does not impact the root level.
   */
  showMoreLimit?: number;
  /**
   * How to sort refinements. Possible values: `count|isRefined|name:asc|name:desc`.
   * You can also use a sort function that behaves like the standard Javascript [compareFunction](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort#Syntax).
   */
  sortBy?: SortBy<HierarchicalMenuItem>;
  /**
   * Function to transform the items passed to the templates.
   */
  transformItems?: TransformItems<HierarchicalMenuItem>;
  /**
   * Templates to use for the widget.
   */
  templates?: HierarchicalMenuTemplates;
  /**
   * CSS classes to add to the wrapping elements.
   */
  cssClasses?: HierarchicalMenuCSSClasses;
};

const HierarchicalMenuUiComponent = createHierarchicalMenuComponent({
  createElement: h,
  Fragment,
});

const renderer = ({
  cssClasses,
  userCssClasses,
  containerNode,
  showMore,
  templates,
  renderState,
}: {
  cssClasses: HierarchicalMenuComponentCSSClasses;
  userCssClasses: HierarchicalMenuCSSClasses;
  containerNode: HTMLElement;
  showMore: boolean;
  templates: HierarchicalMenuTemplates;
  renderState: {
    templateProps?: PreparedTemplateProps<HierarchicalMenuTemplates>;
  };
}) => {
  // The value of the item refined from a click, to restore the focus on its
  // input after rendering.
  let lastRefinedValue: string | undefined = undefined;
  // Latest render values, read by the item component so that it keeps the
  // same identity across renders (a new one would remount every item).
  let current: Pick<HierarchicalMenuRenderState, 'refine' | 'createURL'>;

  const itemComponent = ({
    item,
    className,
    children,
    childList,
  }: HierarchicalMenuItemComponentProps) => (
    <li
      className={className}
      onClick={(originalEvent) => {
        if (shouldRefineFromItemClick(originalEvent, item.isRefined)) {
          lastRefinedValue = item.value;
          current.refine(item.value);
        }
      }}
    >
      {templates.item !== undefined ? (
        <TemplateComponent
          // Remount when the item changes, so that uncontrolled inputs in
          // custom templates (e.g. `defaultChecked`) reflect it.
          key={`${item.isRefined}/${item.count}`}
          {...renderState.templateProps!}
          templateKey="item"
          rootTagName="fragment"
          data={{
            ...item,
            url: current.createURL(item.value),
            cssClasses,
          }}
        />
      ) : (
        children
      )}
      {childList}
    </li>
  );

  return (
    {
      createURL,
      items,
      refine,
      isShowingMore,
      toggleShowMore,
      canToggleShowMore,
    }: HierarchicalMenuRenderState &
      RendererOptions<HierarchicalMenuConnectorParams>,
    isFirstRendering: boolean
  ) => {
    if (isFirstRendering) {
      renderState.templateProps =
        prepareTemplateProps<HierarchicalMenuTemplates>({
          defaultTemplates,
          templates,
        });
      return;
    }

    current = { refine, createURL };

    render(
      <HierarchicalMenuUiComponent
        items={items}
        createURL={createURL}
        itemComponent={itemComponent}
        showMore={showMore}
        canToggleShowMore={canToggleShowMore}
        isShowingMore={isShowingMore}
        onToggleShowMore={toggleShowMore}
        showMoreTextComponent={({ isShowingMore: isShowingMoreText }) => (
          <TemplateComponent
            {...renderState.templateProps!}
            templateKey="showMoreText"
            rootTagName="fragment"
            data={{ isShowingMore: isShowingMoreText }}
          />
        )}
        classNames={userCssClasses}
      />,
      containerNode
    );

    if (lastRefinedValue !== undefined) {
      focusInputByValue(containerNode, lastRefinedValue);
      lastRefinedValue = undefined;
    }
  };
};

export type HierarchicalMenuWidget = WidgetFactory<
  HierarchicalMenuWidgetDescription & { $$widgetType: 'ais.hierarchicalMenu' },
  HierarchicalMenuConnectorParams,
  HierarchicalMenuWidgetParams
>;

const hierarchicalMenu: HierarchicalMenuWidget = function hierarchicalMenu(
  widgetParams
) {
  const {
    container,
    attributes,
    separator,
    rootPath,
    showParentLevel,
    limit,
    showMore = false,
    showMoreLimit,
    sortBy,
    transformItems,
    templates = {},
    cssClasses: userCssClasses = {},
  } = widgetParams || {};

  if (!container) {
    throw new Error(withUsage('The `container` option is required.'));
  }

  const containerNode = getContainerNode(container);

  const cssClasses = {
    root: cx(suit(), userCssClasses.root),
    noRefinementRoot: cx(
      suit({ modifierName: 'noRefinement' }),
      userCssClasses.noRefinementRoot
    ),
    list: cx(suit({ descendantName: 'list' }), userCssClasses.list),
    childList: cx(
      suit({ descendantName: 'list', modifierName: 'child' }),
      userCssClasses.childList
    ),
    item: cx(suit({ descendantName: 'item' }), userCssClasses.item),
    selectedItem: cx(
      suit({ descendantName: 'item', modifierName: 'selected' }),
      userCssClasses.selectedItem
    ),
    parentItem: cx(
      suit({ descendantName: 'item', modifierName: 'parent' }),
      userCssClasses.parentItem
    ),
    link: cx(suit({ descendantName: 'link' }), userCssClasses.link),
    selectedItemLink: cx(
      suit({ descendantName: 'link', modifierName: 'selected' }),
      userCssClasses.selectedItemLink
    ),
    label: cx(suit({ descendantName: 'label' }), userCssClasses.label),
    count: cx(suit({ descendantName: 'count' }), userCssClasses.count),
    showMore: cx(suit({ descendantName: 'showMore' }), userCssClasses.showMore),
    disabledShowMore: cx(
      suit({ descendantName: 'showMore', modifierName: 'disabled' }),
      userCssClasses.disabledShowMore
    ),
  };

  const specializedRenderer = renderer({
    cssClasses,
    userCssClasses,
    containerNode,
    templates,
    showMore,
    renderState: {},
  });

  const makeWidget = connectHierarchicalMenu(specializedRenderer, () =>
    render(null, containerNode)
  );

  return {
    ...makeWidget({
      attributes,
      separator,
      rootPath,
      showParentLevel,
      limit,
      showMore,
      showMoreLimit,
      sortBy,
      transformItems,
    }),
    $$widgetType: 'ais.hierarchicalMenu',
  };
};

export default hierarchicalMenu;
