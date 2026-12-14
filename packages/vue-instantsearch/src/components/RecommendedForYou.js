import { createRecommendedForYouComponent } from 'instantsearch-ui-components';
import { connectRecommendedForYou } from 'instantsearch.js/es/connectors/index';

import { createSuitMixin } from '../mixins/suit';
import { createWidgetMixin } from '../mixins/widget';
import { Fragment, getScopedSlot, renderReactCompat } from '../util/vue-compat';

import AisCarousel from './Carousel';

function mapClassNames(classNames) {
  if (!classNames) {
    return undefined;
  }
  return {
    root: classNames['ais-RecommendedForYou'],
    emptyRoot: classNames['ais-RecommendedForYou--empty'],
    title: classNames['ais-RecommendedForYou-title'],
    container: classNames['ais-RecommendedForYou-container'],
    list: classNames['ais-RecommendedForYou-list'],
    item: classNames['ais-RecommendedForYou-item'],
  };
}

export default {
  name: 'AisRecommendedForYou',
  mixins: [
    createWidgetMixin(
      { connector: connectRecommendedForYou },
      { $$widgetType: 'ais.recommendedForYou' }
    ),
    createSuitMixin({ name: 'RecommendedForYou' }),
  ],
  props: {
    limit: {
      type: Number,
      required: false,
      default: undefined,
    },
    threshold: {
      type: Number,
      required: false,
      default: undefined,
    },
    queryParameters: {
      type: Object,
      required: false,
      default: undefined,
    },
    escapeHTML: {
      type: Boolean,
      required: false,
      default: undefined,
    },
    transformItems: {
      type: Function,
      required: false,
      default: undefined,
    },
    layout: {
      type: String,
      required: false,
      default: 'list',
      validator: (value) => ['list', 'carousel'].indexOf(value) !== -1,
    },
  },
  computed: {
    widgetParams() {
      return {
        limit: this.limit,
        threshold: this.threshold,
        queryParameters: this.queryParameters,
        escapeHTML: this.escapeHTML,
        transformItems: this.transformItems,
      };
    },
  },
  render: renderReactCompat(function (h) {
    const RecommendedForYouUiComponent = createRecommendedForYouComponent({
      createElement: h,
      Fragment,
    });

    const items = this.state ? this.state.items : [];
    const sendEvent = this.state ? this.state.sendEvent : () => {};

    const defaultSlot = getScopedSlot(this, 'default');
    const itemSlot = getScopedSlot(this, 'item');
    const headerSlot = getScopedSlot(this, 'header');
    const emptySlot = getScopedSlot(this, 'empty');

    // Like `AisHits`, the default slot replaces the whole widget body when
    // it's the only slot provided.
    if (defaultSlot && !itemSlot && !headerSlot && !emptySlot) {
      return h(
        'section',
        { className: this.suit() },
        defaultSlot({ items, sendEvent })
      );
    }

    return h(RecommendedForYouUiComponent, {
      items,
      status: this.instantSearchInstance.status,
      sendEvent,
      classNames: mapClassNames(this.classNames),
      // Scoped slots are forwarded as the shared component's `*Component`
      // props; `undefined` keeps the shared defaults.
      itemComponent:
        itemSlot && ((props) => itemSlot({ item: props.item, sendEvent })),
      headerComponent:
        headerSlot &&
        ((props) =>
          headerSlot({
            items: props.items,
            translations: props.translations,
            classNames: props.classNames,
          })),
      emptyComponent: emptySlot && (() => emptySlot({})),
      // A Vue child component (own hook context) rendered as the shared
      // component's layout; `undefined` keeps the shared default list layout.
      layout: this.layout === 'carousel' ? AisCarousel : undefined,
    });
  }),
};
