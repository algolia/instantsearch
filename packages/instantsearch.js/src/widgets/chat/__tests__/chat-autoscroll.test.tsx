/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
import { createSearchClient } from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils/wait';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';

import { instantsearch } from '../../../index.es';
import chat from '../chat';

// Replace the stick-to-bottom hook with a spy so we can assert the widget asks
// to scroll to the bottom while streaming. The real hook drives scrolling from
// a height-only ResizeObserver, which doesn't fire for content that grows
// horizontally (e.g. a carousel) — the effect under test is what re-pins on
// every message/status update instead.
jest.mock('../../../lib/useStickToBottom', () => {
  const scrollToBottom = jest.fn();
  const useStickToBottom = jest.fn(() => ({
    scrollRef: { current: null },
    contentRef: { current: null },
    scrollToBottom,
    isAtBottom: true,
  }));
  return {
    __esModule: true,
    useStickToBottom,
    scrollToBottomSpy: scrollToBottom,
    useStickToBottomSpy: useStickToBottom,
  };
});

const {
  scrollToBottomSpy,
  useStickToBottomSpy,
}: {
  scrollToBottomSpy: jest.Mock;
  useStickToBottomSpy: jest.Mock;
} = jest.requireMock('../../../lib/useStickToBottom');

const STREAM = [
  '{"type":"start","messageId":"a1"}',
  '{"type":"start-step"}',
  '{"type":"text-start","id":"t1"}',
  '{"type":"text-delta","id":"t1","delta":"Hello"}',
  '{"type":"text-delta","id":"t1","delta":" world"}',
  '{"type":"text-end","id":"t1"}',
  '{"type":"finish-step"}',
  '{"type":"finish"}',
  '[DONE]',
]
  .map((data) => `data: ${data}\n\n`)
  .join('');

describe('chat auto-scroll while streaming', () => {
  beforeEach(() => {
    scrollToBottomSpy.mockClear();
    useStickToBottomSpy.mockClear();
  });

  test('forwards scrollOptions to the stick-to-bottom hook', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const search = instantsearch({
      indexName: 'indexName',
      searchClient: createSearchClient(),
    });

    search.addWidgets([
      chat({
        container,
        disableTriggerValidation: true,
        scrollOptions: { autoScroll: false },
        transport: {
          fetch: () =>
            Promise.resolve(
              new Response(STREAM, {
                headers: { 'Content-Type': 'text/event-stream' },
              })
            ),
        },
      }),
    ]);

    search.start();
    await wait(0);

    expect(useStickToBottomSpy).toHaveBeenCalledWith({
      initial: 'smooth',
      resize: 'smooth',
      autoScroll: false,
    });
  });

  test('scrolls to a submitted message, then preserves position while streaming', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const search = instantsearch({
      indexName: 'indexName',
      searchClient: createSearchClient(),
    });

    search.addWidgets([
      chat({
        container,
        disableTriggerValidation: true,
        transport: {
          fetch: () =>
            Promise.resolve(
              new Response(STREAM, {
                headers: { 'Content-Type': 'text/event-stream' },
              })
            ),
        },
      }),
    ]);

    search.start();
    await wait(0);

    const prompt = container.querySelector('textarea')!;
    userEvent.type(prompt, 'hi{enter}');

    await waitFor(() => {
      expect(scrollToBottomSpy).toHaveBeenCalledWith();
      expect(scrollToBottomSpy).toHaveBeenCalledWith({
        preserveScrollPosition: true,
      });
    });
  });
});
