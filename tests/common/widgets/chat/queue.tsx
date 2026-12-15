import { createSearchClient } from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import userEvent from '@testing-library/user-event';
import { Chat } from 'instantsearch-core/internal';

import { createDefaultWidgetParams, openChat } from './utils';

import type { ChatWidgetSetup, ReactChatWidgetParams } from '.';
import type { Act, TestOptions } from '../../common';
import type { UIMessageChunk } from 'instantsearch.js';

// Each reply stays open until the test ends it.
async function setupChatWithOpenReplies(
  setup: ChatWidgetSetup,
  act: Act,
  getWidgetParams: (
    chat: Chat<any>
  ) => Parameters<ChatWidgetSetup>[0]['widgetParams'] = (chat) => ({
    javascript: createDefaultWidgetParams(chat),
    react: createDefaultWidgetParams(chat),
    vue: createDefaultWidgetParams(chat),
  })
) {
  const replies: Array<ReadableStreamDefaultController<UIMessageChunk>> = [];
  const sendMessages = jest.fn(
    ({ abortSignal }: { abortSignal?: AbortSignal }) =>
      Promise.resolve(
        new ReadableStream<UIMessageChunk>({
          start(controller) {
            controller.enqueue({
              type: 'start',
              messageId: `assistant-${replies.length + 1}`,
            });
            replies.push(controller);
            // Like a fetch body: a stopped request errors its stream.
            abortSignal?.addEventListener('abort', () => {
              const error = new Error('The operation was aborted.');
              error.name = 'AbortError';
              controller.error(error);
            });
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

  await setup({
    instantSearchOptions: {
      indexName: 'indexName',
      searchClient: createSearchClient(),
    },
    widgetParams: getWidgetParams(chat),
  });

  await openChat(act);

  const getTextarea = () =>
    document.querySelector<HTMLTextAreaElement>('.ais-ChatPrompt-textarea')!;
  const settle = () =>
    act(async () => {
      await wait(0);
      await wait(0);
      await wait(0);
    });
  const pressEnter = async () => {
    userEvent.type(getTextarea(), '{enter}');
    await settle();
  };
  const send = async (text: string) => {
    userEvent.type(getTextarea(), text);
    await settle();
    await pressEnter();
  };
  const getQueuedTexts = () =>
    Array.from(document.querySelectorAll('.ais-ChatMessage--queued')).map(
      (bubble) => bubble.querySelector('.ais-ChatMessage-message')!.textContent
    );
  const getRemoveButton = (text: string) =>
    document.querySelector<HTMLButtonElement>(
      `.ais-ChatMessage-removeQueued[aria-label="Remove queued message: ${text}"]`
    )!;
  const getSendNowButton = (text: string) =>
    document.querySelector<HTMLButtonElement>(
      `.ais-ChatMessage-sendQueuedNow[aria-label="Send queued message now: ${text}"]`
    )!;
  const getSubmitButton = () =>
    document.querySelector<HTMLButtonElement>('.ais-ChatPrompt-submit')!;
  const getSentTexts = () =>
    chat.messages
      .filter((message) => message.role === 'user')
      .map((message) => (message.parts[0] as { text: string }).text);

  return {
    chat,
    replies,
    sendMessages,
    getTextarea,
    settle,
    pressEnter,
    send,
    getQueuedTexts,
    getRemoveButton,
    getSendNowButton,
    getSubmitButton,
    getSentTexts,
  };
}

export function createQueueTests(
  setup: ChatWidgetSetup,
  { act }: Required<TestOptions>
) {
  describe('queue', () => {
    test('shows messages sent while a reply runs at the end of the log, and sends them after the reply', async () => {
      const {
        chat,
        replies,
        sendMessages,
        getTextarea,
        settle,
        send,
        getQueuedTexts,
        getSentTexts,
      } = await setupChatWithOpenReplies(setup, act);

      await send('first');
      expect(chat.status).toBe('streaming');

      await send('second');
      await send('third');

      // Enter queued them instead of stopping the reply.
      expect(chat.status).toBe('streaming');
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(getQueuedTexts()).toEqual(['second', 'third']);
      expect(getTextarea()).toHaveValue('');

      const queued = Array.from(
        document.querySelectorAll('.ais-ChatMessage--queued')
      );
      expect(
        Array.from(
          document.querySelector('[role="log"] .ais-ChatMessages-content')!
            .children
        ).slice(-2)
      ).toEqual(queued);
      expect(
        queued.map((bubble) => [
          bubble.getAttribute('data-role'),
          bubble.textContent,
        ])
      ).toEqual([
        ['user', 'Queuedsecond'],
        ['user', 'Queuedthird'],
      ]);

      await act(async () => {
        replies[0].enqueue({ type: 'finish' });
        replies[0].close();
      });
      await settle();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(getQueuedTexts()).toEqual(['third']);
      expect(getSentTexts()).toEqual(['first', 'second']);
    });

    test('sends a queued message right away and leaves the rest of the queue', async () => {
      const {
        chat,
        replies,
        sendMessages,
        settle,
        send,
        getQueuedTexts,
        getSendNowButton,
        getSentTexts,
      } = await setupChatWithOpenReplies(setup, act);

      await send('first');
      await send('second');
      await send('third');
      expect(getQueuedTexts()).toEqual(['second', 'third']);

      Array.from(document.querySelectorAll('.ais-ChatMessage--queued')).forEach(
        (bubble) => {
          expect(
            bubble.querySelectorAll('.ais-ChatMessage-action')
          ).toHaveLength(2);
        }
      );

      userEvent.click(getSendNowButton('second'));
      await settle();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(chat.status).toBe('streaming');
      expect(getSentTexts()).toEqual(['first', 'second']);
      expect(getQueuedTexts()).toEqual(['third']);

      await act(async () => {
        replies[1].enqueue({ type: 'finish' });
        replies[1].close();
      });
      await settle();

      expect(sendMessages).toHaveBeenCalledTimes(3);
      expect(getSentTexts()).toEqual(['first', 'second', 'third']);
    });

    test('sends the last queued message right away and moves focus to the one before it', async () => {
      const { settle, send, getQueuedTexts, getSendNowButton, getSentTexts } =
        await setupChatWithOpenReplies(setup, act);

      await send('first');
      await send('second');
      await send('third');

      userEvent.click(getSendNowButton('third'));
      await settle();

      expect(getSentTexts()).toEqual(['first', 'third']);
      expect(getQueuedTexts()).toEqual(['second']);
      expect(getSendNowButton('second')).toHaveFocus();
    });

    test('sends only the chosen message when the same Send now spot is clicked twice', async () => {
      const { settle, send, getQueuedTexts, getSentTexts } =
        await setupChatWithOpenReplies(setup, act);
      const getLastSendNowButton = () =>
        Array.from(
          document.querySelectorAll<HTMLButtonElement>(
            '.ais-ChatMessage-sendQueuedNow'
          )
        ).pop()!;

      await send('first');
      await send('second');
      await send('third');

      userEvent.click(getLastSendNowButton());
      await settle();
      expect(getLastSendNowButton().getAttribute('aria-label')).toBe(
        'Send queued message now: second'
      );
      // The second click of a double click carries detail 2.
      userEvent.click(getLastSendNowButton(), undefined, { clickCount: 1 });
      await settle();

      expect(getSentTexts()).toEqual(['first', 'third']);
      expect(getQueuedTexts()).toEqual(['second']);
    });

    test('removes a queued message and moves focus to the next one, then to the composer', async () => {
      const {
        replies,
        sendMessages,
        getTextarea,
        settle,
        send,
        getQueuedTexts,
        getRemoveButton,
        getSentTexts,
      } = await setupChatWithOpenReplies(setup, act);

      await send('first');
      await send('second');
      await send('third');

      userEvent.click(getRemoveButton('second'));
      await settle();

      expect(getQueuedTexts()).toEqual(['third']);
      expect(getRemoveButton('third')).toHaveFocus();

      userEvent.click(getRemoveButton('third'));
      await settle();

      expect(getQueuedTexts()).toEqual([]);
      expect(getTextarea()).toHaveFocus();

      await act(async () => {
        replies[0].enqueue({ type: 'finish' });
        replies[0].close();
      });
      await settle();

      // A removed message is never sent.
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(getSentTexts()).toEqual(['first']);
    });

    test('queues the typed text from the Send button while a reply runs', async () => {
      const {
        chat,
        sendMessages,
        getTextarea,
        settle,
        send,
        getQueuedTexts,
        getSubmitButton,
      } = await setupChatWithOpenReplies(setup, act);

      await send('first');

      expect(getSubmitButton()).toHaveAttribute('aria-label', 'Stop response');

      userEvent.type(getTextarea(), 'second');
      await settle();

      expect(getSubmitButton()).toHaveAttribute('aria-label', 'Send message');
      expect(getSubmitButton()).toBeEnabled();

      userEvent.click(getSubmitButton());
      await settle();

      expect(chat.status).toBe('streaming');
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(getQueuedTexts()).toEqual(['second']);
      expect(getTextarea()).toHaveValue('');
      expect(getSubmitButton()).toHaveAttribute('aria-label', 'Stop response');
    });

    test('does nothing on Enter with an empty input, and stops from the button', async () => {
      const {
        chat,
        sendMessages,
        settle,
        pressEnter,
        send,
        getQueuedTexts,
        getSubmitButton,
      } = await setupChatWithOpenReplies(setup, act);

      await send('first');
      await send('second');

      await pressEnter();

      expect(chat.status).toBe('streaming');
      expect(getQueuedTexts()).toEqual(['second']);

      const stopButton = getSubmitButton();
      expect(stopButton).toHaveAttribute('aria-label', 'Stop response');
      expect(stopButton).toBeEnabled();

      userEvent.click(stopButton);
      await settle();

      // Stop pauses the queue: the waiting message stays and is not sent.
      expect(chat.status).toBe('ready');
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(getQueuedTexts()).toEqual(['second']);
    });

    test("shows the chat's own queue, whatever the messages props say", async () => {
      const messagesProps = {
        queuedMessages: [{ id: 'other', text: 'not queued' }],
        onRemoveQueuedMessage: jest.fn(),
      };
      const reactMessagesProps: NonNullable<
        ReactChatWidgetParams['messagesProps']
      > = {
        // @ts-expect-error the chat owns its queue
        queuedMessages: messagesProps.queuedMessages,
        onRemoveQueuedMessage: messagesProps.onRemoveQueuedMessage,
      };
      const { send, settle, getQueuedTexts, getRemoveButton } =
        await setupChatWithOpenReplies(setup, act, (chat) => ({
          javascript: createDefaultWidgetParams(chat),
          react: {
            ...createDefaultWidgetParams(chat),
            messagesProps: reactMessagesProps,
          },
          vue: { ...createDefaultWidgetParams(chat), messagesProps },
        }));

      await send('first');

      expect(getQueuedTexts()).toEqual([]);

      await send('second');

      expect(getQueuedTexts()).toEqual(['second']);

      userEvent.click(getRemoveButton('second'));
      await settle();

      expect(getQueuedTexts()).toEqual([]);
      expect(messagesProps.onRemoveQueuedMessage).not.toHaveBeenCalled();
    });
  });
}
