/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { createSearchClient } from '@instantsearch/mocks';
import { createInstantSearchTestWrapper, wait } from '@instantsearch/testutils';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useEffect } from 'react';

import { useTask } from '../useTask';

function createFetch() {
  return jest.fn((_url: RequestInfo | URL, _init?: RequestInit) =>
    Promise.resolve(
      new Response(JSON.stringify({ output: { answer: 42 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  );
}

describe('useTask', () => {
  test('returns the connector render state', async () => {
    const wrapper = createInstantSearchTestWrapper({
      searchClient: createSearchClient(),
    });
    const { result } = renderHook(
      () =>
        useTask({
          agentId: 'agentId',
          task: 'task',
          transport: { fetch: createFetch() },
        }),
      { wrapper }
    );

    // Initial render state from manual `getWidgetRenderState`
    expect(result.current).toEqual({
      output: undefined,
      isLoading: false,
      error: undefined,
      submit: expect.any(Function),
      abort: expect.any(Function),
      invalidate: expect.any(Function),
    });
  });

  test('updates the render state with the submitted task output', async () => {
    const wrapper = createInstantSearchTestWrapper({
      searchClient: createSearchClient(),
    });
    const fetch = createFetch();
    const { result } = renderHook(
      () =>
        useTask<{ answer: number }>({
          agentId: 'agentId',
          task: 'task',
          stream: false,
          transport: { fetch },
        }),
      { wrapper }
    );

    let output: { answer: number } | undefined;
    await act(async () => {
      output = await result.current.submit({ query: 'shoes' });
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(output).toEqual({ answer: 42 });
    await waitFor(() => {
      expect(result.current.output).toEqual({ answer: 42 });
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  test('submits to the new task after the props change', async () => {
    const wrapper = createInstantSearchTestWrapper({
      searchClient: createSearchClient(),
    });
    const fetch = createFetch();
    const { result, rerender } = renderHook(
      ({ task }: { task: string }) =>
        useTask<{ answer: number }>({
          agentId: 'agentId',
          task,
          stream: false,
          transport: { fetch },
        }),
      { wrapper, initialProps: { task: 'task1' } }
    );
    await act(async () => {
      await wait(0);
    });

    rerender({ task: 'task2' });
    await act(async () => {
      await wait(0);
    });

    let output: { answer: number } | undefined;
    await act(async () => {
      output = await result.current.submit({ query: 'shoes' });
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toEqual({
      task: 'task2',
      input: { query: 'shoes' },
    });
    expect(output).toEqual({ answer: 42 });
    await waitFor(() => {
      expect(result.current.output).toEqual({ answer: 42 });
    });
  });

  test('submits to the new task from an effect on the props change', async () => {
    const wrapper = createInstantSearchTestWrapper({
      searchClient: createSearchClient(),
    });
    const fetch = createFetch();
    const outputs: Array<{ answer: number } | undefined> = [];
    const { rerender } = renderHook(
      ({ task }: { task: string }) => {
        const { submit } = useTask<{ answer: number }>({
          agentId: 'agentId',
          task,
          stream: false,
          transport: { fetch },
        });

        useEffect(() => {
          if (task === 'task2') {
            submit({ query: 'shoes' }).then((output) => outputs.push(output));
          }
        }, [task, submit]);
      },
      { wrapper, initialProps: { task: 'task1' } }
    );
    await act(async () => {
      await wait(0);
    });

    await act(async () => {
      rerender({ task: 'task2' });
      await wait(0);
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toEqual({
      task: 'task2',
      input: { query: 'shoes' },
    });
    expect(outputs).toEqual([{ answer: 42 }]);
  });
});
