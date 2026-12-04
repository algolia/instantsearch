/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { mount } from '../../../test/utils';
import { __setState } from '../../mixins/widget';
import Task from '../Task';
import '../../../test/utils/sortedHtmlSerializer';

jest.mock('../../mixins/widget');

const defaultProps = {
  agentId: 'agentId',
  task: 'task',
};

function createState(overrides = {}) {
  return {
    output: undefined,
    isLoading: false,
    error: undefined,
    submit: jest.fn(),
    abort: jest.fn(),
    invalidate: jest.fn(),
    widgetParams: defaultProps,
    ...overrides,
  };
}

function mountWithSlot(slot) {
  return mount({
    components: { AisTask: Task },
    data() {
      return { props: defaultProps };
    },
    template: `
      <AisTask v-bind="props">
        ${slot}
      </AisTask>
    `,
  });
}

it('maps props to widgetParams', () => {
  const transport = { api: '/tasks' };
  const wrapper = mount(Task, {
    propsData: {
      transport,
      kind: 'summary',
      stream: false,
      timeout: 1000,
      cache: false,
      analytics: false,
    },
  });

  expect(wrapper.vm.widgetParams).toEqual({
    agentId: undefined,
    transport,
    task: undefined,
    kind: 'summary',
    stream: false,
    timeout: 1000,
    cache: false,
    analytics: false,
  });
});

it('leaves unset boolean props undefined so connector defaults apply', () => {
  const wrapper = mount(Task, { propsData: defaultProps });

  expect(wrapper.vm.widgetParams.stream).toBeUndefined();
  expect(wrapper.vm.widgetParams.cache).toBeUndefined();
  expect(wrapper.vm.widgetParams.analytics).toBeUndefined();
});

it('renders nothing without a default slot', () => {
  __setState(createState({ output: { answer: 42 } }));

  const wrapper = mount(Task, { propsData: defaultProps });

  expect(wrapper).vueToHaveEmptyHTML();
});

it('renders nothing without state', () => {
  __setState(null);

  const wrapper = mountWithSlot(`
    <template v-slot="{ output }">
      <span>{{ output }}</span>
    </template>
  `);

  expect(wrapper).vueToHaveEmptyHTML();
});

it('exposes the render state to the default slot', () => {
  const error = new Error('failed');
  __setState(createState({ output: { answer: 42 }, isLoading: true, error }));

  const wrapper = mountWithSlot(`
    <template v-slot="{ output, isLoading, error }">
      <output>{{ output.answer }}</output>
      <span class="loading">{{ isLoading }}</span>
      <span class="error">{{ error.message }}</span>
    </template>
  `);

  expect(wrapper.find('.ais-Task').exists()).toBe(true);
  expect(wrapper.find('output').text()).toBe('42');
  expect(wrapper.find('.loading').text()).toBe('true');
  expect(wrapper.find('.error').text()).toBe('failed');
});

it('exposes submit, abort, and invalidate to the default slot', async () => {
  const state = createState();
  __setState(state);

  const wrapper = mountWithSlot(`
    <template v-slot="{ submit, abort, invalidate }">
      <button class="submit" @click="submit({ query: 'shoes' })" />
      <button class="abort" @click="abort()" />
      <button class="invalidate" @click="invalidate()" />
    </template>
  `);

  await wrapper.find('.submit').trigger('click');
  await wrapper.find('.abort').trigger('click');
  await wrapper.find('.invalidate').trigger('click');

  expect(state.submit).toHaveBeenCalledWith({ query: 'shoes' });
  expect(state.abort).toHaveBeenCalledTimes(1);
  expect(state.invalidate).toHaveBeenCalledTimes(1);
});
