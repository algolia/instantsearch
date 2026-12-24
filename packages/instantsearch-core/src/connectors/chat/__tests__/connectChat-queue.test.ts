/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { createSearchClient } from '@instantsearch/mocks';
import { waitFor } from '@testing-library/dom';
import algoliasearchHelper from 'algoliasearch-helper';

import { createInitOptions } from '../../../../test/createWidget';
import { Chat } from '../../../lib/chat';
import connectChat from '../connectChat';

import type { UIMessage, UIMessageChunk } from '../../../lib/ai-lite';
import type { ChatConnectorParams } from '../connectChat';

describe('connectChat queue for sends made while a reply runs', () => {
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

  type Reply = {
    enqueue: (chunk: UIMessageChunk) => void;
    close: () => void;
    error: (error: Error) => void;
  };

  // Each reply stays open until the test ends it. Like a fetch body, an open
  // reply fails with an `AbortError` when its request is aborted.
  // `builtChat` lets the connector build the chat over a `fetch` transport,
  // instead of receiving one.
  function setup(
    widgetParams: Partial<ChatConnectorParams> = {},
    chatOptions: Partial<ConstructorParameters<typeof Chat<UIMessage>>[0]> = {},
    {
      builtChat = false,
      transport: builtTransport,
      pendingReconnect = false,
    }: {
      builtChat?: boolean;
      transport?: Record<string, unknown>;
      pendingReconnect?: boolean;
    } = {}
  ) {
    const replies: Reply[] = [];
    const openReply = <TChunk>(
      encode: (chunk: UIMessageChunk) => TChunk,
      abortSignal?: AbortSignal | null
    ) =>
      new ReadableStream<TChunk>({
        start(controller) {
          controller.enqueue(
            encode({
              type: 'start',
              messageId: `assistant-${replies.length + 1}`,
            })
          );
          replies.push({
            enqueue: (chunk) => controller.enqueue(encode(chunk)),
            close: () => controller.close(),
            error: (error) => controller.error(error),
          });
          abortSignal?.addEventListener('abort', () => {
            const error = new Error('The operation was aborted.');
            error.name = 'AbortError';
            controller.error(error);
          });
        },
      });
    const sendMessages = jest.fn(
      ({ abortSignal }: { abortSignal?: AbortSignal }) =>
        Promise.resolve(openReply((chunk) => chunk, abortSignal))
    );
    let resolveReconnect: (() => void) | undefined;
    const reconnectToStream = jest.fn(() => {
      if (!pendingReconnect) {
        return Promise.resolve(openReply((chunk) => chunk));
      }
      return new Promise<ReadableStream<UIMessageChunk>>((resolve) => {
        resolveReconnect = () => resolve(openReply((chunk) => chunk));
      });
    });
    const encoder = new TextEncoder();
    const fetchMock = jest.fn(
      (_url: string, init: { signal?: AbortSignal | null; body: string }) =>
        Promise.resolve(
          new Response(
            openReply(
              (chunk) => encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`),
              init.signal
            ),
            { headers: { 'Content-Type': 'text/event-stream' } }
          )
        )
    );
    const renderFn = jest.fn();
    const widget = connectChat(renderFn)({
      ...(builtChat
        ? {
            transport: { api: '/api', fetch: fetchMock, ...builtTransport },
            persistence: false,
          }
        : {
            chat: new Chat<UIMessage>({
              persistence: false,
              transport: { sendMessages, reconnectToStream } as any,
              ...chatOptions,
            }),
          }),
      disableTriggerValidation: true,
      ...widgetParams,
    } as ChatConnectorParams);
    const helper = algoliasearchHelper(createSearchClient(), '');
    widget.init(createInitOptions({ helper }));
    const chat = widget.chatInstance;
    const requests = builtChat ? fetchMock : sendMessages;
    const reinit = () => {
      widget.dispose();
      widget.init(createInitOptions({ helper }));
    };

    const getRenderState = () =>
      widget.getWidgetRenderState(createInitOptions({ helper }));
    const sentMessages = (call: number): UIMessage[] =>
      builtChat
        ? JSON.parse(fetchMock.mock.calls[call][1].body).messages
        : (
            sendMessages.mock.calls[call][0] as unknown as {
              messages: UIMessage[];
            }
          ).messages;
    const sentTexts = () =>
      requests.mock.calls.map((_: unknown, call: number) => {
        const lastUser = [...sentMessages(call)]
          .reverse()
          .find((message) => message.role === 'user');
        return (lastUser?.parts[0] as { text: string } | undefined)?.text;
      });
    const queuedTexts = () =>
      getRenderState().queuedMessages.map((message) => message.text);
    const endReply = (index: number) => {
      replies[index].enqueue({ type: 'finish' });
      replies[index].close();
    };
    const finishReply = async (index: number) => {
      endReply(index);
      // A queued message may start the next reply straight away.
      await waitFor(() =>
        expect(chat.status === 'ready' || replies.length > index + 1).toBe(true)
      );
      await tick();
    };
    const startFirstReply = async (text = 'first') => {
      getRenderState().sendMessage({ text });
      await waitFor(() => expect(chat.status).toBe('streaming'));
    };
    const lastRenderedQueue = () =>
      renderFn.mock.calls[renderFn.mock.calls.length - 1][0].queuedMessages.map(
        (message: { text?: string }) => message.text
      );
    // Runs in the same task as the status change, before any deferred work.
    const onceReady = (callback: () => void) => {
      let done = false;
      chat['~registerStatusCallback'](() => {
        if (!done && chat.status === 'ready') {
          done = true;
          callback();
        }
      });
    };

    return {
      chat,
      widget,
      replies,
      renderFn,
      sendMessages: requests,
      sentMessages,
      lastRenderedQueue,
      reinit,
      sentTexts,
      queuedTexts,
      getRenderState,
      resolveReconnect: () => resolveReconnect?.(),
      endReply,
      finishReply,
      startFirstReply,
      onceReady,
    };
  }

  it('sends straight away when the chat is idle and nothing waits', async () => {
    const { getRenderState, sentTexts, sendMessages } = setup();

    getRenderState().sendMessage(
      { text: 'first' },
      { headers: { 'x-test': 'yes' } }
    );
    await waitFor(() => expect(sentTexts()).toEqual(['first']));

    expect(getRenderState().queuedMessages).toEqual([]);
    expect(sendMessages.mock.calls[0][0]).toEqual(
      expect.objectContaining({ headers: { 'x-test': 'yes' } })
    );
  });

  it('queues a send made while a reply runs and shows it, without sending it', async () => {
    const { getRenderState, sentTexts, renderFn, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    await tick();

    expect(sentTexts()).toEqual(['first']);
    expect(getRenderState().queuedMessages).toEqual([
      { id: expect.any(String), text: 'second' },
    ]);
    expect(renderFn.mock.calls[renderFn.mock.calls.length - 1][0]).toEqual(
      expect.objectContaining({
        queuedMessages: [{ id: expect.any(String), text: 'second' }],
      })
    );
    expect(
      getRenderState().messages.filter((message) => message.role === 'user')
    ).toHaveLength(1);
  });

  it('queues a send made before the reply starts streaming', async () => {
    const { getRenderState, sentTexts, queuedTexts } = setup();

    getRenderState().sendMessage({ text: 'first' });
    getRenderState().sendMessage({ text: 'second' });
    await tick();

    expect(sentTexts()).toEqual(['first']);
    expect(queuedTexts()).toEqual(['second']);
  });

  it('gives each queued message its own id', async () => {
    const { getRenderState, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'same' });
    getRenderState().sendMessage({ text: 'same' });

    const [one, two] = getRenderState().queuedMessages;
    expect(one.id).not.toBe(two.id);
  });

  it('sends queued messages one at a time, in order, as each reply ends', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().sendMessage({ text: 'third' });

    await finishReply(0);
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    expect(queuedTexts()).toEqual(['third']);

    await finishReply(1);
    await waitFor(() =>
      expect(sentTexts()).toEqual(['first', 'second', 'third'])
    );
    expect(getRenderState().queuedMessages).toEqual([]);
  });

  it('sends one message when the end of a reply is notified several times', async () => {
    const {
      chat,
      getRenderState,
      sendMessages,
      sentTexts,
      queuedTexts,
      endReply,
      startFirstReply,
      onceReady,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().sendMessage({ text: 'third' });
    onceReady(() => {
      chat.messages = [...chat.messages];
      chat.messages = [...chat.messages];
    });
    endReply(0);
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    await tick();
    await tick();

    expect(sendMessages).toHaveBeenCalledTimes(2);
    expect(queuedTexts()).toEqual(['third']);
  });

  it('never sends a removed message', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().sendMessage({ text: 'third' });
    const [second] = getRenderState().queuedMessages;
    getRenderState().removeQueuedMessage(second.id);

    expect(queuedTexts()).toEqual(['third']);

    await finishReply(0);
    await finishReply(1);

    expect(sentTexts()).toEqual(['first', 'third']);
  });

  it('ignores a remove for a message that already started sending', async () => {
    const {
      chat,
      getRenderState,
      sendMessages,
      sentTexts,
      queuedTexts,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().sendMessage({ text: 'third' });
    const [second] = getRenderState().queuedMessages;
    await finishReply(0);
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));

    getRenderState().removeQueuedMessage(second.id);
    getRenderState().removeQueuedMessage('unknown');
    await tick();

    expect(chat.status).toBe('streaming');
    expect(sendMessages).toHaveBeenCalledTimes(2);
    expect(queuedTexts()).toEqual(['third']);
    expect(
      getRenderState()
        .messages.filter((message) => message.role === 'user')
        .map((message) => (message.parts[0] as { text: string }).text)
    ).toEqual(['first', 'second']);
  });

  it('pauses on Stop: nothing sends and the waiting messages stay visible', async () => {
    const { getRenderState, sentTexts, queuedTexts, chat, startFirstReply } =
      setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    await getRenderState().stop();
    await tick();
    await tick();

    expect(chat.status).toBe('ready');
    expect(sentTexts()).toEqual(['first']);
    expect(queuedTexts()).toEqual(['second']);
  });

  it('sends nothing when Stop lands as the reply ends', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      endReply,
      startFirstReply,
      onceReady,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    onceReady(() => {
      getRenderState().stop();
    });
    endReply(0);
    await tick();
    await tick();
    await tick();

    expect(sentTexts()).toEqual(['first']);
    expect(queuedTexts()).toEqual(['second']);
  });

  it('pauses when the reply ends in an error, until the next send', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      chat,
      replies,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    replies[0].error(new Error('disconnected'));
    await waitFor(() => expect(chat.status).toBe('error'));
    await tick();

    expect(sentTexts()).toEqual(['first']);
    expect(queuedTexts()).toEqual(['second']);

    getRenderState().clearError();
    await tick();
    expect(sentTexts()).toEqual(['first']);

    getRenderState().sendMessage({ text: 'third' });
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    expect(queuedTexts()).toEqual(['third']);
  });

  it('starts a paused queue again on the next send, from the top', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    await getRenderState().stop();
    await tick();

    getRenderState().sendMessage({ text: 'third' });
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    expect(queuedTexts()).toEqual(['third']);

    await finishReply(1);
    await waitFor(() =>
      expect(sentTexts()).toEqual(['first', 'second', 'third'])
    );
  });

  describe('send now', () => {
    it('stops the running reply and sends the chosen message next', async () => {
      const {
        getRenderState,
        sendMessages,
        sentTexts,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('sends the chosen message now while a resumed reply is open', async () => {
      const { getRenderState, sentTexts, queuedTexts, replies } = setup({
        resume: true,
      });
      await waitFor(() => expect(replies).toHaveLength(1));
      await waitFor(() => expect(getRenderState().status).toBe('streaming'));
      getRenderState().sendMessage({ text: 'second' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('sends the chosen message now while a resumed request is pending', async () => {
      const { getRenderState, sentTexts, queuedTexts, resolveReconnect } =
        setup({ resume: true }, {}, { pendingReconnect: true });
      await waitFor(() => expect(getRenderState().status).toBe('submitted'));
      getRenderState().sendMessage({ text: 'second' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['second']));
      expect(queuedTexts()).toEqual([]);
      resolveReconnect();
    });

    it('sends the chosen message now while request preparation is pending', async () => {
      let prepareCalls = 0;
      let releaseFirstPrepare: (() => void) | undefined;
      const created = setup(
        {},
        {},
        {
          builtChat: true,
          transport: {
            prepareSendMessagesRequest: (params: {
              id: string;
              messageId?: string;
              trigger: string;
              messages: UIMessage[];
              body?: Record<string, unknown>;
            }) => {
              prepareCalls += 1;
              const prepared = {
                body: {
                  id: params.id,
                  messageId: params.messageId,
                  trigger: params.trigger,
                  messages: params.messages,
                  ...params.body,
                },
              };
              if (prepareCalls === 1) {
                return new Promise((resolve) => {
                  releaseFirstPrepare = () => resolve(prepared);
                });
              }
              return prepared;
            },
          },
        }
      );
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(prepareCalls).toBe(1));
      expect(created.chat.status).toBe('submitted');
      created.getRenderState().sendMessage({ text: 'second' });
      const [second] = created.getRenderState().queuedMessages;

      created.getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(created.sentTexts()).toEqual(['second']));
      expect(created.queuedTexts()).toEqual([]);
      expect(created.sendMessages).toHaveBeenCalledTimes(1);

      releaseFirstPrepare!();
      await tick();
      expect(created.sendMessages).toHaveBeenCalledTimes(1);
      expect(created.chat.status).toBe('streaming');
    });

    it('omits the stopped user message from the chosen request when preparation is pending', async () => {
      let prepareCalls = 0;
      let releaseFirstPrepare: (() => void) | undefined;
      const created = setup(
        {},
        {},
        {
          builtChat: true,
          transport: {
            prepareSendMessagesRequest: (params: {
              id: string;
              messageId?: string;
              trigger: string;
              messages: UIMessage[];
              body?: Record<string, unknown>;
            }) => {
              prepareCalls += 1;
              const prepared = {
                body: {
                  id: params.id,
                  messageId: params.messageId,
                  trigger: params.trigger,
                  messages: params.messages,
                  ...params.body,
                },
              };
              if (prepareCalls === 1) {
                return new Promise((resolve) => {
                  releaseFirstPrepare = () => resolve(prepared);
                });
              }
              return prepared;
            },
          },
        }
      );
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(prepareCalls).toBe(1));
      expect(created.chat.status).toBe('submitted');
      created.getRenderState().sendMessage({ text: 'second' });
      const [second] = created.getRenderState().queuedMessages;

      created.getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(created.sentTexts()).toEqual(['second']));
      expect(
        created
          .sentMessages(0)
          .filter((message) => message.role === 'user')
          .map((message) => (message.parts[0] as { text: string }).text)
      ).toEqual(['second']);
      expect(
        created
          .getRenderState()
          .messages.some(
            (message) =>
              message.role === 'user' &&
              (message.parts[0] as { text?: string }).text === 'first'
          )
      ).toBe(false);
      expect(created.sendMessages).toHaveBeenCalledTimes(1);

      releaseFirstPrepare!();
      await tick();
      expect(created.sendMessages).toHaveBeenCalledTimes(1);
      expect(created.chat.status).toBe('streaming');
    });

    it('keeps the stopped user message in history when its reply was already streaming', async () => {
      const { getRenderState, sentTexts, sentMessages, startFirstReply } =
        setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(
        sentMessages(1)
          .filter((message) => message.role === 'user')
          .map((message) => (message.parts[0] as { text: string }).text)
      ).toEqual(['first', 'second']);
    });

    it('does not fetch when request preparation resolves after Stop', async () => {
      let releasePrepare: (() => void) | undefined;
      const created = setup(
        {},
        {},
        {
          builtChat: true,
          transport: {
            prepareSendMessagesRequest: (params: {
              id: string;
              messageId?: string;
              trigger: string;
              messages: UIMessage[];
              body?: Record<string, unknown>;
            }) => {
              const prepared = {
                body: {
                  id: params.id,
                  messageId: params.messageId,
                  trigger: params.trigger,
                  messages: params.messages,
                  ...params.body,
                },
              };
              return new Promise((resolve) => {
                releasePrepare = () => resolve(prepared);
              });
            },
          },
        }
      );
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(releasePrepare).toBeDefined());

      await created.getRenderState().stop();
      await tick();
      expect(created.chat.status).toBe('ready');

      releasePrepare!();
      await tick();
      await tick();

      expect(created.sendMessages).not.toHaveBeenCalled();
      expect(created.chat.status).toBe('ready');
    });

    it('sends the rest of the queue in order behind the chosen message', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['second', 'fourth']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'third', 'second'])
      );
      expect(queuedTexts()).toEqual(['fourth']);

      await finishReply(2);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'third', 'second', 'fourth'])
      );
    });

    it('resumes a queue paused by Stop for the chosen message', async () => {
      const { getRenderState, sentTexts, queuedTexts, startFirstReply } =
        setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('resumes a queue paused by an error', async () => {
      const {
        chat,
        getRenderState,
        replies,
        sentTexts,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      replies[0].error(new Error('disconnected'));
      await waitFor(() => expect(chat.status).toBe('error'));
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('does nothing for an unknown id or a handoff', async () => {
      const {
        chat,
        getRenderState,
        sendMessages,
        sentTexts,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'second' });
      const [second] = getRenderState().queuedMessages;

      // The handoff is the first queued entry, so its internal id is stable
      // here. It is not a message the log lists, so it cannot be sent now.
      getRenderState().sendQueuedMessageNow('queued-0');
      getRenderState().sendQueuedMessageNow('unknown');
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(chat.status).toBe('streaming');
      expect(queuedTexts()).toEqual(['second']);
      expect(second).toBeDefined();
    });

    it('does nothing when nothing is queued', async () => {
      const { getRenderState, sendMessages, chat, startFirstReply } = setup();
      await startFirstReply('first');

      getRenderState().sendQueuedMessageNow('unknown');
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(chat.status).toBe('streaming');
    });

    it('runs a handoff behind a message chosen ahead of it', async () => {
      const { getRenderState, sentTexts, finishReply, startFirstReply } =
        setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'follow-up' });
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
          {
            id: 'card-answer',
            role: 'assistant',
            parts: [{ type: 'text', text: 'card answer' }],
          },
        ],
      });
      const [followUp] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(followUp.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'follow-up']));
      // The reply the message started holds the handoff back.
      expect(
        getRenderState().messages.map((message) => message.id)
      ).not.toContain('card-answer');

      await finishReply(1);
      await waitFor(() =>
        expect(
          getRenderState().messages.map((message) => message.id)
        ).toContain('card-answer')
      );
    });

    it('runs a handoff ahead of the follow-up queued behind it when that follow-up is sent now', async () => {
      const {
        getRenderState,
        sentTexts,
        sendMessages,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
          {
            id: 'card-answer',
            role: 'assistant',
            parts: [{ type: 'text', text: 'card answer' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'follow-up' });
      const [followUp] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(followUp.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'follow-up']));
      const followUpRequest = sendMessages.mock.calls[1][0] as unknown as {
        messages: UIMessage[];
      };
      expect(followUpRequest.messages.map((message) => message.id)).toEqual(
        expect.arrayContaining(['card-question', 'card-answer'])
      );
      expect(getRenderState().queuedMessages).toEqual([]);
      await finishReply(1);
    });

    it('adopts the Result Card conversation before sending the follow-up now to an empty receiving chat', async () => {
      const { getRenderState, sentTexts, sendMessages, resolveReconnect } =
        setup({ resume: true }, {}, { pendingReconnect: true });
      await waitFor(() => expect(getRenderState().status).toBe('submitted'));
      expect(getRenderState().messages).toEqual([]);

      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
          {
            id: 'card-answer',
            role: 'assistant',
            parts: [{ type: 'text', text: 'card answer' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'follow-up' });
      const [followUp] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(followUp.id);

      await waitFor(() => expect(sentTexts()).toEqual(['follow-up']));
      const followUpRequest = sendMessages.mock.calls[0][0] as unknown as {
        chatId: string;
        messages: UIMessage[];
      };
      expect(followUpRequest.chatId).toBe('card-conversation');
      expect(followUpRequest.messages.map((message) => message.id)).toEqual(
        expect.arrayContaining(['card-question', 'card-answer'])
      );
      expect(getRenderState().id).toBe('card-conversation');
      resolveReconnect();
    });

    it('sends an unrelated message chosen ahead of a handoff before the handoff', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
          {
            id: 'card-answer',
            role: 'assistant',
            parts: [{ type: 'text', text: 'card answer' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'follow-up' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['follow-up']);
      expect(
        getRenderState().messages.map((message) => message.id)
      ).not.toContain('card-answer');

      await finishReply(1);
      await waitFor(() =>
        expect(
          getRenderState().messages.map((message) => message.id)
        ).toContain('card-answer')
      );
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'follow-up'])
      );
    });

    it('runs every handoff ahead of the chosen message before it and keeps another message behind it', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        sendMessages,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().adoptConversation({
        id: 'one-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'one-question',
            role: 'user',
            parts: [{ type: 'text', text: 'one question' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'side' });
      getRenderState().adoptConversation({
        id: 'two-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'two-question',
            role: 'user',
            parts: [{ type: 'text', text: 'two question' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'follow-up' });
      const [, followUp] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(followUp.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'follow-up']));
      const followUpRequest = sendMessages.mock.calls[1][0] as unknown as {
        messages: UIMessage[];
      };
      expect(
        followUpRequest.messages
          .map((message) => message.id)
          .filter((id) => id.endsWith('-question'))
      ).toEqual(['one-question', 'two-question']);
      expect(queuedTexts()).toEqual(['side']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'follow-up', 'side'])
      );
      await finishReply(2);
    });

    it('sends the chosen message now when a preceding handoff adopts an unanswered client tool call', async () => {
      const { getRenderState, sentTexts, sendMessages, startFirstReply } =
        setup();
      await startFirstReply('first');
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
          {
            id: 'card-tool',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'adopted-call',
                state: 'input-available',
                input: { q: 'pending' },
              } as any,
            ],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'follow-up' });
      const [followUp] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(followUp.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'follow-up']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
    });

    it('clears an earlier chosen message bypass when a newer selection replaces it', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        replies,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
          {
            id: 'card-tool',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'adopted-call',
                state: 'input-available',
                input: { q: 'pending' },
              } as any,
            ],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'first choice' });
      getRenderState().sendMessage({ text: 'second choice' });
      const [firstChoice, secondChoice] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(firstChoice.id);
      getRenderState().sendQueuedMessageNow(secondChoice.id);

      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second choice'])
      );
      await waitFor(() => expect(replies).toHaveLength(2));
      replies[1].enqueue({
        type: 'tool-input-available',
        toolName: 'search',
        toolCallId: 'reply-call',
        input: {},
      });
      await finishReply(1);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first', 'second choice']);
      expect(queuedTexts()).toEqual(['first choice']);
    });

    it('does not resume when render code removes the chosen message behind a handoff', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        renderFn,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().adoptConversation({
        id: 'card-conversation',
        source: 'resultCard',
        messages: [
          {
            id: 'card-question',
            role: 'user',
            parts: [{ type: 'text', text: 'card question' }],
          },
        ],
      });
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      const [, third] = getRenderState().queuedMessages;
      let renders = 0;
      renderFn.mockImplementation(
        (renderState: { removeQueuedMessage: (id: string) => void }) => {
          renders += 1;
          if (renders === 2) {
            renderState.removeQueuedMessage(third.id);
          }
        }
      );

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() =>
        expect(
          getRenderState().messages.map((message) => message.id)
        ).toContain('card-question')
      );
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('sends a queued prompt shortcut with its original arguments', async () => {
      const { getRenderState, sentTexts, startFirstReply } = setup();
      await startFirstReply('first');
      const sentinel = '__SHORTCUT_summer-sale__';
      getRenderState().sendMessage({
        text: sentinel,
        metadata: { promptShortcut: { sentinel } },
      });
      const [shortcut] = getRenderState().queuedMessages;
      expect(shortcut.text).toBeUndefined();

      getRenderState().sendQueuedMessageNow(shortcut.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', sentinel]));
    });

    it('ignores a send now for a message that already started', async () => {
      const { chat, getRenderState, sendMessages, sentTexts, startFirstReply } =
        setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));

      getRenderState().sendQueuedMessageNow(second.id);
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(chat.status).toBe('streaming');
    });

    it('sends nothing when render code removes the chosen message during the stop', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        onceReady,
      } = setup();
      await startFirstReply('first');
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [second] = getRenderState().queuedMessages;
      onceReady(() => getRenderState().removeQueuedMessage(second.id));

      getRenderState().sendQueuedMessageNow(second.id);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['third', 'fourth']);
    });

    it('still sends the chosen message when render code removes an earlier one during the stop', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        onceReady,
      } = setup();
      await startFirstReply('first');
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [second, third] = getRenderState().queuedMessages;
      onceReady(() => getRenderState().removeQueuedMessage(second.id));

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));

      expect(queuedTexts()).toEqual(['fourth']);
    });

    it('lists the rest in their order while the chosen message waits for the stopped reply', () => {
      const { getRenderState, sentTexts, queuedTexts } = setup();
      getRenderState().sendMessage({ text: 'first' });
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);

      expect(sentTexts()).toEqual([]);
      expect(queuedTexts()).toEqual(['second', 'fourth']);
    });

    it('lists the chosen message first again on Stop before it is sent, and sends it first on resume', async () => {
      const { getRenderState, sentTexts, queuedTexts, startFirstReply } =
        setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      getRenderState().stop();
      expect(queuedTexts()).toEqual(['third', 'second']);
      await tick();
      await tick();
      expect(sentTexts()).toEqual(['first']);

      getRenderState().sendMessage({ text: 'fourth' });
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['second', 'fourth']);
    });

    it.each(['clearMessages', 'dispose'] as const)(
      'drops the chosen message on %s before it is sent',
      async (action) => {
        const { widget, getRenderState, sentTexts, startFirstReply } = setup();
        await startFirstReply('first');
        getRenderState().sendMessage({ text: 'second' });
        const sent = getRenderState().sendMessage({ text: 'third' });
        const [, third] = getRenderState().queuedMessages;

        getRenderState().sendQueuedMessageNow(third.id);
        if (action === 'clearMessages') {
          getRenderState().clearMessages();
        } else {
          widget.dispose();
        }
        await expect(sent).resolves.toBeUndefined();
        await tick();
        await tick();

        expect(sentTexts()).toEqual(['first']);
      }
    );

    it('does not send the chosen message when it is removed while the stopped reply settles', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      getRenderState().removeQueuedMessage(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['fourth']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'fourth'])
      );
    });

    it('sends the latest chosen message first and the earlier one next', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [, third, fourth] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      getRenderState().sendQueuedMessageNow(fourth.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'fourth']));
      expect(queuedTexts()).toEqual(['third', 'second']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'fourth', 'third'])
      );
      expect(queuedTexts()).toEqual(['second']);
    });

    it('renders the queue without the chosen message while the stopped turn settles', async () => {
      const {
        getRenderState,
        lastRenderedQueue,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      ['second', 'third', 'fourth'].forEach((text) =>
        getRenderState().sendMessage({ text })
      );
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);

      expect(queuedTexts()).toEqual(['second', 'fourth']);
      expect(lastRenderedQueue()).toEqual(['second', 'fourth']);
    });

    it('keeps the message that render code selects during the stop', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
        onceReady,
      } = setup();
      await startFirstReply('first');
      const secondSent = getRenderState().sendMessage({ text: 'second' });
      const thirdSent = getRenderState().sendMessage({ text: 'third' });
      const [second, third] = getRenderState().queuedMessages;
      onceReady(() => getRenderState().sendQueuedMessageNow(third.id));

      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['second']);

      await finishReply(1);
      await expect(thirdSent).resolves.toBeUndefined();
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'third', 'second'])
      );
      expect(queuedTexts()).toEqual([]);

      await finishReply(2);
      await expect(secondSent).resolves.toBeUndefined();
    });

    it('repairs a preliminary client tool output in the outbound turn when Send now interrupts it', async () => {
      const {
        chat,
        getRenderState,
        sendMessages,
        sentMessages,
        replies,
        finishReply,
      } = setup();
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));

      replies[0].enqueue({
        type: 'data-tool-output-delta',
        data: {
          toolCallId: 'call-preliminary',
          toolName: 'demo',
          delta: '{"partial":true}',
        },
      } as any);
      replies[0].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-provider',
        toolName: 'demo',
        input: {},
        providerExecuted: true,
      } as any);
      replies[0].enqueue({
        type: 'data-tool-output-delta',
        data: {
          toolCallId: 'call-provider',
          toolName: 'demo',
          delta: '{"provider":true}',
        },
      } as any);
      replies[0].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-completed',
        toolName: 'demo',
        input: {},
      } as any);
      replies[0].enqueue({
        type: 'tool-output-available',
        toolCallId: 'call-completed',
        output: { done: true },
      } as any);

      await waitFor(() => {
        const assistant = chat.messages.find(
          (message) => message.role === 'assistant'
        );
        expect(assistant?.parts.map((part: any) => part.toolCallId)).toEqual([
          'call-preliminary',
          'call-provider',
          'call-completed',
        ]);
      });

      getRenderState().sendMessage({ text: 'second' });
      await waitFor(() =>
        expect(getRenderState().queuedMessages).toHaveLength(1)
      );
      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(2));

      const outboundAssistant = sentMessages(1).find(
        (message) => message.role === 'assistant'
      );
      const outboundParts = outboundAssistant!.parts as any[];
      const repairedPart = outboundParts.find(
        (part) => part.toolCallId === 'call-preliminary'
      );
      expect(repairedPart).toMatchObject({
        state: 'output-error',
        errorText:
          'The tool call was cancelled: the conversation moved on before a result was provided.',
      });
      expect(repairedPart.output).toBeUndefined();
      expect(repairedPart.preliminary).toBeUndefined();
      expect(
        outboundParts.find((part) => part.toolCallId === 'call-provider')
      ).toMatchObject({
        state: 'output-available',
        output: { provider: true },
        preliminary: true,
        providerExecuted: true,
      });
      const completedPart = outboundParts.find(
        (part) => part.toolCallId === 'call-completed'
      );
      expect(completedPart).toMatchObject({
        state: 'output-available',
        output: { done: true },
      });
      expect(completedPart.preliminary).toBeUndefined();

      await finishReply(1);
      await chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-preliminary',
        output: { final: true },
      } as any);

      const localPart = chat.messages
        .find((message) => message.id === 'assistant-1')!
        .parts.find(
          (part: any) => part.toolCallId === 'call-preliminary'
        ) as any;
      expect(localPart).toMatchObject({
        state: 'output-available',
        output: { final: true },
      });
      expect(localPart.preliminary).toBeUndefined();
    });

    it('keeps the chosen message next when render code sends a message during the stop', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        replies,
        startFirstReply,
        renderFn,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      replies[0].error(new Error('disconnected'));
      await waitFor(() => expect(chat.status).toBe('error'));
      await tick();
      expect(queuedTexts()).toEqual(['second', 'third']);

      let sendDuringReady = false;
      renderFn.mockImplementation(
        (renderState: {
          status: string;
          sendMessage: (message: { text: string }) => void;
        }) => {
          if (sendDuringReady && renderState.status === 'ready') {
            sendDuringReady = false;
            renderState.sendMessage({ text: 'new' });
          }
        }
      );
      sendDuringReady = true;
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['second', 'new']);
    });

    it('keeps the chosen message queued when render code calls Stop during the stop', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        renderFn,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      let stopDuringReady = false;
      renderFn.mockImplementation(
        (renderState: { status: string; stop: () => void }) => {
          if (stopDuringReady && renderState.status === 'ready') {
            stopDuringReady = false;
            renderState.stop();
          }
        }
      );
      stopDuringReady = true;
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second', 'third']);
    });

    it('keeps the chosen message ahead of a message-less send made by render code during the stop', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        renderFn,
        lastRenderedQueue,
        replies,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second', 'third']);

      let sendDuringReady = false;
      renderFn.mockImplementation(
        (renderState: { status: string; sendMessage: () => void }) => {
          if (sendDuringReady && renderState.status === 'ready') {
            sendDuringReady = false;
            renderState.sendMessage();
          }
        }
      );
      sendDuringReady = true;
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['third']);
      expect(lastRenderedQueue()).toEqual(['third']);
      expect(replies).toHaveLength(2);
    });

    it('holds a deferred message-less send while a later Stop pauses the queue and resumes it on the next send', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        sendMessages,
        startFirstReply,
        renderFn,
        replies,
        finishReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      let sendDuringReady = false;
      renderFn.mockImplementation(
        (renderState: { status: string; sendMessage: () => void }) => {
          if (sendDuringReady && renderState.status === 'ready') {
            sendDuringReady = false;
            renderState.sendMessage();
          }
        }
      );
      sendDuringReady = true;
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual([]);

      await getRenderState().stop();
      await tick();
      await tick();
      expect(sendMessages).toHaveBeenCalledTimes(2);

      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(3));
      expect(queuedTexts()).toEqual(['third']);
      expect(sentTexts()).toEqual(['first', 'second', 'second']);

      await finishReply(2);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'second', 'third'])
      );
      expect(queuedTexts()).toEqual([]);
      expect(replies).toHaveLength(4);
    });

    it('keeps the chosen message ahead of a message-less send made after Send now returns', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        sendMessages,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);
      getRenderState().sendMessage();

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['third']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
      expect(sendMessages).toHaveBeenCalledTimes(3);
      expect(queuedTexts()).toEqual([]);

      await finishReply(2);
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(4));
    });

    it('queues a message-less send behind a paused queue and resumes it after Stop', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        sendMessages,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      getRenderState().sendMessage();

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
      await finishReply(1);
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(3));
    });

    it('queues a message-less send behind messages waiting during a reply', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        sendMessages,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      getRenderState().sendMessage();
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(queuedTexts()).toEqual(['second', 'third']);

      await finishReply(0);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['third']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
      expect(queuedTexts()).toEqual([]);

      await finishReply(2);
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(4));
    });

    it('queues a message-less send behind the remaining queue after Send now starts the chosen reply', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        sendMessages,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      const [second] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['third']);

      getRenderState().sendMessage();
      await tick();
      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['third']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
      expect(sendMessages).toHaveBeenCalledTimes(3);

      await finishReply(2);
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(4));
    });

    it('does not send a substitute when render code removes the chosen message during selection', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        renderFn,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second', 'third']);
      const [, third] = getRenderState().queuedMessages;
      let renders = 0;
      renderFn.mockImplementation(
        (renderState: { removeQueuedMessage: (id: string) => void }) => {
          renders += 1;
          if (renders === 2) {
            renderState.removeQueuedMessage(third.id);
          }
        }
      );

      getRenderState().sendQueuedMessageNow(third.id);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('still sends the chosen message when render code removes another message during selection', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        renderFn,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      await getRenderState().stop();
      await tick();
      const [second, third] = getRenderState().queuedMessages;
      let renders = 0;
      renderFn.mockImplementation(
        (renderState: { removeQueuedMessage: (id: string) => void }) => {
          renders += 1;
          if (renders === 2) {
            renderState.removeQueuedMessage(second.id);
          }
        }
      );

      getRenderState().sendQueuedMessageNow(third.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual([]);
    });

    it('sends the chosen message next when a stopped tool callback never settles', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        replies,
        startFirstReply,
      } = setup({}, { onToolCall: () => new Promise<void>(() => {}) });
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });

      replies[0].enqueue({
        type: 'tool-input-available',
        toolName: 'search',
        toolCallId: 'call-1',
        input: {},
      });
      replies[0].close();
      await waitFor(() =>
        expect(
          getRenderState().messages.some((message) =>
            message.parts.some(
              (part) =>
                'toolCallId' in part &&
                part.toolCallId === 'call-1' &&
                'state' in part &&
                part.state === 'input-available'
            )
          )
        ).toBe(true)
      );
      const [, third] = getRenderState().queuedMessages;

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['second']);
    });
  });

  it('sends right away after a stop when nothing waits', async () => {
    const { getRenderState, sentTexts, startFirstReply } = setup();
    await startFirstReply();
    await getRenderState().stop();
    await tick();

    getRenderState().sendMessage({ text: 'second' });
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    expect(getRenderState().queuedMessages).toEqual([]);
  });

  it('resumes the queue on a send made right after Stop, once the stopped reply settles', async () => {
    const { getRenderState, sentTexts, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().stop();
    getRenderState().sendMessage({ text: 'second' });
    await tick();
    await tick();
    await tick();

    expect(sentTexts()).toEqual(['first', 'second']);
    expect(getRenderState().queuedMessages).toEqual([]);
  });

  it('sends from the top on a send made right after Stop with a message waiting', async () => {
    const { getRenderState, sentTexts, queuedTexts, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().stop();
    getRenderState().sendMessage({ text: 'third' });
    await tick();
    await tick();
    await tick();

    expect(sentTexts()).toEqual(['first', 'second']);
    expect(queuedTexts()).toEqual(['third']);
  });

  describe('clearing an idle conversation', () => {
    it('renders only the cleared transcript and rotated id while idle Clear runs', () => {
      const { getRenderState, renderFn } = setup();
      getRenderState().setMessages([
        {
          id: 'old-message',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
      ]);
      const idBeforeClear = getRenderState().id;
      const renderedDuringClear: Array<{
        id: string;
        messages: UIMessage[];
      }> = [];
      let isClearing = false;
      renderFn.mockImplementation(
        (renderState: { id: string; messages: UIMessage[] }) => {
          if (isClearing) {
            renderedDuringClear.push({
              id: renderState.id,
              messages: renderState.messages,
            });
          }
        }
      );

      isClearing = true;
      getRenderState().clearMessages();
      isClearing = false;

      const rotatedId = getRenderState().id;
      expect(rotatedId).not.toBe(idBeforeClear);
      expect(renderedDuringClear.length).toBeGreaterThan(0);
      renderedDuringClear.forEach(({ id, messages }) => {
        expect(id).toBe(rotatedId);
        expect(messages).toEqual([]);
      });
    });

    it('keeps a conversation adopted during the idle Clear render', () => {
      const { getRenderState, renderFn } = setup();
      getRenderState().setMessages([
        {
          id: 'old-message',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
      ]);
      let shouldAdopt = false;
      let adopted = false;
      renderFn.mockImplementation(
        (renderState: {
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (shouldAdopt && !adopted) {
            adopted = true;
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
          }
        }
      );

      shouldAdopt = true;
      getRenderState().clearMessages();
      shouldAdopt = false;

      expect(adopted).toBe(true);
      expect(getRenderState().messages.map((message) => message.id)).toEqual([
        'adopted-message',
      ]);
    });

    it('keeps a send made during the idle Clear render', async () => {
      const { getRenderState, renderFn, sentTexts } = setup();
      getRenderState().setMessages([
        {
          id: 'old-message',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
      ]);
      let isClearing = false;
      let sent = false;
      renderFn.mockImplementation(
        (renderState: { sendMessage: (message: { text: string }) => void }) => {
          if (isClearing && !sent) {
            sent = true;
            renderState.sendMessage({ text: 'fresh' });
          }
        }
      );

      isClearing = true;
      getRenderState().clearMessages();
      isClearing = false;

      expect(sent).toBe(true);
      await waitFor(() => expect(sentTexts()).toEqual(['fresh']));
      expect(getRenderState().queuedMessages).toEqual([]);
      expect(
        getRenderState().messages.some(
          (message) =>
            message.role === 'user' &&
            message.parts.some(
              (part) => part.type === 'text' && part.text === 'fresh'
            )
        )
      ).toBe(true);
    });

    it('sends a message sent after an idle Clear returns', async () => {
      const { getRenderState, sentTexts } = setup();
      getRenderState().setMessages([
        {
          id: 'old-message',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
      ]);

      getRenderState().clearMessages();
      getRenderState().sendMessage({ text: 'fresh' });

      expect(getRenderState().queuedMessages).toEqual([]);
      await waitFor(() => expect(sentTexts()).toEqual(['fresh']));
    });

    it('keeps a send made during the Clear render that drops a queued message', async () => {
      const { getRenderState, renderFn, sentTexts, startFirstReply } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      await getRenderState().stop();
      await tick();
      expect(getRenderState().queuedMessages).toHaveLength(1);

      let isClearing = false;
      let sent = false;
      renderFn.mockImplementation(
        (renderState: { sendMessage: (message: { text: string }) => void }) => {
          if (isClearing && !sent) {
            sent = true;
            renderState.sendMessage({ text: 'fresh' });
          }
        }
      );

      isClearing = true;
      getRenderState().clearMessages();
      isClearing = false;

      expect(sent).toBe(true);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'fresh']));
      expect(getRenderState().queuedMessages).toEqual([]);
      expect(
        getRenderState().messages.some(
          (message) =>
            message.role === 'user' &&
            message.parts.some(
              (part) => part.type === 'text' && part.text === 'fresh'
            )
        )
      ).toBe(true);
    });

    it('keeps a conversation adopted during the Clear render that drops a queued message', async () => {
      const { getRenderState, renderFn, startFirstReply } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      await getRenderState().stop();
      await tick();
      expect(getRenderState().queuedMessages).toHaveLength(1);

      let isClearing = false;
      let adopted = false;
      renderFn.mockImplementation(
        (renderState: {
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (isClearing && !adopted) {
            adopted = true;
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
          }
        }
      );

      isClearing = true;
      getRenderState().clearMessages();
      isClearing = false;

      expect(adopted).toBe(true);
      expect(getRenderState().messages.map((message) => message.id)).toEqual([
        'adopted-message',
      ]);
    });

    it('replays a Clear render send before a later adoption in call order', async () => {
      const {
        getRenderState,
        renderFn,
        sentTexts,
        sendMessages,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      let isClearing = false;
      let didBoth = false;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => void;
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (isClearing && !didBoth) {
            didBoth = true;
            renderState.sendMessage({ text: 'fresh' });
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
          }
        }
      );

      isClearing = true;
      getRenderState().clearMessages();
      isClearing = false;

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'fresh']));
      const freshRequest = sendMessages.mock.calls[1][0] as unknown as {
        chatId: string;
      };
      expect(freshRequest.chatId).not.toBe('adopted-conversation');

      await finishReply(1);
      await waitFor(() =>
        expect(
          getRenderState().messages.some(
            (message) => message.id === 'adopted-message'
          )
        ).toBe(true)
      );
    });

    it('keeps an adoption requested during replay behind the send recorded before it', async () => {
      const { getRenderState, renderFn, sentTexts, sendMessages } = setup();
      getRenderState().setMessages([
        {
          id: 'old-message',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
      ]);
      let isClearing = false;
      let recorded = false;
      let requestedSecondAdoption = false;
      renderFn.mockImplementation(
        (renderState: {
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
          sendMessage: (message: { text: string }) => Promise<void>;
          messages: UIMessage[];
        }) => {
          if (isClearing && !recorded) {
            recorded = true;
            renderState.adoptConversation({
              id: 'conversation-a',
              source: 'test',
              messages: [
                {
                  id: 'adopted-a',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted a' }],
                },
              ],
            });
            renderState.sendMessage({ text: 'follow-up' });
            return;
          }
          if (
            recorded &&
            !requestedSecondAdoption &&
            renderState.messages.some((message) => message.id === 'adopted-a')
          ) {
            requestedSecondAdoption = true;
            renderState.adoptConversation({
              id: 'conversation-b',
              source: 'test',
              messages: [
                {
                  id: 'adopted-b',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted b' }],
                },
              ],
            });
          }
        }
      );

      isClearing = true;
      getRenderState().clearMessages();
      isClearing = false;

      expect(requestedSecondAdoption).toBe(true);
      await waitFor(() => expect(sentTexts()).toEqual(['follow-up']));
      const request = sendMessages.mock.calls[0][0] as unknown as {
        chatId: string;
        messages: UIMessage[];
      };
      expect(request.chatId).toBe('conversation-a');
      expect(request.messages.map((message) => message.id)).toContain(
        'adopted-a'
      );
      expect(request.messages.map((message) => message.id)).not.toContain(
        'adopted-b'
      );
    });

    it('rejects a deferred send and rethrows when a Clear replay render throws', async () => {
      const { getRenderState, renderFn, sentTexts } = setup();
      getRenderState().setMessages([
        {
          id: 'old-message',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
      ]);
      const failure = new Error('render failed');
      let isClearing = false;
      let recorded = false;
      let threw = false;
      let sendPromise: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
          sendMessage: (message: { text: string }) => Promise<void>;
          messages: UIMessage[];
        }) => {
          if (isClearing && !recorded) {
            recorded = true;
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
            sendPromise = renderState.sendMessage({ text: 'fresh' });
            return;
          }
          if (
            recorded &&
            !threw &&
            renderState.messages.some(
              (message) => message.id === 'adopted-message'
            )
          ) {
            threw = true;
            throw failure;
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      await expect(sendPromise).rejects.toBe(failure);
      await tick();
      expect(sentTexts()).toEqual([]);

      getRenderState().sendMessage({ text: 'after' });
      await waitFor(() => expect(sentTexts()).toEqual(['after']));
    });

    it('rejects a deferred send and rethrows when the Clear reset render throws', async () => {
      const { getRenderState, renderFn, sentTexts } = setup();
      const failure = new Error('render failed');
      let isClearing = false;
      let recorded = false;
      let sendPromise: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
        }) => {
          if (isClearing && !recorded) {
            recorded = true;
            sendPromise = renderState.sendMessage({ text: 'fresh' });
            throw failure;
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      await expect(sendPromise).rejects.toBe(failure);
      await tick();
      expect(sentTexts()).toEqual([]);

      getRenderState().sendMessage({ text: 'after' });
      await waitFor(() => expect(sentTexts()).toEqual(['after']));
    });

    it('stops the running reply when the Clear reset render throws', async () => {
      const { chat, getRenderState, renderFn, sentTexts, startFirstReply } =
        setup();
      await startFirstReply('first');
      const failure = new Error('render failed');
      let isClearing = false;
      renderFn.mockImplementation(() => {
        if (isClearing) {
          throw failure;
        }
      });

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      expect(chat.status).toBe('ready');

      getRenderState().sendMessage({ text: 'after' });
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'after']));
    });

    it('rejects a send made by the cleanup render when a Clear render throws', async () => {
      const { chat, getRenderState, renderFn, sentTexts, startFirstReply } =
        setup();
      await startFirstReply('first');
      const failure = new Error('render failed');
      let isClearing = false;
      let renders = 0;
      let cleanupSend: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
        }) => {
          if (!isClearing) {
            return;
          }
          renders += 1;
          if (renders === 1) {
            throw failure;
          }
          if (renders === 2) {
            cleanupSend = renderState.sendMessage({ text: 'cleanup' });
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      expect(renders).toBeGreaterThanOrEqual(2);
      await expect(cleanupSend).rejects.toBe(failure);
      await tick();
      expect(chat.status).toBe('ready');
      expect(sentTexts()).toEqual(['first']);

      getRenderState().sendMessage({ text: 'after' });
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'after']));
    });

    it('keeps a dispatched replay send own outcome when a later Clear render throws', async () => {
      const { getRenderState, renderFn, sentTexts } = setup();
      const failure = new Error('render failed');
      let isClearing = false;
      let renders = 0;
      let sendPromise: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (!isClearing) {
            return;
          }
          renders += 1;
          if (renders === 1) {
            sendPromise = renderState.sendMessage({ text: 'fresh' });
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
            return;
          }
          if (renders === 3) {
            throw failure;
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      await expect(sendPromise).resolves.toBeUndefined();
      await tick();
      expect(sentTexts()).toEqual([]);

      getRenderState().sendMessage({ text: 'after' });
      await waitFor(() => expect(sentTexts()).toEqual(['after']));
    });

    it('preserves a dispatched send rejection when a later Clear render throws', async () => {
      const { chat, getRenderState, renderFn } = setup();
      const ownError = new Error('transport failed');
      chat.sendMessage = jest.fn(() => Promise.reject(ownError)) as any;
      const failure = new Error('render failed');
      let isClearing = false;
      let renders = 0;
      let sendPromise: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (!isClearing) {
            return;
          }
          renders += 1;
          if (renders === 1) {
            sendPromise = renderState.sendMessage({ text: 'fresh' });
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
            return;
          }
          if (renders === 3) {
            throw failure;
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      await expect(sendPromise).rejects.toBe(ownError);
      expect(chat.sendMessage).toHaveBeenCalledTimes(1);
    });

    it('keeps a synchronous replay send throw when a later Clear render throws', async () => {
      const { chat, getRenderState, renderFn } = setup();
      const ownError = new Error('sync send failed');
      chat.sendMessage = jest.fn(() => {
        throw ownError;
      }) as any;
      const failure = new Error('render failed');
      let isClearing = false;
      let renders = 0;
      let sendPromise: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (!isClearing) {
            return;
          }
          renders += 1;
          if (renders === 1) {
            sendPromise = renderState.sendMessage({ text: 'fresh' });
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
            return;
          }
          if (renders === 3) {
            throw failure;
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      await expect(sendPromise).rejects.toBe(ownError);
      expect(chat.sendMessage).toHaveBeenCalledTimes(1);
    });

    it('keeps a dispatched replay send and rejects a queued one when a later Clear render throws', async () => {
      const { getRenderState, renderFn, sentTexts } = setup();
      const failure = new Error('render failed');
      let isClearing = false;
      let renders = 0;
      let firstSend: Promise<void> | undefined;
      let secondSend: Promise<void> | undefined;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (!isClearing) {
            return;
          }
          renders += 1;
          if (renders === 1) {
            firstSend = renderState.sendMessage({ text: 'first-clear' });
            secondSend = renderState.sendMessage({ text: 'second-clear' });
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-message',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
              ],
            });
            return;
          }
          if (renders === 4) {
            throw failure;
          }
        }
      );

      isClearing = true;
      let thrown: unknown;
      try {
        getRenderState().clearMessages();
      } catch (error) {
        thrown = error;
      }
      isClearing = false;

      expect(thrown).toBe(failure);
      await expect(firstSend).resolves.toBeUndefined();
      await expect(secondSend).rejects.toBe(failure);
      await tick();
      await tick();
      await tick();
      expect(sentTexts()).toEqual([]);
    });

    it('still replays a deferred send after a Clear render that does not throw', async () => {
      const { getRenderState, renderFn, sentTexts } = setup();
      let isClearing = false;
      let recorded = false;
      renderFn.mockImplementation(
        (renderState: {
          sendMessage: (message: { text: string }) => Promise<void>;
        }) => {
          if (isClearing && !recorded) {
            recorded = true;
            renderState.sendMessage({ text: 'fresh' });
          }
        }
      );

      isClearing = true;
      expect(() => getRenderState().clearMessages()).not.toThrow();
      isClearing = false;

      expect(recorded).toBe(true);
      await waitFor(() => expect(sentTexts()).toEqual(['fresh']));
      expect(getRenderState().queuedMessages).toEqual([]);
    });

    it('continues an adopted pending client tool call after an idle Clear render', async () => {
      const predicate = jest.fn(() => true);
      const { chat, getRenderState, renderFn, replies, sendMessages } = setup(
        {},
        { sendAutomaticallyWhen: predicate } as any
      );
      let shouldAdopt = false;
      let adopted = false;
      renderFn.mockImplementation(
        (renderState: {
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (shouldAdopt && !adopted) {
            adopted = true;
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-user',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
                {
                  id: 'adopted-assistant',
                  role: 'assistant',
                  parts: [
                    {
                      type: 'tool-demo',
                      toolCallId: 'call-1',
                      state: 'input-available',
                      input: {},
                    },
                  ],
                },
              ],
            });
          }
        }
      );

      shouldAdopt = true;
      getRenderState().clearMessages();
      shouldAdopt = false;
      expect(adopted).toBe(true);

      void chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(1));
      expect(predicate).toHaveBeenCalled();
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
    });

    it('continues an adopted pending client tool call after clearing an errored conversation', async () => {
      const predicate = jest.fn(() => true);
      const { chat, getRenderState, renderFn, replies, sendMessages } = setup(
        {},
        { sendAutomaticallyWhen: predicate } as any
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      replies[0].error(new Error('disconnected'));
      await waitFor(() => expect(chat.status).toBe('error'));
      await tick();
      let shouldAdopt = false;
      let adopted = false;
      renderFn.mockImplementation(
        (renderState: {
          adoptConversation: (conversation: {
            id: string;
            source: string;
            messages: UIMessage[];
          }) => void;
        }) => {
          if (shouldAdopt && !adopted) {
            adopted = true;
            renderState.adoptConversation({
              id: 'adopted-conversation',
              source: 'test',
              messages: [
                {
                  id: 'adopted-user',
                  role: 'user',
                  parts: [{ type: 'text', text: 'adopted' }],
                },
                {
                  id: 'adopted-assistant',
                  role: 'assistant',
                  parts: [
                    {
                      type: 'tool-demo',
                      toolCallId: 'call-1',
                      state: 'input-available',
                      input: {},
                    },
                  ],
                },
              ],
            });
          }
        }
      );

      shouldAdopt = true;
      getRenderState().clearMessages();
      shouldAdopt = false;
      expect(adopted).toBe(true);

      void chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(2));
      expect(predicate).toHaveBeenCalled();
      replies[1].enqueue({ type: 'finish' });
      replies[1].close();
    });

    it('clears a persisted provided chat whose idle transcript holds a BigInt tool input', () => {
      const { chat, getRenderState } = setup({}, {
        persistence: true,
        messages: [
          {
            id: 'u1',
            role: 'user',
            parts: [{ type: 'text', text: 'old' }],
          },
          {
            id: 'a1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-demo',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { count: BigInt(1) },
              },
            ],
          },
        ],
      } as any);
      const idBeforeClear = getRenderState().id;

      expect(() => getRenderState().clearMessages()).not.toThrow();
      expect(chat.messages).toEqual([]);
      const firstIdAfterClear = getRenderState().id;
      expect(firstIdAfterClear).not.toBe(idBeforeClear);

      expect(() => getRenderState().clearMessages()).not.toThrow();
      expect(chat.messages).toEqual([]);
      expect(getRenderState().id).not.toBe(firstIdAfterClear);
    });

    it('clears the error state of an errored idle conversation', async () => {
      const { chat, getRenderState, replies, startFirstReply } = setup();
      await startFirstReply('first');
      replies[0].error(new Error('disconnected'));
      await waitFor(() => expect(chat.status).toBe('error'));
      expect(getRenderState().error).toBeInstanceOf(Error);

      getRenderState().clearMessages();

      expect(chat.status).toBe('ready');
      expect(chat.error).toBeUndefined();
      expect(getRenderState().error).toBeUndefined();
      expect(chat.messages).toEqual([]);
    });
  });

  it('keeps a conversation adopted during the active Clear render', async () => {
    const { getRenderState, renderFn, startFirstReply } = setup();
    await startFirstReply('first');
    let shouldAdopt = false;
    let adopted = false;
    renderFn.mockImplementation(
      (renderState: {
        adoptConversation: (conversation: {
          id: string;
          source: string;
          messages: UIMessage[];
        }) => void;
      }) => {
        if (shouldAdopt && !adopted) {
          adopted = true;
          renderState.adoptConversation({
            id: 'adopted-conversation',
            source: 'test',
            messages: [
              {
                id: 'adopted-message',
                role: 'user',
                parts: [{ type: 'text', text: 'adopted' }],
              },
            ],
          });
        }
      }
    );

    shouldAdopt = true;
    getRenderState().clearMessages();
    shouldAdopt = false;

    expect(adopted).toBe(true);
    expect(getRenderState().messages.map((message) => message.id)).toEqual([
      'adopted-message',
    ]);
  });

  it('drops the queue on clear', async () => {
    const { getRenderState, sentTexts, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().clearMessages();
    await tick();
    await tick();

    expect(getRenderState().queuedMessages).toEqual([]);
    expect(sentTexts()).toEqual(['first']);
  });

  it('drops the queue on regenerate', async () => {
    const { getRenderState, sentTexts, finishReply, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().regenerate();
    expect(getRenderState().queuedMessages).toEqual([]);

    await finishReply(0);
    await waitFor(() => expect(sentTexts()).toHaveLength(2));
    await finishReply(1);

    expect(sentTexts()).not.toContain('second');
  });

  it('sends nothing after dispose, even when the reply ends at that moment', async () => {
    const {
      widget,
      getRenderState,
      sentTexts,
      endReply,
      startFirstReply,
      onceReady,
    } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    onceReady(() => {
      widget.dispose();
    });
    endReply(0);
    await tick();
    await tick();
    await tick();

    expect(sentTexts()).toEqual(['first']);
  });

  it.each([
    '__ALGOLIA_COMPARE_products-comparison__',
    '__SHORTCUT_summer-sale__',
  ])('hides the token of a queued prompt shortcut (%s)', async (sentinel) => {
    const { getRenderState, sentTexts, finishReply, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({
      text: sentinel,
      metadata: { promptShortcut: { sentinel } },
    });

    expect(getRenderState().queuedMessages).toEqual([
      { id: expect.any(String), text: undefined },
    ]);

    await finishReply(0);
    await waitFor(() => expect(sentTexts()).toEqual(['first', sentinel]));
  });

  it('shows the text of a queued message built from parts', async () => {
    const { getRenderState, queuedTexts, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({
      role: 'user',
      parts: [
        { type: 'text', text: 'from ' },
        { type: 'text', text: 'parts' },
      ],
    } as any);

    expect(queuedTexts()).toEqual(['from parts']);
  });

  it('keeps sending after a function `context` throws', async () => {
    const context = jest.fn<Record<string, string>, []>(() => {
      throw new Error('context failed');
    });
    const { getRenderState, sentTexts } = setup({ context });

    expect(() => getRenderState().sendMessage({ text: 'first' })).toThrow(
      'context failed'
    );

    context.mockImplementation(() => ({}));
    getRenderState().sendMessage({ text: 'second' });
    await waitFor(() => expect(sentTexts()).toEqual(['second']));
    expect(getRenderState().queuedMessages).toEqual([]);
  });

  it('resolves a function `context` when the queued message is sent', async () => {
    let page = 'first page';
    const context = jest.fn(() => ({ page }));
    const {
      getRenderState,
      sendMessages,
      sentMessages,
      finishReply,
      startFirstReply,
    } = setup({ context });
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    expect(context).toHaveBeenCalledTimes(1);

    page = 'second page';
    await finishReply(0);
    await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(2));

    expect(context).toHaveBeenCalledTimes(2);
    const messages = sentMessages(1);
    expect(messages[messages.length - 1].metadata).toEqual({
      turnContext: { page: 'second page' },
    });
  });

  it('rejects a queued send whose `context` throws, pauses and keeps the rest', async () => {
    let fail = false;
    const context = jest.fn(() => {
      if (fail) throw new Error('context failed');
      return {};
    });
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      finishReply,
      startFirstReply,
    } = setup({ context });
    await startFirstReply();

    const second = getRenderState()
      .sendMessage({ text: 'second' })
      .then(
        () => 'resolved',
        (error: Error) => error.message
      );
    getRenderState().sendMessage({ text: 'third' });
    fail = true;
    await finishReply(0);
    await tick();
    fail = false;
    await tick();

    await expect(second).resolves.toBe('context failed');
    expect(sentTexts()).toEqual(['first']);
    expect(queuedTexts()).toEqual(['third']);

    getRenderState().sendMessage({ text: 'fourth' });
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
  });

  // A `FileList` whose file cannot be read: the send rejects before the
  // chat changes status.
  const unreadableFiles = { length: 1, 0: {} } as unknown as FileList;

  it('pauses when a queued send rejects before the chat changes status', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      chat,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    const second = getRenderState()
      .sendMessage({ text: 'second', files: unreadableFiles })
      .then(
        () => 'resolved',
        () => 'rejected'
      );
    getRenderState().sendMessage({ text: 'third' });
    await finishReply(0);
    await tick();
    await tick();
    await tick();

    await expect(second).resolves.toBe('rejected');
    expect(chat.messages.filter((m) => m.role === 'user')).toHaveLength(1);
    expect(sentTexts()).toEqual(['first']);
    expect(queuedTexts()).toEqual(['third']);

    getRenderState().sendMessage({ text: 'fourth' });
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
    expect(queuedTexts()).toEqual(['fourth']);
  });

  it('does not pause again when a send rejects after the error status and a resume', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      chat,
      endReply,
      startFirstReply,
    } = setup();
    await startFirstReply();
    // The queued send sets the error status, then rejects a task later.
    let rejectLate: (error: Error) => void = () => {};
    const realSend = chat.sendMessage;
    let calls = 0;
    chat.sendMessage = ((...args: Parameters<typeof realSend>) => {
      calls++;
      if (calls === 1) {
        (chat as any).setStatus({ status: 'error', error: new Error('x') });
        return new Promise<void>((_, reject) => {
          rejectLate = reject;
        });
      }
      return realSend(...args);
    }) as typeof realSend;

    const second = getRenderState()
      .sendMessage({ text: 'second' })
      .then(
        () => 'resolved',
        () => 'rejected'
      );
    getRenderState().sendMessage({ text: 'third' });
    endReply(0);
    await waitFor(() => expect(chat.status).toBe('error'));
    await tick();
    expect(queuedTexts()).toEqual(['third']);

    // The user resumes while that send has not settled.
    getRenderState().sendMessage({ text: 'fourth' });
    rejectLate(new Error('late'));
    await expect(second).resolves.toBe('rejected');
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
    expect(queuedTexts()).toEqual(['fourth']);
  });

  it('does not pause a new conversation when a send from the cleared one rejects', async () => {
    const {
      getRenderState,
      sentTexts,
      queuedTexts,
      chat,
      replies,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();
    let rejectLate: (error: Error) => void = () => {};
    const realSend = chat.sendMessage;
    let calls = 0;
    chat.sendMessage = ((...args: Parameters<typeof realSend>) => {
      calls++;
      if (calls === 1) {
        return new Promise<void>((_, reject) => {
          rejectLate = reject;
        });
      }
      return realSend(...args);
    }) as typeof realSend;

    const second = getRenderState()
      .sendMessage({ text: 'second' })
      .then(
        () => 'resolved',
        () => 'rejected'
      );
    await finishReply(0);
    await tick();
    expect(queuedTexts()).toEqual([]);

    getRenderState().clearMessages();
    getRenderState().sendMessage({ text: 'new first' });
    await waitFor(() => expect(replies).toHaveLength(2));
    getRenderState().sendMessage({ text: 'new second' });
    rejectLate(new Error('obsolete'));
    await expect(second).resolves.toBe('rejected');
    await finishReply(1);
    await waitFor(() =>
      expect(sentTexts()).toEqual(['first', 'new first', 'new second'])
    );
    expect(queuedTexts()).toEqual([]);
  });

  it('pauses when an idle send rejects with a message queued behind it', async () => {
    const { getRenderState, sentTexts, queuedTexts } = setup();
    const first = getRenderState()
      .sendMessage({ text: 'first', files: unreadableFiles })
      .then(
        () => 'resolved',
        () => 'rejected'
      );
    getRenderState().sendMessage({ text: 'second' });
    await expect(first).resolves.toBe('rejected');
    await tick();
    await tick();
    expect(sentTexts()).toEqual([]);
    expect(queuedTexts()).toEqual(['second']);
  });

  describe('promise of a queued send', () => {
    const settled = (promise: Promise<void>) => {
      const state = { done: false };
      promise.then(() => {
        state.done = true;
      });
      return state;
    };

    it('resolves once the message is sent and its reply ends', async () => {
      const { getRenderState, sentTexts, finishReply, startFirstReply } =
        setup();
      await startFirstReply();

      const second = settled(getRenderState().sendMessage({ text: 'second' }));
      await finishReply(0);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      await tick();
      expect(second.done).toBe(false);

      await finishReply(1);
      await tick();
      expect(second.done).toBe(true);
    });

    it('resolves when the message is removed', async () => {
      const { getRenderState, startFirstReply } = setup();
      await startFirstReply();

      const second = settled(getRenderState().sendMessage({ text: 'second' }));
      getRenderState().removeQueuedMessage(
        getRenderState().queuedMessages[0].id
      );
      await tick();

      expect(second.done).toBe(true);
    });

    it.each([
      [
        'clear',
        (state: ReturnType<typeof setup>) =>
          state.getRenderState().clearMessages(),
      ],
      [
        'regenerate',
        (state: ReturnType<typeof setup>) =>
          state.getRenderState().regenerate(),
      ],
      ['dispose', (state: ReturnType<typeof setup>) => state.widget.dispose()],
      [
        'setMessages',
        (state: ReturnType<typeof setup>) =>
          state.getRenderState().setMessages([]),
      ],
    ] as const)('resolves when the queue is dropped by %s', async (_, drop) => {
      const state = setup();
      await state.startFirstReply();

      const second = settled(
        state.getRenderState().sendMessage({ text: 'second' })
      );
      drop(state);
      await tick();

      expect(second.done).toBe(true);
    });
  });

  it('renders the queue without a removed message', async () => {
    const { getRenderState, lastRenderedQueue, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().sendMessage({ text: 'third' });
    expect(lastRenderedQueue()).toEqual(['second', 'third']);

    getRenderState().removeQueuedMessage(getRenderState().queuedMessages[0].id);

    expect(lastRenderedQueue()).toEqual(['third']);
  });

  it('renders the emptied queue on regenerate while a reply streams', async () => {
    const { getRenderState, lastRenderedQueue, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    expect(lastRenderedQueue()).toEqual(['second']);

    getRenderState().regenerate();

    expect(lastRenderedQueue()).toEqual([]);
  });

  it('renders the queue without a message whose `context` threw', async () => {
    let fail = false;
    const context = () => {
      if (fail) throw new Error('context failed');
      return {};
    };
    const { getRenderState, lastRenderedQueue, finishReply, startFirstReply } =
      setup({ context });
    await startFirstReply();

    getRenderState()
      .sendMessage({ text: 'second' })
      .catch(() => {});
    getRenderState().sendMessage({ text: 'third' });
    fail = true;
    await finishReply(0);
    await tick();

    expect(lastRenderedQueue()).toEqual(['third']);
  });

  it.each([
    [
      'setMessages',
      (state: ReturnType<typeof setup>) =>
        state.getRenderState().setMessages((messages) => messages.slice(0, 1)),
    ],
    [
      'setMessages with other messages of the same length',
      (state: ReturnType<typeof setup>) =>
        state.getRenderState().setMessages([
          { id: 'other', role: 'user', parts: [{ type: 'text', text: 'hi' }] },
          {
            id: 'other-2',
            role: 'assistant',
            parts: [{ type: 'text', text: 'hello' }],
          },
        ]),
    ],
    [
      'adoptConversation',
      (state: ReturnType<typeof setup>) =>
        state.getRenderState().adoptConversation({
          id: 'other',
          source: 'test',
          messages: [
            {
              id: 'adopted',
              role: 'user',
              parts: [{ type: 'text', text: 'hi' }],
            },
          ],
        }),
    ],
  ] as const)('drops the queue on %s', async (_, replace) => {
    const state = setup();
    const { getRenderState, sentTexts, lastRenderedQueue } = state;
    await state.startFirstReply();
    getRenderState().sendMessage({ text: 'second' });
    await getRenderState().stop();
    await tick();

    replace(state);

    expect(getRenderState().queuedMessages).toEqual([]);
    expect(lastRenderedQueue()).toEqual([]);

    getRenderState().sendMessage({ text: 'third' });
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
  });

  it('takes a handed-off conversation over once the running reply ends, then its messages', async () => {
    const {
      getRenderState,
      sendMessages,
      sentTexts,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().adoptConversation({
      id: 'card-conversation',
      source: 'resultCard',
      messages: [
        {
          id: 'card-question',
          role: 'user',
          parts: [{ type: 'text', text: 'card question' }],
        },
        {
          id: 'card-answer',
          role: 'assistant',
          parts: [{ type: 'text', text: 'card answer' }],
        },
      ],
    });
    getRenderState().sendMessage({ text: 'Which one is waterproof?' });
    // A message sent while the handoff waits must survive it.
    getRenderState().sendMessage({ text: 'later' });

    // The running reply keeps its conversation. The handoff is not a message
    // the log lists; the sends queued behind it are.
    expect(
      getRenderState().messages.map((message) => message.id)
    ).not.toContain('card-answer');
    expect(getRenderState().queuedMessages.map(({ text }) => text)).toEqual([
      'Which one is waterproof?',
      'later',
    ]);
    expect(sendMessages).toHaveBeenCalledTimes(1);

    await finishReply(0);

    await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(2));
    expect(getRenderState().messages.map((message) => message.id)).toEqual(
      expect.arrayContaining(['card-question', 'card-answer'])
    );
    expect(sentTexts()).toEqual(['first', 'Which one is waterproof?']);
    expect(getRenderState().queuedMessages.map(({ text }) => text)).toEqual([
      'later',
    ]);

    await finishReply(1);

    await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(3));
    expect(sentTexts()).toEqual(['first', 'Which one is waterproof?', 'later']);
  });

  it('applies a handoff queued before Stop, and keeps its message queued', async () => {
    const { getRenderState, sendMessages, queuedTexts, startFirstReply } =
      setup();
    await startFirstReply();

    getRenderState().adoptConversation({
      id: 'card-conversation',
      source: 'resultCard',
      messages: [
        {
          id: 'card-question',
          role: 'user',
          parts: [{ type: 'text', text: 'card question' }],
        },
        {
          id: 'card-answer',
          role: 'assistant',
          parts: [{ type: 'text', text: 'card answer' }],
        },
      ],
    });
    getRenderState().sendMessage({ text: 'follow-up' });

    await getRenderState().stop();

    // Stop pauses the messages behind the handoff, not the handoff itself.
    await waitFor(() =>
      expect(getRenderState().messages.map((message) => message.id)).toContain(
        'card-answer'
      )
    );
    expect(queuedTexts()).toEqual(['follow-up']);
    expect(sendMessages).toHaveBeenCalledTimes(1);
  });

  it('runs a handoff that a removed message was holding back after Stop', async () => {
    const { chat, getRenderState, sendMessages, queuedTexts, startFirstReply } =
      setup();
    await startFirstReply();

    getRenderState().sendMessage({ text: 'second' });
    getRenderState().adoptConversation({
      id: 'card-conversation',
      source: 'resultCard',
      messages: [
        {
          id: 'card-question',
          role: 'user',
          parts: [{ type: 'text', text: 'card question' }],
        },
        {
          id: 'card-answer',
          role: 'assistant',
          parts: [{ type: 'text', text: 'card answer' }],
        },
      ],
    });

    await getRenderState().stop();
    await waitFor(() => expect(chat.status).toBe('ready'));
    await tick();

    // The paused message in front keeps the handoff behind it from applying.
    expect(
      getRenderState().messages.map((message) => message.id)
    ).not.toContain('card-answer');
    expect(queuedTexts()).toEqual(['second']);

    getRenderState().removeQueuedMessage(getRenderState().queuedMessages[0].id);

    // Removing it exposes the handoff, which runs without resuming a message.
    await waitFor(() =>
      expect(getRenderState().messages.map((message) => message.id)).toContain(
        'card-answer'
      )
    );
    expect(queuedTexts()).toEqual([]);
    expect(sendMessages).toHaveBeenCalledTimes(1);
  });

  it('queues a handoff while a turn decides whether to continue', async () => {
    let release!: (value: boolean) => void;
    const predicate = jest.fn(
      () => new Promise<boolean>((resolve) => (release = resolve))
    );
    const { chat, getRenderState, sentTexts, queuedTexts, replies } = setup(
      { sendAutomaticallyWhen: predicate } as any,
      {},
      { builtChat: true }
    );
    const toolCall = {
      type: 'tool-input-available',
      toolCallId: 'call-1',
      toolName: 'demo',
      input: {},
    } as const;

    getRenderState().sendMessage({ text: 'first' });
    await waitFor(() => expect(replies).toHaveLength(1));
    replies[0].enqueue(toolCall);
    await waitFor(() =>
      expect(JSON.stringify(chat.messages)).toContain('call-1')
    );
    replies[0].enqueue({ type: 'finish' });
    replies[0].close();
    await waitFor(() => expect(predicate).toHaveBeenCalled());
    // The turn is still pending even though the chat reads as `ready`.
    expect(chat.status).toBe('ready');

    getRenderState().adoptConversation({
      id: 'card-conversation',
      source: 'resultCard',
      messages: [
        {
          id: 'card-question',
          role: 'user',
          parts: [{ type: 'text', text: 'card question' }],
        },
        {
          id: 'card-answer',
          role: 'assistant',
          parts: [{ type: 'text', text: 'card answer' }],
        },
      ],
    });
    getRenderState().sendMessage({ text: 'second' });

    // The pending turn keeps its conversation; the handoff waits with the
    // message queued behind it, rather than being applied and dropping it.
    expect(
      getRenderState().messages.map((message) => message.id)
    ).not.toContain('card-answer');
    expect(queuedTexts()).toEqual(['second']);

    release(false);

    await waitFor(() =>
      expect(getRenderState().messages.map((message) => message.id)).toContain(
        'card-answer'
      )
    );
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
  });

  it('pauses without losing the entries behind a handoff that throws', async () => {
    const {
      chat,
      getRenderState,
      sendMessages,
      queuedTexts,
      finishReply,
      startFirstReply,
    } = setup();
    await startFirstReply();

    getRenderState().adoptConversation({
      id: 'card-conversation',
      source: 'resultCard',
      messages: [
        {
          id: 'card-question',
          role: 'user',
          parts: [{ type: 'text', text: 'card question' }],
        },
        {
          id: 'card-answer',
          role: 'assistant',
          parts: [{ type: 'text', text: 'card answer' }],
        },
      ],
    });
    getRenderState().sendMessage({ text: 'follow-up' });

    jest.spyOn(chat, 'clearError').mockImplementationOnce(() => {
      throw new Error('adoption failed');
    });

    await finishReply(0);
    await tick();

    expect(queuedTexts()).toEqual(['follow-up']);
    expect(sendMessages).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'appends to the conversation',
      (messages: UIMessage[]): UIMessage[] => [
        ...messages,
        { id: 'note', role: 'user', parts: [{ type: 'text', text: 'note' }] },
      ],
    ],
    [
      'edits the last message',
      (messages: UIMessage[]): UIMessage[] => [
        ...messages.slice(0, -1),
        {
          ...messages[messages.length - 1],
          parts: [{ type: 'text', text: 'edited' }],
        },
      ],
    ],
  ])('keeps the queue when setMessages %s', async (_, update) => {
    const { getRenderState, queuedTexts, lastRenderedQueue, startFirstReply } =
      setup();
    await startFirstReply();
    getRenderState().sendMessage({ text: 'second' });
    await getRenderState().stop();
    await tick();

    getRenderState().setMessages(update);

    expect(queuedTexts()).toEqual(['second']);
    expect(lastRenderedQueue()).toEqual(['second']);
  });

  it('keeps the queue when a prompt shortcut is echoed', async () => {
    const { getRenderState, queuedTexts, replies } = setup(
      {},
      {},
      { builtChat: true }
    );
    const sentinel = '__ALGOLIA_COMPARE_products-comparison__';
    getRenderState().sendMessage({ text: sentinel });
    await waitFor(() => expect(replies).toHaveLength(1));
    getRenderState().sendMessage({ text: 'second' });

    replies[0].enqueue({
      type: 'data-prompt-shortcut',
      data: { sentinel, displayText: 'Compare these' },
    } as any);
    await waitFor(() =>
      expect(getRenderState().messages[0].parts[0]).toEqual(
        expect.objectContaining({ text: 'Compare these' })
      )
    );

    expect(queuedTexts()).toEqual(['second']);
  });

  it('sends straight away after a clear that stopped the reply', async () => {
    const { getRenderState, sentTexts, startFirstReply } = setup();
    await startFirstReply();

    getRenderState().clearMessages();
    getRenderState().sendMessage({ text: 'fresh' });

    expect(getRenderState().queuedMessages).toEqual([]);
    await waitFor(() => expect(sentTexts()).toEqual(['first', 'fresh']));
  });

  it('counts a send without a message as a running reply', async () => {
    const { getRenderState, queuedTexts } = setup();

    getRenderState().sendMessage();
    getRenderState().sendMessage({ text: 'second' });

    expect(queuedTexts()).toEqual(['second']);
  });

  describe('a send that fails while the chat is idle', () => {
    const withoutTransport = () => {
      const created = setup();
      (created.chat as unknown as { transport: undefined }).transport =
        undefined;
      return created;
    };

    it('rejects to the caller', async () => {
      const { getRenderState } = withoutTransport();

      await expect(
        getRenderState().sendMessage({ text: 'first' })
      ).rejects.toThrow('Transport is required');
    });

    // Jest fails a test on an unhandled rejection, so this checks its cause
    // instead: no promise the connector makes from the failed send resolves.
    it('keeps the rejection when the caller ignores the promise', async () => {
      const { chat, getRenderState } = withoutTransport();
      const derived: Array<PromiseLike<unknown>> = [];
      const send = chat.sendMessage;
      jest.spyOn(chat, 'sendMessage').mockImplementation((...args) => {
        const sent = send(...args);
        const then = sent.then.bind(sent);
        sent.then = ((...handlers: Parameters<typeof then>) => {
          const next = then(...handlers);
          derived.push(next);
          return next;
        }) as typeof sent.then;
        return sent;
      });

      const returned = getRenderState().sendMessage({ text: 'first' });
      const outcomes = [returned, ...derived].map((promise) =>
        Promise.prototype.then.call(
          promise,
          () => 'resolved',
          () => 'rejected'
        )
      );

      expect(derived.length).toBeGreaterThan(0);
      expect(new Set(await Promise.all(outcomes))).toEqual(
        new Set(['rejected'])
      );
    });
  });

  it('sends the next message straight away after a send that failed', async () => {
    const { chat, getRenderState, sentTexts } = setup();
    const { transport } = chat as unknown as { transport: unknown };
    (chat as unknown as { transport: unknown }).transport = undefined;
    await expect(
      getRenderState().sendMessage({ text: 'first' })
    ).rejects.toThrow('Transport is required');
    (chat as unknown as { transport: unknown }).transport = transport;

    getRenderState().sendMessage({ text: 'second' });

    expect(getRenderState().queuedMessages).toEqual([]);
    await waitFor(() => expect(sentTexts()).toEqual(['second']));
  });

  it('does not render when disposed with messages waiting', async () => {
    const { widget, getRenderState, renderFn, startFirstReply } = setup();
    await startFirstReply();
    getRenderState().sendMessage({ text: 'second' });
    const renders = renderFn.mock.calls.length;

    widget.dispose();

    expect(renderFn).toHaveBeenCalledTimes(renders);
  });

  it('arms no timer for the chunks of a running reply', async () => {
    const { getRenderState, replies, startFirstReply } = setup();
    await startFirstReply();
    getRenderState().sendMessage({ text: 'second' });
    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');

    replies[0].enqueue({ type: 'text-start', id: 't' });
    replies[0].enqueue({ type: 'text-delta', id: 't', delta: 'hello' });
    await waitFor(() =>
      expect(getRenderState().messages[1].parts).toEqual(
        expect.arrayContaining([expect.objectContaining({ text: 'hello' })])
      )
    );
    const drainTimers = setTimeoutSpy.mock.calls.filter(
      (call) => call[0].name === 'drainQueue'
    );
    setTimeoutSpy.mockRestore();

    expect(drainTimers).toEqual([]);
  });

  describe('a widget that is disposed and started again', () => {
    it('still waits for the running reply of a chat it was given', async () => {
      const { getRenderState, sentTexts, queuedTexts, reinit, finishReply } =
        setup();
      getRenderState().sendMessage({ text: 'first' });
      reinit();

      getRenderState().sendMessage({ text: 'second' });
      await tick();
      await tick();

      expect(queuedTexts()).toEqual(['second']);
      expect(sentTexts()).toEqual(['first']);

      await finishReply(0);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    });

    it('does not wait for the reply of the chat it built before', async () => {
      const { widget, getRenderState, sentTexts, replies, reinit } = setup(
        {},
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      reinit();

      getRenderState().sendMessage({ text: 'second' });
      expect(getRenderState().queuedMessages).toEqual([]);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));

      replies[1].enqueue({ type: 'finish' });
      replies[1].close();
      await waitFor(() => expect(widget.chatInstance.status).toBe('ready'));
      await tick();
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await tick();
      await tick();

      getRenderState().sendMessage({ text: 'third' });
      getRenderState().sendMessage({ text: 'fourth' });

      expect(
        getRenderState().queuedMessages.map((message) => message.text)
      ).toEqual(['fourth']);
    });
  });

  describe('a continuation decision of a replaced chat', () => {
    const toolCall = {
      type: 'tool-input-available',
      toolCallId: 'call-1',
      toolName: 'demo',
      input: {},
    } as const;
    // Ends the first reply on an answered tool call, so that the chat that
    // ran it asks whether to continue.
    const askOldChat = async (replies: any[], predicate: jest.Mock) => {
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(predicate).toHaveBeenCalled());
    };
    const endOldChat = async (replies: any[], oldChat: { status: string }) => {
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(oldChat.status).toBe('ready'));
      await tick();
      await tick();
    };

    it('does not hold the messages of the new chat', async () => {
      const predicate = jest.fn(() => new Promise<boolean>(() => {}));
      const { widget, getRenderState, sentTexts, replies, reinit } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      const oldChat = widget.chatInstance;
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(oldChat.messages)).toContain('call-1')
      );
      reinit();
      expect(widget.chatInstance).not.toBe(oldChat);
      await endOldChat(replies, oldChat);
      expect(predicate).not.toHaveBeenCalled();

      getRenderState().sendMessage({ text: 'second' });
      expect(getRenderState().queuedMessages).toEqual([]);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    });

    it('does not pause the queue of the new chat', async () => {
      const predicate = jest.fn(() => Promise.reject(new Error('old')));
      const { widget, getRenderState, sentTexts, replies, reinit } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      const oldChat = widget.chatInstance;
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(oldChat.messages)).toContain('call-1')
      );
      reinit();
      getRenderState().sendMessage({ text: 'second' });
      await waitFor(() => expect(replies).toHaveLength(2));
      getRenderState().sendMessage({ text: 'third' });
      await endOldChat(replies, oldChat);
      expect(predicate).not.toHaveBeenCalled();

      replies[1].enqueue({ type: 'finish' });
      replies[1].close();
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
    });

    it('the same chat still holds the queue while it decides', async () => {
      const predicate = jest.fn(() => new Promise<boolean>(() => {}));
      const { widget, getRenderState, sentTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      const oldChat = widget.chatInstance;
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(oldChat.messages)).toContain('call-1')
      );
      await askOldChat(replies, predicate);

      getRenderState().sendMessage({ text: 'second' });
      await tick();
      await tick();
      expect(
        getRenderState().queuedMessages.map((message) => message.text)
      ).toEqual(['second']);
      expect(sentTexts()).toEqual(['first']);
    });

    it('the same chat tracks a decision made after a clear', async () => {
      let release!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (release = resolve))
      );
      const { widget, getRenderState, sentTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'zero' });
      await waitFor(() => expect(replies).toHaveLength(1));
      getRenderState().clearMessages();
      await tick();
      await tick();
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(2));
      const chat = widget.chatInstance;
      replies[1].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(chat.messages)).toContain('call-1')
      );
      replies[1].enqueue({ type: 'finish' });
      replies[1].close();
      await waitFor(() => expect(chat.status).toBe('ready'));
      (chat as any).addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      });
      await waitFor(() => expect(predicate).toHaveBeenCalled());
      getRenderState().sendMessage({ text: 'second' });
      await tick();
      expect(
        getRenderState().queuedMessages.map((message) => message.text)
      ).toEqual(['second']);
      release(false);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['zero', 'first', 'second'])
      );
    });
  });

  describe('a decision pending while the messages are replaced', () => {
    const toolCall = {
      type: 'tool-input-available',
      toolCallId: 'call-1',
      toolName: 'demo',
      input: {},
    } as const;
    // Ends the first reply on a tool call, so that the chat asks whether to
    // continue and the decision stays pending.
    const askChat = async (
      widget: { chatInstance: { messages: unknown } },
      replies: any[],
      predicate: jest.Mock
    ) => {
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(widget.chatInstance.messages)).toContain('call-1')
      );
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(predicate).toHaveBeenCalled());
    };

    it('does not pause the queue when the retired decision rejects', async () => {
      let reject!: (error: Error) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((_, rej) => (reject = rej))
      );
      const { widget, getRenderState, sentTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await askChat(widget, replies, predicate);

      getRenderState().setMessages([]);
      getRenderState().sendMessage({ text: 'second' });
      reject(new Error('old'));

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    });

    it('does not pause the queue when an edit that keeps the ids retires the decision', async () => {
      let reject!: (error: Error) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((_, rej) => (reject = rej))
      );
      const { widget, getRenderState, sentTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await askChat(widget, replies, predicate);

      getRenderState().setMessages((messages) =>
        messages.map((message) =>
          message.role === 'assistant'
            ? {
                ...message,
                parts: message.parts.filter((part) => !('toolCallId' in part)),
              }
            : message
        )
      );
      getRenderState().sendMessage({ text: 'second' });
      reject(new Error('old'));

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    });

    it('pauses the queue when a decision of the current response rejects', async () => {
      let reject!: (error: Error) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((_, rej) => (reject = rej))
      );
      const { widget, getRenderState, sentTexts, queuedTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await askChat(widget, replies, predicate);

      getRenderState().sendMessage({ text: 'second' });
      reject(new Error('decision failed'));
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('keeps the queue paused when a replace keeps the reply and its decision then rejects', async () => {
      let reject!: (error: Error) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((_, rej) => (reject = rej))
      );
      const { widget, getRenderState, sentTexts, queuedTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await askChat(widget, replies, predicate);

      getRenderState().setMessages((messages) => messages.slice(1));
      getRenderState().sendMessage({ text: 'second' });
      reject(new Error('decision failed'));
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('still holds the queue when the replace keeps every message', async () => {
      let resolve!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((res) => (resolve = res))
      );
      const { widget, getRenderState, sentTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await askChat(widget, replies, predicate);

      getRenderState().setMessages((messages) => [...messages]);
      getRenderState().sendMessage({ text: 'second' });
      await tick();
      await tick();

      expect(
        getRenderState().queuedMessages.map((message) => message.text)
      ).toEqual(['second']);
      expect(sentTexts()).toEqual(['first']);
      resolve(false);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
    });
  });

  describe('an error cleared while a send fails before reaching the chat', () => {
    const unreadable = { length: 1, 0: {} } as unknown as FileList;

    it('still pauses the queue', async () => {
      const {
        getRenderState,
        sentTexts,
        queuedTexts,
        chat,
        startFirstReply,
        replies,
      } = setup();
      await startFirstReply();
      replies[0].error(new Error('disconnected'));
      await waitFor(() => expect(chat.status).toBe('error'));
      await tick();

      const second = getRenderState()
        .sendMessage({ text: 'second', files: unreadable })
        .then(
          () => 'resolved',
          () => 'rejected'
        );
      getRenderState().sendMessage({ text: 'third' });
      expect(queuedTexts()).toEqual(['third']);
      getRenderState().clearError();
      await expect(second).resolves.toBe('rejected');
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['third']);
    });

    it('does not pause again for a stopped turn that rejects after the queue resumed', async () => {
      const { getRenderState, sentTexts, queuedTexts, chat } = setup();
      const realSend = chat.sendMessage;
      let rejectLate: (error: Error) => void = () => {};
      let calls = 0;
      chat.sendMessage = ((...args: Parameters<typeof realSend>) => {
        calls++;
        if (calls === 1) {
          (chat as any).setStatus({ status: 'streaming' });
          return new Promise<void>((_, reject) => {
            rejectLate = reject;
          });
        }
        return realSend(...args);
      }) as typeof realSend;
      getRenderState()
        .sendMessage({ text: 'first' })
        .catch(() => {});
      await tick();
      getRenderState().stop();
      await tick();
      getRenderState().sendMessage({ text: 'second' });
      rejectLate(Object.assign(new Error('aborted'), { name: 'AbortError' }));

      await waitFor(() => expect(sentTexts()).toEqual(['second']));
      expect(queuedTexts()).toEqual([]);
    });
  });

  describe('turns made of several steps', () => {
    const hasToolResultOnly = ({ messages }: { messages: UIMessage[] }) => {
      const last = messages[messages.length - 1];
      return (
        last.role === 'assistant' &&
        last.parts.some(
          (part) =>
            'toolCallId' in part &&
            (part as { state?: string }).state === 'output-available'
        ) &&
        !last.parts.some((part) => part.type === 'text')
      );
    };
    // A client tool answered during the step makes the chat continue the turn
    // with a second request once the step ends. The decision to continue
    // takes a task, during which the chat reads as idle.
    const continueAfterToolResult = (getChat: () => Chat<UIMessage>) => ({
      sendAutomaticallyWhen: async (options: { messages: UIMessage[] }) => {
        await tick();
        return hasToolResultOnly(options);
      },
      onToolCall: ({
        toolCall,
      }: {
        toolCall: { toolName: string; toolCallId: string };
      }) => {
        getChat().addToolResult({
          tool: toolCall.toolName,
          toolCallId: toolCall.toolCallId,
          output: { ok: true },
        } as any);
      },
    });
    const endStepWithToolCall = (reply: Reply) =>
      reply.enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-1',
        toolName: 'demo',
        input: {},
      });
    const pendingToolParts = (messages: UIMessage[]) =>
      messages.flatMap((message) =>
        message.parts.filter(
          (part) =>
            'toolCallId' in part &&
            ((part as { state?: string }).state === 'input-streaming' ||
              (part as { state?: string }).state === 'input-available')
        )
      );

    it('keeps a message queued across the steps of a regenerated reply, and Stop keeps it unsent', async () => {
      let chat!: Chat<UIMessage>;
      const created = setup({}, continueAfterToolResult(() => chat) as any);
      chat = created.chat;
      const { getRenderState, sentTexts, queuedTexts, finishReply, replies } =
        created;
      await created.startFirstReply();
      replies[0].enqueue({ type: 'text-start', id: 't' });
      replies[0].enqueue({ type: 'text-delta', id: 't', delta: 'hello' });
      replies[0].enqueue({ type: 'text-end', id: 't' });
      await finishReply(0);

      getRenderState().regenerate();
      await waitFor(() => expect(replies).toHaveLength(2));
      getRenderState().sendMessage({ text: 'second' });

      endStepWithToolCall(replies[1]);
      await finishReply(1);
      await waitFor(() => expect(replies).toHaveLength(3));

      expect(queuedTexts()).toEqual(['second']);

      await getRenderState().stop();
      await tick();
      await tick();

      expect(sentTexts()).not.toContain('second');
      expect(queuedTexts()).toEqual(['second']);
    });

    it('keeps a message queued across the steps of the initial message reply, and Stop keeps it unsent', async () => {
      let chat!: Chat<UIMessage>;
      const created = setup(
        { initialUserMessage: 'first' },
        continueAfterToolResult(() => chat) as any
      );
      chat = created.chat;
      const { getRenderState, sentTexts, queuedTexts, finishReply, replies } =
        created;
      await waitFor(() => expect(replies).toHaveLength(1));
      getRenderState().sendMessage({ text: 'second' });

      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await waitFor(() => expect(replies).toHaveLength(2));

      expect(queuedTexts()).toEqual(['second']);

      await getRenderState().stop();
      await tick();
      await tick();

      expect(sentTexts()).not.toContain('second');
      expect(queuedTexts()).toEqual(['second']);
    });

    it('keeps a message queued across the steps of a resumed reply, then sends it', async () => {
      let chat!: Chat<UIMessage>;
      const created = setup(
        { resume: true },
        continueAfterToolResult(() => chat) as any
      );
      chat = created.chat;
      const { getRenderState, sentTexts, queuedTexts, finishReply, replies } =
        created;
      await waitFor(() => expect(replies).toHaveLength(1));
      getRenderState().sendMessage({ text: 'second' });

      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await waitFor(() => expect(replies).toHaveLength(2));

      expect(queuedTexts()).toEqual(['second']);
      expect(sentTexts()).not.toContain('second');

      await finishReply(1);
      await waitFor(() => expect(sentTexts()).toContain('second'));
      expect(queuedTexts()).toEqual([]);
    });

    it('waits for a tool result that arrives after the step ended, then sends', async () => {
      const created = setup({}, {
        sendAutomaticallyWhen: hasToolResultOnly,
      } as any);
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });

      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();

      expect(chat.status).toBe('ready');
      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);

      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await waitFor(() => expect(replies).toHaveLength(2));
      expect(queuedTexts()).toEqual(['second']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'first', 'second'])
      );
    });

    it('sends the queued message once a tool result ends the turn without another step', async () => {
      const created = setup();
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });

      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('still sends straight away while a tool call waits for an answer', async () => {
      const created = setup();
      const { chat, getRenderState, sentTexts, finishReply, replies } = created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await finishReply(0);
      expect(chat.status).toBe('ready');

      getRenderState().sendMessage({ text: 'second' });

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(getRenderState().queuedMessages).toEqual([]);
    });

    it('sends after Stop during a client tool call, with the call reported as settled', async () => {
      const created = setup();
      const { chat, getRenderState, sentTexts, sentMessages, replies } =
        created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );

      await getRenderState().stop();
      await tick();
      getRenderState().sendMessage({ text: 'second' });

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(pendingToolParts(sentMessages(1))).toEqual([]);
      expect(chat.status).not.toBe('error');
      expect(chat.error).toBeUndefined();
      expect(getRenderState().queuedMessages).toEqual([]);
    });

    it('sends the chosen message after a settled Stop during a client tool call', async () => {
      const created = setup();
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        sentMessages,
        replies,
      } = created;
      await created.startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );

      await getRenderState().stop();
      await waitFor(() => expect(chat.status).toBe('ready'));
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(pendingToolParts(sentMessages(1))).toEqual([]);
      expect(getRenderState().queuedMessages).toEqual([]);
    });

    it('sends the waiting message after Stop during a client tool call and a new send', async () => {
      const created = setup();
      const {
        chat,
        getRenderState,
        sentTexts,
        sentMessages,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      await getRenderState().stop();
      await tick();
      expect(sentTexts()).toEqual(['first']);

      getRenderState().sendMessage({ text: 'third' });

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(pendingToolParts(sentMessages(1))).toEqual([]);
      expect(chat.status).not.toBe('error');
      expect(queuedTexts()).toEqual(['third']);
    });

    it('sends a message sent in the same task as Stop during a client tool call, once the stopped reply settles', async () => {
      const created = setup();
      const { chat, getRenderState, sentTexts, sentMessages, replies } =
        created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );

      getRenderState().stop();
      getRenderState().sendMessage({ text: 'second' });

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(pendingToolParts(sentMessages(1))).toEqual([]);
      expect(chat.status).not.toBe('error');
      expect(getRenderState().queuedMessages).toEqual([]);
    });

    it('sends from the top on a send made in the same task as Stop during a client tool call', async () => {
      const created = setup();
      const { chat, getRenderState, sentTexts, queuedTexts, replies } = created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );

      getRenderState().stop();
      getRenderState().sendMessage({ text: 'third' });

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['third']);
    });

    it('keeps holding a later queue after the message sent right after Stop was removed', async () => {
      const created = setup();
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      getRenderState().stop();
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().removeQueuedMessage(
        getRenderState().queuedMessages[0].id
      );
      await waitFor(() => expect(chat.status).toBe('ready'));
      await tick();

      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() => expect(replies).toHaveLength(2));
      getRenderState().sendMessage({ text: 'fourth' });
      endStepWithToolCall(replies[1]);
      await finishReply(1);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first', 'third']);
      expect(queuedTexts()).toEqual(['fourth']);
    });

    it('keeps holding a later queue after a regenerate dropped the message sent right after Stop', async () => {
      const created = setup();
      const {
        chat,
        getRenderState,
        sendMessages,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      getRenderState().stop();
      getRenderState().sendMessage({ text: 'second' });

      getRenderState().regenerate();
      await waitFor(() => expect(replies).toHaveLength(2));
      getRenderState().sendMessage({ text: 'third' });
      endStepWithToolCall(replies[1]);
      await finishReply(1);
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['third']);
    });

    it.each([['the step ended', async (_: ReturnType<typeof setup>) => {}]])(
      'holds the queue on a new tool call of a reply continued by a tool result after %s',
      async (_, afterToolCall) => {
        const created = setup({}, {
          sendAutomaticallyWhen: hasToolResultOnly,
        } as any);
        const { chat, getRenderState, sendMessages, queuedTexts, replies } =
          created;
        await created.startFirstReply();
        endStepWithToolCall(replies[0]);
        await waitFor(() =>
          expect(pendingToolParts(chat.messages)).toHaveLength(1)
        );
        await afterToolCall(created);
        if (chat.status === 'streaming') {
          await created.finishReply(0);
          await tick();
        }

        chat.addToolResult({
          tool: 'demo',
          toolCallId: 'call-1',
          output: { ok: true },
        } as any);
        await waitFor(() => expect(replies).toHaveLength(2));
        await waitFor(() => expect(chat.status).toBe('streaming'));
        getRenderState().sendMessage({ text: 'second' });
        replies[1].enqueue({
          type: 'tool-input-available',
          toolCallId: 'call-2',
          toolName: 'demo',
          input: {},
        });
        await created.finishReply(1);
        await tick();
        await tick();

        expect(sendMessages).toHaveBeenCalledTimes(2);
        expect(queuedTexts()).toEqual(['second']);
        expect(pendingToolParts(chat.messages)).toHaveLength(1);
      }
    );

    it('holds the queue on a new tool call of a send started once the stopped reply has settled, before the queue looks', async () => {
      const created = setup({}, {
        sendAutomaticallyWhen: hasToolResultOnly,
      } as any);
      const { chat, getRenderState, sendMessages, queuedTexts, replies } =
        created;
      const first = getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(chat.status).toBe('streaming'));
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      // Runs after the stopped reply settles, before the deferred drain.
      first.finally(() =>
        chat.addToolResult({
          tool: 'demo',
          toolCallId: 'call-1',
          output: { ok: true },
        } as any)
      );

      getRenderState().stop();
      getRenderState().sendMessage({ text: 'second' });
      await waitFor(() => expect(replies).toHaveLength(2));
      getRenderState().sendMessage({ text: 'third' });
      replies[1].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-2',
        toolName: 'demo',
        input: {},
      });
      await created.finishReply(1);
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['third']);
    });

    it('holds the queue on a new tool call of a send started in the same task as Stop', async () => {
      const created = setup({}, {
        sendAutomaticallyWhen: hasToolResultOnly,
      } as any);
      const { chat, getRenderState, sendMessages, queuedTexts, replies } =
        created;
      const first = getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(chat.status).toBe('streaming'));
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      first.catch(() => {});
      getRenderState().stop();
      getRenderState().sendMessage({ text: 'second' });
      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await waitFor(() => expect(replies).toHaveLength(2));
      getRenderState().sendMessage({ text: 'third' });
      replies[1].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-2',
        toolName: 'demo',
        input: {},
      });
      await created.finishReply(1);
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['third']);
    });

    it('does not continue a tool call of a reply stopped before its result arrives', async () => {
      const created = setup({}, {
        sendAutomaticallyWhen: hasToolResultOnly,
      } as any);
      const { chat, getRenderState, sendMessages, replies } = created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      await getRenderState().stop();
      await tick();
      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(replies).toHaveLength(1);
      expect(chat.status).toBe('ready');
    });

    it('sends a message sent as the reply fails during a client tool call, once the failed reply settles', async () => {
      const created = setup();
      const { chat, getRenderState, sentTexts, queuedTexts, replies } = created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      chat['~registerStatusCallback'](() => {
        if (chat.status === 'error' && queuedTexts().length === 0) {
          getRenderState().sendMessage({ text: 'second' });
        }
      });

      replies[0].error(new Error('reply failed'));

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it.each([
      [
        'a regenerate once the stopped reply settled',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          await getRenderState().stop();
          await tick();
          getRenderState().regenerate();
        },
      ],
      [
        'a regenerate in the same task as Stop',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          getRenderState().stop();
          getRenderState().regenerate();
        },
      ],
      [
        'a send without a message in the same task as Stop',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          getRenderState().stop();
          getRenderState().sendMessage();
        },
      ],
      [
        'a regenerate as the reply fails',
        async ({ chat, getRenderState, replies }: ReturnType<typeof setup>) => {
          let regenerated = false;
          chat['~registerStatusCallback'](() => {
            if (!regenerated && chat.status === 'error') {
              regenerated = true;
              getRenderState().regenerate();
            }
          });
          replies[0].error(new Error('reply failed'));
        },
      ],
    ])(
      'holds the queue on a tool call of the reply started by %s',
      async (_, startReply) => {
        const created = setup();
        const { chat, getRenderState, sendMessages, queuedTexts, replies } =
          created;
        getRenderState()
          .sendMessage({ text: 'first' })
          .catch(() => {});
        await waitFor(() => expect(chat.status).toBe('streaming'));
        endStepWithToolCall(replies[0]);
        await waitFor(() =>
          expect(pendingToolParts(chat.messages)).toHaveLength(1)
        );

        await startReply(created);
        await waitFor(() => expect(replies).toHaveLength(2));
        await waitFor(() => expect(chat.status).toBe('streaming'));
        replies[1].enqueue({
          type: 'tool-input-available',
          toolCallId: 'call-2',
          toolName: 'demo',
          input: {},
        });
        await waitFor(() =>
          expect(pendingToolParts(chat.messages.slice(-1))).toHaveLength(1)
        );
        getRenderState().sendMessage({ text: 'second' });
        await created.finishReply(1);
        await tick();
        await tick();

        expect(sendMessages).toHaveBeenCalledTimes(2);
        expect(queuedTexts()).toEqual(['second']);
      }
    );

    it('holds the queue on a regenerated reply that repeats the tool call id unanswered at Stop', async () => {
      const created = setup();
      const { chat, getRenderState, sendMessages, queuedTexts, replies } =
        created;
      getRenderState()
        .sendMessage({ text: 'first' })
        .catch(() => {});
      await waitFor(() => expect(chat.status).toBe('streaming'));
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      await getRenderState().stop();
      await tick();

      getRenderState()
        .regenerate()
        .catch(() => {});
      await waitFor(() => expect(replies).toHaveLength(2));
      await waitFor(() => expect(chat.status).toBe('streaming'));
      endStepWithToolCall(replies[1]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages.slice(-1))).toHaveLength(1)
      );
      getRenderState().sendMessage({ text: 'second' });
      await created.finishReply(1);
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['second']);
    });

    it.each([
      [
        'Stop, regenerate and a send in the same task',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          getRenderState().stop();
          getRenderState()
            .regenerate()
            .catch(() => {});
          getRenderState().sendMessage({ text: 'second' });
        },
        false,
      ],
      [
        'Stop and regenerate in the same task, with a send once the new reply asked for the tool',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          getRenderState().stop();
          getRenderState()
            .regenerate()
            .catch(() => {});
        },
        true,
      ],
      [
        'a regenerate and a send as the reply fails',
        async ({ chat, getRenderState, replies }: ReturnType<typeof setup>) => {
          let regenerated = false;
          chat['~registerStatusCallback'](() => {
            if (!regenerated && chat.status === 'error') {
              regenerated = true;
              getRenderState()
                .regenerate()
                .catch(() => {});
              getRenderState().sendMessage({ text: 'second' });
            }
          });
          replies[0].error(new Error('reply failed'));
        },
        false,
      ],
      [
        'Stop, a send, regenerate and a send in the same task',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          getRenderState().stop();
          getRenderState().sendMessage({ text: 'dropped' });
          getRenderState()
            .regenerate()
            .catch(() => {});
          getRenderState().sendMessage({ text: 'second' });
        },
        false,
      ],
      [
        'a settled Stop and a regenerate',
        async ({ getRenderState }: ReturnType<typeof setup>) => {
          await getRenderState().stop();
          await tick();
          getRenderState()
            .regenerate()
            .catch(() => {});
        },
        true,
      ],
    ])(
      'holds the queue on a regenerated reply that repeats the tool call id after %s',
      async (_, startReply, sendLate) => {
        const created = setup();
        const { chat, getRenderState, sendMessages, queuedTexts, replies } =
          created;
        getRenderState()
          .sendMessage({ text: 'first' })
          .catch(() => {});
        await waitFor(() => expect(chat.status).toBe('streaming'));
        endStepWithToolCall(replies[0]);
        await waitFor(() =>
          expect(pendingToolParts(chat.messages)).toHaveLength(1)
        );

        await startReply(created);
        await waitFor(() => expect(replies).toHaveLength(2));
        await waitFor(() => expect(chat.status).toBe('streaming'));
        endStepWithToolCall(replies[1]);
        await waitFor(() =>
          expect(pendingToolParts(chat.messages.slice(-1))).toHaveLength(1)
        );
        if (sendLate) {
          getRenderState().sendMessage({ text: 'second' });
        }
        await created.finishReply(1);
        await tick();
        await tick();

        expect(sendMessages).toHaveBeenCalledTimes(2);
        expect(queuedTexts()).toEqual(['second']);
      }
    );

    it('sends the queued message once a reply ends on a tool call the server runs', async () => {
      const { getRenderState, sentTexts, queuedTexts, finishReply, replies } =
        setup();
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      getRenderState().sendMessage({ text: 'second' });
      replies[0].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-1',
        toolName: 'demo',
        input: {},
        providerExecuted: true,
      });
      await finishReply(0);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('holds the queue on a tool call still streaming its input while the reply runs', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        replies,
        startFirstReply,
      } = setup();
      await startFirstReply();
      replies[0].enqueue({
        type: 'tool-input-start',
        toolCallId: 'call-1',
        toolName: 'demo',
      });
      getRenderState().sendMessage({ text: 'second' });
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('sends the queued message once a reply ends on a tool call whose input never completed', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        replies,
        startFirstReply,
      } = setup();
      await startFirstReply();
      replies[0].enqueue({
        type: 'tool-input-start',
        toolCallId: 'call-1',
        toolName: 'demo',
      });
      getRenderState().sendMessage({ text: 'second' });
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      await finishReply(0);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('holds the queue on a new tool call after Stop comes again after the send that followed Stop', async () => {
      const created = setup({}, {
        sendAutomaticallyWhen: hasToolResultOnly,
      } as any);
      const { chat, getRenderState, sendMessages, queuedTexts, replies } =
        created;
      await created.startFirstReply();
      endStepWithToolCall(replies[0]);
      await waitFor(() =>
        expect(pendingToolParts(chat.messages)).toHaveLength(1)
      );
      getRenderState().stop();
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().stop();
      await waitFor(() => expect(chat.status).toBe('ready'));
      await tick();

      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await tick();
      await tick();
      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(queuedTexts()).toEqual(['second']);

      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() => expect(replies).toHaveLength(2));
      await waitFor(() => expect(chat.status).toBe('streaming'));
      replies[1].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-2',
        toolName: 'demo',
        input: {},
      });
      await created.finishReply(1);
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['third']);
    });

    it('sends the waiting message once a reply is appended after the unanswered tool call', async () => {
      const created = setup();
      const { getRenderState, sentTexts, queuedTexts, finishReply, replies } =
        created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      getRenderState().setMessages((messages) => [
        ...messages,
        { id: 'note', role: 'user', parts: [{ type: 'text', text: 'note' }] },
        {
          id: 'answer',
          role: 'assistant',
          parts: [{ type: 'text', text: 'ok' }],
        },
      ]);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual([]);
    });

    it('keeps holding the queue when a message is appended after the unanswered tool call', async () => {
      const created = setup();
      const { getRenderState, sentTexts, queuedTexts, finishReply, replies } =
        created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();

      getRenderState().setMessages((messages) => [
        ...messages,
        { id: 'note', role: 'user', parts: [{ type: 'text', text: 'note' }] },
      ]);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);
    });

    it('releases the oldest waiting message on a send made while a tool call is unanswered', async () => {
      const created = setup();
      const {
        chat,
        getRenderState,
        sentTexts,
        sentMessages,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();
      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);

      getRenderState().sendMessage({ text: 'third' });

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(pendingToolParts(sentMessages(1))).toEqual([]);
      expect(chat.status).not.toBe('error');
      expect(chat.error).toBeUndefined();
      expect(queuedTexts()).toEqual(['third']);
    });

    it('keeps a message queued while a late tool result is decided on and continued, and Stop keeps it unsent', async () => {
      let answer!: (options: { output: unknown }) => Promise<void>;
      const created = setup(
        {
          tools: {
            demo: {
              onToolCall: ({
                addToolResult,
              }: {
                addToolResult: typeof answer;
              }) => {
                answer = addToolResult;
              },
              timeout: false,
            },
          },
          sendAutomaticallyWhen: async (options: { messages: UIMessage[] }) => {
            await tick();
            await tick();
            return hasToolResultOnly(options);
          },
        } as any,
        {},
        { builtChat: true }
      );
      const {
        chat,
        getRenderState,
        sendMessages,
        sentTexts,
        queuedTexts,
        finishReply,
        replies,
      } = created;
      await created.startFirstReply();
      getRenderState().sendMessage({ text: 'second' });
      endStepWithToolCall(replies[0]);
      await finishReply(0);
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      answer({ output: { ok: true } });
      await waitFor(() => expect(replies).toHaveLength(2));
      await waitFor(() => expect(chat.status).toBe('streaming'));
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(queuedTexts()).toEqual(['second']);

      await getRenderState().stop();
      await tick();
      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(sentTexts()).not.toContain('second');
      expect(queuedTexts()).toEqual(['second']);
    });
  });

  describe('a continuation predicate that cancels while it decides', () => {
    const toolCall = {
      type: 'tool-input-available',
      toolCallId: 'call-1',
      toolName: 'demo',
      input: {},
    } as const;
    const runToPredicate = async (
      created: ReturnType<typeof setup>,
      predicate: jest.Mock
    ) => {
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(created.replies).toHaveLength(1));
      created.replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(created.chat.messages)).toContain('call-1')
      );
      created.replies[0].enqueue({ type: 'finish' });
      created.replies[0].close();
      await waitFor(() => expect(predicate).toHaveBeenCalled());
    };

    it('does not continue when the predicate disposes the widget and returns true', async () => {
      let widgetRef: ReturnType<typeof setup>['widget'] | undefined;
      const predicate = jest.fn(() => {
        widgetRef!.dispose();
        return true;
      });
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      widgetRef = created.widget;

      await runToPredicate(created, predicate);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not continue when the predicate disposes the widget and resolves true', async () => {
      let widgetRef: ReturnType<typeof setup>['widget'] | undefined;
      const predicate = jest.fn(() => {
        widgetRef!.dispose();
        return Promise.resolve(true);
      });
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      widgetRef = created.widget;

      await runToPredicate(created, predicate);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not continue when the predicate queues disposal in a microtask and returns true', async () => {
      let widgetRef: ReturnType<typeof setup>['widget'] | undefined;
      const predicate = jest.fn(() => {
        queueMicrotask(() => widgetRef!.dispose());
        return true;
      });
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      widgetRef = created.widget;

      await runToPredicate(created, predicate);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not continue when the predicate disposes through Promise.then and returns true', async () => {
      let widgetRef: ReturnType<typeof setup>['widget'] | undefined;
      const predicate = jest.fn(() => {
        void Promise.resolve().then(() => widgetRef!.dispose());
        return true;
      });
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      widgetRef = created.widget;

      await runToPredicate(created, predicate);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not continue when onFinish disposes the widget before the decision registers', async () => {
      let widgetRef: ReturnType<typeof setup>['widget'] | undefined;
      const predicate = jest.fn(() => true);
      const created = setup(
        {
          sendAutomaticallyWhen: predicate,
          onFinish: () => {
            widgetRef?.dispose();
          },
        } as any,
        {},
        { builtChat: true }
      );
      widgetRef = created.widget;

      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(created.replies).toHaveLength(1));
      created.replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(created.chat.messages)).toContain('call-1')
      );
      created.replies[0].enqueue({ type: 'finish' });
      created.replies[0].close();
      await waitFor(() => expect(created.chat.status).toBe('ready'));
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('continues when the predicate returns true without disposal', async () => {
      const predicate = jest.fn(() => true);
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );

      await runToPredicate(created, predicate);
      await waitFor(() =>
        expect(created.sendMessages).toHaveBeenCalledTimes(2)
      );
    });

    it('does not continue when the predicate returns false', async () => {
      const predicate = jest.fn(() => false);
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );

      await runToPredicate(created, predicate);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('cancels a pending async decision when the widget is disposed after registration', async () => {
      let resolvePredicate!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (resolvePredicate = resolve))
      );
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      await runToPredicate(created, predicate);

      created.widget.dispose();
      resolvePredicate(true);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('keeps a provided chat continuation when the widget is disposed during a microtask', async () => {
      let widgetRef: ReturnType<typeof setup>['widget'] | undefined;
      let chat!: Chat<UIMessage>;
      const predicate = jest.fn(() => {
        queueMicrotask(() => widgetRef!.dispose());
        return true;
      });
      const created = setup({}, {
        sendAutomaticallyWhen: predicate,
        onToolCall: ({ toolCall }: any) =>
          chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          } as any),
      } as any);
      chat = created.chat;
      widgetRef = created.widget;

      await runToPredicate(created, predicate);
      await waitFor(() =>
        expect(created.sendMessages).toHaveBeenCalledTimes(2)
      );
    });

    it('sends an explicit message-less request after disposal', async () => {
      const created = setup({}, {}, { builtChat: true });
      created.widget.dispose();

      const request = (
        created.getRenderState().sendMessage as unknown as () => Promise<void>
      )();
      await waitFor(() =>
        expect(created.sendMessages).toHaveBeenCalledTimes(1)
      );
      created.replies[0].close();
      await request;
    });

    it('does not send a continuation whose request preparation resolves after disposal', async () => {
      const predicate = jest.fn(() => true);
      let prepareCalls = 0;
      let releasePrepare: (() => void) | undefined;
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        {
          builtChat: true,
          transport: {
            prepareSendMessagesRequest: (params: {
              id: string;
              messageId?: string;
              trigger: string;
              messages: UIMessage[];
              body?: Record<string, unknown>;
            }) => {
              prepareCalls += 1;
              const prepared = {
                body: {
                  id: params.id,
                  messageId: params.messageId,
                  trigger: params.trigger,
                  messages: params.messages,
                  ...params.body,
                },
              };
              if (prepareCalls === 2) {
                return new Promise((resolve) => {
                  releasePrepare = () => resolve(prepared);
                });
              }
              return prepared;
            },
          },
        }
      );
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(created.replies).toHaveLength(1));
      created.replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(created.chat.messages)).toContain('call-1')
      );
      created.replies[0].enqueue({ type: 'finish' });
      created.replies[0].close();
      await waitFor(() => expect(prepareCalls).toBe(2));

      created.widget.dispose();
      releasePrepare!();
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
      expect(created.chat.status).toBe('ready');
    });

    it('sends an explicitly accepted message whose transport starts after disposal', async () => {
      const created = setup({}, {}, { builtChat: true });
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(created.replies).toHaveLength(1));

      void created.chat.sendMessage({ text: 'second' });
      created.widget.dispose();
      created.endReply(0);
      await waitFor(() =>
        expect(created.sendMessages).toHaveBeenCalledTimes(2)
      );

      expect(created.sentTexts()).toEqual(['first', 'second']);
      created.endReply(1);
    });

    it('keeps explicit sends after disposal unchanged', async () => {
      const created = setup({}, {}, { builtChat: true });
      created.widget.dispose();
      const sent = created.chat.sendMessage({ text: 'after' });
      await waitFor(() =>
        expect(created.sendMessages).toHaveBeenCalledTimes(1)
      );

      expect(created.sentTexts()).toEqual(['after']);
      created.endReply(0);
      await sent;
    });

    it('does not evaluate the predicate of a disposed built chat after reinit', async () => {
      const predicate = jest.fn(() => true);
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(created.replies).toHaveLength(1));
      const oldChat = created.chat;
      created.replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(created.chat.messages)).toContain('call-1')
      );
      created.reinit();
      created.replies[0].enqueue({ type: 'finish' });
      created.replies[0].close();
      await waitFor(() => expect(oldChat.status).toBe('ready'));
      await tick();
      await tick();

      expect(predicate).not.toHaveBeenCalled();
      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not continue when the predicate replaces the widget', async () => {
      let reinitRef: (() => void) | undefined;
      const predicate = jest.fn(() => {
        reinitRef?.();
        return Promise.resolve(true);
      });
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      reinitRef = created.reinit;

      await runToPredicate(created, predicate);
      await tick();
      await tick();

      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('reports a predicate that throws without continuing', async () => {
      const predicate = jest.fn(() => {
        throw new Error('predicate failed');
      });
      const created = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      created.getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(created.replies).toHaveLength(1));
      created.getRenderState().sendMessage({ text: 'second' });
      created.replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(created.chat.messages)).toContain('call-1')
      );
      created.replies[0].enqueue({ type: 'finish' });
      created.replies[0].close();
      await waitFor(() => expect(predicate).toHaveBeenCalled());
      await waitFor(() => expect(created.chat.status).toBe('error'));
      await tick();

      expect(created.sentTexts()).toEqual(['first']);
      expect(created.queuedTexts()).toEqual(['second']);
      expect(created.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not send a continuation when Stop runs while preparing outbound messages', async () => {
      let stop: (() => void) | undefined;
      const predicate = jest.fn(() => true);
      const resolveCancelledToolOutput = jest.fn(() => {
        stop?.();
        return { output: { cancelled: true } };
      });
      const created = setup({}, {
        messages: [
          { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hi' }] },
          {
            id: 'a1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-demo',
                toolCallId: 'call-1',
                state: 'input-available',
                input: {},
              },
              {
                type: 'tool-demo',
                toolCallId: 'call-2',
                state: 'input-available',
                input: {},
              },
            ],
          },
        ],
        sendAutomaticallyWhen: predicate,
        resolveCancelledToolOutput,
      } as any);
      stop = () => {
        created.getRenderState().stop();
      };

      void created.chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await waitFor(() => expect(predicate).toHaveBeenCalledTimes(1));
      await tick();

      expect(resolveCancelledToolOutput).toHaveBeenCalled();
      expect(created.sendMessages).not.toHaveBeenCalled();
    });
  });

  describe('an interrupted continuation decision', () => {
    const toolCall = {
      type: 'tool-input-available',
      toolCallId: 'call-1',
      toolName: 'demo',
      input: {},
    } as const;
    const startPendingContinuation = async (
      widget: { chatInstance: Chat<UIMessage> },
      replies: Reply[],
      predicate: jest.Mock
    ) => {
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(widget.chatInstance.messages)).toContain('call-1')
      );
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(widget.chatInstance.status).toBe('ready'));
      await waitFor(() => expect(predicate).toHaveBeenCalled());
    };

    it('sends the chosen message next when a built chat decision resolves true', async () => {
      let resolvePredicate!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (resolvePredicate = resolve))
      );
      const { widget, getRenderState, sentTexts, sendMessages, replies } =
        setup(
          { sendAutomaticallyWhen: predicate } as any,
          {},
          { builtChat: true }
        );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await startPendingContinuation(widget, replies, predicate);

      getRenderState().sendMessage({ text: 'second' });
      await tick();
      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await tick();

      resolvePredicate(true);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first', 'second']);
      expect(sendMessages).toHaveBeenCalledTimes(2);
    });

    it('sends the chosen message next when a built chat decision resolves false', async () => {
      let resolvePredicate!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (resolvePredicate = resolve))
      );
      const { widget, getRenderState, sentTexts, sendMessages, replies } =
        setup(
          { sendAutomaticallyWhen: predicate } as any,
          {},
          { builtChat: true }
        );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await startPendingContinuation(widget, replies, predicate);

      getRenderState().sendMessage({ text: 'second' });
      await tick();
      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await tick();

      resolvePredicate(false);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
    });

    it('sends the chosen message next when onFinish selects it synchronously', async () => {
      let selectNow: (() => void) | undefined;
      const { chat, getRenderState, sentTexts, sendMessages, replies } = setup(
        {
          tools: {
            demo: {
              onToolCall: ({ addToolResult }: any) =>
                addToolResult({ output: { ok: true } }),
            },
          },
          sendAutomaticallyWhen: () => true,
          onFinish: () => {
            const select = selectNow;
            selectNow = undefined;
            select?.();
          },
        } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(chat.messages)).toContain('call-1')
      );
      getRenderState().sendMessage({ text: 'second' });
      await tick();
      const [second] = getRenderState().queuedMessages;
      selectNow = () => getRenderState().sendQueuedMessageNow(second.id);

      replies[0].enqueue({ type: 'finish' });
      replies[0].close();

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
    });

    it('sends the chosen message next when the predicate itself selects it', async () => {
      let pendingDecision!: Promise<boolean>;
      let selectNow: (() => void) | undefined;
      const predicate = jest.fn(() => {
        const select = selectNow;
        selectNow = undefined;
        select?.();
        return pendingDecision;
      });
      const { widget, getRenderState, sentTexts, sendMessages, replies } =
        setup(
          {
            tools: {
              demo: {
                onToolCall: ({ addToolResult }: any) =>
                  addToolResult({ output: { ok: true } }),
              },
            },
            sendAutomaticallyWhen: predicate,
          } as any,
          {},
          { builtChat: true }
        );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(widget.chatInstance.messages)).toContain('call-1')
      );
      getRenderState().sendMessage({ text: 'second' });
      await tick();
      const [second] = getRenderState().queuedMessages;
      selectNow = () => getRenderState().sendQueuedMessageNow(second.id);
      pendingDecision = new Promise<boolean>(() => {});
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();

      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first', 'second']);
      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(predicate).toHaveBeenCalledTimes(1);
    });

    it('sends the chosen message next for a provided chat when the decision resolves true', async () => {
      let resolvePredicate!: (value: boolean) => void;
      let chat!: Chat<UIMessage>;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (resolvePredicate = resolve))
      );
      const created = setup({}, {
        sendAutomaticallyWhen: predicate,
        onToolCall: ({ toolCall }: any) =>
          chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          } as any),
      } as any);
      chat = created.chat;
      const { getRenderState, sentTexts, sendMessages, replies } = created;
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(chat.messages)).toContain('call-1')
      );
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(predicate).toHaveBeenCalled());

      getRenderState().sendMessage({ text: 'second' });
      await tick();
      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await tick();

      resolvePredicate(true);
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first', 'second']);
      expect(sendMessages).toHaveBeenCalledTimes(2);
    });

    it('sends the chosen message when Send now races a rejected pending decision', async () => {
      let rejectDecision: (reason: unknown) => void = () => {};
      let markDecisionLoaded!: () => void;
      const decisionLoaded = new Promise<void>((resolve) => {
        markDecisionLoaded = resolve;
      });
      const predicate = jest.fn(
        () =>
          ({
            then(
              _onFulfilled?: ((value: boolean) => unknown) | null,
              onRejected?: ((reason: unknown) => unknown) | null
            ) {
              rejectDecision = (reason) => {
                onRejected?.(reason);
              };
              markDecisionLoaded();
              return Promise.resolve();
            },
          }) as unknown as PromiseLike<boolean>
      );
      const { chat, getRenderState, sentTexts, sendMessages, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(chat.messages)).toContain('call-1')
      );
      getRenderState().sendMessage({ text: 'second' });
      await tick();
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(predicate).toHaveBeenCalled());
      await decisionLoaded;

      const [second] = getRenderState().queuedMessages;
      rejectDecision(new Error('decision failed'));
      getRenderState().sendQueuedMessageNow(second.id);

      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(sendMessages).toHaveBeenCalledTimes(2);
    });

    it('ignores a late continuation after Stop and still sends the chosen message in a provided chat', async () => {
      let chat!: Chat<UIMessage>;
      const predicate = jest.fn(() => new Promise<boolean>(() => {}));
      const created = setup({}, {
        sendAutomaticallyWhen: predicate,
        onToolCall: () => undefined,
      } as any);
      chat = created.chat;
      const { getRenderState, sentTexts, sendMessages, queuedTexts, replies } =
        created;

      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      getRenderState().sendMessage({ text: 'second' });
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(chat.messages)).toContain('call-1')
      );
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(chat.status).toBe('ready'));
      await tick();
      expect(queuedTexts()).toEqual(['second']);

      await getRenderState().stop();
      await tick();
      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await tick();
      expect(predicate).not.toHaveBeenCalled();

      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));

      await tick();
      await tick();

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(sentTexts()).toEqual(['first', 'second']);
    });

    it('sends the remaining queued message when a restored tool result arrives after Send now', async () => {
      const predicate = jest.fn(() => true);
      const {
        chat,
        getRenderState,
        sendMessages,
        sentTexts,
        queuedTexts,
        replies,
        startFirstReply,
        finishReply,
      } = setup({}, {
        messages: [
          {
            id: 'u-restored',
            role: 'user',
            parts: [{ type: 'text', text: 'old' }],
          },
          {
            id: 'a-restored',
            role: 'assistant',
            parts: [
              {
                type: 'tool-demo',
                toolCallId: 'call-restored',
                state: 'input-available',
                input: {},
              },
            ],
          },
        ],
        sendAutomaticallyWhen: predicate,
        onToolCall: () => undefined,
      } as any);

      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() => expect(queuedTexts()).toEqual(['second', 'third']));

      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      await waitFor(() => expect(replies).toHaveLength(2));

      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-restored',
        output: { ok: true },
      } as any);
      await finishReply(1);

      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
      expect(sendMessages).toHaveBeenCalledTimes(3);
      expect(predicate).not.toHaveBeenCalled();
      expect(queuedTexts()).toEqual([]);
    });

    it('still continues a restored tool call when no Stop happened', async () => {
      const predicate = jest.fn(() => true);
      const { chat, sendMessages, sentTexts } = setup({}, {
        messages: [
          {
            id: 'u-restored',
            role: 'user',
            parts: [{ type: 'text', text: 'old' }],
          },
          {
            id: 'a-restored',
            role: 'assistant',
            parts: [
              {
                type: 'tool-demo',
                toolCallId: 'call-restored',
                state: 'input-available',
                input: {},
              },
            ],
          },
        ],
        sendAutomaticallyWhen: predicate,
        onToolCall: () => undefined,
      } as any);

      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-restored',
        output: { ok: true },
      } as any);

      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(1));
      expect(predicate).toHaveBeenCalledTimes(1);
      expect(sentTexts()).toEqual(['old']);
    });

    it.each(['restored', 'assigned through messages'] as const)(
      'does not continue a preliminary tool output after Stop (%s)',
      async (mode) => {
        const predicate = jest.fn(() => true);
        const preliminaryMessages = [
          {
            id: 'u-restored',
            role: 'user',
            parts: [{ type: 'text', text: 'old' }],
          },
          {
            id: 'a-restored',
            role: 'assistant',
            parts: [
              {
                type: 'tool-demo',
                toolCallId: 'call-restored',
                state: 'output-available',
                input: {},
                output: { partial: true },
                preliminary: true,
              },
            ],
          },
        ] as UIMessage[];
        const { chat, sendMessages } = setup({}, {
          ...(mode === 'restored' ? { messages: preliminaryMessages } : {}),
          sendAutomaticallyWhen: predicate,
          onToolCall: () => undefined,
        } as any);
        if (mode !== 'restored') {
          chat.messages = preliminaryMessages;
        }
        await chat.stop();
        await chat.addToolResult({
          tool: 'demo',
          toolCallId: 'call-restored',
          output: { ok: true },
        } as any);

        const part = chat.messages.find(
          (message) => message.id === 'a-restored'
        )?.parts[0] as any;
        expect(part).toMatchObject({
          state: 'output-available',
          output: { ok: true },
        });
        expect(part.preliminary).toBeUndefined();
        expect(predicate).not.toHaveBeenCalled();
        expect(sendMessages).not.toHaveBeenCalled();
      }
    );

    it('does not continue a tool call that was pending before Stop', async () => {
      const predicate = jest.fn(() => true);
      const { chat, sendMessages } = setup({}, {
        sendAutomaticallyWhen: predicate,
        onToolCall: () => undefined,
      } as any);

      chat.messages = [
        {
          id: 'u-restored',
          role: 'user',
          parts: [{ type: 'text', text: 'old' }],
        },
        {
          id: 'a-restored',
          role: 'assistant',
          parts: [
            {
              type: 'tool-demo',
              toolCallId: 'call-restored',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ] as UIMessage[];
      await chat.stop();
      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-restored',
        output: { ok: true },
      } as any);
      await tick();
      await tick();

      expect(predicate).not.toHaveBeenCalled();
      expect(sendMessages).not.toHaveBeenCalled();
    });

    it('does not continue a stopped reply when its late tool result arrives after Send now', async () => {
      const { chat, getRenderState, sentTexts, sendMessages, replies } = setup(
        {},
        {
          sendAutomaticallyWhen: () => true,
          onToolCall: () => undefined,
        } as any
      );

      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      replies[0].enqueue(toolCall);
      await waitFor(() =>
        expect(JSON.stringify(chat.messages)).toContain('call-1')
      );
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() =>
        expect(getRenderState().queuedMessages).toHaveLength(2)
      );
      replies[0].enqueue({ type: 'finish' });
      replies[0].close();
      await waitFor(() => expect(chat.status).toBe('ready'));
      await tick();

      const [second] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(second.id);
      await waitFor(() => expect(sendMessages).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(replies).toHaveLength(2));

      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await tick();

      replies[1].enqueue({ type: 'finish' });
      replies[1].close();
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
      expect(sendMessages).toHaveBeenCalledTimes(3);
    });

    it('cancels a decision pending on a restored tool call of a provided chat on clear', async () => {
      let resolvePredicate!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (resolvePredicate = resolve))
      );
      const { chat, getRenderState, sendMessages } = setup({}, {
        sendAutomaticallyWhen: predicate,
        messages: [
          { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hi' }] },
          {
            id: 'a1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-demo',
                toolCallId: 'call-1',
                state: 'input-available',
                input: {},
              },
            ],
          },
        ],
      } as any);
      chat.addToolResult({
        tool: 'demo',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);
      await waitFor(() => expect(predicate).toHaveBeenCalled());

      getRenderState().clearMessages();
      resolvePredicate(true);
      await tick();
      await tick();

      expect(chat.messages).toEqual([]);
      expect(sendMessages).not.toHaveBeenCalled();
    });

    it('cancels the decision on Stop and lets a later send resume the queue', async () => {
      let resolvePredicate!: (value: boolean) => void;
      const predicate = jest.fn(
        () => new Promise<boolean>((resolve) => (resolvePredicate = resolve))
      );
      const { widget, getRenderState, sentTexts, queuedTexts, replies } = setup(
        { sendAutomaticallyWhen: predicate } as any,
        {},
        { builtChat: true }
      );
      getRenderState().sendMessage({ text: 'first' });
      await waitFor(() => expect(replies).toHaveLength(1));
      await startPendingContinuation(widget, replies, predicate);

      getRenderState().sendMessage({ text: 'second' });
      await tick();
      getRenderState().stop();
      await tick();
      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['second']);

      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['third']);

      resolvePredicate(true);
      await tick();
      await tick();
      expect(sentTexts()).toEqual(['first', 'second']);
    });
  });

  describe('a stopped send that rejects after the queue resumed', () => {
    // Holds the chat's send before it changes status, like a file read that
    // has not settled yet.
    const holdSecondSend = (chat: Chat<UIMessage>) => {
      const realSend = chat.sendMessage;
      let rejectSend: (error: Error) => void = () => {};
      let started = false;
      chat.sendMessage = ((...args: Parameters<typeof realSend>) => {
        const [message] = args;
        if (message && 'text' in message && message.text === 'second') {
          started = true;
          return new Promise<void>((_, reject) => {
            rejectSend = reject;
          });
        }
        return realSend(...args);
      }) as typeof realSend;

      return {
        reject: (error: Error) => rejectSend(error),
        isStarted: () => started,
      };
    };

    it('does not pause the queue when Send now interrupts a send whose file read rejects', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        finishReply,
      } = setup();
      const held = holdSecondSend(chat);
      await startFirstReply('first');
      const second = getRenderState()
        .sendMessage({ text: 'second' })
        .then(
          () => 'resolved',
          () => 'rejected'
        );
      getRenderState().sendMessage({ text: 'third' });
      await finishReply(0);
      await waitFor(() => expect(queuedTexts()).toEqual(['third']));
      expect(held.isStarted()).toBe(true);

      const [third] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(third.id);
      await tick();
      held.reject(new Error('file read failed'));

      await expect(second).resolves.toBe('rejected');
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual([]);
    });

    it('does not pause the queue when a stopped send rejects after Stop and a new send', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        startFirstReply,
        finishReply,
      } = setup();
      const held = holdSecondSend(chat);
      await startFirstReply('first');
      const second = getRenderState()
        .sendMessage({ text: 'second' })
        .then(
          () => 'resolved',
          () => 'rejected'
        );
      getRenderState().sendMessage({ text: 'third' });
      await finishReply(0);
      await waitFor(() => expect(queuedTexts()).toEqual(['third']));
      expect(held.isStarted()).toBe(true);

      await getRenderState().stop();
      getRenderState().sendMessage({ text: 'fourth' });
      held.reject(new Error('file read failed'));

      await expect(second).resolves.toBe('rejected');
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['fourth']);
    });

    it('still pauses the queue when the chosen message fails before reaching the chat', async () => {
      const { chat, getRenderState, sentTexts, queuedTexts, startFirstReply } =
        setup();
      const held = holdSecondSend(chat);
      await startFirstReply('first');
      const second = getRenderState()
        .sendMessage({ text: 'second' })
        .then(
          () => 'resolved',
          () => 'rejected'
        );
      getRenderState().sendMessage({ text: 'third' });
      await tick();
      const [secondQueued] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(secondQueued.id);
      await waitFor(() => expect(held.isStarted()).toBe(true));

      held.reject(new Error('file read failed'));
      await expect(second).resolves.toBe('rejected');
      await tick();
      await tick();

      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual(['third']);

      getRenderState().sendMessage({ text: 'fourth' });
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['fourth']);
    });
  });

  describe('a send preparing attached files', () => {
    const fileReaderGlobal = globalThis as unknown as {
      FileReader: typeof FileReader;
    };
    const originalFileReader = fileReaderGlobal.FileReader;
    let readers: Array<{ finish: (result: string) => void }> = [];

    beforeEach(() => {
      readers = [];
      class ControlledFileReader {
        onload: (() => void) | null = null;
        onerror: ((error: unknown) => void) | null = null;
        onabort: (() => void) | null = null;
        result: string | null = null;

        readAsDataURL() {
          readers.push({
            finish: (result) => {
              this.result = result;
              this.onload?.();
            },
          });
        }

        abort() {
          this.onabort?.();
        }
      }
      fileReaderGlobal.FileReader =
        ControlledFileReader as unknown as typeof FileReader;
    });

    afterEach(() => {
      fileReaderGlobal.FileReader = originalFileReader;
    });

    const files = () =>
      ({
        length: 1,
        0: new File(['hello'], 'hello.txt', { type: 'text/plain' }),
      }) as unknown as FileList;

    const finishFileRead = (result = 'data:text/plain;base64,aGVsbG8=') => {
      expect(readers).toHaveLength(1);
      readers[0].finish(result);
    };

    const userTexts = (chat: Chat<UIMessage>) =>
      chat.messages
        .filter((message) => message.role === 'user')
        .map((message) => {
          const textPart = message.parts.find((part) => part.type === 'text');
          return textPart && 'text' in textPart ? textPart.text : undefined;
        });

    it('sends the chosen message next when Send now interrupts a successful file read', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      const second = getRenderState()
        .sendMessage({ text: 'second', files: files() })
        .then(
          () => 'resolved',
          () => 'rejected'
        );
      getRenderState().sendMessage({ text: 'third' });
      await finishReply(0);
      await waitFor(() => expect(readers).toHaveLength(1));
      expect(queuedTexts()).toEqual(['third']);

      const [third] = getRenderState().queuedMessages;
      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual([]);
      await expect(second).resolves.toBe('resolved');

      finishFileRead();
      await tick();
      expect(userTexts(chat)).toEqual(['first', 'third']);
    });

    it('does not send a message whose file read finishes after Stop', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      const second = getRenderState()
        .sendMessage({ text: 'second', files: files() })
        .then(
          () => 'resolved',
          () => 'rejected'
        );
      await finishReply(0);
      await waitFor(() => expect(readers).toHaveLength(1));

      await getRenderState().stop();
      finishFileRead();
      await tick();
      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual([]);
      expect(userTexts(chat)).toEqual(['first']);
      await expect(second).resolves.toBe('resolved');

      getRenderState().sendMessage({ text: 'third' });
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(userTexts(chat)).toEqual(['first', 'third']);
    });

    it('sends a message whose file read completes without Stop', async () => {
      const {
        chat,
        getRenderState,
        sentTexts,
        queuedTexts,
        finishReply,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second', files: files() });
      await finishReply(0);
      await waitFor(() => expect(readers).toHaveLength(1));

      finishFileRead();
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(userTexts(chat)).toEqual(['first', 'second']);
      expect(queuedTexts()).toEqual([]);
    });
  });

  describe('a synchronous render throw while the queue changes', () => {
    const throwingRender = (renderFn: jest.Mock) => {
      let throwNext = false;
      renderFn.mockImplementation(() => {
        if (throwNext) {
          throwNext = false;
          throw new Error('render failed');
        }
      });
      return {
        throwNext: () => {
          throwNext = true;
        },
      };
    };

    it('removes a rejected queued message so it cannot dispatch when the queue resumes', async () => {
      const {
        getRenderState,
        renderFn,
        sentTexts,
        queuedTexts,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      const props = throwingRender(renderFn);

      props.throwNext();
      await expect(
        getRenderState().sendMessage({ text: 'second' })
      ).rejects.toThrow('render failed');
      expect(queuedTexts()).toEqual([]);

      await finishReply(0);
      await tick();
      expect(sentTexts()).toEqual(['first']);
      expect(queuedTexts()).toEqual([]);
    });

    it('keeps a paused queue paused when the send render throws', async () => {
      const {
        getRenderState,
        renderFn,
        sentTexts,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'fourth' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second', 'fourth']);
      const props = throwingRender(renderFn);

      props.throwNext();
      await expect(
        getRenderState().sendMessage({ text: 'third' })
      ).rejects.toThrow('render failed');
      expect(queuedTexts()).toEqual(['second', 'fourth']);
      const [second] = getRenderState().queuedMessages;
      getRenderState().removeQueuedMessage(second.id);
      await tick();
      await tick();
      await tick();

      expect(queuedTexts()).toEqual(['fourth']);
      expect(sentTexts()).toEqual(['first']);
    });

    it('restores released paused tool calls when the send render throws', async () => {
      const {
        chat,
        getRenderState,
        renderFn,
        sentTexts,
        queuedTexts,
        startFirstReply,
        replies,
      } = setup({}, {}, { pendingReconnect: true });
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      replies[0].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-1',
        toolName: 'demo',
        input: {},
      });
      await waitFor(() =>
        expect(
          getRenderState().messages.some((message) =>
            message.parts.some(
              (part) => 'toolCallId' in part && part.toolCallId === 'call-1'
            )
          )
        ).toBe(true)
      );
      const props = throwingRender(renderFn);

      getRenderState().stop();
      props.throwNext();
      await expect(
        getRenderState().sendMessage({ text: 'failed' })
      ).rejects.toThrow('render failed');
      await tick();
      await tick();
      await tick();
      expect(queuedTexts()).toEqual(['second']);
      expect(sentTexts()).toEqual(['first']);

      const resumed = getRenderState().resumeStream();
      await waitFor(() => expect(chat.status).toBe('submitted'));
      getRenderState().sendMessage({ text: 'next' });
      expect(queuedTexts()).toEqual(['second', 'next']);

      await chat.stop();
      await resumed;
      await tick();
      await tick();
      await tick();

      expect(queuedTexts()).toEqual(['second', 'next']);
      expect(sentTexts()).toEqual(['first']);
    });

    it('keeps a message-less send from resuming a paused queue when its render throws', async () => {
      const {
        getRenderState,
        renderFn,
        sentTexts,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'fourth' });
      await getRenderState().stop();
      await tick();
      expect(queuedTexts()).toEqual(['second', 'fourth']);
      const props = throwingRender(renderFn);

      props.throwNext();
      await expect(getRenderState().sendMessage()).rejects.toThrow(
        'render failed'
      );
      expect(queuedTexts()).toEqual(['second', 'fourth']);
      const [second] = getRenderState().queuedMessages;
      getRenderState().removeQueuedMessage(second.id);
      await tick();
      await tick();
      await tick();

      expect(queuedTexts()).toEqual(['fourth']);
      expect(sentTexts()).toEqual(['first']);
    });

    it('restores released paused tool calls when a message-less send render throws', async () => {
      const {
        chat,
        getRenderState,
        renderFn,
        sentTexts,
        queuedTexts,
        startFirstReply,
        replies,
      } = setup({}, {}, { pendingReconnect: true });
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      replies[0].enqueue({
        type: 'tool-input-available',
        toolCallId: 'call-1',
        toolName: 'demo',
        input: {},
      });
      await waitFor(() =>
        expect(
          getRenderState().messages.some((message) =>
            message.parts.some(
              (part) => 'toolCallId' in part && part.toolCallId === 'call-1'
            )
          )
        ).toBe(true)
      );
      const props = throwingRender(renderFn);

      getRenderState().stop();
      props.throwNext();
      await expect(getRenderState().sendMessage()).rejects.toThrow(
        'render failed'
      );
      await tick();
      await tick();
      await tick();
      expect(queuedTexts()).toEqual(['second']);
      expect(sentTexts()).toEqual(['first']);

      const resumed = getRenderState().resumeStream();
      await waitFor(() => expect(chat.status).toBe('submitted'));
      getRenderState().sendMessage({ text: 'next' });
      expect(queuedTexts()).toEqual(['second', 'next']);

      await chat.stop();
      await resumed;
      await tick();
      await tick();
      await tick();

      expect(queuedTexts()).toEqual(['second', 'next']);
      expect(sentTexts()).toEqual(['first']);
    });

    it('removes a rejected message-less send so it cannot dispatch after the chosen message', async () => {
      const {
        getRenderState,
        renderFn,
        sendMessages,
        sentTexts,
        queuedTexts,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      const [second] = getRenderState().queuedMessages;
      const props = throwingRender(renderFn);

      getRenderState().sendQueuedMessageNow(second.id);
      expect(queuedTexts()).toEqual(['third']);
      props.throwNext();
      await expect(getRenderState().sendMessage()).rejects.toThrow(
        'render failed'
      );
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'second']));
      expect(queuedTexts()).toEqual(['third']);

      await finishReply(1);
      await waitFor(() =>
        expect(sentTexts()).toEqual(['first', 'second', 'third'])
      );
      await finishReply(2);
      await tick();
      await tick();
      expect(sendMessages).toHaveBeenCalledTimes(3);
      expect(queuedTexts()).toEqual([]);
    });

    it('removes a queued handoff whose render throws so it does not adopt later', async () => {
      const {
        getRenderState,
        renderFn,
        sentTexts,
        startFirstReply,
        finishReply,
      } = setup();
      await startFirstReply('first');
      const props = throwingRender(renderFn);

      props.throwNext();
      expect(() =>
        getRenderState().adoptConversation({
          id: 'card-conversation',
          source: 'resultCard',
          messages: [
            {
              id: 'card-question',
              role: 'user',
              parts: [{ type: 'text', text: 'card question' }],
            },
            {
              id: 'card-answer',
              role: 'assistant',
              parts: [{ type: 'text', text: 'card answer' }],
            },
          ],
        })
      ).toThrow('render failed');

      await finishReply(0);
      await tick();
      expect(
        getRenderState().messages.map((message) => message.id)
      ).not.toContain('card-answer');
      expect(sentTexts()).toEqual(['first']);
    });

    it('restores the queue and chosen message when the Send now render throws', async () => {
      const {
        getRenderState,
        renderFn,
        sentTexts,
        queuedTexts,
        startFirstReply,
      } = setup();
      await startFirstReply('first');
      getRenderState().sendMessage({ text: 'second' });
      getRenderState().sendMessage({ text: 'third' });
      getRenderState().sendMessage({ text: 'fourth' });
      const [, third] = getRenderState().queuedMessages;
      let throwOnMissing = third.id;
      renderFn.mockImplementation(
        (renderState: { queuedMessages: Array<{ id: string }> }) => {
          if (
            throwOnMissing &&
            !renderState.queuedMessages.some(
              (message) => message.id === throwOnMissing
            )
          ) {
            throwOnMissing = '';
            throw new Error('render failed');
          }
        }
      );

      expect(() => getRenderState().sendQueuedMessageNow(third.id)).toThrow(
        'render failed'
      );
      expect(queuedTexts()).toEqual(['second', 'third', 'fourth']);
      await tick();
      await tick();
      expect(sentTexts()).toEqual(['first']);

      getRenderState().sendQueuedMessageNow(third.id);
      await waitFor(() => expect(sentTexts()).toEqual(['first', 'third']));
      expect(queuedTexts()).toEqual(['second', 'fourth']);
    });
  });
});
