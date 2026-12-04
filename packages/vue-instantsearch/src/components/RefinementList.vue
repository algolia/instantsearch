<script>
import { connectRefinementList } from 'instantsearch-core';
import {
  createRefinementListComponent,
  createSearchBoxComponent,
} from 'instantsearch-ui-components';

import { createPanelConsumerMixin } from '../mixins/panel';
import { createSuitMixin } from '../mixins/suit';
import { createWidgetMixin } from '../mixins/widget';
import { getSearchBoxClassNames } from '../util/searchBoxClassNames';
import {
  Fragment,
  getScopedSlot,
  renderReactCompat,
  renderScopedSlot,
} from '../util/vue-compat';

const noop = () => {};

export default {
  name: 'AisRefinementList',
  mixins: [
    createSuitMixin({ name: 'RefinementList' }),
    createWidgetMixin(
      {
        connector: connectRefinementList,
      },
      {
        $$widgetType: 'ais.refinementList',
      }
    ),
    createPanelConsumerMixin(),
  ],
  props: {
    attribute: {
      type: String,
      required: true,
    },
    searchable: {
      type: Boolean,
      default: undefined,
    },
    searchablePlaceholder: {
      type: String,
      required: false,
      default: 'Search here…',
    },
    operator: {
      default: 'or',
      validator(value) {
        return value === 'and' || value === 'or';
      },
      required: false,
    },
    limit: {
      type: Number,
      required: false,
      default: undefined,
    },
    showMoreLimit: {
      type: Number,
      required: false,
      default: undefined,
    },
    showMore: {
      type: Boolean,
      required: false,
      default: false,
    },
    showMoreButtonLabel: {
      type: String,
      required: false,
      default: undefined,
    },
    sortBy: {
      type: [Array, Function],
      required: false,
      default: undefined,
    },
    transformItems: {
      type: Function,
      required: false,
      default: undefined,
    },
  },
  created() {
    this.searchInputRef = { current: null };
  },
  data() {
    return {
      searchForFacetValuesQuery: '',
    };
  },
  computed: {
    searchForFacetValues: {
      get() {
        return this.searchForFacetValuesQuery;
      },
      set(value) {
        this.state.searchForItems(value);
        this.searchForFacetValuesQuery = value;
      },
    },
    toggleShowMore() {
      return this.state.toggleShowMore || noop;
    },
    items() {
      return this.state.items.map((item) =>
        Object.assign({}, item, {
          _highlightResult: {
            item: {
              value: item.highlighted,
            },
          },
        })
      );
    },
    widgetParams() {
      return {
        attribute: this.attribute,
        operator: this.operator,
        limit: this.limit,
        showMore: this.showMore,
        showMoreLimit: this.showMoreLimit,
        sortBy: this.sortBy,
        transformItems: this.transformItems,
      };
    },
  },
  methods: {
    refine(value) {
      this.state.refine(value);
      this.searchForFacetValuesQuery = '';
    },
  },
  render: renderReactCompat(function (h) {
    if (!this.state) {
      return null;
    }

    // An empty slot renders the default content, like `<slot>` does.
    const defaultSlotContent = renderScopedSlot(
      getScopedSlot(this, 'default'),
      {
        items: this.items,
        refine: this.refine,
        searchForItems: this.state.searchForItems,
        searchForItemsQuery: this.searchForFacetValuesQuery,
        toggleShowMore: this.toggleShowMore,
        canToggleShowMore: this.state.canToggleShowMore,
        isShowingMore: this.state.isShowingMore,
        createURL: this.state.createURL,
        isFromSearch: this.state.isFromSearch,
        canRefine: this.state.canRefine,
        sendEvent: this.state.sendEvent,
      }
    );
    if (defaultSlotContent !== undefined) {
      return h(
        'div',
        {
          className: [
            this.suit(),
            this.items.length === 0 && this.suit('', 'noRefinement'),
          ],
        },
        [defaultSlotContent]
      );
    }

    const itemSlot = getScopedSlot(this, 'item');
    const noResults = renderScopedSlot(getScopedSlot(this, 'noResults'), {
      query: this.searchForFacetValues,
    });
    const showMoreLabel = renderScopedSlot(
      getScopedSlot(this, 'showMoreLabel'),
      { isShowingMore: this.state.isShowingMore }
    );

    const RefinementList = createRefinementListComponent({
      createElement: h,
      Fragment,
    });
    const SearchBox = createSearchBoxComponent({
      createElement: h,
      Fragment,
    });
    const onSearchInput = (event) => {
      this.searchForFacetValues = event.target.value;
    };

    return h(RefinementList, {
      items: this.items,
      onRefine: (item) => this.refine(item.value),
      isFromSearch: this.state.isFromSearch,
      searchBoxComponent: this.searchable
        ? () =>
            h(SearchBox, {
              value: this.searchForFacetValues,
              placeholder: this.searchablePlaceholder,
              inputRef: this.searchInputRef,
              inputProps: {
                onInput: onSearchInput,
                onCompositionEnd: onSearchInput,
              },
              onReset: () => {
                this.searchForFacetValues = '';
              },
              classNames: getSearchBoxClassNames(this.classNames),
              translations: { inputAriaLabel: 'Search for filters' },
            })
        : undefined,
      showNoResults: Boolean(
        this.searchable && this.state.isFromSearch && this.items.length === 0
      ),
      noResultsComponent: noResults && (() => noResults),
      itemComponent:
        itemSlot &&
        (({ item, className, children }) => {
          const content = renderScopedSlot(itemSlot, {
            item,
            refine: this.refine,
            createURL: this.state.createURL,
          });
          return h('li', { className, key: item.value }, [
            content === undefined ? children : content,
          ]);
        }),
      showMore: this.showMore,
      canToggleShowMore: this.state.canToggleShowMore,
      isShowingMore: this.state.isShowingMore,
      onToggleShowMore: this.toggleShowMore,
      showMoreTextComponent: showMoreLabel && (() => showMoreLabel),
      translations: { showMoreButtonLabel: this.showMoreButtonLabel },
      classNames: this.classNames && {
        root: this.classNames['ais-RefinementList'],
        noRefinementRoot: this.classNames['ais-RefinementList--noRefinement'],
        searchBox: this.classNames['ais-RefinementList-searchBox'],
        noResults: this.classNames['ais-RefinementList-noResults'],
        list: this.classNames['ais-RefinementList-list'],
        item: this.classNames['ais-RefinementList-item'],
        selectedItem: this.classNames['ais-RefinementList-item--selected'],
        label: this.classNames['ais-RefinementList-label'],
        checkbox: this.classNames['ais-RefinementList-checkbox'],
        labelText: this.classNames['ais-RefinementList-labelText'],
        count: this.classNames['ais-RefinementList-count'],
        showMore: this.classNames['ais-RefinementList-showMore'],
        disabledShowMore:
          this.classNames['ais-RefinementList-showMore--disabled'],
      },
    });
  }),
};
</script>
