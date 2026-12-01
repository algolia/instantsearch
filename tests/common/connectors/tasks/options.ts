import { createSearchClient } from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';

import { skippableDescribe } from '../../common';

import type { TasksConnectorSetup } from '.';
import type { SetupOptions, TestOptions } from '../../common';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createFetch(
  respond: (signal: AbortSignal) => Promise<Response> = () =>
    Promise.resolve(jsonResponse({ output: { answer: 42 } }))
) {
  return jest.fn(
    (_url: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
      respond(init!.signal!)
  );
}

function hangUntilAborted(signal: AbortSignal): Promise<Response> {
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => {
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}

export function createOptionsTests(
  setup: TasksConnectorSetup,
  { act, skippedTests }: Required<TestOptions>
) {
  skippableDescribe('options', skippedTests, () => {
    test('renders an idle state without triggering a search', async () => {
      const searchClient = createSearchClient();
      const options: SetupOptions<TasksConnectorSetup> = {
        instantSearchOptions: { indexName: 'indexName', searchClient },
        widgetParams: {
          agentId: 'agentId',
          task: 'task',
          transport: { fetch: createFetch() },
        },
      };

      await setup(options);

      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('false');
      expect(screen.getByTestId('Tasks-output')).toHaveTextContent('');

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).not.toHaveBeenCalled();
    });

    test('submits the input and renders the output', async () => {
      const fetch = createFetch();
      const options: SetupOptions<TasksConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
        },
        widgetParams: {
          agentId: 'agentId',
          task: 'task',
          stream: false,
          transport: { fetch },
          submitInput: { query: 'shoes' },
        },
      };

      await setup(options);

      await act(async () => {
        userEvent.click(screen.getByTestId('Tasks-submit'));
        await wait(0);
      });

      expect(fetch).toHaveBeenCalledTimes(1);
      const [url, request] = fetch.mock.calls[0];
      expect(url).toBe(
        'https://appId.algolia.net/agent-studio/1/agents/agentId/tasks'
      );
      expect(JSON.parse(request!.body as string)).toEqual({
        task: 'task',
        input: { query: 'shoes' },
      });
      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('false');
      expect(screen.getByTestId('Tasks-output')).toHaveTextContent(
        '{"answer":42}'
      );
    });

    test('forwards the cache and analytics opt-outs', async () => {
      const fetch = createFetch();
      const options: SetupOptions<TasksConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
        },
        widgetParams: {
          agentId: 'agentId',
          task: 'task',
          stream: false,
          cache: false,
          analytics: false,
          transport: { fetch },
        },
      };

      await setup(options);

      await act(async () => {
        userEvent.click(screen.getByTestId('Tasks-submit'));
        await wait(0);
      });

      expect(fetch.mock.calls[0][0]).toBe(
        'https://appId.algolia.net/agent-studio/1/agents/agentId/tasks?cache=false&analytics=false'
      );
    });

    test('surfaces the status and body of a failed request', async () => {
      const errorBody = {
        message: 'Input blocked by guardrails',
        details: { category: 'competitors' },
      };
      const options: SetupOptions<TasksConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
        },
        widgetParams: {
          agentId: 'agentId',
          task: 'task',
          transport: {
            fetch: createFetch(() =>
              Promise.resolve(jsonResponse(errorBody, 422))
            ),
          },
        },
      };

      await setup(options);

      await act(async () => {
        userEvent.click(screen.getByTestId('Tasks-submit'));
        await wait(0);
      });

      expect(
        JSON.parse(screen.getByTestId('Tasks-error').textContent ?? '')
      ).toEqual({
        name: 'TaskHttpError',
        message: 'HTTP error 422: Input blocked by guardrails',
        status: 422,
        body: errorBody,
      });
      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('false');
    });

    test('fails with a TimeoutError once `timeout` elapses', async () => {
      const fetch = createFetch(hangUntilAborted);
      const options: SetupOptions<TasksConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
        },
        widgetParams: {
          agentId: 'agentId',
          task: 'task',
          timeout: 10,
          transport: { fetch },
        },
      };

      await setup(options);

      await act(async () => {
        userEvent.click(screen.getByTestId('Tasks-submit'));
        await wait(0);
      });

      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('true');

      await act(async () => {
        await wait(20);
      });

      expect(fetch.mock.calls[0][1]!.signal!.aborted).toBe(true);
      expect(
        JSON.parse(screen.getByTestId('Tasks-error').textContent ?? '')
      ).toEqual(
        expect.objectContaining({
          name: 'TimeoutError',
          message: 'Task request timed out after 10ms',
        })
      );
      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('false');
    });

    test('aborts an in-flight request without an error', async () => {
      const fetch = createFetch(hangUntilAborted);
      const options: SetupOptions<TasksConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
        },
        widgetParams: {
          agentId: 'agentId',
          task: 'task',
          transport: { fetch },
        },
      };

      await setup(options);

      await act(async () => {
        userEvent.click(screen.getByTestId('Tasks-submit'));
        await wait(0);
      });

      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('true');

      await act(async () => {
        userEvent.click(screen.getByTestId('Tasks-abort'));
        await wait(0);
      });

      expect(fetch.mock.calls[0][1]!.signal!.aborted).toBe(true);
      expect(screen.getByTestId('Tasks-isLoading')).toHaveTextContent('false');
      expect(screen.getByTestId('Tasks-error')).toHaveTextContent('');
    });
  });
}
