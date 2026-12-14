import { createSearchClient } from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import userEvent from '@testing-library/user-event';
import { Chat } from 'instantsearch-core/internal';

import type { PromptSuggestionsWidgetSetup } from '.';
import type { TestOptions } from '../../common';
import type { MockSearchClient } from '@instantsearch/mocks';
import type { SearchResponse, UIMessageChunk } from 'instantsearch.js';

// The connector debounces the fetch that follows a results change by 300ms.
const DEBOUNCE_MS = 300;

const SUGGESTIONS = ['Suggestion A', 'Suggestion B'];

function textStreamResponse(suggestions: string[]): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(JSON.stringify({ suggestions })));
      controller.close();
    },
  });
  return {
    ok: true,
    status: 200,
    headers: {
      get: (name: string) =>
        name.toLowerCase() === 'content-type'
          ? 'text/plain; charset=utf-8'
          : null,
    },
    body,
  } as unknown as Response;
}

function createResultsClient() {
  return createSearchClient({
    search: jest.fn(() =>
      Promise.resolve({
        results: [
          {
            hits: [{ objectID: '1', name: 'Product 1' }],
            nbHits: 1,
            page: 0,
            nbPages: 1,
            hitsPerPage: 20,
            processingTimeMS: 1,
            query: '',
            params: '',
            index: 'indexName',
          },
        ] as unknown as Array<SearchResponse<any>>,
      })
    ) as MockSearchClient['search'],
  });
}

/**
 * A chat whose replies stay open until the test ends, so the send it accepts
 * leaves it busy for the rest of the test.
 */
function createChatWithOpenReply() {
  const sendMessages = jest.fn(() =>
    Promise.resolve(
      new ReadableStream<UIMessageChunk>({
        start(controller) {
          controller.enqueue({ type: 'start', messageId: 'assistant-1' });
        },
      })
    )
  );
  const chat = new Chat({
    persistence: false,
    transport: {
      sendMessages,
      reconnectToStream: jest.fn(() => Promise.resolve(null)),
    },
  });

  return { chat, sendMessages };
}

export function createQueueTests(
  setup: PromptSuggestionsWidgetSetup,
  { act }: Required<TestOptions>
) {
  describe('queue', () => {
    test('leaves the pills enabled while the chat is busy, and queues a click instead of refusing it', async () => {
      const searchClient = createResultsClient();
      global.fetch = jest.fn(() =>
        Promise.resolve(textStreamResponse(SUGGESTIONS))
      ) as unknown as typeof fetch;
      const { chat, sendMessages } = createChatWithOpenReply();

      await setup({
        instantSearchOptions: { indexName: 'indexName', searchClient },
        widgetParams: {
          javascript: { agentId: 'test-agent-id', chat },
          react: { agentId: 'test-agent-id', chat },
          vue: { agentId: 'test-agent-id', chat },
        },
      });

      await act(async () => {
        await wait(DEBOUNCE_MS + 50);
      });

      const getPills = () =>
        Array.from(
          document.querySelectorAll<HTMLButtonElement>(
            '.ais-PromptSuggestions-suggestion'
          )
        );
      const getQueuedTexts = () =>
        Array.from(document.querySelectorAll('.ais-ChatMessage--queued')).map(
          (bubble) => bubble.textContent
        );

      expect(getPills()).toHaveLength(SUGGESTIONS.length);

      await act(async () => {
        userEvent.click(getPills()[0]);
        await wait(0);
      });

      expect(chat.status).not.toBe('ready');
      expect(getPills()[0]).toBeEnabled();

      await act(async () => {
        userEvent.click(getPills()[1]);
        await wait(0);
        await wait(0);
      });

      // The second click queued instead of sending: the chat was mid-reply.
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(chat.status).not.toBe('ready');
      expect(getQueuedTexts()).toEqual([
        expect.stringContaining('Suggestion B'),
      ]);
      expect(getPills()[1]).toBeEnabled();
    });
  });
}
