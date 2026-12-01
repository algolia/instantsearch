import { connectTask } from 'instantsearch.js/es/connectors/index';

import { createSuitMixin } from '../mixins/suit';
import { createWidgetMixin } from '../mixins/widget';
import { getScopedSlot, renderCompat } from '../util/vue-compat';
import { createStableWidgetParams } from '../util/widgetParams';

const { isEqualWidgetParams, snapshotWidgetParams } =
  createStableWidgetParams();

export default {
  name: 'AisTask',
  mixins: [
    createWidgetMixin(
      { connector: connectTask, isEqualWidgetParams, snapshotWidgetParams },
      { $$widgetType: 'ais.task' }
    ),
    createSuitMixin({ name: 'Task' }),
  ],
  props: {
    // One of `agentId` / `transport` is required by the connector.
    agentId: { type: String, required: false, default: undefined },
    transport: { type: Object, required: false, default: undefined },
    // One of `task` / `kind` is required by the connector.
    task: { type: String, required: false, default: undefined },
    kind: { type: String, required: false, default: undefined },
    stream: { type: Boolean, required: false, default: undefined },
    timeout: { type: Number, required: false, default: undefined },
    cache: { type: Boolean, required: false, default: undefined },
    analytics: { type: Boolean, required: false, default: undefined },
  },
  computed: {
    widgetParams() {
      return {
        agentId: this.agentId,
        transport: this.transport,
        task: this.task,
        kind: this.kind,
        stream: this.stream,
        timeout: this.timeout,
        cache: this.cache,
        analytics: this.analytics,
      };
    },
  },
  render: renderCompat(function (h) {
    const slot = getScopedSlot(this, 'default');

    if (!this.state || !slot) {
      return null;
    }

    const { output, isLoading, error, submit, abort, invalidate } = this.state;

    return h('div', { class: this.suit() }, [
      slot({ output, isLoading, error, submit, abort, invalidate }),
    ]);
  }),
};
