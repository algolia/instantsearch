/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

jest.unmock('instantsearch-core/internal');
import { createSearchClient } from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';

import { mount, nextTick } from '../../../test/utils';
import InstantSearch from '../InstantSearch';
import Task from '../Task';

function createFetch() {
  return jest.fn(() =>
    Promise.resolve(
      new Response(JSON.stringify({ output: { answer: 42 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  );
}

it('keeps the widget when the parent re-renders with an equal inline transport', async () => {
  const fetch = createFetch();

  const wrapper = mount({
    components: { AisInstantSearch: InstantSearch, AisTask: Task },
    data() {
      return { searchClient: createSearchClient(), count: 0 };
    },
    template: `
      <AisInstantSearch index-name="indexName" :search-client="searchClient">
        <span class="count">{{ count }}</span>
        <AisTask
          ref="task"
          agent-id="agentId"
          task="task"
          :stream="false"
          :transport="{ fetch: $options.fetch, headers: { 'x-custom': 'value' } }"
        >
          <template v-slot="{ output, submit }">
            <button class="submit" @click="submit({ query: 'shoes' })" />
            <output>{{ output && output.answer }}</output>
          </template>
        </AisTask>
      </AisInstantSearch>
    `,
    fetch,
  });

  await wait(0);
  await nextTick();
  const task = wrapper.findComponent(Task);
  const widget = task.vm.widget;

  await wrapper.find('.submit').trigger('click');
  await wait(0);
  await nextTick();
  expect(wrapper.find('output').text()).toBe('42');

  wrapper.vm.count += 1;
  await nextTick();

  expect(wrapper.find('.count').text()).toBe('1');
  expect(task.vm.widget).toBe(widget);
  expect(wrapper.find('output').text()).toBe('42');
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('submits with the new task and agent after their props change', async () => {
  const fetch = createFetch();
  const searchClient = createSearchClient();

  const wrapper = mount({
    components: { AisInstantSearch: InstantSearch, AisTask: Task },
    data() {
      return { searchClient, agentId: 'agentId', task: 'task' };
    },
    template: `
      <AisInstantSearch index-name="indexName" :search-client="searchClient">
        <AisTask
          :agent-id="agentId"
          :task="task"
          :stream="false"
          :transport="{ fetch: $options.fetch }"
        >
          <template v-slot="{ output, submit }">
            <button class="submit" @click="submit({ query: 'shoes' })" />
            <output>{{ output && output.answer }}</output>
          </template>
        </AisTask>
      </AisInstantSearch>
    `,
    fetch,
  });

  await wait(0);
  await nextTick();

  wrapper.vm.agentId = 'otherAgentId';
  wrapper.vm.task = 'otherTask';
  await wait(0);
  await nextTick();

  await wrapper.find('.submit').trigger('click');
  await wait(0);
  await nextTick();

  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, request] = fetch.mock.calls[0];
  expect(url).toBe(
    'https://appId.algolia.net/agent-studio/1/agents/otherAgentId/tasks'
  );
  expect(JSON.parse(request.body)).toEqual({
    task: 'otherTask',
    input: { query: 'shoes' },
  });
  expect(wrapper.find('output').text()).toBe('42');
  expect(searchClient.search).not.toHaveBeenCalled();
});
