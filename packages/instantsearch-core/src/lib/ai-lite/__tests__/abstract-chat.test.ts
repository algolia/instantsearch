/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
import { runInNewContext } from 'vm';

import {
  Chat as RuntimeChat,
  ChatState as RuntimeChatState,
} from '../../chat/chat';
import { warning } from '../../utils/logger';
import { AbstractChat } from '../abstract-chat';
import { parseJsonEventStream } from '../stream-parser';
import { lastAssistantMessageIsCompleteWithToolCalls } from '../utils';

import type {
  ChatInit,
  ChatOnErrorCallback,
  ChatOnFinishCallback,
  ChatState,
  ChatTransport,
  UIMessage,
  UIMessageChunk,
} from '../types';

class InMemoryChatState implements ChatState<UIMessage> {
  status: ChatState<UIMessage>['status'] = 'ready';
  error: Error | undefined = undefined;
  messages: UIMessage[] = [];

  pushMessage = (message: UIMessage): void => {
    this.messages = [...this.messages, message];
  };

  popMessage = (): void => {
    this.messages = this.messages.slice(0, -1);
  };

  replaceMessage = (index: number, message: UIMessage): void => {
    this.messages = [
      ...this.messages.slice(0, index),
      message,
      ...this.messages.slice(index + 1),
    ];
  };

  snapshot = <T>(thing: T): T => thing;
}

class TestChat extends AbstractChat<UIMessage> {}

class ConcurrentTestChat extends TestChat {
  startResponse(stream: ReadableStream<UIMessageChunk>): Promise<void> {
    return (this as any).consume(() => Promise.resolve(stream));
  }
}

/**
 * Builds a `ReadableStream<Uint8Array>` from raw SSE text, flushing one line
 * at a time (one `Uint8Array` per line). This mimics how a server flushes
 * events and exercises the parser's cross-chunk buffering, just like the bytes
 * a real `fetch` response body would yield.
 */
function sseToByteStream(raw: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const lines = raw.split('\n');
  let index = 0;

  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index < lines.length) {
        const isLast = index === lines.length - 1;
        controller.enqueue(encoder.encode(lines[index] + (isLast ? '' : '\n')));
        index += 1;
      } else {
        controller.close();
      }
    },
  });
}

/**
 * Wraps already-parsed chunk objects in a `ReadableStream<UIMessageChunk>` —
 * what the transport hands `AbstractChat` after parsing SSE itself. The default
 * path: reducer tests don't need the byte round-trip (the parser has its own
 * suite in `stream-parser.test.ts`), so they feed chunks straight in.
 */
function chunksToStream(
  chunks: UIMessageChunk[]
): ReadableStream<UIMessageChunk> {
  return new ReadableStream<UIMessageChunk>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk));
      controller.close();
    },
  });
}

/**
 * Parses raw SSE text the same way the production transport does
 * (`parseJsonEventStream`). Reserved for the verbatim-capture test, which is
 * authored as real server bytes and so must flow through the real parser.
 */
function streamFromSse(raw: string): ReadableStream<UIMessageChunk> {
  return parseJsonEventStream<UIMessageChunk>(sseToByteStream(raw));
}

type SendMessagesCall = Parameters<ChatTransport<UIMessage>['sendMessages']>[0];

function createTestSetup(
  {
    chunks,
    chunksByRequest,
    sse,
    streamFactory,
    sendMessagesFactory,
    onToolCall,
    onFinish,
    onError,
    sendAutomaticallyWhen,
    resolveCancelledToolOutput,
    state = new InMemoryChatState(),
  }: {
    chunks?: UIMessageChunk[];
    chunksByRequest?: UIMessageChunk[][];
    sse?: string;
    streamFactory?: (requestIndex: number) => ReadableStream<UIMessageChunk>;
    sendMessagesFactory?: (
      requestIndex: number,
      options: SendMessagesCall
    ) => Promise<ReadableStream<UIMessageChunk>>;
    onToolCall?: (
      options: { toolCall: any; signal: AbortSignal },
      addToolResult?: TestChat['addToolResult']
    ) => void | Promise<void>;
    onFinish?: ChatOnFinishCallback<UIMessage>;
    onError?: ChatOnErrorCallback;
    sendAutomaticallyWhen?: (options: {
      messages: UIMessage[];
    }) => boolean | PromiseLike<boolean>;
    resolveCancelledToolOutput?: ChatInit<UIMessage>['resolveCancelledToolOutput'];
    state?: ChatState<UIMessage>;
  } = { chunks: [] }
) {
  let requestIndex = 0;
  const makeStream = (index: number): ReadableStream<UIMessageChunk> => {
    if (streamFactory) return streamFactory(index);
    if (sse !== undefined) return streamFromSse(sse);
    return chunksToStream(chunksByRequest?.[index] ?? chunks ?? []);
  };
  const sendMessages = jest.fn(
    (options: SendMessagesCall): Promise<ReadableStream<UIMessageChunk>> => {
      const index = requestIndex;
      requestIndex += 1;
      return sendMessagesFactory
        ? sendMessagesFactory(index, options)
        : Promise.resolve(makeStream(index));
    }
  );
  const reconnectToStream = jest.fn(() => Promise.resolve(null));
  const transport: ChatTransport<UIMessage> = {
    sendMessages: sendMessages as any,
    reconnectToStream: reconnectToStream as any,
  };

  const chat = new TestChat({
    id: 'test-chat',
    state,
    transport,
    generateId: (() => {
      let i = 0;
      // eslint-disable-next-line no-plusplus
      return () => `gen-${++i}`;
    })(),
    onError,
    onFinish,
    onToolCall,
    sendAutomaticallyWhen,
    resolveCancelledToolOutput,
  });

  return { chat, state, transport, sendMessages };
}

const startChunk = (id = 'msg-1'): UIMessageChunk => ({
  type: 'start',
  messageId: id,
});
const finishChunk = (): UIMessageChunk => ({ type: 'finish' });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function assistantPart(state: ChatState<UIMessage>): any {
  const assistant = state.messages.find((m) => m.role === 'assistant');
  return assistant?.parts[0];
}

function assistantToolPart(
  state: ChatState<UIMessage>,
  toolCallId: string
): any {
  const assistant = state.messages.find(
    (message) => message.role === 'assistant'
  );
  return assistant?.parts.find(
    (part) => 'toolCallId' in part && part.toolCallId === toolCallId
  );
}

function messageById(
  state: ChatState<UIMessage>,
  messageId: string
): UIMessage {
  return state.messages.find((message) => message.id === messageId)!;
}

describe('AbstractChat.processStreamWithCallbacks', () => {
  describe('guardrail violations', () => {
    it('replaces partial assistant content with the fallback and finishes ready', async () => {
      const fallbackResponse =
        "I can't help with that request, but I can help with product questions.";
      const onFinish = jest.fn();
      const onError = jest.fn();
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          { type: 'text-start', id: 'text-1' },
          {
            type: 'text-delta',
            id: 'text-1',
            delta: 'Unsafe partial content',
          },
          {
            type: 'data-guardrail-violation',
            data: {
              category: 'blocked',
              guardrailType: 'output',
              fallbackResponse,
            },
          },
          finishChunk(),
        ],
        onError,
        onFinish,
      });

      await chat.sendMessage({ text: 'blocked request' });

      const assistant = state.messages.find((m) => m.role === 'assistant')!;

      expect(state.status).toBe('ready');
      expect(state.error).toBeUndefined();
      expect(onError).not.toHaveBeenCalled();
      expect(assistant).toMatchObject({
        id: 'msg-1',
        role: 'assistant',
        parts: [{ type: 'text', text: fallbackResponse, state: 'done' }],
      });
      expect(JSON.stringify(assistant.parts)).not.toContain(
        'Unsafe partial content'
      );
      expect(onFinish).toHaveBeenCalledWith({
        message: assistant,
        messages: state.messages,
        isAbort: false,
        isDisconnect: false,
        isError: false,
      });
    });

    it('creates a fallback assistant message when violation arrives before an assistant message starts', async () => {
      const onFinish = jest.fn();
      const onError = jest.fn();
      const { chat, state } = createTestSetup({
        chunks: [
          {
            type: 'data-guardrail-violation',
            data: {
              category: 'blocked',
              guardrailType: 'input',
              fallbackResponse: 'I cannot process this request.',
            },
          },
          finishChunk(),
        ],
        onError,
        onFinish,
      });

      await chat.sendMessage({ text: 'blocked request' });

      const assistant = state.messages.find((m) => m.role === 'assistant')!;

      expect(state.status).toBe('ready');
      expect(state.error).toBeUndefined();
      expect(onError).not.toHaveBeenCalled();
      expect(assistant).toMatchObject({
        id: 'gen-2',
        role: 'assistant',
        parts: [
          {
            type: 'text',
            text: 'I cannot process this request.',
            state: 'done',
          },
        ],
      });
      expect(onFinish).toHaveBeenCalledWith({
        message: assistant,
        messages: state.messages,
        isAbort: false,
        isDisconnect: false,
        isError: false,
      });
    });
  });

  describe('interleaved text and reasoning parts', () => {
    it.each(['text', 'reasoning'] as const)(
      'routes %s deltas and ends to the part with the matching id',
      async (type) => {
        const { chat, state } = createTestSetup({
          chunks: [
            startChunk(),
            { type: `${type}-start`, id: 'a' },
            { type: `${type}-start`, id: 'b' },
            { type: `${type}-delta`, id: 'a', delta: 'A1 ' },
            { type: `${type}-delta`, id: 'b', delta: 'B1 ' },
            { type: `${type}-end`, id: 'b' },
            { type: `${type}-delta`, id: 'a', delta: 'A2' },
            { type: `${type}-end`, id: 'a' },
            finishChunk(),
          ] as UIMessageChunk[],
        });

        await chat.sendMessage({ text: 'hi' });

        expect(messageById(state, 'msg-1').parts).toEqual([
          expect.objectContaining({ type, text: 'A1 A2', state: 'done' }),
          expect.objectContaining({ type, text: 'B1 ', state: 'done' }),
        ]);
      }
    );
  });

  describe('tool-input lifecycle (existing chunks)', () => {
    it('settles when onToolCall returns addToolResult and commits the output', async () => {
      let chat!: TestChat;
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }) =>
          chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { hits: ['hello'] },
          }),
        onFinish,
      });
      chat = setup.chat;

      const outcome = await Promise.race([
        chat.sendMessage({ text: 'search for hello' }).then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(assistantPart(setup.state)).toMatchObject({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'output-available',
        output: { hits: ['hello'] },
      });
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.objectContaining({
            parts: [
              expect.objectContaining({
                toolCallId: 'call-1',
                state: 'output-available',
              }),
            ],
          }),
        })
      );
    });

    it('settles when an async onToolCall awaits addToolResult', async () => {
      let chat!: TestChat;
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          finishChunk(),
        ],
        onToolCall: async ({ toolCall }) => {
          await chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { hits: ['hello'] },
          });
        },
      });
      chat = setup.chat;

      await expect(
        chat.sendMessage({ text: 'search for hello' })
      ).resolves.toBeUndefined();
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { hits: ['hello'] },
      });
    });

    it('passes the canonical delayed tool result to onFinish after the stream closes', async () => {
      let chat!: TestChat;
      const toolCallStarted = deferred<undefined>();
      const releaseToolResult = deferred<undefined>();
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          finishChunk(),
        ],
        onToolCall: async ({ toolCall }) => {
          toolCallStarted.resolve(undefined);
          await releaseToolResult.promise;
          await chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { hits: ['delayed'] },
          });
        },
        onFinish,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search for hello' });
      await toolCallStarted.promise;
      await new Promise((resolve) => setTimeout(resolve, 0));
      releaseToolResult.resolve(undefined);
      await send;

      const assistant = setup.state.messages.find(
        (message) => message.role === 'assistant'
      );
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { hits: ['delayed'] },
      });
      expect(setup.state.status).toBe('ready');
      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({ message: assistant })
      );
    });

    it('does not let later input chunks downgrade a committed tool result', async () => {
      let chat!: TestChat;
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          {
            type: 'tool-input-start',
            toolName: 'search',
            toolCallId: 'call-1',
          },
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '{"q":"stale"}',
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }) =>
          chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { hits: ['canonical'] },
          }),
        onFinish,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search' });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { hits: ['canonical'] },
      });
      expect(onFinish.mock.calls[0][0].message.parts[0]).toMatchObject({
        state: 'output-available',
        output: { hits: ['canonical'] },
      });
    });

    it.each([
      [
        'tool-input-error',
        {
          type: 'tool-input-error',
          toolName: 'search',
          toolCallId: 'call-1',
          input: '{"q":"stale"}',
          errorText: 'stale input error',
        },
      ],
      [
        'tool-output-error',
        {
          type: 'tool-output-error',
          toolName: 'search',
          toolCallId: 'call-1',
          errorText: 'stale output error',
        },
      ],
    ] as const)(
      'does not let a later %s downgrade a committed tool result',
      async (_name, staleChunk) => {
        let chat!: TestChat;
        const onFinish = jest.fn();
        const setup = createTestSetup({
          chunks: [
            startChunk(),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'hello' },
            },
            staleChunk,
            finishChunk(),
          ],
          onToolCall: ({ toolCall }) =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { hits: ['canonical'] },
            }),
          onFinish,
        });
        chat = setup.chat;

        await chat.sendMessage({ text: 'search' });

        expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
          state: 'output-available',
          output: { hits: ['canonical'] },
        });
        expect(onFinish.mock.calls[0][0].message.parts[0]).toMatchObject({
          state: 'output-available',
          output: { hits: ['canonical'] },
        });
      }
    );

    it('continues once after reverse-order results and ignores duplicate submissions', async () => {
      let chat!: TestChat;
      let submitLateResult!: () => Promise<void>;
      const sendAutomaticallyWhen = jest.fn(() => true);
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'first' },
            },
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-2',
              input: { q: 'second' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }) => {
          const submit = () =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { id: toolCall.toolCallId },
            });
          if (toolCall.toolCallId === 'call-1') {
            submitLateResult = submit;
          } else {
            void submit();
          }
        },
        onFinish,
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search twice' });
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledTimes(1);

      await submitLateResult();
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledTimes(2);
      expect(onFinish.mock.invocationCallOrder[0]).toBeLessThan(
        setup.sendMessages.mock.invocationCallOrder[1]
      );
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        output: { id: 'call-1' },
      });
      expect(assistantToolPart(setup.state, 'call-2')).toMatchObject({
        output: { id: 'call-2' },
      });

      await submitLateResult();
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
    });

    // Agent Studio runs its tools server-side and streams the call, its output
    // and the closing text in one turn, without flagging the call
    // `providerExecuted`. The turn is complete, so resending it duplicates the
    // answer (or gets rejected by the backend and surfaces as an error).
    it('does not auto-continue when the server answers its own tool call', async () => {
      const sendAutomaticallyWhen = jest.fn(
        lastAssistantMessageIsCompleteWithToolCalls
      );
      const { chat, state, sendMessages } = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'algolia_search_index_products',
              toolCallId: 'call-1',
              input: { query: 'shirt' },
            },
            {
              type: 'tool-output-available',
              toolName: 'algolia_search_index_products',
              toolCallId: 'call-1',
              output: { hits: [{ objectID: '1' }] },
            },
            { type: 'text-start', id: 'text-1' },
            {
              type: 'text-delta',
              id: 'text-1',
              delta: 'Here are some shirts.',
            },
            { type: 'text-end', id: 'text-1' },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        // The widget always registers display-only tools for the built-in
        // `algolia_*` tools, so `onToolCall` is always set — it just has
        // nothing to submit for a server-executed call.
        onToolCall: () => Promise.resolve(),
        sendAutomaticallyWhen,
      });

      await chat.sendMessage({ text: 'I need a shirt' });

      expect(sendMessages).toHaveBeenCalledTimes(1);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(assistantToolPart(state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { hits: [{ objectID: '1' }] },
      });
    });

    it('still auto-continues for the client tool call in a mixed turn', async () => {
      let chat!: TestChat;
      let submitClientResult!: () => Promise<void>;
      const sendAutomaticallyWhen = jest.fn(
        lastAssistantMessageIsCompleteWithToolCalls
      );
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'algolia_search_index_products',
              toolCallId: 'call-server',
              input: { query: 'shirt' },
            },
            {
              type: 'tool-output-available',
              toolName: 'algolia_search_index_products',
              toolCallId: 'call-server',
              output: { hits: [{ objectID: '1' }] },
            },
            {
              type: 'tool-input-available',
              toolName: 'addToCart',
              toolCallId: 'call-client',
              input: { objectID: '1' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }) => {
          submitClientResult = () =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { ok: true },
            });
        },
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'add the first shirt to my cart' });
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);

      await submitClientResult();
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
    });

    it('keeps response ownership when the same messages are restored', async () => {
      let chat!: TestChat;
      const submitResults = new Map<string, () => Promise<void>>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'first' },
            },
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-2',
              input: { q: 'second' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }) => {
          submitResults.set(toolCall.toolCallId, () =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { id: toolCall.toolCallId },
            })
          );
        },
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search twice' });
      chat.messages = [...chat.messages];

      await submitResults.get('call-1')!();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();

      await submitResults.get('call-2')!();
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
    });

    it('keeps a completed result pending until its follow-up request settles', async () => {
      let chat!: TestChat;
      let submitLateResult!: () => Promise<void>;
      const followUpRequest = deferred<ReadableStream<UIMessageChunk>>();
      const followUpStarted = deferred<undefined>();
      const setup = createTestSetup({
        sendMessagesFactory: (requestIndex) => {
          if (requestIndex === 0) {
            return Promise.resolve(
              chunksToStream([
                startChunk('assistant-1'),
                {
                  type: 'tool-input-available',
                  toolName: 'search',
                  toolCallId: 'call-1',
                  input: {},
                },
                finishChunk(),
              ])
            );
          }

          followUpStarted.resolve(undefined);
          return followUpRequest.promise;
        },
        onToolCall: ({ toolCall }) => {
          submitLateResult = () =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { ok: true },
            });
        },
        sendAutomaticallyWhen: () => true,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search' });

      let didSettle = false;
      const resultPromise = submitLateResult().then(() => {
        didSettle = true;
      });
      await followUpStarted.promise;

      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(didSettle).toBe(false);

      followUpRequest.resolve(
        chunksToStream([startChunk('assistant-2'), finishChunk()])
      );
      await resultPromise;

      expect(didSettle).toBe(true);
    });

    it.each([
      ['synchronous', () => false],
      ['asynchronous', () => Promise.resolve(false)],
    ])(
      'does not continue when a %s sendAutomaticallyWhen returns false',
      async (_name, sendAutomaticallyWhen) => {
        let chat!: TestChat;
        const setup = createTestSetup({
          chunks: [
            startChunk(),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            finishChunk(),
          ],
          onToolCall: ({ toolCall }) =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { ok: true },
            }),
          sendAutomaticallyWhen,
        });
        chat = setup.chat;

        await chat.sendMessage({ text: 'search' });

        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      }
    );

    it('does not continue when an awaited tool callback commits then rejects without onFinish', async () => {
      let chat!: TestChat;
      const onError = jest.fn();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: async ({ toolCall }) => {
          await chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          });
          throw new Error('tool failed after commit');
        },
        onError,
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search' });

      expect(setup.state.status).toBe('error');
      expect(setup.state.error).toEqual(new Error('tool failed after commit'));
      expect(onError).toHaveBeenCalledTimes(1);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it.each([
      [
        'throws synchronously',
        () => {
          throw new Error('tool failed');
        },
      ],
      [
        'rejects asynchronously',
        () => Promise.reject(new Error('tool failed')),
      ],
    ])(
      'uses the existing error path when onToolCall %s',
      async (_name, onToolCall) => {
        const onError = jest.fn();
        const onFinish = jest.fn();
        const setup = createTestSetup({
          chunks: [
            startChunk(),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            finishChunk(),
          ],
          onToolCall,
          onError,
          onFinish,
          sendAutomaticallyWhen: () => true,
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(setup.state.status).toBe('error');
        expect(setup.state.error).toEqual(new Error('tool failed'));
        expect(onError).toHaveBeenCalledTimes(1);
        expect(onFinish).toHaveBeenCalledTimes(1);
        expect(onFinish).toHaveBeenCalledWith(
          expect.objectContaining({
            isAbort: false,
            isDisconnect: false,
            isError: true,
          })
        );
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      }
    );

    it('infers state-less JavaScript errors without overriding explicit success', async () => {
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk(),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-2',
              input: {},
            },
            finishChunk(),
          ],
          [startChunk('msg-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          const result =
            toolCall.toolCallId === 'call-1'
              ? { errorText: 'The operation may have completed.' }
              : {
                  state: 'output-available' as const,
                  output: 'result',
                  errorText: undefined,
                };

          return addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            ...result,
          } as Parameters<NonNullable<typeof addToolResult>>[0]);
        },
        sendAutomaticallyWhen: () => true,
      });

      await setup.chat.sendMessage({ text: 'search' });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-error',
        errorText: 'The operation may have completed.',
      });
      expect(assistantToolPart(setup.state, 'call-2')).toMatchObject({
        state: 'output-available',
        output: 'result',
      });
      expect(setup.state.status).toBe('ready');
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
    });

    it('keeps a successful onFinish and reports a rejected continuation predicate once', async () => {
      let chat!: TestChat;
      const onError = jest.fn();
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }) =>
          chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          }),
        onError,
        onFinish,
        sendAutomaticallyWhen: () =>
          Promise.reject(new Error('predicate failed')),
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search' });

      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({ isError: false })
      );
      expect(onError).toHaveBeenCalledTimes(1);
      expect(setup.state.status).toBe('error');
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['aborts', [{ type: 'abort' } as UIMessageChunk, finishChunk()], 'ready'],
      [
        'fails',
        [{ type: 'error', errorText: 'stream failed' } as UIMessageChunk],
        'error',
      ],
    ])(
      'does not continue when the owning stream %s before a late result',
      async (_name, terminalChunks, expectedStatus) => {
        let submitLateResult!: () => Promise<void>;
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunks: [
            startChunk(),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            ...terminalChunks,
          ],
          onToolCall: ({ toolCall }) => {
            submitLateResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { ok: true },
              });
          },
          sendAutomaticallyWhen,
        });

        await setup.chat.sendMessage({ text: 'search' });
        await submitLateResult();

        expect(setup.state.status).toBe(expectedStatus);
        expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
          state: 'output-available',
        });
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      }
    );

    it('aborts the tool signal when the response is stopped', async () => {
      let chat!: TestChat;
      let toolSignal!: AbortSignal;
      const toolCallStarted = deferred<undefined>();
      const releaseToolCall = deferred<undefined>();
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: ({ signal }) => {
          toolSignal = signal;
          toolCallStarted.resolve(undefined);
          return releaseToolCall.promise;
        },
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      await chat.stop();

      expect(toolSignal.aborted).toBe(true);

      releaseToolCall.resolve(undefined);
      await send;
    });

    it('delivers onFinish with ready status when stopping a pending tool callback', async () => {
      let chat!: TestChat;
      const state = new InMemoryChatState();
      const toolCallStarted = deferred<undefined>();
      let statusInOnFinish: ChatState<UIMessage>['status'] | undefined;
      const onFinish = jest.fn(() => {
        statusInOnFinish = state.status;
      });
      const setup = createTestSetup({
        state,
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: () => {
          toolCallStarted.resolve(undefined);
          return new Promise<void>(() => {});
        },
        onFinish,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      // Let the closed stream wait on the pending tool callback.
      await new Promise((resolve) => setTimeout(resolve, 0));
      await chat.stop();

      const outcome = await Promise.race([
        send.then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(statusInOnFinish).toBe('ready');
      expect(state.status).toBe('ready');
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({ isAbort: true })
      );
    });

    it('settles a stopped send when onToolCall never settles', async () => {
      let chat!: TestChat;
      const toolCallStarted = deferred<undefined>();
      const onFinish = jest.fn();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: () => {
          toolCallStarted.resolve(undefined);
          return new Promise<void>(() => {});
        },
        onFinish,
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      await chat.stop();

      const outcome = await Promise.race([
        send.then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(setup.state.status).toBe('ready');
      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({
          isAbort: true,
          isDisconnect: false,
          isError: false,
        })
      );
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('settles an awaited late result after stop without continuing', async () => {
      let chat!: TestChat;
      const toolCallStarted = deferred<undefined>();
      const releaseToolResult = deferred<undefined>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: async ({ toolCall }) => {
          toolCallStarted.resolve(undefined);
          await releaseToolResult.promise;
          await chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          });
        },
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      await chat.stop();
      releaseToolResult.resolve(undefined);

      const outcome = await Promise.race([
        send.then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
      expect(setup.state.status).toBe('ready');
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('settles an awaited late result after stop and messages are cleared', async () => {
      let chat!: TestChat;
      const toolCallStarted = deferred<undefined>();
      const releaseToolResult = deferred<undefined>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: async ({ toolCall }) => {
          toolCallStarted.resolve(undefined);
          await releaseToolResult.promise;
          await chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          });
        },
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      await chat.stop();
      chat.messages = [];
      releaseToolResult.resolve(undefined);

      const outcome = await Promise.race([
        send.then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(setup.state.messages).toEqual([]);
      expect(setup.state.status).toBe('ready');
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('settles when onToolCall synchronously stops, clears and returns a result', async () => {
      let chat!: TestChat;
      const onError = jest.fn();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }) => {
          chat.stop();
          chat.messages = [];
          return chat.addToolResult({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          });
        },
        onError,
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await expect(
        chat.sendMessage({ text: 'search' })
      ).resolves.toBeUndefined();
      expect(setup.state.messages).toEqual([]);
      expect(setup.state.status).toBe('ready');
      expect(onError).not.toHaveBeenCalled();
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    describe('stop tracking scope', () => {
      it('does not continue a stopped restored call after another message sharing its tool call id commits', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ sendAutomaticallyWhen });
        setup.chat.messages = [
          {
            id: 'assistant-old',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'old' },
              },
            ],
          },
          {
            id: 'assistant-new',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'new' },
              },
            ],
          },
        ];
        await setup.chat.stop();

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-new'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'new' },
          }
        );
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(
          messageById(setup.state, 'assistant-new').parts[0]
        ).toMatchObject({
          state: 'output-available',
          output: { owner: 'new' },
        });

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-old'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'old' },
          }
        );

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(
          messageById(setup.state, 'assistant-old').parts[0]
        ).toMatchObject({
          state: 'output-available',
          output: { owner: 'old' },
        });
      });

      it('continues each restored call sharing a tool call id when no Stop happened', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunksByRequest: [
            [startChunk('assistant-a'), finishChunk()],
            [startChunk('assistant-b'), finishChunk()],
          ],
          sendAutomaticallyWhen,
        });
        setup.chat.messages = [
          {
            id: 'assistant-old',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'old' },
              },
            ],
          },
          {
            id: 'assistant-new',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'new' },
              },
            ],
          },
        ];

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-new'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'new' },
          }
        );
        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-old'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'old' },
          }
        );

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(2);
        expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      });

      it('continues a fresh restored call that appears after Stop reusing a stopped call id', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunksByRequest: [[startChunk('assistant-follow-up'), finishChunk()]],
          sendAutomaticallyWhen,
        });
        setup.chat.messages = [
          {
            id: 'assistant-old',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'old' },
              },
            ],
          },
        ];
        await setup.chat.stop();
        setup.chat.messages = [
          {
            id: 'assistant-fresh',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'fresh' },
              },
            ],
          },
        ];

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-fresh'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'fresh' },
          }
        );

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('continues a replaced dynamic-tool call that reuses message, call id and input with a different tool name', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunksByRequest: [[startChunk('assistant-follow-up'), finishChunk()]],
          sendAutomaticallyWhen,
        });
        setup.chat.messages = [
          {
            id: 'assistant-shared',
            role: 'assistant',
            parts: [
              {
                type: 'dynamic-tool',
                toolName: 'search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'same' },
              } as any,
            ],
          },
        ];
        await setup.chat.stop();
        setup.chat.messages = [
          {
            id: 'assistant-shared',
            role: 'assistant',
            parts: [
              {
                type: 'dynamic-tool',
                toolName: 'lookup',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'same' },
              } as any,
            ],
          },
        ];

        await setup.chat['~addToolResultForMessage'](setup.state.messages[0], {
          tool: 'lookup',
          toolCallId: 'call-1',
          output: { owner: 'replacement' },
        });

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('continues a fresh call beside a stopped streaming call with the same identity', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunksByRequest: [[startChunk('assistant-follow-up'), finishChunk()]],
          sendAutomaticallyWhen,
        });
        setup.chat.messages = [
          {
            id: 'assistant-shared',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-streaming',
                input: { q: 'streaming' },
              },
            ],
          },
        ];
        await setup.chat.stop();
        setup.chat.messages = [
          {
            id: 'assistant-shared',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-streaming',
                input: { q: 'streaming' },
              },
            ],
          },
          {
            id: 'assistant-shared',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'fresh' },
              },
            ],
          },
        ];

        await setup.chat['~addToolResultForMessage'](setup.state.messages[1], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'fresh' },
        });

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
        expect(setup.state.messages[1].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'fresh' },
        });
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          state: 'input-streaming',
        });
      });

      it('keeps duplicate restored calls with the same message id and tool call id stopped', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ sendAutomaticallyWhen });
        setup.chat.messages = [
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'old' },
              },
            ],
          },
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'new' },
              },
            ],
          },
        ];
        await setup.chat.stop();

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-duplicate'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'first' },
          }
        );
        await setup.chat['~addToolResultForMessage'](setup.state.messages[1], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'second' },
        });

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'first' },
        });
        expect(setup.state.messages[1].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'second' },
        });
      });

      it('keeps identical restored duplicate calls stopped after the first result commits', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ sendAutomaticallyWhen });
        const pendingPart = {
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'same' },
        } as const;
        setup.chat.messages = [
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [{ ...pendingPart }],
          },
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [{ ...pendingPart }],
          },
        ];
        await setup.chat.stop();

        await setup.chat['~addToolResultForMessage'](setup.state.messages[0], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'first' },
        });
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'first' },
        });
        expect(setup.state.messages[1].parts[0]).toMatchObject({
          state: 'input-available',
        });

        await setup.chat['~addToolResultForMessage'](setup.state.messages[1], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'second' },
        });

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(setup.state.messages[1].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'second' },
        });
      });

      it('continues identical restored duplicate calls when no Stop happened', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunksByRequest: [
            [startChunk('assistant-a'), finishChunk()],
            [startChunk('assistant-b'), finishChunk()],
          ],
          sendAutomaticallyWhen,
        });
        const pendingPart = {
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'same' },
        } as const;
        setup.chat.messages = [
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [{ ...pendingPart }],
          },
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [{ ...pendingPart }],
          },
        ];

        await setup.chat['~addToolResultForMessage'](setup.state.messages[0], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'first' },
        });
        await setup.chat['~addToolResultForMessage'](setup.state.messages[1], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'second' },
        });

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(2);
        expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      });

      it('continues a fresh restored call reusing a stopped message id and tool call id', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          chunksByRequest: [[startChunk('assistant-follow-up'), finishChunk()]],
          sendAutomaticallyWhen,
        });
        setup.chat.messages = [
          {
            id: 'assistant-reused',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'old' },
              },
            ],
          },
        ];
        await setup.chat.stop();
        setup.chat.messages = [
          {
            id: 'assistant-reused',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'fresh' },
              },
            ],
          },
        ];

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-reused'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'fresh' },
          }
        );

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('keeps Stop protection after equivalent message rehydration', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ sendAutomaticallyWhen });
        setup.chat.messages = [
          {
            id: 'assistant-rehydrated',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'rehydrated' },
              },
            ],
          },
        ];
        await setup.chat.stop();
        setup.chat.messages = JSON.parse(
          JSON.stringify(setup.chat.messages)
        ) as UIMessage[];

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-rehydrated'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { owner: 'rehydrated' },
          }
        );

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(
          messageById(setup.state, 'assistant-rehydrated').parts[0]
        ).toMatchObject({
          state: 'output-available',
          output: { owner: 'rehydrated' },
        });
      });

      it('keeps Stop protection when messages progress an awaiting call from input-streaming to input-available', async () => {
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ sendAutomaticallyWhen });
        setup.chat.messages = [
          {
            id: 'assistant-1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-streaming',
                input: {},
              },
            ],
          },
        ];
        await setup.chat.stop();
        setup.chat.messages = [
          {
            id: 'assistant-1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: {},
              },
            ],
          },
        ];

        await setup.chat['~addToolResultForMessage'](
          messageById(setup.state, 'assistant-1'),
          {
            tool: 'search',
            toolCallId: 'call-1',
            output: { ok: true },
          }
        );

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
          state: 'output-available',
          output: { ok: true },
        });
      });
    });

    describe('stop from a synchronous messages observer', () => {
      const pendingMessages = [
        {
          id: 'user-1',
          role: 'user',
          parts: [{ type: 'text', text: 'search' }],
        },
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ] as UIMessage[];

      const toolChunks: Array<[string, UIMessageChunk]> = [
        [
          'tool-input-start',
          {
            type: 'tool-input-start',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
        ],
        [
          'tool-input-delta',
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '{}',
          },
        ],
        [
          'tool-input-available',
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
        ],
      ];

      const submitResult = (chat: TestChat) =>
        chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        } as any);

      it('does not continue a tool call published in messages when an observer stops during the update', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ state, sendAutomaticallyWhen });
        let stopped = false;
        state['~registerMessagesCallback'](() => {
          if (!stopped) {
            stopped = true;
            setup.chat.stop();
          }
        });

        setup.chat.messages = pendingMessages;
        expect(stopped).toBe(true);
        await submitResult(setup.chat);

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
          state: 'output-available',
          output: { ok: true },
        });
      });

      it('continues a tool call published in messages when no observer stops', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ state, sendAutomaticallyWhen });

        setup.chat.messages = pendingMessages;
        await submitResult(setup.chat);

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it.each(toolChunks)(
        'does not continue a streamed tool call when an observer stops during %s',
        async (_name, chunk) => {
          const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
          const sendAutomaticallyWhen = jest.fn(() => true);
          const setup = createTestSetup({
            state,
            chunksByRequest: [
              [startChunk('assistant-1'), chunk, finishChunk()],
              [startChunk('assistant-2'), finishChunk()],
            ],
            sendAutomaticallyWhen,
          });
          let stopped = false;
          state['~registerMessagesCallback'](() => {
            if (
              !stopped &&
              state.messages.some((message) =>
                message.parts.some((part) => 'toolCallId' in part)
              )
            ) {
              stopped = true;
              setup.chat.stop();
            }
          });

          await setup.chat.sendMessage({ text: 'search' });
          expect(stopped).toBe(true);
          await submitResult(setup.chat);

          expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
          expect(setup.sendMessages).toHaveBeenCalledTimes(1);
          expect(
            messageById(setup.state, 'assistant-1').parts[0]
          ).toMatchObject({
            state: 'output-available',
            output: { ok: true },
          });
        }
      );

      it('does not invoke onToolCall when an observer stops during tool-input-available', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const onToolCall = jest.fn();
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          state,
          chunks: [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            finishChunk(),
          ],
          onToolCall,
          sendAutomaticallyWhen,
        });
        let stopped = false;
        state['~registerMessagesCallback'](() => {
          if (
            !stopped &&
            state.messages.some((message) =>
              message.parts.some(
                (part) =>
                  'toolCallId' in part &&
                  'state' in part &&
                  part.state === 'input-available'
              )
            )
          ) {
            stopped = true;
            setup.chat.stop();
          }
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(stopped).toBe(true);
        expect(onToolCall).not.toHaveBeenCalled();
        expect(setup.state.status).toBe('ready');
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it.each(toolChunks)(
        'continues a streamed tool call when no observer stops during %s',
        async (_name, chunk) => {
          const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
          const sendAutomaticallyWhen = jest.fn(() => true);
          const setup = createTestSetup({
            state,
            chunksByRequest: [
              [startChunk('assistant-1'), chunk, finishChunk()],
              [startChunk('assistant-2'), finishChunk()],
            ],
            sendAutomaticallyWhen,
          });

          await setup.chat.sendMessage({ text: 'search' });
          await submitResult(setup.chat);

          expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
          expect(setup.sendMessages).toHaveBeenCalledTimes(2);
        }
      );

      const outputDeltaChunks: UIMessageChunk[] = [
        startChunk('assistant-1'),
        {
          type: 'data-tool-output-delta',
          data: {
            toolCallId: 'call-1',
            toolName: 'search',
            delta: '{"ok":true}',
          },
        } as any,
        finishChunk(),
      ];

      it('does not continue a preliminary tool output when an observer stops during data-tool-output-delta', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          state,
          chunksByRequest: [
            outputDeltaChunks,
            [startChunk('assistant-2'), finishChunk()],
          ],
          sendAutomaticallyWhen,
        });
        let stopped = false;
        state['~registerMessagesCallback'](() => {
          if (
            !stopped &&
            state.messages.some((message) =>
              message.parts.some((part) => 'toolCallId' in part)
            )
          ) {
            stopped = true;
            setup.chat.stop();
          }
        });

        await setup.chat.sendMessage({ text: 'search' });
        expect(stopped).toBe(true);
        await submitResult(setup.chat);

        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
        const stoppedPart = messageById(setup.state, 'assistant-1')
          .parts[0] as any;
        expect(stoppedPart).toMatchObject({
          state: 'output-available',
          output: { ok: true },
        });
        expect(stoppedPart.preliminary).toBeUndefined();
      });

      it('continues a preliminary tool output when no observer stops during data-tool-output-delta', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({
          state,
          chunksByRequest: [
            outputDeltaChunks,
            [startChunk('assistant-2'), finishChunk()],
          ],
          sendAutomaticallyWhen,
        });

        await setup.chat.sendMessage({ text: 'search' });
        await submitResult(setup.chat);

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      });

      it('keeps identical restored duplicate calls stopped when an observer reassigns messages during publication', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const sendAutomaticallyWhen = jest.fn(() => true);
        const setup = createTestSetup({ state, sendAutomaticallyWhen });
        const pendingPart = {
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'same' },
        } as const;
        setup.chat.messages = [
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [{ ...pendingPart }],
          },
          {
            id: 'assistant-duplicate',
            role: 'assistant',
            parts: [{ ...pendingPart }],
          },
        ];
        await setup.chat.stop();
        let reassigned = false;
        state['~registerMessagesCallback'](() => {
          if (
            !reassigned &&
            state.messages.some((message) =>
              message.parts.some(
                (part) =>
                  'toolCallId' in part && part.state === 'output-available'
              )
            )
          ) {
            reassigned = true;
            setup.chat.messages = [...setup.chat.messages];
          }
        });

        await setup.chat['~addToolResultForMessage'](state.messages[0], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'first' },
        });
        await setup.chat['~addToolResultForMessage'](state.messages[1], {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'second' },
        });

        expect(reassigned).toBe(true);
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'first' },
        });
        expect(setup.state.messages[1].parts[0]).toMatchObject({
          state: 'output-available',
          output: { owner: 'second' },
        });
      });

      it('keeps Stop protection when an observer replaces an awaiting tool part during publication', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const sendAutomaticallyWhen = jest
          .fn()
          .mockReturnValueOnce(false)
          .mockReturnValue(true);
        const setup = createTestSetup({ state, sendAutomaticallyWhen });
        setup.chat.messages = [
          {
            id: 'assistant-1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-a',
                state: 'input-available',
                input: { q: 'a' },
              },
              {
                type: 'tool-search',
                toolCallId: 'call-b',
                state: 'input-available',
                input: { q: 'b-old' },
              },
            ],
          } as UIMessage,
        ];
        let replaced = false;
        state['~registerMessagesCallback'](() => {
          if (replaced) return;
          const hasTerminalA = state.messages.some((message) =>
            message.parts.some(
              (part) =>
                'toolCallId' in part &&
                part.toolCallId === 'call-a' &&
                'state' in part &&
                part.state === 'output-available'
            )
          );
          if (!hasTerminalA) return;
          replaced = true;
          setup.chat.messages = [
            {
              id: 'assistant-1',
              role: 'assistant',
              parts: [
                {
                  type: 'tool-search',
                  toolCallId: 'call-a',
                  state: 'output-available',
                  input: { q: 'a' },
                  output: { ok: true },
                },
                {
                  type: 'tool-search',
                  toolCallId: 'call-b',
                  state: 'input-available',
                  input: { q: 'b-new' },
                },
              ],
            } as UIMessage,
          ];
        });

        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-a',
          output: { ok: true },
        } as any);
        expect(replaced).toBe(true);

        await setup.chat.stop();
        await setup.chat['~addToolResultForMessage'](state.messages[0], {
          tool: 'search',
          toolCallId: 'call-b',
          output: { ok: true },
        } as any);

        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(
          state.messages[0].parts.find(
            (part) => 'toolCallId' in part && part.toolCallId === 'call-b'
          )
        ).toMatchObject({ state: 'output-available', output: { ok: true } });
      });

      it('removes a user message appended when an observer stops during publication', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const setup = createTestSetup({ state });
        let stopped = false;
        state['~registerMessagesCallback'](() => {
          if (
            !stopped &&
            state.messages.some(
              (message) =>
                message.role === 'user' &&
                message.parts.some(
                  (part) => part.type === 'text' && part.text === 'first'
                )
            )
          ) {
            stopped = true;
            void setup.chat.stop();
          }
        });

        await setup.chat.sendMessage({ text: 'first' });

        expect(stopped).toBe(true);
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(state.messages).toEqual([]);

        await setup.chat.sendMessage({ text: 'second' });
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
        const outbound = setup.sendMessages.mock.calls[0][0]
          .messages as UIMessage[];
        expect(
          outbound.some(
            (message) =>
              message.role === 'user' &&
              message.parts.some(
                (part) => part.type === 'text' && part.text === 'first'
              )
          )
        ).toBe(false);
        expect(
          outbound.some(
            (message) =>
              message.role === 'user' &&
              message.parts.some(
                (part) => part.type === 'text' && part.text === 'second'
              )
          )
        ).toBe(true);
      });

      it('removes the owned user message when an observer edits the transcript during publication', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const setup = createTestSetup({ state });
        const keptMessage = {
          id: 'kept-message',
          role: 'user',
          parts: [{ type: 'text', text: 'kept' }],
        } as UIMessage;
        let stopped = false;
        state['~registerMessagesCallback'](() => {
          if (
            !stopped &&
            state.messages.some(
              (message) =>
                message.role === 'user' &&
                message.parts.some(
                  (part) => part.type === 'text' && part.text === 'first'
                )
            )
          ) {
            stopped = true;
            setup.chat.messages = [keptMessage, ...state.messages];
            void setup.chat.stop();
          }
        });

        await setup.chat.sendMessage({ text: 'first' });

        expect(stopped).toBe(true);
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(state.messages).toEqual([keptMessage]);
      });

      it('keeps a transcript an observer replaced when Stop cancels publication', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        const setup = createTestSetup({ state });
        const keptMessage = {
          id: 'kept-message',
          role: 'user',
          parts: [{ type: 'text', text: 'kept' }],
        } as UIMessage;
        let stopped = false;
        state['~registerMessagesCallback'](() => {
          if (
            !stopped &&
            state.messages.some(
              (message) =>
                message.role === 'user' &&
                message.parts.some(
                  (part) => part.type === 'text' && part.text === 'first'
                )
            )
          ) {
            stopped = true;
            setup.chat.messages = [keptMessage];
            void setup.chat.stop();
          }
        });

        await setup.chat.sendMessage({ text: 'first' });

        expect(stopped).toBe(true);
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(state.messages).toEqual([keptMessage]);
      });

      it('removes a user message appended when Stop runs while building outbound messages', async () => {
        const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
        let shouldStop = true;
        let stop = () => {};
        const setup = createTestSetup({
          state,
          resolveCancelledToolOutput: () => {
            if (shouldStop) {
              shouldStop = false;
              stop();
            }
            return { output: { cancelled: true } };
          },
        });
        stop = () => {
          void setup.chat.stop();
        };
        setup.chat.messages = [
          {
            id: 'assistant-old',
            role: 'assistant',
            parts: [
              {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: { q: 'old' },
              },
            ],
          } as UIMessage,
        ];

        await setup.chat.sendMessage({ text: 'first' });

        expect(shouldStop).toBe(false);
        expect(setup.sendMessages).not.toHaveBeenCalled();
        expect(state.messages.map((message) => message.id)).toEqual([
          'assistant-old',
        ]);

        await setup.chat.sendMessage({ text: 'second' });

        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
        const outbound = setup.sendMessages.mock.calls[0][0]
          .messages as UIMessage[];
        expect(
          outbound.some(
            (message) =>
              message.role === 'user' &&
              message.parts.some(
                (part) => part.type === 'text' && part.text === 'first'
              )
          )
        ).toBe(false);
        expect(
          outbound.some(
            (message) =>
              message.role === 'user' &&
              message.parts.some(
                (part) => part.type === 'text' && part.text === 'second'
              )
          )
        ).toBe(true);
      });
    });

    describe('a pending continuation decision when stopped', () => {
      function setupPendingDecision(decision: PromiseLike<boolean>) {
        let chat!: TestChat;
        let submitResult!: () => Promise<void>;
        const asked = deferred<undefined>();
        const onError = jest.fn();
        const sendAutomaticallyWhen = jest.fn(() => {
          asked.resolve(undefined);
          return decision;
        });
        const setup = createTestSetup({
          chunksByRequest: [
            [
              startChunk('assistant-1'),
              {
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: {},
              },
              finishChunk(),
            ],
            [startChunk('assistant-2'), finishChunk()],
          ],
          onToolCall: ({ toolCall }) => {
            submitResult = () =>
              chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { ok: true },
              });
          },
          onError,
          sendAutomaticallyWhen,
        });
        chat = setup.chat;

        return {
          ...setup,
          asked,
          onError,
          sendAutomaticallyWhen,
          submitResult: () => submitResult(),
        };
      }

      it('does not continue when stop cancels the decision', async () => {
        const decision = deferred<boolean>();
        const setup = setupPendingDecision(decision.promise);
        await setup.chat.sendMessage({ text: 'search' });
        const result = setup.submitResult();
        await setup.asked.promise;

        await setup.chat.stop();
        decision.resolve(true);
        await result;

        expect(setup.state.status).toBe('ready');
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
        expect(setup.sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      });

      function setupAnsweredToolCall({
        onFinish,
        sendAutomaticallyWhen,
      }: {
        onFinish?: (chat: TestChat) => void;
        sendAutomaticallyWhen: (chat: TestChat) => boolean | Promise<boolean>;
      }) {
        let chat!: TestChat;
        const predicate = jest.fn(() => sendAutomaticallyWhen(chat));
        const setup = createTestSetup({
          chunksByRequest: [
            [
              startChunk('assistant-1'),
              {
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: {},
              },
              finishChunk(),
            ],
            [startChunk('assistant-2'), finishChunk()],
          ],
          onToolCall: ({ toolCall }) =>
            chat.addToolResult({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { ok: true },
            }),
          onFinish: () => onFinish?.(chat),
          sendAutomaticallyWhen: predicate,
        });
        chat = setup.chat;

        return { ...setup, sendAutomaticallyWhen: predicate };
      }

      it('does not ask for a decision when stop runs before it is asked', async () => {
        const setup = setupAnsweredToolCall({
          onFinish: (chat) => {
            Promise.resolve().then(() => chat.stop());
          },
          sendAutomaticallyWhen: () => true,
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(setup.sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('does not ask for a decision when stop runs synchronously in onFinish', async () => {
        const setup = setupAnsweredToolCall({
          onFinish: (chat) => {
            chat.stop();
          },
          sendAutomaticallyWhen: () => true,
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(setup.sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('does not continue when stop runs after the decision settles', async () => {
        const setup = setupAnsweredToolCall({
          sendAutomaticallyWhen: (chat) => {
            Promise.resolve().then(() => chat.stop());
            return true;
          },
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(setup.sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('does not continue when the decision itself stops the chat', async () => {
        const setup = setupAnsweredToolCall({
          sendAutomaticallyWhen: (chat) => {
            chat.stop();
            return true;
          },
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('continues when nothing stops the decision', async () => {
        const setup = setupAnsweredToolCall({
          sendAutomaticallyWhen: () => true,
        });

        await setup.chat.sendMessage({ text: 'search' });

        expect(setup.sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      });

      it('does not fail when the cancelled decision rejects', async () => {
        const decision = deferred<boolean>();
        const setup = setupPendingDecision(decision.promise);
        await setup.chat.sendMessage({ text: 'search' });
        const result = setup.submitResult();
        await setup.asked.promise;

        await setup.chat.stop();
        decision.reject(new Error('decision failed'));
        await result;

        expect(setup.state.status).toBe('ready');
        expect(setup.onError).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('does not report a decision rejection when stop runs before the error is handled', async () => {
        let rejectDecision: (reason: unknown) => void = () => {};
        const decisionLoaded = deferred<undefined>();
        const decision = {
          then(
            _onFulfilled?: ((value: boolean) => unknown) | null,
            onRejected?: ((reason: unknown) => unknown) | null
          ) {
            rejectDecision = (reason) => {
              onRejected?.(reason);
            };
            decisionLoaded.resolve(undefined);
            return Promise.resolve();
          },
        } as unknown as PromiseLike<boolean>;
        const setup = setupPendingDecision(decision);
        await setup.chat.sendMessage({ text: 'search' });
        const result = setup.submitResult();
        await setup.asked.promise;
        await decisionLoaded.promise;

        rejectDecision(new Error('decision failed'));
        queueMicrotask(() => {
          void setup.chat.stop();
        });
        await result;

        expect(setup.state.status).toBe('ready');
        expect(setup.onError).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });

      it('reports a decision rejection when stop does not run', async () => {
        const decision = deferred<boolean>();
        const setup = setupPendingDecision(decision.promise);
        await setup.chat.sendMessage({ text: 'search' });
        const result = setup.submitResult();
        await setup.asked.promise;

        decision.reject(new Error('decision failed'));
        await result;

        expect(setup.state.status).toBe('error');
        expect(setup.onError).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      });
    });

    it('does not let a detached response overwrite its replacement message', async () => {
      let chat!: TestChat;
      const replacementMessage: UIMessage = {
        id: 'assistant-replacement',
        role: 'assistant',
        parts: [{ type: 'text', text: 'replacement', state: 'done' }],
      };
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-detached'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          { type: 'text-start', id: 'text-1' },
          { type: 'text-delta', id: 'text-1', delta: 'stale' },
          finishChunk(),
        ],
        onToolCall: () => {
          chat.messages = [chat.messages[0], replacementMessage];
        },
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search' });

      expect(setup.state.messages).toEqual([
        expect.objectContaining({ role: 'user' }),
        replacementMessage,
      ]);
      expect(
        setup.state.messages.some(
          (message) => message.id === 'assistant-detached'
        )
      ).toBe(false);
    });

    it('does not continue a response removed by onFinish', async () => {
      let chat!: TestChat;
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          }),
        onFinish: () => {
          chat.messages = [];
        },
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search' });

      expect(setup.state.messages).toEqual([]);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not continue when its message is removed while the predicate is pending', async () => {
      let chat!: TestChat;
      const predicateStarted = deferred<undefined>();
      const predicateResult = deferred<boolean>();
      const sendAutomaticallyWhen = jest.fn(() => {
        predicateStarted.resolve(undefined);
        return predicateResult.promise;
      });
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: {},
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          }),
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await predicateStarted.promise;
      chat.messages = [];
      predicateResult.resolve(true);
      await send;

      expect(setup.state.messages).toEqual([]);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not surface a predicate error after its message is removed', async () => {
      let chat!: TestChat;
      const predicateStarted = deferred<undefined>();
      const predicateResult = deferred<boolean>();
      const sendAutomaticallyWhen = jest.fn(() => {
        predicateStarted.resolve(undefined);
        return predicateResult.promise;
      });
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { ok: true },
          }),
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      await predicateStarted.promise;
      chat.messages = [];
      predicateResult.reject(new Error('stale predicate failure'));
      await send;

      expect(setup.state.messages).toEqual([]);
      expect(setup.state.status).toBe('ready');
      expect(setup.state.error).toBeUndefined();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not let an older response predicate change newer response state', async () => {
      let submitOldResult!: TestChat['addToolResult'];
      const newerResponseStarted = deferred<undefined>();
      const finishNewerResponse = deferred<undefined>();
      const sendAutomaticallyWhen = jest.fn(() =>
        Promise.reject(new Error('old continuation predicate failed'))
      );
      const onError = jest.fn();
      const setup = createTestSetup({
        sendMessagesFactory: (requestIndex) => {
          if (requestIndex === 0) {
            return Promise.resolve(
              chunksToStream([
                startChunk('assistant-old'),
                {
                  type: 'tool-input-available',
                  toolName: 'search',
                  toolCallId: 'call-old',
                  input: {},
                },
                finishChunk(),
              ])
            );
          }

          return Promise.resolve(
            new ReadableStream<UIMessageChunk>({
              start(controller) {
                controller.enqueue(startChunk('assistant-new'));
                newerResponseStarted.resolve(undefined);
                void finishNewerResponse.promise.then(() => {
                  controller.enqueue(finishChunk());
                  controller.close();
                });
              },
            })
          );
        },
        onToolCall: ({ toolCall }, addToolResult) => {
          submitOldResult = addToolResult!;
          expect(toolCall.toolCallId).toBe('call-old');
        },
        sendAutomaticallyWhen,
        onError,
      });

      await setup.chat.sendMessage({ text: 'first request' });

      const newerSend = setup.chat.sendMessage({ text: 'second request' });
      await newerResponseStarted.promise;
      const oldResult = submitOldResult({
        tool: 'search',
        toolCallId: 'call-old',
        output: { ok: true },
      });

      finishNewerResponse.resolve(undefined);
      await newerSend;
      await oldResult;

      expect(setup.state.status).toBe('ready');
      expect(setup.state.error).toBeUndefined();
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith(
        new Error('old continuation predicate failed')
      );
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
    });

    it('commits a single fire-and-forget result and settles without hanging', async () => {
      let chat!: TestChat;
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          finishChunk(),
        ],
        // Fire-and-forget: commit but never return or await the promise.
        onToolCall: ({ toolCall }, addToolResult) => {
          void addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { hits: ['hello'] },
          });
        },
        onFinish,
      });
      chat = setup.chat;

      const outcome = await Promise.race([
        chat.sendMessage({ text: 'search for hello' }).then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(setup.state.status).toBe('ready');
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { hits: ['hello'] },
      });
      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('keeps response ownership when messages are rehydrated as fresh objects', async () => {
      let chat!: TestChat;
      const submitResults = new Map<string, () => Promise<void>>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'first' },
            },
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-2',
              input: { q: 'second' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          submitResults.set(toolCall.toolCallId, () =>
            addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { id: toolCall.toolCallId },
            })
          );
        },
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'search twice' });
      // True cross-session rehydration: structurally-equal but fresh objects,
      // so ownership survives only if it is keyed by message id.
      chat.messages = JSON.parse(JSON.stringify(chat.messages)) as UIMessage[];

      await submitResults.get('call-1')!();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();

      await submitResults.get('call-2')!();
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        output: { id: 'call-1' },
      });
      expect(assistantToolPart(setup.state, 'call-2')).toMatchObject({
        output: { id: 'call-2' },
      });
    });

    it('keeps public results available after equivalent message rehydration', async () => {
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'rehydrated' },
          },
          finishChunk(),
        ],
        onToolCall: () => undefined,
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'search' });
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'rehydrated' },
      });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { owner: 'rehydrated' },
      });
    });

    it('does not let an old response retirement disturb a newer active response', async () => {
      let chat!: TestChat;
      let secondController!: ReadableStreamDefaultController<UIMessageChunk>;
      const setup = createTestSetup({
        streamFactory: (index) => {
          if (index === 0) {
            return chunksToStream([
              startChunk('assistant-1'),
              {
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: {},
              },
              finishChunk(),
            ]);
          }
          // Second response stays open so it remains the active response.
          return new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.enqueue(startChunk('assistant-2'));
              secondController = controller;
            },
          });
        },
        // Fire-and-forget so call-1 stays owned by the first response.
        onToolCall: () => {},
        sendAutomaticallyWhen: () => false,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'first' });
      const second = chat.sendMessage({ text: 'second' });
      let guard = 0;
      while (
        !setup.state.messages.some((message) => message.id === 'assistant-2') &&
        guard++ < 500
      ) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      expect(setup.state.status).toBe('streaming');

      // Detach the first (old) response's message while the second is active.
      chat.messages = chat.messages.filter(
        (message) => message.id !== 'assistant-1'
      );

      // Retiring the old response must not clear or finalize the newer one.
      expect(setup.state.status).toBe('streaming');
      expect(
        setup.state.messages.some((message) => message.id === 'assistant-2')
      ).toBe(true);

      secondController.enqueue(finishChunk());
      secondController.close();
      await second;

      expect(setup.state.status).toBe('ready');
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.error).toBeUndefined();
    });

    it('settles a tombstoned result after retirement and cleans up ownership', async () => {
      let chat!: TestChat;
      let releaseToolResult!: () => Promise<void>;
      const onError = jest.fn();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        // Returned promise stays pending so the response is held active.
        onToolCall: ({ toolCall }, addToolResult) =>
          new Promise<void>((resolve) => {
            releaseToolResult = async () => {
              await addToolResult!({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { ok: true },
              });
              resolve();
            };
          }),
        onError,
        sendAutomaticallyWhen,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'search' });
      let guard = 0;
      while (!releaseToolResult && guard++ < 500) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      // Detach the message while the callback is in flight (tombstone kept).
      chat.messages = [];

      // The in-flight result now routes through the tombstone and settles.
      await releaseToolResult();
      await send;

      expect(setup.state.status).toBe('ready');
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(onError).not.toHaveBeenCalled();

      // Ownership is cleaned up: a later result for the same id is a no-op.
      await expect(
        chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        })
      ).resolves.toBeUndefined();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('ignores a public result routed through a retired response', async () => {
      const callbackStarted = deferred<undefined>();
      const releaseCallback = deferred<undefined>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'old' },
          },
          finishChunk(),
        ],
        onToolCall: async () => {
          callbackStarted.resolve(undefined);
          await releaseCallback.promise;
        },
        sendAutomaticallyWhen,
      });

      const send = setup.chat.sendMessage({ text: 'old request' });
      await callbackStarted.promise;

      setup.chat.messages = [];
      setup.chat.messages = [
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'restored' },
            },
          ],
        },
      ];

      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old' },
      });

      expect(setup.chat.messages[0].parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'restored' },
      });
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();

      releaseCallback.resolve(undefined);
      await send;
      expect(setup.state.status).toBe('ready');
      expect(setup.state.error).toBeUndefined();
    });

    it('lets a newer response replace a retired routing owner', async () => {
      const callbackStarted = deferred<undefined>();
      const releaseCallback = deferred<undefined>();
      const onError = jest.fn();
      let callbackCount = 0;
      const state = new InMemoryChatState();
      const sendMessages = jest.fn(() =>
        Promise.resolve(
          chunksToStream([
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ])
        )
      );
      const onToolCall = (
        { toolCall }: { toolCall: any },
        addToolResult?: TestChat['addToolResult']
      ): void | Promise<void> => {
        callbackCount++;
        if (callbackCount === 1) {
          callbackStarted.resolve(undefined);
          return releaseCallback.promise;
        }
        return addToolResult!({
          tool: toolCall.toolName,
          toolCallId: toolCall.toolCallId,
          output: { owner: 'new' },
        });
      };
      const chat = new ConcurrentTestChat({
        id: 'test-chat',
        state,
        transport: {
          sendMessages: sendMessages as any,
          reconnectToStream: jest.fn(() => Promise.resolve(null)) as any,
        },
        onError,
        onToolCall,
        sendAutomaticallyWhen: () => false,
      });

      const oldSend = chat.sendMessage({ text: 'old request' });
      await callbackStarted.promise;
      chat.messages = [];

      await chat.startResponse(
        chunksToStream([
          startChunk('assistant-new'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'new' },
          },
          finishChunk(),
        ])
      );

      expect(onError).not.toHaveBeenCalled();
      expect(state.messages[0].parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });

      releaseCallback.resolve(undefined);
      await oldSend;
      expect(state.status).toBe('ready');
    });

    it('makes a transferred routing owner inert after its message is removed', async () => {
      let addFirstResult!: TestChat['addToolResult'];
      let callbackCount = 0;
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          callbackCount++;
          if (callbackCount === 1) {
            addFirstResult = addToolResult!;
          }
          return addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: callbackCount === 1 ? 'old' : 'new' },
          });
        },
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'old request' });
      await setup.chat.sendMessage({ text: 'new request' });

      setup.chat.messages = setup.chat.messages.filter(
        (message) => message.id !== 'assistant-old'
      );
      setup.chat.messages = [
        ...setup.chat.messages,
        {
          id: 'assistant-old',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'restored' },
            },
          ],
        },
      ];

      await addFirstResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'stale' },
      });

      expect(setup.chat.messages.at(-1)?.parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'restored' },
      });
    });

    it('cleans a retired owner when the same message id is restored', async () => {
      let chat!: TestChat;
      let settleFirstToolCall!: () => Promise<void>;
      let toolCallCount = 0;
      const onError = jest.fn();
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'first' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-2'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'second' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          toolCallCount++;
          if (toolCallCount === 1) {
            return new Promise<void>((resolve) => {
              settleFirstToolCall = async () => {
                await addToolResult!({
                  tool: toolCall.toolName,
                  toolCallId: toolCall.toolCallId,
                  output: { owner: 'first' },
                });
                resolve();
              };
            });
          }

          return addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'second' },
          });
        },
        onError,
        sendAutomaticallyWhen: () => false,
      });
      chat = setup.chat;

      const firstSend = chat.sendMessage({ text: 'first search' });
      let guard = 0;
      while (!settleFirstToolCall && guard++ < 500) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      chat.messages = chat.messages.filter(
        (message) => message.id !== 'assistant-1'
      );
      chat.messages = chat.messages.concat({
        id: 'assistant-1',
        role: 'assistant',
        parts: [{ type: 'text', text: 'restored', state: 'done' }],
      });

      await settleFirstToolCall();
      await firstSend;
      await chat.sendMessage({ text: 'second search' });

      expect(onError).not.toHaveBeenCalled();
      expect(setup.state.status).toBe('ready');
      const secondAssistant = setup.state.messages.find(
        (message) => message.id === 'assistant-2'
      );
      const secondToolPart = secondAssistant?.parts.find(
        (part) => 'toolCallId' in part && part.toolCallId === 'call-1'
      );
      expect(secondToolPart).toMatchObject({
        state: 'output-available',
        output: { owner: 'second' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
    });

    it('ignores a scoped result after its response is retired', async () => {
      let chat!: TestChat;
      let settleOldToolCall!: () => Promise<void>;
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'old' },
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          new Promise<void>((resolve) => {
            settleOldToolCall = async () => {
              await addToolResult!({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old' },
              });
              resolve();
            };
          }),
        sendAutomaticallyWhen: () => false,
      });
      chat = setup.chat;

      const send = chat.sendMessage({ text: 'old request' });
      let guard = 0;
      while (!settleOldToolCall && guard++ < 500) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      chat.messages = chat.messages.filter(
        (message) => message.id !== 'assistant-1'
      );
      chat.messages = chat.messages.concat({
        id: 'assistant-1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-search',
            toolCallId: 'call-1',
            state: 'input-available',
            input: { q: 'new' },
          },
        ],
      });

      await settleOldToolCall();
      await send;

      const restoredPart = chat.messages
        .find((message) => message.id === 'assistant-1')
        ?.parts.find(
          (part) => 'toolCallId' in part && part.toolCallId === 'call-1'
        );
      expect(restoredPart).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
    });

    it('preserves the error finish when onError clears messages', async () => {
      let chat!: TestChat;
      const callbackOrder: string[] = [];
      const onError = jest.fn(() => {
        callbackOrder.push('onError');
        chat.messages = [];
      });
      const onFinish = jest.fn(() => {
        callbackOrder.push('onFinish');
      });
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: () => {
          throw new Error('tool failed');
        },
        onError,
        onFinish,
      });
      chat = setup.chat;

      await chat.sendMessage({ text: 'fail tool' });

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.objectContaining({ id: 'assistant-1' }),
          messages: [],
          isError: true,
        })
      );
      expect(callbackOrder).toEqual(['onError', 'onFinish']);
      expect(chat.messages).toEqual([]);
    });

    it('commits a reused toolCallId to its owning assistant message', async () => {
      let chat!: TestChat;
      const onFinish = jest.fn();
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-new'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'new' },
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'new' },
          }),
        onFinish,
      });
      chat = setup.chat;
      setup.state.messages = [
        {
          id: 'assistant-old',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'old' },
            },
          ],
        },
      ];

      await chat.sendMessage({ text: 'search again' });

      const oldMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-old'
      );
      const newMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-new'
      );

      expect(oldMessage?.parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'old' },
      });
      expect(newMessage?.parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(onFinish).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.objectContaining({
            id: 'assistant-new',
            parts: [
              expect.objectContaining({
                state: 'output-available',
                output: { owner: 'new' },
              }),
            ],
          }),
        })
      );

      await chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'duplicate' },
      });

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-old')
          ?.parts[0]
      ).toMatchObject({
        state: 'input-available',
        input: { q: 'old' },
      });
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
    });

    it('rejects overlapping response ownership for a reused toolCallId', async () => {
      let submitOldResult!: () => Promise<void>;
      const onError = jest.fn();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          submitOldResult ??= () =>
            addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
        },
        onError,
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await setup.chat.sendMessage({ text: 'second search' });
      await submitOldResult();

      const oldMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-old'
      );
      const newMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-new'
      );
      expect(oldMessage?.parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'old' },
      });
      expect(newMessage?.parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
      expect(setup.state.status).toBe('error');
      expect(onError).toHaveBeenCalledTimes(1);
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
    });

    it('keeps a stale callback scoped when a later response reuses its resolved toolCallId', async () => {
      let submitOldResult!: TestChat['addToolResult'];
      let submitNewResult!: TestChat['addToolResult'];
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.q === 'old') {
            submitOldResult = addToolResult!;
          } else {
            submitNewResult = addToolResult!;
          }
        },
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await submitOldResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old' },
      });
      await setup.chat.sendMessage({ text: 'second search' });

      await submitOldResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'stale' },
      });

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-old')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'old' },
      });
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });

      await submitNewResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'new' },
      });

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.state.status).toBe('ready');
    });

    it('keeps unrelated tool results active when another call id transfers', async () => {
      let submitPendingOldResult!: TestChat['addToolResult'];
      const sendAutomaticallyWhen = jest.fn(
        ({ messages }: { messages: UIMessage[] }) => {
          const oldMessage = messages.find(
            (message) => message.id === 'assistant-old'
          );
          const pendingPart = oldMessage?.parts.find(
            (part) => 'toolCallId' in part && part.toolCallId === 'call-pending'
          );

          return pendingPart &&
            'state' in pendingPart &&
            pendingPart.state === 'output-available'
            ? true
            : false;
        }
      );
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-reused',
              input: { q: 'old' },
            },
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-pending',
              input: { q: 'pending' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-reused',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.toolCallId === 'call-pending') {
            submitPendingOldResult = addToolResult!;
            return;
          }

          return addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: toolCall.input.q },
          });
        },
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await setup.chat.sendMessage({ text: 'second search' });
      await submitPendingOldResult({
        tool: 'search',
        toolCallId: 'call-pending',
        output: { owner: 'old' },
      });

      const oldMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-old'
      );
      expect(
        oldMessage?.parts.find(
          (part) => 'toolCallId' in part && part.toolCallId === 'call-pending'
        )
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'old' },
      });
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(2);
      expect(setup.sendMessages).toHaveBeenCalledTimes(3);
      expect(setup.state.status).toBe('ready');
    });

    it('allows a newer response to reuse a call id after the older response is stopped', async () => {
      const oldToolCallStarted = deferred<undefined>();
      let closeOldStream!: () => void;
      const onError = jest.fn();
      const setup = createTestSetup({
        streamFactory: (requestIndex) => {
          if (requestIndex > 0) {
            return chunksToStream([
              startChunk('assistant-new'),
              {
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: { owner: 'new' },
              },
              finishChunk(),
            ]);
          }

          let isCancelled = false;
          return new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.enqueue(startChunk('assistant-old'));
              controller.enqueue({
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: { owner: 'old' },
              });
              closeOldStream = () => {
                if (!isCancelled) controller.close();
              };
            },
            cancel() {
              isCancelled = true;
            },
          });
        },
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.owner === 'old') {
            oldToolCallStarted.resolve(undefined);
            return;
          }

          return addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'new' },
          });
        },
        sendAutomaticallyWhen: () => false,
        onError,
      });

      const oldSend = setup.chat.sendMessage({ text: 'first request' });
      await oldToolCallStarted.promise;
      await setup.chat.stop();
      closeOldStream();
      await oldSend;

      await setup.chat.sendMessage({ text: 'second request' });

      expect(onError).not.toHaveBeenCalled();
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.state.status).toBe('ready');
    });

    it('ignores an ambiguous public result after call ownership transfers', async () => {
      let submitOldPublicResult!: () => Promise<void>;
      let submitNewScopedResult!: TestChat['addToolResult'];
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.q === 'old') {
            submitOldPublicResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old' },
              });
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }

          submitNewScopedResult = addToolResult!;
          return;
        },
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await setup.chat.sendMessage({ text: 'second search' });
      await submitOldPublicResult();

      const newMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-new'
      );
      expect(newMessage?.parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });

      await submitNewScopedResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'new' },
      });

      expect(newMessage?.parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.state.status).toBe('ready');
    });

    it('routes a message-scoped result to its response when a call id is reused', async () => {
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.owner === 'old') {
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }
          return;
        },
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'first request' });
      await setup.chat.sendMessage({ text: 'second request' });

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-old')
          ?.parts[0]
      ).toMatchObject({ output: { owner: 'old' } });
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
    });

    it('keeps identifier-only results available when state snapshots messages', async () => {
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'phone' },
          },
          finishChunk(),
        ],
        onToolCall: () => undefined,
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'search' });
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { hits: 1 },
      });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { hits: 1 },
      });
    });

    it('commits a message-scoped result while snapshotting state is streaming', async () => {
      const toolCallAvailable = deferred<undefined>();
      const releaseStream = deferred<undefined>();
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        streamFactory: () =>
          new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.enqueue(startChunk('assistant-1'));
              controller.enqueue({
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: { q: 'phone' },
              });
              releaseStream.promise.then(() => {
                controller.enqueue(finishChunk());
                controller.close();
              });
            },
          }),
        onToolCall: () => {
          toolCallAvailable.resolve(undefined);
        },
        sendAutomaticallyWhen: () => false,
      });

      const send = setup.chat.sendMessage({ text: 'search' });
      await toolCallAvailable.promise;
      const result = setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { hits: 1 },
        }
      );

      try {
        await Promise.resolve();
        await Promise.resolve();
        expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
          state: 'output-available',
          output: { hits: 1 },
        });
      } finally {
        releaseStream.resolve(undefined);
        await send;
        await result;
      }
    });

    it('commits a layout result captured before a later snapshot of the same response', async () => {
      const toolCallAvailable = deferred<undefined>();
      const releaseLaterChunk = deferred<undefined>();
      const laterChunkProcessed = deferred<undefined>();
      const releaseStream = deferred<undefined>();
      const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
      state['~registerMessagesCallback'](() => {
        const assistant = state.messages.find(
          (message) => message.id === 'assistant-1'
        );
        if (
          assistant?.parts.some(
            (part) => part.type === 'text' && part.text === 'Still working'
          )
        ) {
          laterChunkProcessed.resolve(undefined);
        }
      });
      const setup = createTestSetup({
        state,
        streamFactory: () =>
          new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.enqueue(startChunk('assistant-1'));
              controller.enqueue({
                type: 'tool-input-available',
                toolName: 'search',
                toolCallId: 'call-1',
                input: { q: 'phone' },
              });
              releaseLaterChunk.promise.then(() => {
                controller.enqueue({ type: 'text-start', id: 'text-1' });
                controller.enqueue({
                  type: 'text-delta',
                  id: 'text-1',
                  delta: 'Still working',
                });
                releaseStream.promise.then(() => {
                  controller.enqueue(finishChunk());
                  controller.close();
                });
              });
            },
          }),
        onToolCall: () => {
          toolCallAvailable.resolve(undefined);
        },
        sendAutomaticallyWhen: () => false,
      });

      const send = setup.chat.sendMessage({ text: 'search' });
      await toolCallAvailable.promise;
      const capturedMessage = messageById(state, 'assistant-1');
      releaseLaterChunk.resolve(undefined);
      await laterChunkProcessed.promise;

      const currentMessage = messageById(state, 'assistant-1');
      expect(currentMessage).not.toBe(capturedMessage);

      try {
        await setup.chat['~addToolResultForMessage'](capturedMessage, {
          tool: 'search',
          toolCallId: 'call-1',
          output: { hits: 1 },
        });

        expect(assistantToolPart(state, 'call-1')).toMatchObject({
          state: 'output-available',
          output: { hits: 1 },
        });
      } finally {
        releaseStream.resolve(undefined);
        await send;
      }
    });

    it('ignores a layout result captured by an older response with the same message id', async () => {
      const oldToolAvailable = deferred<undefined>();
      const failOldResponse = deferred<undefined>();
      const state = new InMemoryChatState();
      const chat = new ConcurrentTestChat({
        state,
        onError: jest.fn(),
        onToolCall: () => {
          oldToolAvailable.resolve(undefined);
        },
        sendAutomaticallyWhen: () => false,
      });

      const oldResponse = chat.startResponse(
        new ReadableStream<UIMessageChunk>({
          start(controller) {
            controller.enqueue(startChunk('assistant-shared'));
            controller.enqueue({
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'old' },
            });
            failOldResponse.promise.then(() => {
              controller.error(new Error('disconnected'));
            });
          },
        })
      );
      await oldToolAvailable.promise;
      const oldMessage = messageById(state, 'assistant-shared');
      failOldResponse.resolve(undefined);
      await oldResponse;

      await chat.startResponse(
        chunksToStream([
          startChunk('assistant-shared'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { owner: 'new' },
          },
          finishChunk(),
        ])
      );
      const currentMessage = messageById(state, 'assistant-shared');
      expect(currentMessage).not.toBe(oldMessage);

      await chat['~addToolResultForMessage'](oldMessage, {
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old-layout' },
      });
      expect(assistantToolPart(state, 'call-1')).toMatchObject({
        state: 'input-available',
        input: { owner: 'new' },
      });

      await chat['~addToolResultForMessage'](currentMessage, {
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'new-layout' },
      });
      expect(assistantToolPart(state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { owner: 'new-layout' },
      });
    });

    it('settles a message-scoped result for a restored tool call', async () => {
      const followUpStarted = deferred<undefined>();
      const finishFollowUp = deferred<undefined>();
      const setup = createTestSetup({
        sendMessagesFactory: () => {
          followUpStarted.resolve(undefined);
          return Promise.resolve(
            new ReadableStream<UIMessageChunk>({
              start(controller) {
                controller.enqueue(startChunk('assistant-follow-up'));
                finishFollowUp.promise.then(() => {
                  controller.enqueue(finishChunk());
                  controller.close();
                });
              },
            })
          );
        },
        sendAutomaticallyWhen: () => true,
      });
      setup.chat.messages = [
        {
          id: 'assistant-other',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'other' },
            },
          ],
        },
        {
          id: 'assistant-restored',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'restored' },
            },
          ],
        },
      ];

      let settled = false;
      const result = setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-restored'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'restored' },
        }
      ).then(() => {
        settled = true;
      });

      await followUpStarted.promise;
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(settled).toBe(false);
      expect(setup.state.messages[0].parts[0]).toMatchObject({
        state: 'input-available',
      });
      expect(setup.state.messages[1].parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'restored' },
      });

      finishFollowUp.resolve(undefined);
      await result;

      expect(settled).toBe(true);
      expect(setup.state.status).toBe('ready');
    });

    it('commits concurrent public results queued for the same message', async () => {
      const responseStarted = deferred<undefined>();
      const releaseResponse = deferred<undefined>();
      const setup = createTestSetup({
        streamFactory: () =>
          new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.enqueue(startChunk('assistant-active'));
              responseStarted.resolve(undefined);
              releaseResponse.promise.then(() => {
                controller.enqueue(finishChunk());
                controller.close();
              });
            },
          }),
        sendAutomaticallyWhen: () => false,
      });
      setup.chat.messages = [
        {
          id: 'assistant-restored',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-a',
              state: 'input-available',
              input: {},
            },
            {
              type: 'tool-search',
              toolCallId: 'call-b',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ];

      const send = setup.chat.sendMessage({ text: 'keep working' });
      await responseStarted.promise;
      const results = Promise.all([
        setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-a',
          output: { value: 'a' },
        }),
        setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-b',
          output: { value: 'b' },
        }),
      ]);

      releaseResponse.resolve(undefined);
      await send;
      await results;

      expect(
        messageById(setup.state, 'assistant-restored').parts
      ).toMatchObject([
        { state: 'output-available', output: { value: 'a' } },
        { state: 'output-available', output: { value: 'b' } },
      ]);
    });

    it('warns when queued global routing becomes unsafe before commit', async () => {
      warning.cache = {};
      const warn = jest.spyOn(global.console, 'warn');
      warn.mockImplementation(() => {});
      const responseStarted = deferred<undefined>();
      const releaseResponse = deferred<undefined>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        streamFactory: () =>
          new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.enqueue(startChunk('assistant-active'));
              responseStarted.resolve(undefined);
              releaseResponse.promise.then(() => {
                controller.enqueue(finishChunk());
                controller.close();
              });
            },
          }),
        sendAutomaticallyWhen,
      });
      setup.chat.messages = [
        {
          id: 'assistant-restored',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ];

      try {
        const send = setup.chat.sendMessage({ text: 'keep working' });
        await responseStarted.promise;
        const result = setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        });
        setup.chat.messages = setup.chat.messages.filter(
          (message) => message.id !== 'assistant-restored'
        );

        releaseResponse.resolve(undefined);
        await send;
        await result;

        expect(warn).toHaveBeenCalledWith(
          '[InstantSearch.js]: addToolResult ignored because toolCallId "call-1" does not identify one pending tool call. Use the scoped addToolResult callback when call IDs may be reused.'
        );
        expect(
          setup.state.messages.some((message) =>
            message.parts.some((part) => 'output' in part)
          )
        ).toBe(false);
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      } finally {
        warn.mockRestore();
        warning.cache = {};
      }
    });

    it('ignores a public result when restored messages share a call id', async () => {
      const setup = createTestSetup({
        sendAutomaticallyWhen: () => false,
      });
      setup.chat.messages = [
        {
          id: 'assistant-old',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'old' },
            },
          ],
        },
        {
          id: 'assistant-new',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'new' },
            },
          ],
        },
      ];

      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'unknown' },
      });

      expect(setup.state.messages[0].parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'old' },
      });
      expect(setup.state.messages[1].parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(setup.state.messages[0].parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'old' },
      });
      expect(setup.state.messages[1].parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
    });

    it('keeps a call id ambiguous across separate restored messages', async () => {
      const setup = createTestSetup({
        sendAutomaticallyWhen: () => false,
      });
      setup.chat.messages = [
        {
          id: 'assistant-old',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'old' },
            },
          ],
        },
      ];
      setup.chat.messages = [];
      setup.chat.messages = [
        {
          id: 'assistant-new',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'new' },
            },
          ],
        },
      ];

      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old-delayed' },
      });

      expect(setup.state.messages[0].parts[0]).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(setup.state.messages[0].parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.state.status).toBe('ready');
    });

    it('keeps a restored call id ambiguous when a response reuses it', async () => {
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: () => undefined,
        sendAutomaticallyWhen: () => true,
      });
      setup.chat.messages = [
        {
          id: 'assistant-restored',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'restored' },
            },
          ],
        },
      ];

      await setup.chat.sendMessage({ text: 'new search' });
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'restored-delayed' },
      });

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
    });

    it('ignores a public result when an older message is restored after a live owner', async () => {
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: () => undefined,
        sendAutomaticallyWhen: () => true,
      });

      await setup.chat.sendMessage({ text: 'new search' });
      setup.chat.messages = [
        {
          id: 'assistant-old',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: { q: 'old' },
            },
          ],
        },
        ...setup.chat.messages,
      ];

      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old-delayed' },
      });

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-old')
          ?.parts[0]
      ).toMatchObject({ state: 'input-available' });
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({ state: 'input-available' });
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
    });

    it('invokes a client tool once for repeated input chunks in one response', async () => {
      const toolCallStarted = deferred<undefined>();
      const releaseToolResult = deferred<undefined>();
      const onToolCall = jest.fn(({ toolCall }, addToolResult) => {
        toolCallStarted.resolve(undefined);
        return releaseToolResult.promise.then(() =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client' },
          })
        );
      });
      const repeatedChunk: UIMessageChunk = {
        type: 'tool-input-available',
        toolName: 'search',
        toolCallId: 'call-1',
        input: { q: 'hello' },
      };
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          repeatedChunk,
          repeatedChunk,
          finishChunk(),
        ],
        onToolCall,
        sendAutomaticallyWhen: () => false,
      });

      const result = setup.chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      releaseToolResult.resolve(undefined);
      await result;

      expect(onToolCall).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { owner: 'client' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(setup.state.status).toBe('ready');
    });

    it('keeps a reused call id ambiguous for delayed public results after pruning', async () => {
      let submitDelayedOldResult!: () => Promise<void>;
      const sendAutomaticallyWhen = jest.fn(
        ({ messages }: { messages: UIMessage[] }) =>
          messages.some((message) => message.id === 'assistant-new')
      );
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.q === 'old') {
            submitDelayedOldResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old-delayed' },
              });
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }
          return;
        },
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await setup.chat.sendMessage({ text: 'second search' });

      setup.chat.messages = setup.chat.messages.filter(
        (message) => message.id !== 'assistant-old'
      );

      await submitDelayedOldResult();

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(
        setup.state.messages
          .find((message) => message.id === 'assistant-new')
          ?.parts.find(
            (part) => 'toolCallId' in part && part.toolCallId === 'call-1'
          )
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(3);
      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
    });

    it('keeps a reused call id ambiguous after every owner is pruned', async () => {
      let submitDelayedOldResult!: () => Promise<void>;
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-latest'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'latest' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.q === 'old') {
            submitDelayedOldResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old-delayed' },
              });
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }
          return;
        },
        sendAutomaticallyWhen: ({ messages }) =>
          messages.some((message) => message.id === 'assistant-latest'),
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await setup.chat.sendMessage({ text: 'second search' });
      setup.chat.messages = setup.chat.messages.filter(
        (message) =>
          message.id !== 'assistant-old' && message.id !== 'assistant-new'
      );
      await setup.chat.sendMessage({ text: 'third search' });

      await submitDelayedOldResult();

      expect(
        setup.state.messages.find(
          (message) => message.id === 'assistant-latest'
        )?.parts[0]
      ).toMatchObject({
        state: 'input-available',
        input: { q: 'latest' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(3);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-latest'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'latest' },
        }
      );

      expect(
        setup.state.messages.find(
          (message) => message.id === 'assistant-latest'
        )?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'latest' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(4);
      expect(setup.state.status).toBe('ready');
    });

    it('keeps a call id ambiguous when its first owner is pruned before reuse', async () => {
      let submitDelayedOldResult!: () => Promise<void>;
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.q === 'old') {
            submitDelayedOldResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old-delayed' },
              });
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }
          return;
        },
        sendAutomaticallyWhen: ({ messages }) =>
          messages.some((message) => message.id === 'assistant-new'),
      });

      await setup.chat.sendMessage({ text: 'first search' });
      setup.chat.messages = setup.chat.messages.filter(
        (message) => message.id !== 'assistant-old'
      );
      await setup.chat.sendMessage({ text: 'second search' });

      await submitDelayedOldResult();

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(
        setup.state.messages.find((message) => message.id === 'assistant-new')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(3);
      expect(setup.state.status).toBe('ready');
    });

    it('keeps a regenerated call ambiguous when the message id is reused', async () => {
      let submitDelayedOldResult!: () => Promise<void>;
      let submitNewScopedResult!: TestChat['addToolResult'];
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-shared'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-shared'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.owner === 'old') {
            submitDelayedOldResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old-delayed' },
              });
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }

          submitNewScopedResult = addToolResult!;
          return;
        },
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      await setup.chat.regenerate({ messageId: 'assistant-shared' });
      await submitDelayedOldResult();

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'input-available',
        input: { owner: 'new' },
      });

      await submitNewScopedResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'new' },
      });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
    });

    it('ignores a layout result captured before regenerating the same message id', async () => {
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-shared'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-shared'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { owner: 'new' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: () => undefined,
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      const oldMessage = setup.state.messages.find(
        (message) => message.id === 'assistant-shared'
      )!;
      await setup.chat.regenerate({ messageId: 'assistant-shared' });

      await setup.chat['~addToolResultForMessage'](oldMessage, {
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old-layout' },
      });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'input-available',
        input: { owner: 'new' },
      });
    });

    it('retires a response when its message occurrence is replaced with the same id', async () => {
      let submitOldScopedResult!: TestChat['addToolResult'];
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-shared'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { owner: 'old' },
          },
          finishChunk(),
        ],
        onToolCall: (_options, addToolResult) => {
          submitOldScopedResult = addToolResult!;
        },
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'first search' });
      const replacement = {
        id: 'assistant-shared',
        role: 'assistant' as const,
        parts: [
          {
            type: 'tool-search' as const,
            toolCallId: 'call-1',
            state: 'input-available' as const,
            input: { owner: 'new' },
          },
        ],
      };
      setup.chat.messages = setup.chat.messages.map((message) =>
        message.id === replacement.id ? replacement : message
      );

      await submitOldScopedResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'old-delayed' },
      });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'input-available',
        input: { owner: 'new' },
      });

      await setup.chat['~addToolResultForMessage'](replacement, {
        tool: 'search',
        toolCallId: 'call-1',
        output: { owner: 'new' },
      });

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
    });

    it('prunes detached tool ownership after every reset', async () => {
      const requestCount = 100;
      const setup = createTestSetup({
        chunksByRequest: Array.from({ length: requestCount }, (_, index) => [
          startChunk(`assistant-${index}`),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: `call-${index}`,
            input: { index },
          },
          finishChunk(),
        ]),
        onToolCall: () => undefined,
        sendAutomaticallyWhen: () => false,
      });

      for (let index = 0; index < requestCount; index++) {
        await setup.chat.sendMessage({ text: `search ${index}` });
        expect((setup.chat as any).responsesByToolCallId.size).toBe(1);
        setup.chat.messages = [];
        setup.chat.resetConversationId();
        expect((setup.chat as any).responsesByToolCallId.size).toBe(0);
      }

      expect(setup.sendMessages).toHaveBeenCalledTimes(requestCount);
      expect(setup.chat.messages).toEqual([]);
      expect((setup.chat as any).responsesByToolCallId.size).toBe(0);
    });

    it('keeps stale public results inert after clearing and resetting', async () => {
      let submitDelayedOldResult!: () => Promise<void>;
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-old'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'old' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-new'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'new' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-continuation'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          if (toolCall.input.q === 'old') {
            submitDelayedOldResult = () =>
              setup.chat.addToolResult({
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
                output: { owner: 'old-delayed' },
              });
            return addToolResult!({
              tool: toolCall.toolName,
              toolCallId: toolCall.toolCallId,
              output: { owner: 'old' },
            });
          }
          return;
        },
        sendAutomaticallyWhen: ({ messages }) =>
          messages.some((message) => message.id === 'assistant-new'),
      });

      await setup.chat.sendMessage({ text: 'old search' });
      setup.chat.messages = [];
      setup.chat.resetConversationId();
      await setup.chat.sendMessage({ text: 'new search' });

      await submitDelayedOldResult();

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'input-available',
        input: { q: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-new'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { owner: 'new' },
        }
      );

      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { owner: 'new' },
      });
      expect(setup.sendMessages).toHaveBeenCalledTimes(3);
      expect(setup.state.status).toBe('ready');
    });

    // The server answering the call first makes it server-owned: the awaited
    // client submission must still settle, but it no longer continues the turn
    // on the server's behalf.
    it('settles an awaited client result after a server result for the same call', async () => {
      const toolCallStarted = deferred<undefined>();
      const releaseToolResult = deferred<undefined>();
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: { q: 'hello' },
            },
            {
              type: 'tool-output-available',
              toolName: 'search',
              toolCallId: 'call-1',
              output: { owner: 'server' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: async ({ toolCall }, addToolResult) => {
          toolCallStarted.resolve(undefined);
          await releaseToolResult.promise;
          await addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client' },
          });
        },
        sendAutomaticallyWhen,
      });

      const send = setup.chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      releaseToolResult.resolve(undefined);

      const outcome = await Promise.race([
        send.then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(
        setup.state.messages.find((message) => message.id === 'assistant-1')
          ?.parts[0]
      ).toMatchObject({
        state: 'output-available',
        output: { owner: 'server' },
      });
      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(setup.state.status).toBe('ready');
    });

    it('lets an awaited client result replace preliminary server output', async () => {
      const toolCallStarted = deferred<undefined>();
      const releaseToolResult = deferred<undefined>();
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          {
            type: 'tool-output-available',
            toolName: 'search',
            toolCallId: 'call-1',
            output: { owner: 'server', phase: 'partial' },
            preliminary: true,
          },
          finishChunk(),
        ],
        onToolCall: async ({ toolCall }, addToolResult) => {
          toolCallStarted.resolve(undefined);
          await releaseToolResult.promise;
          await addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client', phase: 'final' },
          });
        },
        sendAutomaticallyWhen: () => false,
      });

      const send = setup.chat.sendMessage({ text: 'search' });
      await toolCallStarted.promise;
      releaseToolResult.resolve(undefined);
      await send;

      const part = setup.state.messages.find(
        (message) => message.id === 'assistant-1'
      )?.parts[0];
      expect(part).toMatchObject({
        state: 'output-available',
        output: { owner: 'client', phase: 'final' },
      });
      expect((part as any).preliminary).toBeUndefined();
      expect((part as any).rawOutput).toBeUndefined();
      expect(setup.state.status).toBe('ready');
    });

    it('merges later server metadata without replacing a committed client result', async () => {
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          {
            type: 'tool-output-available',
            toolName: 'search',
            toolCallId: 'call-1',
            output: { owner: 'server' },
            callProviderMetadata: { openai: { itemId: 'fc_123' } },
            preliminary: true,
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client' },
          }),
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'search' });

      const part = setup.state.messages.find(
        (message) => message.id === 'assistant-1'
      )?.parts[0] as any;
      expect(part).toMatchObject({
        state: 'output-available',
        output: { owner: 'client' },
        callProviderMetadata: { openai: { itemId: 'fc_123' } },
      });
      expect(part.preliminary).toBeUndefined();
    });

    it('merges metadata from a later input error without replacing a committed client result', async () => {
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          {
            type: 'tool-input-error',
            toolName: 'search',
            toolCallId: 'call-1',
            errorText: 'late input error',
            providerMetadata: { openai: { itemId: 'fc_input' } },
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client' },
          }),
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'search' });

      expect(setup.state.messages[1].parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'client' },
        callProviderMetadata: { openai: { itemId: 'fc_input' } },
      });
    });

    it('merges metadata from a later output error without replacing a committed client result', async () => {
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          {
            type: 'tool-output-error',
            toolCallId: 'call-1',
            errorText: 'late output error',
            providerMetadata: { openai: { itemId: 'fc_output' } },
          },
          finishChunk(),
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client' },
          }),
        sendAutomaticallyWhen: () => false,
      });

      await setup.chat.sendMessage({ text: 'search' });

      expect(setup.state.messages[1].parts[0]).toMatchObject({
        state: 'output-available',
        output: { owner: 'client' },
        callProviderMetadata: { openai: { itemId: 'fc_output' } },
      });
    });

    it('continues once after mixed server and client tool results', async () => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'client-call',
              input: { q: 'client' },
            },
            {
              type: 'tool-input-available',
              toolName: 'lookup',
              toolCallId: 'server-call',
              input: { q: 'server' },
              providerExecuted: true,
            },
            {
              type: 'tool-output-available',
              toolName: 'lookup',
              toolCallId: 'server-call',
              output: { owner: 'server' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) =>
          addToolResult!({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: { owner: 'client' },
          }),
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'use both tools' });

      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
    });

    it('waits for the required client result after a provider result is submitted', async () => {
      let submitClientResult!: TestChat['addToolResult'];
      const sendAutomaticallyWhen = jest.fn(() => true);
      const state = new RuntimeChatState<UIMessage>('test-chat', [], false);
      const setup = createTestSetup({
        state,
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'lookup',
              toolCallId: 'server-call',
              input: { q: 'server' },
              providerExecuted: true,
            },
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'client-call',
              input: { q: 'client' },
            },
            finishChunk(),
          ],
          [startChunk('assistant-2'), finishChunk()],
        ],
        onToolCall: ({ toolCall }, addToolResult) => {
          expect(toolCall.toolCallId).toBe('client-call');
          submitClientResult = addToolResult!;
        },
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'use both tools' });
      const message = messageById(state, 'assistant-1');

      await setup.chat['~addToolResultForMessage'](message, {
        tool: 'lookup',
        toolCallId: 'server-call',
        output: { owner: 'layout' },
      });

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);

      await submitClientResult({
        tool: 'search',
        toolCallId: 'client-call',
        output: { owner: 'client' },
      });

      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
    });

    it('warns when an unknown global toolCallId is ignored', async () => {
      warning.cache = {};
      const warn = jest.spyOn(global.console, 'warn');
      warn.mockImplementation(() => {});
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'expected',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ];

      try {
        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'missing',
          output: { privateValue: 'do not log' },
        });

        expect(warn).toHaveBeenCalledWith(
          '[InstantSearch.js]: addToolResult ignored because toolCallId "missing" does not identify one pending tool call. Use the scoped addToolResult callback when call IDs may be reused.'
        );
        expect(warn.mock.calls.join(' ')).not.toContain('do not log');
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          toolCallId: 'expected',
          state: 'input-available',
        });
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
      } finally {
        warn.mockRestore();
        warning.cache = {};
      }
    });

    it('warns when global identifier-only routing is disabled', async () => {
      warning.cache = {};
      const warn = jest.spyOn(global.console, 'warn');
      warn.mockImplementation(() => {});
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ];
      setup.chat.resetConversationId();

      try {
        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        });

        expect(warn).toHaveBeenCalledWith(
          '[InstantSearch.js]: addToolResult ignored because toolCallId "call-1" does not identify one pending tool call. Use the scoped addToolResult callback when call IDs may be reused.'
        );
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          state: 'input-available',
        });
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).not.toHaveBeenCalled();
      } finally {
        warn.mockRestore();
        warning.cache = {};
      }
    });

    it('warns once when a global toolCallId has ambiguous owners', async () => {
      warning.cache = {};
      const warn = jest.spyOn(global.console, 'warn');
      warn.mockImplementation(() => {});
      const sendAutomaticallyWhen = jest.fn(() => false);
      const setup = createTestSetup({
        chunksByRequest: [
          [
            startChunk('assistant-1'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'shared-call',
              input: { owner: 'first' },
            },
            finishChunk(),
          ],
          [
            startChunk('assistant-2'),
            {
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'shared-call',
              input: { owner: 'second' },
            },
            finishChunk(),
          ],
        ],
        onToolCall: () => undefined,
        sendAutomaticallyWhen,
      });

      try {
        await setup.chat.sendMessage({ text: 'first search' });
        await setup.chat.sendMessage({ text: 'second search' });
        const messagesBeforeResults = setup.chat.messages;

        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'shared-call',
          output: { privateValue: 'first ignored output' },
        });
        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'shared-call',
          output: { privateValue: 'second ignored output' },
        });

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith(
          '[InstantSearch.js]: addToolResult ignored because toolCallId "shared-call" does not identify one pending tool call. Use the scoped addToolResult callback when call IDs may be reused.'
        );
        expect(warn.mock.calls.join(' ')).not.toContain('ignored output');
        expect(setup.chat.messages).toBe(messagesBeforeResults);
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      } finally {
        warn.mockRestore();
        warning.cache = {};
      }
    });

    it('silently ignores an already-settled global duplicate', async () => {
      warning.cache = {};
      const warn = jest.spyOn(global.console, 'warn');
      warn.mockImplementation(() => {});
      const sendAutomaticallyWhen = jest.fn(() => false);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: {},
            },
          ],
        },
      ];

      try {
        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { accepted: true },
        });
        await setup.chat.addToolResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { accepted: false },
        });

        expect(warn).not.toHaveBeenCalled();
        expect(setup.state.messages[0].parts[0]).toMatchObject({
          state: 'output-available',
          output: { accepted: true },
        });
        expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
        expect(setup.sendMessages).not.toHaveBeenCalled();
      } finally {
        warn.mockRestore();
        warning.cache = {};
      }
    });

    it('silently ignores a response-scoped result after retirement', async () => {
      warning.cache = {};
      const warn = jest.spyOn(global.console, 'warn');
      warn.mockImplementation(() => {});
      let submitResult!: TestChat['addToolResult'];
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: (_options, addToolResult) => {
          submitResult = addToolResult!;
        },
        sendAutomaticallyWhen,
      });

      try {
        await setup.chat.sendMessage({ text: 'search' });
        setup.chat.messages = setup.chat.messages.filter(
          (message) => message.id !== 'assistant-1'
        );
        await submitResult({
          tool: 'search',
          toolCallId: 'call-1',
          output: { privateValue: 'retired output' },
        });

        expect(warn).not.toHaveBeenCalled();
        expect(
          setup.chat.messages.some((message) => message.id === 'assistant-1')
        ).toBe(false);
        expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
        expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      } finally {
        warn.mockRestore();
        warning.cache = {};
      }
    });

    it('settles an unknown public result returned from onToolCall', async () => {
      let chat!: TestChat;
      const setup = createTestSetup({
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: {},
          },
          finishChunk(),
        ],
        onToolCall: () =>
          chat.addToolResult({
            tool: 'search',
            toolCallId: 'missing',
            output: { ok: true },
          }),
      });
      chat = setup.chat;

      const outcome = await Promise.race([
        chat.sendMessage({ text: 'search' }).then(() => 'settled'),
        new Promise<string>((resolve) =>
          setTimeout(() => resolve('timed out'), 100)
        ),
      ]);

      expect(outcome).toBe('settled');
      expect(setup.state.status).toBe('ready');
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    });

    it('does not let a stopped response rejection overwrite the next response', async () => {
      const firstRequest = deferred<ReadableStream<UIMessageChunk>>();
      const setup = createTestSetup({
        sendMessagesFactory: (requestIndex) =>
          requestIndex === 0
            ? firstRequest.promise
            : Promise.resolve(
                chunksToStream([startChunk('assistant-2'), finishChunk()])
              ),
      });

      const stoppedSend = setup.chat.sendMessage({ text: 'first' });
      await Promise.resolve();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      await setup.chat.stop();
      const nextSend = setup.chat.sendMessage({ text: 'second' });
      firstRequest.reject(new Error('stale transport failure'));

      await stoppedSend;
      await nextSend;

      expect(setup.sendMessages).toHaveBeenCalledTimes(2);
      expect(setup.state.status).toBe('ready');
      expect(setup.state.error).toBeUndefined();
    });

    it('tool-input-start, tool-input-delta and tool-input-available drive a part through input-streaming to input-available, repairing partial JSON and triggering onToolCall', async () => {
      const onToolCall = jest.fn();
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-start',
            toolName: 'search',
            toolCallId: 'call-1',
          },
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '{"q":"hello',
          },
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '"',
          },
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          finishChunk(),
        ],
        onToolCall,
      });

      await chat.sendMessage({ text: 'hi' });

      const part = assistantPart(state);
      expect(part).toMatchObject({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: { q: 'hello' },
      });
      expect(onToolCall).toHaveBeenCalledTimes(1);
      expect(onToolCall).toHaveBeenCalledWith(
        expect.objectContaining({
          signal: expect.any(AbortSignal),
          toolCall: expect.objectContaining({
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          }),
        }),
        expect.any(Function)
      );
    });

    it('repairs partial JSON during streaming and exposes intermediate input on rawInput', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-start',
            toolName: 'search',
            toolCallId: 'call-1',
          },
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '{"q":"hel',
          },
        ],
      });

      await chat.sendMessage({ text: 'hi' });

      const part = assistantPart(state);
      expect(part.state).toBe('input-streaming');
      expect(part.rawInput).toBe('{"q":"hel');
      expect(part.input).toEqual({ q: 'hel' });
    });

    it('does not trigger onToolCall when providerExecuted is true', async () => {
      const onToolCall = jest.fn();
      const { chat } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hi' },
            providerExecuted: true,
          },
          finishChunk(),
        ],
        onToolCall,
      });

      await chat.sendMessage({ text: 'hi' });
      expect(onToolCall).not.toHaveBeenCalled();
    });

    it('tool-output-available strips rawOutput and preliminary, sets output', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hi' },
          },
          {
            type: 'data-tool-output-delta',
            data: { toolCallId: 'call-1', toolName: 'search', delta: '{"r":1' },
          },
          {
            type: 'tool-output-available',
            toolName: 'search',
            toolCallId: 'call-1',
            output: { r: 1 },
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const part = assistantPart(state);
      expect(part).toMatchObject({
        state: 'output-available',
        input: { q: 'hi' },
        output: { r: 1 },
      });
      expect(part.rawOutput).toBeUndefined();
      expect(part.preliminary).toBeUndefined();
    });

    it('keeps a final server result after preliminary output for a client-owned tool', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hi' },
          },
          {
            type: 'tool-output-available',
            toolName: 'search',
            toolCallId: 'call-1',
            output: { r: 'partial' },
            preliminary: true,
          },
          {
            type: 'tool-output-available',
            toolName: 'search',
            toolCallId: 'call-1',
            output: { r: 'final' },
          },
          finishChunk(),
        ],
        onToolCall: () => Promise.resolve(),
      });

      await chat.sendMessage({ text: 'hi' });

      expect(assistantPart(state)).toMatchObject({
        state: 'output-available',
        output: { r: 'final' },
      });
    });
  });

  describe('tool-input-error', () => {
    it('transitions an in-progress part to output-error, moving the partial input to rawInput and preserving provider metadata', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-start',
            toolName: 'search',
            toolCallId: 'call-1',
          },
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '{"q":',
          },
          {
            type: 'tool-input-error',
            toolName: 'search',
            toolCallId: 'call-1',
            input: '{"q":',
            errorText: 'truncated args',
            providerMetadata: { openai: { itemId: 'fc_123' } },
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const part = assistantPart(state);
      expect(part).toMatchObject({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'output-error',
        input: undefined,
        rawInput: '{"q":',
        errorText: 'truncated args',
        callProviderMetadata: { openai: { itemId: 'fc_123' } },
      });
    });

    it('preserves a dict-shaped chunk input on rawInput', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-error',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { partial: true },
            errorText: 'bad args',
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const part = assistantPart(state);
      expect(part.rawInput).toEqual({ partial: true });
      expect(part.input).toBeUndefined();
    });

    it('falls back to the prior part rawInput when the chunk omits input', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-start',
            toolName: 'search',
            toolCallId: 'call-1',
          },
          {
            type: 'tool-input-delta',
            toolName: 'search',
            toolCallId: 'call-1',
            inputTextDelta: '{"q":"buffered',
          },
          {
            type: 'tool-input-error',
            toolName: 'search',
            toolCallId: 'call-1',
            errorText: 'agent forgot to echo input',
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const part = assistantPart(state);
      expect(part.state).toBe('output-error');
      expect(part.input).toBeUndefined();
      expect(part.rawInput).toBe('{"q":"buffered');
    });

    it('creates a new output-error part when no prior part exists (degenerate stream where tool-input-start never fired)', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-error',
            toolName: 'search',
            toolCallId: 'call-orphan',
            input: '   ',
            errorText: 'unbounded whitespace',
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const assistant = state.messages.find((m) => m.role === 'assistant')!;
      expect(assistant.parts).toHaveLength(1);
      expect(assistant.parts[0]).toMatchObject({
        type: 'tool-search',
        toolCallId: 'call-orphan',
        state: 'output-error',
        input: undefined,
        rawInput: '   ',
        errorText: 'unbounded whitespace',
      });
    });
  });

  describe('tool-output-error', () => {
    it('updates an existing part to output-error, preserving its prior input and inheriting fields the chunk omits', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hi' },
            providerExecuted: true,
          },
          {
            type: 'tool-output-error',
            toolCallId: 'call-1',
            errorText: 'tool blew up',
            providerMetadata: { openai: { itemId: 'fc_456' } },
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const part = assistantPart(state);
      expect(part).toMatchObject({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'output-error',
        input: { q: 'hi' },
        errorText: 'tool blew up',
        providerExecuted: true,
        callProviderMetadata: { openai: { itemId: 'fc_456' } },
      });
      expect(part.output).toBeUndefined();
    });

    it('strips rawOutput and preliminary from the prior part', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hi' },
          },
          {
            type: 'data-tool-output-delta',
            data: { toolCallId: 'call-1', toolName: 'search', delta: '{' },
          },
          {
            type: 'tool-output-error',
            toolCallId: 'call-1',
            errorText: 'execution failed',
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const part = assistantPart(state);
      expect(part.state).toBe('output-error');
      expect(part.rawOutput).toBeUndefined();
      expect(part.preliminary).toBeUndefined();
      expect(part.output).toBeUndefined();
    });

    it('silently drops when no prior part exists', async () => {
      const { chat, state } = createTestSetup({
        chunks: [
          startChunk(),
          {
            type: 'tool-output-error',
            toolCallId: 'unknown',
            errorText: 'oops',
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'hi' });
      const assistant = state.messages.find((m) => m.role === 'assistant')!;
      expect(assistant.parts).toHaveLength(0);
    });
  });

  describe('outbound message body', () => {
    it('round-trips rawInput on an output-error tool part through transport.sendMessages on the next turn', async () => {
      const { chat, sendMessages } = createTestSetup({
        chunks: [
          startChunk('msg-1'),
          {
            type: 'tool-input-error',
            toolName: 'search',
            toolCallId: 'call-1',
            input: '{"q":',
            errorText: 'truncated args',
          },
          finishChunk(),
        ],
      });

      await chat.sendMessage({ text: 'first' });
      // Swap stream for second turn so we can capture the outbound messages.
      sendMessages.mockResolvedValueOnce(
        chunksToStream([startChunk('msg-2'), finishChunk()])
      );
      await chat.sendMessage({ text: 'second' });

      const secondCall = sendMessages.mock.calls[1][0];
      const assistantMessage = secondCall.messages.find(
        (m) => m.role === 'assistant'
      )!;
      const toolPart: any = assistantMessage.parts.find(
        (p) => 'toolCallId' in p && (p as any).toolCallId === 'call-1'
      );
      expect(toolPart).toMatchObject({
        state: 'output-error',
        rawInput: '{"q":',
        errorText: 'truncated args',
      });
      // And it survives JSON serialization.
      const serialized = JSON.parse(JSON.stringify(secondCall.messages));
      const roundTrippedPart = serialized
        .find((m: any) => m.role === 'assistant')
        .parts.find((p: any) => p.toolCallId === 'call-1');
      expect(roundTrippedPart.rawInput).toBe('{"q":');
    });
  });

  describe('verbatim AI SDK 5 server stream', () => {
    // Captured verbatim from a real AI SDK 5 server where the model produced
    // malformed tool-call JSON (a missing closing brace).
    const REAL_ERROR_STREAM = [
      'data: {"type":"start"}',
      'data: {"type":"start-step"}',
      'data: {"type":"tool-input-start","toolCallId":"call_1","toolName":"algolia_search_index"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"{\\""}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"index"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"Name"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"\\":\\""}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"sh"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"oes"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"_index"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"\\",\\""}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"query"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"\\":\\""}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"running"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":" shoes"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":" under"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":" $"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"100"}',
      'data: {"type":"tool-input-delta","toolCallId":"call_1","inputTextDelta":"\\""}',
      'data: {"type":"tool-input-error","toolCallId":"call_1","toolName":"algolia_search_index","input":"{\\"indexName\\":\\"shoes_index\\",\\"query\\":\\"running shoes under $100\\"","providerMetadata":{"openai":{"itemId":"fc_1"}},"errorText":"Invalid input for tool algolia_search_index: JSON parsing failed: Text: {\\"indexName\\":\\"shoes_index\\",\\"query\\":\\"running shoes under $100\\".\\nError message: Expected \',\' or \'}\' after property value in JSON at position 61 (line 1 column 62)"}',
      'data: {"type":"tool-output-error","toolCallId":"call_1","errorText":"Invalid input for tool algolia_search_index: JSON parsing failed: Text: {\\"indexName\\":\\"shoes_index\\",\\"query\\":\\"running shoes under $100\\".\\nError message: Expected \',\' or \'}\' after property value in JSON at position 61 (line 1 column 62)"}',
      'data: {"type":"finish-step"}',
      'data: {"type":"start-step"}',
      'data: {"type":"text-start","id":"msg_1","providerMetadata":{"openai":{"itemId":"msg_1"}}}',
      'data: {"type":"text-delta","id":"msg_1","delta":"Sorry"}',
      'data: {"type":"text-delta","id":"msg_1","delta":","}',
      'data: {"type":"text-delta","id":"msg_1","delta":" search"}',
      'data: {"type":"text-delta","id":"msg_1","delta":" is"}',
      'data: {"type":"text-delta","id":"msg_1","delta":" unavailable"}',
      'data: {"type":"text-delta","id":"msg_1","delta":" right"}',
      'data: {"type":"text-delta","id":"msg_1","delta":" now"}',
      'data: {"type":"text-delta","id":"msg_1","delta":"."}',
      'data: {"type":"text-end","id":"msg_1","providerMetadata":{"openai":{"itemId":"msg_1"}}}',
      'data: {"type":"finish-step"}',
      'data: {"type":"finish","finishReason":"stop"}',
      'data: [DONE]',
    ].join('\n\n');

    const TOOL_CALL_ID = 'call_1';

    it('lands the malformed tool call in output-error then recovers with the apology text', async () => {
      const onToolCall = jest.fn();
      const { chat, state } = createTestSetup({
        sse: REAL_ERROR_STREAM,
        onToolCall,
      });

      await chat.sendMessage({ text: 'find running shoes under $100' });

      const assistant = state.messages.find((m) => m.role === 'assistant')!;

      // The model never produced valid input, so the client-side tool handler
      // must never fire.
      expect(onToolCall).not.toHaveBeenCalled();

      const toolPart: any = assistant.parts.find(
        (p) => 'toolCallId' in p && (p as any).toolCallId === TOOL_CALL_ID
      );
      expect(toolPart).toMatchObject({
        type: 'tool-algolia_search_index',
        state: 'output-error',
        input: undefined,
      });
      // `tool-input-error` carries the partial JSON the model emitted; it is
      // preserved on `rawInput` and survives the later `tool-output-error`.
      expect(toolPart.rawInput).toBe(
        '{"indexName":"shoes_index","query":"running shoes under $100"'
      );
      // The final errorText is the one from `tool-output-error`.
      expect(toolPart.errorText).toContain('JSON parsing failed');
      // `providerMetadata` rode in on `tool-input-error` and must survive the
      // later `tool-output-error` (which carries none), mapped onto the part's
      // `callProviderMetadata`.
      expect(toolPart.callProviderMetadata).toEqual({
        openai: {
          itemId: 'fc_1',
        },
      });

      // The recovery text streamed after the error is assembled in full.
      const textPart: any = assistant.parts.find((p) => p.type === 'text');
      expect(textPart).toMatchObject({
        state: 'done',
        text: 'Sorry, search is unavailable right now.',
      });
    });
  });
});

describe('AbstractChat unanswered tool calls in outbound requests', () => {
  const pendingToolChunks = (
    { providerExecuted }: { providerExecuted?: boolean } = {},
    messageId = 'msg-1'
  ): UIMessageChunk[] => [
    startChunk(messageId),
    {
      type: 'tool-input-available',
      toolName: 'confirm',
      toolCallId: 'call-1',
      input: { sku: 'A1' },
      providerExecuted,
    },
    finishChunk(),
  ];

  const emptyChunks = (messageId: string): UIMessageChunk[] => [
    startChunk(messageId),
    { type: 'text-start', id: 'text-1' },
    { type: 'text-delta', id: 'text-1', delta: 'Sure.' },
    finishChunk(),
  ];

  // A client-side tool that waits for the user instead of submitting an output.
  const awaitUser = () => undefined;

  function toolPartsSentOn(
    sendMessages: ReturnType<typeof createTestSetup>['sendMessages'],
    callIndex: number
  ): any[] {
    return sendMessages.mock.calls[callIndex][0].messages
      .flatMap((message: UIMessage) => message.parts)
      .filter((part: any) => 'toolCallId' in part);
  }

  it('reports an unanswered tool call as failed in the next request', async () => {
    const { chat, state, sendMessages } = createTestSetup({
      chunksByRequest: [pendingToolChunks(), emptyChunks('msg-2')],
      onToolCall: awaitUser,
    });

    await chat.sendMessage({ text: 'buy the first one' });

    expect(assistantToolPart(state, 'call-1')).toMatchObject({
      state: 'input-available',
    });

    await chat.sendMessage({ text: 'actually, show me something else' });

    expect(toolPartsSentOn(sendMessages, 1)).toEqual([
      expect.objectContaining({
        toolCallId: 'call-1',
        input: { sku: 'A1' },
        state: 'output-error',
        errorText: expect.any(String),
      }),
    ]);
    expect(state.status).toBe('ready');
    expect(state.error).toBeUndefined();
  });

  it('keeps the call open locally so a late answer still lands', async () => {
    const { chat, state, sendMessages } = createTestSetup({
      chunksByRequest: [
        pendingToolChunks(),
        emptyChunks('msg-2'),
        emptyChunks('msg-3'),
      ],
      onToolCall: awaitUser,
    });

    await chat.sendMessage({ text: 'buy the first one' });
    await chat.sendMessage({ text: 'actually, show me something else' });

    expect(assistantToolPart(state, 'call-1')).toMatchObject({
      state: 'input-available',
    });

    await chat.addToolResult({
      tool: 'confirm',
      toolCallId: 'call-1',
      output: { confirmed: true },
    });

    expect(assistantToolPart(state, 'call-1')).toMatchObject({
      state: 'output-available',
      output: { confirmed: true },
    });

    await chat.sendMessage({ text: 'anything else?' });
    expect(toolPartsSentOn(sendMessages, 2)).toEqual([
      expect.objectContaining({
        toolCallId: 'call-1',
        state: 'output-available',
        output: { confirmed: true },
      }),
    ]);
  });

  it('reports the resolved cancellation output when one is provided', async () => {
    const resolveCancelledToolOutput = jest.fn(() => ({
      output: { confirmed: false },
    }));
    const { chat, sendMessages } = createTestSetup({
      chunksByRequest: [pendingToolChunks(), emptyChunks('msg-2')],
      onToolCall: awaitUser,
      resolveCancelledToolOutput,
    });

    await chat.sendMessage({ text: 'buy the first one' });
    await chat.sendMessage({ text: 'actually, show me something else' });

    expect(resolveCancelledToolOutput).toHaveBeenCalledWith({
      toolName: 'confirm',
      toolCallId: 'call-1',
      input: { sku: 'A1' },
    });

    const [toolPart] = toolPartsSentOn(sendMessages, 1);
    expect(toolPart).toMatchObject({
      state: 'output-available',
      output: { confirmed: false },
    });
    expect(toolPart.errorText).toBeUndefined();
  });

  it('reports the call as failed when the cancellation hook throws', async () => {
    const resolveCancelledToolOutput = jest.fn(() => {
      throw new Error('boom');
    });
    const { chat, state, sendMessages } = createTestSetup({
      chunksByRequest: [pendingToolChunks(), emptyChunks('msg-2')],
      onToolCall: awaitUser,
      resolveCancelledToolOutput,
    });

    await chat.sendMessage({ text: 'buy the first one' });
    await chat.sendMessage({ text: 'actually, show me something else' });

    expect(toolPartsSentOn(sendMessages, 1)).toEqual([
      expect.objectContaining({
        toolCallId: 'call-1',
        state: 'output-error',
        errorText: expect.any(String),
      }),
    ]);
    expect(state.status).toBe('ready');
    expect(state.error).toBeUndefined();
  });

  it('does not send a duplicate request for the cancelled turn', async () => {
    const { chat, sendMessages } = createTestSetup({
      chunksByRequest: [
        pendingToolChunks(),
        emptyChunks('msg-2'),
        emptyChunks('msg-3'),
      ],
      onToolCall: awaitUser,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    });

    await chat.sendMessage({ text: 'buy the first one' });
    await chat.sendMessage({ text: 'actually, show me something else' });

    expect(sendMessages).toHaveBeenCalledTimes(2);
  });

  it('repairs unanswered tool calls on regenerate', async () => {
    const { chat, sendMessages } = createTestSetup({
      chunksByRequest: [
        [
          startChunk('msg-1'),
          { type: 'text-start', id: 'text-1' },
          { type: 'text-delta', id: 'text-1', delta: 'Confirm?' },
          {
            type: 'tool-input-available',
            toolName: 'confirm',
            toolCallId: 'call-1',
            input: { sku: 'A1' },
          },
          finishChunk(),
        ],
        emptyChunks('msg-2'),
        emptyChunks('msg-3'),
      ],
      onToolCall: awaitUser,
    });

    await chat.sendMessage({ text: 'buy the first one' });
    // The second turn keeps the unanswered call in history when regenerating.
    await chat.sendMessage({ text: 'and what about shipping?' });
    await chat.regenerate();

    expect(toolPartsSentOn(sendMessages, 2)).toEqual([
      expect.objectContaining({ toolCallId: 'call-1', state: 'output-error' }),
    ]);
  });

  it('leaves provider-executed tool calls to the provider', async () => {
    const { chat, sendMessages } = createTestSetup({
      chunksByRequest: [
        pendingToolChunks({ providerExecuted: true }),
        emptyChunks('msg-2'),
      ],
      onToolCall: awaitUser,
    });

    await chat.sendMessage({ text: 'buy the first one' });
    await chat.sendMessage({ text: 'actually, show me something else' });

    expect(toolPartsSentOn(sendMessages, 1)).toEqual([
      expect.objectContaining({
        toolCallId: 'call-1',
        state: 'input-available',
      }),
    ]);
  });

  it('sends answered tool calls unchanged', async () => {
    const { chat, sendMessages } = createTestSetup({
      chunksByRequest: [
        [
          startChunk('msg-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: { q: 'hello' },
          },
          {
            type: 'tool-output-available',
            toolName: 'search',
            toolCallId: 'call-1',
            output: { hits: ['hello'] },
          },
          finishChunk(),
        ],
        emptyChunks('msg-2'),
      ],
    });

    await chat.sendMessage({ text: 'search for hello' });
    await chat.sendMessage({ text: 'thanks' });

    expect(toolPartsSentOn(sendMessages, 1)).toEqual([
      expect.objectContaining({
        state: 'output-available',
        output: { hits: ['hello'] },
      }),
    ]);
  });
});

describe('AbstractChat sends made while a reply is in progress', () => {
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

  const waitFor = async (predicate: () => boolean) => {
    let guard = 0;
    while (!predicate() && guard < 500) {
      guard += 1;
      await tick();
    }
  };

  const transcript = (state: ChatState<UIMessage>) =>
    state.messages.map((message) =>
      message.role === 'user'
        ? `user: ${(message.parts[0] as { text: string }).text}`
        : `assistant: ${message.id}`
    );

  // The first reply stays open until the test ends it; later replies finish
  // at once. Like a fetch body, the open reply fails with an `AbortError` when
  // its request is aborted.
  function setupWithOpenFirstReply() {
    let firstReply!: ReadableStreamDefaultController<UIMessageChunk>;
    const setup = createTestSetup({
      sendMessagesFactory: (index, { abortSignal }) =>
        Promise.resolve(
          index === 0
            ? new ReadableStream<UIMessageChunk>({
                start(controller) {
                  controller.enqueue(startChunk('assistant-1'));
                  firstReply = controller;
                  abortSignal?.addEventListener('abort', () => {
                    const error = new Error('The operation was aborted.');
                    error.name = 'AbortError';
                    controller.error(error);
                  });
                },
              })
            : chunksToStream([
                startChunk(`assistant-${index + 1}`),
                finishChunk(),
              ])
        ),
    });

    return { ...setup, getFirstReply: () => firstReply };
  }

  it('holds later sends until the running reply ends, then sends them in order', async () => {
    const { chat, state, sendMessages, getFirstReply } =
      setupWithOpenFirstReply();

    const first = chat.sendMessage({ text: 'first' });
    await waitFor(() => state.status === 'streaming');

    const second = chat.sendMessage({ text: 'second' });
    const third = chat.sendMessage({ text: 'third' });
    await tick();

    // The waiting messages are not in the transcript yet.
    expect(sendMessages).toHaveBeenCalledTimes(1);
    expect(transcript(state)).toEqual([
      'user: first',
      'assistant: assistant-1',
    ]);
    expect(state.status).toBe('streaming');

    getFirstReply().enqueue(finishChunk());
    getFirstReply().close();
    await Promise.all([first, second, third]);

    expect(sendMessages).toHaveBeenCalledTimes(3);
    expect(transcript(state)).toEqual([
      'user: first',
      'assistant: assistant-1',
      'user: second',
      'assistant: assistant-2',
      'user: third',
      'assistant: assistant-3',
    ]);
    expect(
      sendMessages.mock.calls[1][0].messages.map((message) => message.role)
    ).toEqual(['user', 'assistant', 'user']);
    expect(state.status).toBe('ready');
  });

  it('sends a waiting message as soon as the running reply is stopped', async () => {
    const { chat, state, sendMessages } = setupWithOpenFirstReply();

    const first = chat.sendMessage({ text: 'first' });
    await waitFor(() => state.status === 'streaming');
    const second = chat.sendMessage({ text: 'second' });

    await chat.stop();
    await Promise.all([first, second]);

    expect(sendMessages).toHaveBeenCalledTimes(2);
    expect(transcript(state)).toEqual([
      'user: first',
      'assistant: assistant-1',
      'user: second',
      'assistant: assistant-2',
    ]);
  });

  it('sends a waiting message after the running reply fails', async () => {
    const { chat, state, sendMessages, getFirstReply } =
      setupWithOpenFirstReply();

    const first = chat.sendMessage({ text: 'first' });
    await waitFor(() => state.status === 'streaming');
    const second = chat.sendMessage({ text: 'second' });

    getFirstReply().error(new Error('disconnected'));
    await Promise.all([first, second]);

    expect(sendMessages).toHaveBeenCalledTimes(2);
    expect(transcript(state)).toEqual([
      'user: first',
      'assistant: assistant-1',
      'user: second',
      'assistant: assistant-2',
    ]);
    expect(state.status).toBe('ready');
  });

  it('settles a stopped resumed reply whose stream ignores the abort signal', async () => {
    const cancel = jest.fn();
    const setup = createTestSetup();
    setup.transport.reconnectToStream = jest.fn(() =>
      Promise.resolve(
        new ReadableStream<UIMessageChunk>({
          start(controller) {
            controller.enqueue(startChunk('assistant-1'));
          },
          cancel,
        })
      )
    );
    const resumed = setup.chat.resumeStream();
    await waitFor(() => setup.state.status === 'streaming');

    await setup.chat.stop();

    const outcome = await Promise.race([
      resumed.then(() => 'settled'),
      new Promise((resolve) => setTimeout(() => resolve('pending'), 50)),
    ]);
    expect(outcome).toBe('settled');
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('settles a send stopped while request preparation is pending', async () => {
    const setup = createTestSetup();
    setup.transport.sendMessages = jest.fn(
      () => new Promise<ReadableStream<UIMessageChunk>>(() => {})
    );
    const send = setup.chat.sendMessage({ text: 'first' });
    await waitFor(() => setup.state.status === 'submitted');

    await setup.chat.stop();

    const outcome = await Promise.race([
      send.then(() => 'settled'),
      new Promise((resolve) => setTimeout(() => resolve('pending'), 50)),
    ]);
    expect(outcome).toBe('settled');
  });

  it('removes the stopped user message when request preparation is pending', async () => {
    const preparation = deferred<ReadableStream<UIMessageChunk>>();
    const setup = createTestSetup({
      sendMessagesFactory: (index) =>
        index === 0
          ? preparation.promise
          : Promise.resolve(
              chunksToStream([startChunk('assistant-2'), finishChunk()])
            ),
    });
    const first = setup.chat.sendMessage({ text: 'first' });
    await waitFor(() => setup.state.status === 'submitted');
    expect(transcript(setup.state)).toEqual(['user: first']);

    await setup.chat.stop();
    await expect(first).resolves.toBeUndefined();
    expect(transcript(setup.state)).toEqual([]);

    const second = setup.chat.sendMessage({ text: 'second' });
    await second;
    expect(setup.sendMessages).toHaveBeenCalledTimes(2);
    expect(
      setup.sendMessages.mock.calls[1][0].messages
        .filter((message) => message.role === 'user')
        .map((message) => (message.parts[0] as { text: string }).text)
    ).toEqual(['second']);
  });

  it('keeps the user message when request preparation resolves and the reply runs', async () => {
    const preparation = deferred<ReadableStream<UIMessageChunk>>();
    const setup = createTestSetup({
      sendMessagesFactory: () => preparation.promise,
    });
    const send = setup.chat.sendMessage({ text: 'first' });
    await waitFor(() => setup.state.status === 'submitted');

    preparation.resolve(
      chunksToStream([startChunk('assistant-1'), finishChunk()])
    );
    await send;

    expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    expect(transcript(setup.state)).toEqual([
      'user: first',
      'assistant: assistant-1',
    ]);
  });

  it('cancels a stream that arrives after Stop instead of processing it', async () => {
    let resolveStream!: () => void;
    const cancel = jest.fn();
    const setup = createTestSetup();
    setup.transport.sendMessages = jest.fn(
      () =>
        new Promise<ReadableStream<UIMessageChunk>>((resolve) => {
          resolveStream = () =>
            resolve(
              new ReadableStream<UIMessageChunk>({
                start(controller) {
                  controller.enqueue(startChunk('assistant-late'));
                },
                cancel,
              })
            );
        })
    );
    const send = setup.chat.sendMessage({ text: 'first' });
    await waitFor(() => setup.state.status === 'submitted');

    await setup.chat.stop();
    resolveStream();
    await expect(send).resolves.toBeUndefined();
    await tick();

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(
      setup.state.messages.some((message) => message.id === 'assistant-late')
    ).toBe(false);
    expect(setup.state.status).toBe('ready');
  });

  it('cancels an open stream when a stream error chunk fails processing', async () => {
    const cancel = jest.fn();
    const setup = createTestSetup({
      streamFactory: () =>
        new ReadableStream<UIMessageChunk>({
          start(controller) {
            controller.enqueue(startChunk('assistant-1'));
            controller.enqueue({
              type: 'error',
              errorText: 'stream failed',
            } as UIMessageChunk);
          },
          cancel,
        }),
    });

    await setup.chat.sendMessage({ text: 'first' });
    await tick();

    expect(setup.state.status).toBe('error');
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  describe('attachment sends across Stop', () => {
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
        error: Error | null = null;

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

    const lastUserMessage = (
      sendMessages: jest.Mock,
      call: number
    ): UIMessage => {
      const outbound = sendMessages.mock.calls[call][0] as {
        messages: UIMessage[];
      };
      return [...outbound.messages]
        .reverse()
        .find((message) => message.role === 'user')!;
    };

    it('sends a waiting attachment message after Stop', async () => {
      const { chat, state, sendMessages } = setupWithOpenFirstReply();
      const first = chat.sendMessage({ text: 'first' });
      await waitFor(() => state.status === 'streaming');
      const second = chat.sendMessage({ text: 'second', files: files() });

      await chat.stop();
      await waitFor(() => readers.length === 1);
      finishFileRead();
      await Promise.all([first, second]);

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(lastUserMessage(sendMessages, 1).parts).toEqual(
        expect.arrayContaining([
          { type: 'text', text: 'second' },
          expect.objectContaining({
            type: 'file',
            filename: 'hello.txt',
            url: 'data:text/plain;base64,aGVsbG8=',
          }),
        ])
      );
      expect(state.status).toBe('ready');
    });

    it('sends a waiting files-only message after Stop', async () => {
      const { chat, state, sendMessages } = setupWithOpenFirstReply();
      const first = chat.sendMessage({ text: 'first' });
      await waitFor(() => state.status === 'streaming');
      const second = chat.sendMessage({ files: files() });

      await chat.stop();
      await waitFor(() => readers.length === 1);
      finishFileRead();
      await Promise.all([first, second]);

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(lastUserMessage(sendMessages, 1).parts).toEqual([
        expect.objectContaining({
          type: 'file',
          filename: 'hello.txt',
          url: 'data:text/plain;base64,aGVsbG8=',
        }),
      ]);
    });

    it('sends a waiting attachment message without Stop', async () => {
      const { chat, state, sendMessages, getFirstReply } =
        setupWithOpenFirstReply();
      const first = chat.sendMessage({ text: 'first' });
      await waitFor(() => state.status === 'streaming');
      const second = chat.sendMessage({ text: 'second', files: files() });
      await tick();
      expect(readers).toHaveLength(0);

      getFirstReply().enqueue(finishChunk());
      getFirstReply().close();
      await waitFor(() => readers.length === 1);
      finishFileRead();
      await Promise.all([first, second]);

      expect(sendMessages).toHaveBeenCalledTimes(2);
      expect(
        lastUserMessage(sendMessages, 1).parts.some(
          (part) => part.type === 'text' && part.text === 'second'
        )
      ).toBe(true);
    });

    it('does not send a message whose file read is stopped after it starts', async () => {
      const { chat, state, sendMessages } = createTestSetup({
        chunks: [startChunk('assistant-1'), finishChunk()],
      });
      const send = chat.sendMessage({ text: 'first', files: files() });
      await waitFor(() => readers.length === 1);

      await chat.stop();

      const outcome = await Promise.race([
        send.then(() => 'resolved'),
        new Promise((resolve) => setTimeout(() => resolve('pending'), 50)),
      ]);
      expect(outcome).toBe('resolved');
      await tick();
      expect(sendMessages).not.toHaveBeenCalled();
      expect(state.messages).toEqual([]);
    });
  });
});

describe('AbstractChat sends stopped before the request starts', () => {
  it('does not send a stopped text message', async () => {
    const { chat, state, sendMessages } = createTestSetup({
      chunks: [startChunk(), finishChunk()],
    });

    const send = chat.sendMessage({ text: 'first' });
    const stop = chat.stop();

    await expect(send).resolves.toBeUndefined();
    await stop;
    expect(sendMessages).not.toHaveBeenCalled();
    expect(state.messages).toEqual([]);
    expect(state.status).toBe('ready');
  });

  it('does not send a stopped message with parts', async () => {
    const { chat, state, sendMessages } = createTestSetup({
      chunks: [startChunk(), finishChunk()],
    });

    const send = chat.sendMessage({
      id: 'user-1',
      role: 'user',
      parts: [{ type: 'text', text: 'first' }],
    });
    const stop = chat.stop();

    await expect(send).resolves.toBeUndefined();
    await stop;
    expect(sendMessages).not.toHaveBeenCalled();
    expect(state.messages).toEqual([]);
    expect(state.status).toBe('ready');
  });
});

describe('AbstractChat pending tool call occurrence tracking', () => {
  const assistantMessage = (part: unknown): UIMessage =>
    ({
      id: 'assistant-1',
      role: 'assistant',
      parts: [part],
    }) as unknown as UIMessage;

  const rawToolInput = () => ({
    items: [undefined],
    at: new Date('2026-01-02T03:04:05.000Z'),
  });

  const keyAwareToolInput = () => ({
    toJSON(key: string) {
      return `from-${key}`;
    },
  });

  const nestedKeyAwareToolInput = () => ({
    property: {
      toJSON(key: string) {
        return `property-${key}`;
      },
    },
    list: [
      {
        toJSON(key: string) {
          return `list-${key}`;
        },
      },
    ],
  });

  const boxedInputs = [
    ['String', () => new String('x'), 'x'],
    ['Number', () => new Number(7), 7],
    ['Boolean', () => new Boolean(false), false],
  ] as const;

  const crossRealmBoxedInputs = [
    ['Number', () => runInNewContext('new Number(7)') as unknown, 7],
    ['String', () => runInNewContext("new String('x')") as unknown, 'x'],
    ['Boolean', () => runInNewContext('new Boolean(false)') as unknown, false],
  ] as const;

  const prototypeOnlyObjects = [
    ['Number', () => Object.create(Number.prototype) as unknown],
    ['String', () => Object.create(String.prototype) as unknown],
    ['Boolean', () => Object.create(Boolean.prototype) as unknown],
  ] as const;

  const throwingBoxedInputs: Array<[string, () => unknown]> = [
    [
      'a boxed Number with a throwing valueOf',
      () => {
        const input = new Number(7);
        Object.defineProperty(input, 'valueOf', {
          value() {
            throw new Error('boom-valueOf');
          },
        });
        return input;
      },
    ],
    [
      'a boxed Number with a throwing Symbol.toPrimitive',
      () => {
        const input = new Number(7);
        Object.defineProperty(input, Symbol.toPrimitive, {
          value() {
            throw new Error('boom-toPrimitive');
          },
        });
        return input;
      },
    ],
    [
      'a boxed String with a throwing toString',
      () => {
        const input = new String('x');
        Object.defineProperty(input, 'toString', {
          value() {
            throw new Error('boom-toString');
          },
        });
        return input;
      },
    ],
    [
      'a boxed String with a throwing Symbol.toPrimitive',
      () => {
        const input = new String('x');
        Object.defineProperty(input, Symbol.toPrimitive, {
          value() {
            throw new Error('boom-toPrimitive');
          },
        });
        return input;
      },
    ],
  ];

  const overridingBoxedInputs: Array<[string, () => unknown, unknown]> = [
    [
      'a boxed Number with an overridden valueOf',
      () => {
        const input = new Number(7);
        Object.defineProperty(input, 'valueOf', {
          value: () => 99,
        });
        return input;
      },
      99,
    ],
    [
      'a boxed Number with an overridden Symbol.toPrimitive',
      () => {
        const input = new Number(7);
        Object.defineProperty(input, Symbol.toPrimitive, {
          value: () => 99,
        });
        return input;
      },
      99,
    ],
    [
      'a boxed String with an overridden toString',
      () => {
        const input = new String('x');
        Object.defineProperty(input, 'toString', {
          value: () => 'forged',
        });
        return input;
      },
      'forged',
    ],
    [
      'a boxed String with an overridden Symbol.toPrimitive',
      () => {
        const input = new String('x');
        Object.defineProperty(input, Symbol.toPrimitive, {
          value: () => 'forged',
        });
        return input;
      },
      'forged',
    ],
  ];

  const alteredPrototypeBoxedInputs = [
    [
      'Number',
      () => Object.setPrototypeOf(new Number(7), Object.prototype) as unknown,
      null,
    ],
    [
      'String',
      () => Object.setPrototypeOf(new String('x'), Object.prototype) as unknown,
      '[object String]',
    ],
    [
      'Boolean',
      () =>
        Object.setPrototypeOf(new Boolean(false), Array.prototype) as unknown,
      false,
    ],
  ] as const;

  const hostileArrayInputs: Array<[string, () => unknown]> = [
    [
      'a revoked array proxy',
      () => {
        const { proxy, revoke } = Proxy.revocable([1], {});
        revoke();
        return proxy;
      },
    ],
    [
      'an array proxy whose length read throws',
      () =>
        new Proxy([1], {
          get(target, property, receiver) {
            if (property === 'length') {
              throw new Error('boom-length');
            }
            return Reflect.get(target, property, receiver);
          },
        }),
    ],
    [
      'an array proxy whose prototype read throws',
      () =>
        new Proxy([1], {
          getPrototypeOf() {
            throw new Error('boom-prototype');
          },
        }),
    ],
    [
      'an array proxy whose toStringTag read throws',
      () =>
        new Proxy([1], {
          get(target, property, receiver) {
            if (property === Symbol.toStringTag) {
              throw new Error('boom-tag');
            }
            return Reflect.get(target, property, receiver);
          },
        }),
    ],
  ];

  const hostileToolInputs: Array<[string, () => unknown]> = [
    [
      'a throwing toJSON getter',
      () => ({
        get toJSON() {
          throw new Error('boom-toJSON');
        },
        ok: true,
      }),
    ],
    [
      'a throwing toJSON function',
      () => ({
        toJSON() {
          throw new Error('boom-toJSON-call');
        },
        ok: true,
      }),
    ],
    [
      'a throwing enumerable property getter',
      () => ({
        get secret() {
          throw new Error('boom-getter');
        },
        ok: true,
      }),
    ],
    [
      'a throwing array index getter',
      () => {
        const list: unknown[] = [1];
        Object.defineProperty(list, '0', {
          get() {
            throw new Error('boom-index');
          },
          enumerable: true,
        });
        return list;
      },
    ],
  ];

  it('does not read restored transcript parts while streamed tool input updates', async () => {
    const restoredParts = [
      {
        type: 'tool-search',
        toolCallId: 'call-old',
        state: 'input-available',
        input: { q: 'old' },
      },
    ];
    let restoredPartsReads = 0;
    const restoredMessage = {
      id: 'message-old',
      role: 'assistant',
      get parts() {
        restoredPartsReads += 1;
        return restoredParts;
      },
    } as unknown as UIMessage;
    const state = new InMemoryChatState();
    state.messages = [restoredMessage];
    const transport = {
      sendMessages: jest.fn(),
      reconnectToStream: jest.fn(() => Promise.resolve(null)),
    } as unknown as ChatTransport<UIMessage>;
    const chat = new ConcurrentTestChat({
      id: 'test-chat',
      state,
      transport,
      generateId: (() => {
        let i = 0;
        // eslint-disable-next-line no-plusplus
        return () => `gen-${++i}`;
      })(),
    });

    restoredPartsReads = 0;
    const deltas: UIMessageChunk[] = [];
    for (let i = 0; i < 20; i += 1) {
      deltas.push({
        type: 'tool-input-delta',
        toolCallId: 'new-call',
        inputTextDelta: `a${i}`,
      } as unknown as UIMessageChunk);
    }
    await chat.startResponse(
      chunksToStream([
        startChunk('assistant-new'),
        {
          type: 'tool-input-start',
          toolCallId: 'new-call',
          toolName: 'search',
          input: '{"args":"',
        } as unknown as UIMessageChunk,
        ...deltas,
        finishChunk(),
      ])
    );

    expect(restoredPartsReads).toBe(0);
  });

  it.each(['tool-input-start', 'tool-input-available'] as const)(
    'keeps Stop protection when %s input is stored as a JSON snapshot',
    async (chunkType) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const chunk =
        chunkType === 'tool-input-start'
          ? ({
              type: 'tool-input-start',
              toolName: 'search',
              toolCallId: 'call-1',
              input: rawToolInput(),
            } as unknown as UIMessageChunk)
          : ({
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: rawToolInput(),
            } as unknown as UIMessageChunk);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [startChunk('assistant-1'), chunk, finishChunk()],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        input: {
          items: [null],
          at: '2026-01-02T03:04:05.000Z',
        },
      });

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(['input', 'preliminary output'] as const)(
    'keeps Stop protection when restored %s is rehydrated from a JSON snapshot',
    async (field) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      const raw = rawToolInput();
      setup.chat.messages = [
        assistantMessage(
          field === 'input'
            ? {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'input-available',
                input: raw,
              }
            : {
                type: 'tool-search',
                toolCallId: 'call-1',
                state: 'output-available',
                input: {},
                output: raw,
                preliminary: true,
              }
        ),
      ];

      await setup.chat.stop();
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
      expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(['tool-input-start', 'tool-input-available'] as const)(
    'keeps Stop protection when %s input is a sparse array stored as a JSON snapshot',
    async (chunkType) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const sparseInput: unknown[] = [];
      sparseInput[1] = 1;
      const chunk =
        chunkType === 'tool-input-start'
          ? ({
              type: 'tool-input-start',
              toolName: 'search',
              toolCallId: 'call-1',
              input: sparseInput,
            } as unknown as UIMessageChunk)
          : ({
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: sparseInput,
            } as unknown as UIMessageChunk);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [startChunk('assistant-1'), chunk, finishChunk()],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1').input).toEqual([null, 1]);

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each([
    ['a numeric length', 1],
    ['a numeric string length', '1'],
    ['a fractional length', 1.7],
  ])(
    'keeps Stop protection when a restored array proxy has %s after a JSON snapshot',
    async (_name, length) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      const proxyArray = new Proxy([7, 8], {
        get(target, property, receiver) {
          if (property === 'length') return length;
          return Reflect.get(target, property, receiver);
        },
      });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: proxyArray,
        }),
      ];

      await setup.chat.stop();
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];
      expect(assistantToolPart(setup.state, 'call-1').input).toEqual([7]);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(['tool-input-start', 'tool-input-available'] as const)(
    'keeps Stop protection when %s input has a key-aware toJSON',
    async (chunkType) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const chunk =
        chunkType === 'tool-input-start'
          ? ({
              type: 'tool-input-start',
              toolName: 'search',
              toolCallId: 'call-1',
              input: keyAwareToolInput(),
            } as unknown as UIMessageChunk)
          : ({
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: keyAwareToolInput(),
            } as unknown as UIMessageChunk);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [startChunk('assistant-1'), chunk, finishChunk()],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1').input).toBe('from-input');

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(['tool-input-start', 'tool-input-available'] as const)(
    'keeps Stop protection when %s input has a stateful toJSON',
    async (chunkType) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const statefulToolInput = () => {
        let reads = 0;
        return {
          toJSON() {
            reads += 1;
            return reads;
          },
        };
      };
      const chunk =
        chunkType === 'tool-input-start'
          ? ({
              type: 'tool-input-start',
              toolName: 'search',
              toolCallId: 'call-1',
              input: statefulToolInput(),
            } as unknown as UIMessageChunk)
          : ({
              type: 'tool-input-available',
              toolName: 'search',
              toolCallId: 'call-1',
              input: statefulToolInput(),
            } as unknown as UIMessageChunk);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [startChunk('assistant-1'), chunk, finishChunk()],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1').input).toEqual(
        expect.any(Number)
      );

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each([false, null] as const)(
    'keeps Stop protection when a stopped call is rehydrated with explicit %p providerExecuted',
    async (providerExecuted) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'old' },
        }),
      ];
      await setup.chat.stop();
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'old' },
          providerExecuted,
        }),
      ];

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
      expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each([false, null] as const)(
    'keeps Stop protection when a stopped call is rehydrated with explicit %p preliminary',
    async (preliminary) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'old' },
        }),
      ];
      await setup.chat.stop();
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: { q: 'old' },
          preliminary,
        }),
      ];

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
      expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(['constructor messages', 'messages setter'] as const)(
    'keeps Stop protection for a restored call with stateful toJSON input assigned through %s',
    async (mode) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const statefulToolInput = () => {
        let reads = 0;
        return {
          toJSON() {
            reads += 1;
            return reads;
          },
        };
      };
      const restoredMessages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: statefulToolInput(),
        }),
      ];
      let chat: Pick<
        RuntimeChat<UIMessage>,
        'messages' | 'stop' | 'addToolResult'
      >;
      let sendMessages: jest.Mock;
      if (mode === 'constructor messages') {
        sendMessages = jest.fn(() =>
          Promise.resolve(
            new ReadableStream({
              start(controller) {
                controller.enqueue(startChunk('assistant-follow-up') as any);
                controller.enqueue(finishChunk() as any);
                controller.close();
              },
            })
          )
        );
        chat = new RuntimeChat<UIMessage>({
          id: 'test-chat',
          messages: restoredMessages,
          transport: {
            sendMessages,
            reconnectToStream: jest.fn(() => Promise.resolve(null)),
          } as any,
          sendAutomaticallyWhen,
          persistence: false,
        });
      } else {
        const setup = createTestSetup({ sendAutomaticallyWhen });
        setup.chat.messages = restoredMessages;
        chat = setup.chat;
        sendMessages = setup.sendMessages;
      }

      await chat.stop();
      await chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(sendMessages).not.toHaveBeenCalled();
      expect(chat.messages[0].parts[0]).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it('keeps Stop protection when restored nested toJSON input is rehydrated from a JSON snapshot', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const setup = createTestSetup({ sendAutomaticallyWhen });
    setup.chat.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: nestedKeyAwareToolInput(),
      }),
    ];

    await setup.chat.stop();
    setup.chat.messages = JSON.parse(
      JSON.stringify(setup.chat.messages)
    ) as UIMessage[];
    expect(assistantToolPart(setup.state, 'call-1').input).toEqual({
      list: ['list-0'],
      property: 'property-property',
    });

    await setup.chat['~addToolResultForMessage'](
      messageById(setup.state, 'assistant-1'),
      {
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      }
    );

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).not.toHaveBeenCalled();
    expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
      state: 'output-available',
      output: { ok: true },
    });
  });

  it.each(alteredPrototypeBoxedInputs)(
    'keeps the serialized key of a boxed %s with an altered prototype',
    async (_name, createInput, storedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];

      await setup.chat.stop();
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];
      expect(assistantToolPart(setup.state, 'call-1').input).toBe(storedInput);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(throwingBoxedInputs)(
    'tracks a tool input with %s in the constructor and messages setter',
    (_name, createInput) => {
      const state = new InMemoryChatState();
      state.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];
      expect(
        () =>
          new ConcurrentTestChat({
            id: 'test-chat',
            state,
            generateId: () => 'gen-1',
          })
      ).not.toThrow();

      const setup = createTestSetup();
      expect(() => {
        setup.chat.messages = [
          assistantMessage({
            type: 'tool-search',
            toolCallId: 'call-1',
            state: 'input-available',
            input: createInput(),
          }),
        ];
      }).not.toThrow();
      expect(setup.chat.messages).toHaveLength(1);
    }
  );

  it.each(overridingBoxedInputs)(
    'keeps Stop protection after a JSON snapshot for %s',
    async (_name, createInput, storedInput) => {
      const state = new InMemoryChatState();
      state.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];
      expect(
        () =>
          new ConcurrentTestChat({
            id: 'test-chat',
            state,
            generateId: () => 'gen-1',
          })
      ).not.toThrow();

      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];

      await setup.chat.stop();
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];
      expect(assistantToolPart(setup.state, 'call-1').input).toBe(storedInput);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it('keeps Stop protection when a restored toJSON hook has its own call property', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const setup = createTestSetup({ sendAutomaticallyWhen });
    setup.chat.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: {
          toJSON: Object.assign(() => 7, { call: 0 }),
        },
      }),
    ];

    await setup.chat.stop();
    setup.chat.messages = JSON.parse(
      JSON.stringify(setup.chat.messages)
    ) as UIMessage[];
    expect(assistantToolPart(setup.state, 'call-1').input).toBe(7);

    await setup.chat['~addToolResultForMessage'](
      messageById(setup.state, 'assistant-1'),
      {
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      }
    );

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).not.toHaveBeenCalled();
    expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
      state: 'output-available',
      output: { ok: true },
    });
  });

  it('fingerprints ordinary tool input objects and arrays without probing boxed primitives', () => {
    const numberValueOf = jest.spyOn(Number.prototype, 'valueOf');
    const stringValueOf = jest.spyOn(String.prototype, 'valueOf');
    const booleanValueOf = jest.spyOn(Boolean.prototype, 'valueOf');
    try {
      const input = {
        query: 'shoes',
        filters: [{ field: 'brand', values: ['nike', 'adidas'] }],
        limit: 10,
        enabled: true,
      };
      const state = new InMemoryChatState();
      state.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input,
        }),
      ];
      expect(
        () =>
          new ConcurrentTestChat({
            id: 'test-chat',
            state,
            generateId: () => 'gen-1',
          })
      ).not.toThrow();
      expect(numberValueOf).not.toHaveBeenCalled();
      expect(stringValueOf).not.toHaveBeenCalled();
      expect(booleanValueOf).not.toHaveBeenCalled();

      const setup = createTestSetup();
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input,
        }),
      ];
      expect(numberValueOf).not.toHaveBeenCalled();
      expect(stringValueOf).not.toHaveBeenCalled();
      expect(booleanValueOf).not.toHaveBeenCalled();
    } finally {
      numberValueOf.mockRestore();
      stringValueOf.mockRestore();
      booleanValueOf.mockRestore();
    }
  });

  it('tracks a tool input whose toJSON returns an object referencing it without throwing', () => {
    const makeInput = () => ({
      toJSON() {
        return { back: this };
      },
    });
    const state = new InMemoryChatState();
    state.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: makeInput(),
      }),
    ];
    expect(
      () =>
        new ConcurrentTestChat({
          id: 'test-chat',
          state,
          generateId: () => 'gen-1',
        })
    ).not.toThrow();

    const setup = createTestSetup();
    expect(() => {
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: makeInput(),
        }),
      ];
    }).not.toThrow();
    expect(setup.chat.messages).toHaveLength(1);
  });

  it('tracks hostile array proxies without throwing', () => {
    hostileArrayInputs.forEach(([_name, makeInput]) => {
      const state = new InMemoryChatState();
      state.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: makeInput(),
        }),
      ];
      expect(
        () =>
          new ConcurrentTestChat({
            id: 'test-chat',
            state,
            generateId: () => 'gen-1',
          })
      ).not.toThrow();

      const setup = createTestSetup();
      expect(() => {
        setup.chat.messages = [
          assistantMessage({
            type: 'tool-search',
            toolCallId: 'call-1',
            state: 'input-available',
            input: makeInput(),
          }),
        ];
      }).not.toThrow();
      expect(setup.chat.messages).toHaveLength(1);
    });
  });

  it('keeps Stop protection when toJSON returns an object with its own toJSON', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const input = {
      toJSON() {
        return {
          toJSON() {
            return 'nested';
          },
        };
      },
    };
    const setup = createTestSetup({
      state: new RuntimeChatState<UIMessage>('test-chat', [], false),
      chunks: [
        startChunk('assistant-1'),
        {
          type: 'tool-input-available',
          toolName: 'search',
          toolCallId: 'call-1',
          input,
        } as unknown as UIMessageChunk,
        finishChunk(),
      ],
      sendAutomaticallyWhen,
    });

    await setup.chat.sendMessage({ text: 'search' });
    expect(assistantToolPart(setup.state, 'call-1').input).toEqual({});

    await setup.chat.stop();
    await setup.chat.addToolResult({
      tool: 'search',
      toolCallId: 'call-1',
      output: { ok: true },
    } as any);

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
      state: 'output-available',
      output: { ok: true },
    });
  });

  it.each(boxedInputs)(
    'keeps Stop protection when streamed input is a boxed %s',
    async (_name, createInput, storedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: createInput(),
          } as unknown as UIMessageChunk,
          finishChunk(),
        ],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1').input).toBe(storedInput);

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(boxedInputs)(
    'keeps Stop protection when restored input is a boxed %s rehydrated from a JSON snapshot',
    async (_name, createInput, storedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];

      await setup.chat.stop();
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];
      expect(assistantToolPart(setup.state, 'call-1').input).toBe(storedInput);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
    }
  );

  it.each(crossRealmBoxedInputs)(
    'keeps Stop protection when streamed input is a cross-realm boxed %s',
    async (_name, createInput, storedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: createInput(),
          } as unknown as UIMessageChunk,
          finishChunk(),
        ],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1').input).toBe(storedInput);

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it.each(crossRealmBoxedInputs)(
    'keeps Stop protection when restored input is a cross-realm boxed %s rehydrated from a JSON snapshot',
    async (_name, createInput, storedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({ sendAutomaticallyWhen });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];

      await setup.chat.stop();
      setup.chat.messages = JSON.parse(
        JSON.stringify(setup.chat.messages)
      ) as UIMessage[];
      expect(assistantToolPart(setup.state, 'call-1').input).toBe(storedInput);

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).not.toHaveBeenCalled();
    }
  );

  it.each(prototypeOnlyObjects)(
    'tracks Object.create(%s.prototype) as a JSON object without throwing',
    async (_name, createInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        state: new RuntimeChatState<UIMessage>('test-chat', [], false),
        chunks: [
          startChunk('assistant-1'),
          {
            type: 'tool-input-available',
            toolName: 'search',
            toolCallId: 'call-1',
            input: createInput(),
          } as unknown as UIMessageChunk,
          finishChunk(),
        ],
        sendAutomaticallyWhen,
      });

      await setup.chat.sendMessage({ text: 'search' });
      expect(assistantToolPart(setup.state, 'call-1').input).toEqual({});

      await setup.chat.stop();
      await setup.chat.addToolResult({
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      } as any);

      expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
      expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
        state: 'output-available',
        output: { ok: true },
      });
    }
  );

  it('tracks Object.create(Number.prototype) in the constructor and messages setter without throwing', () => {
    const input = Object.create(Number.prototype) as Record<string, unknown>;
    const state = new InMemoryChatState();
    state.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input,
      }),
    ];
    expect(
      () =>
        new ConcurrentTestChat({
          id: 'test-chat',
          state,
          generateId: () => 'gen-1',
        })
    ).not.toThrow();

    const setup = createTestSetup();
    expect(() => {
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input,
        }),
      ];
    }).not.toThrow();
  });

  it('keeps Stop protection while streamed tool input advances through JSON snapshots', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const setup = createTestSetup({
      state: new RuntimeChatState<UIMessage>('test-chat', [], false),
      chunks: [
        startChunk('assistant-1'),
        {
          type: 'tool-input-start',
          toolName: 'search',
          toolCallId: 'call-1',
        } as unknown as UIMessageChunk,
        {
          type: 'tool-input-delta',
          toolCallId: 'call-1',
          inputTextDelta: '{"q":"a"',
        } as unknown as UIMessageChunk,
        {
          type: 'tool-input-delta',
          toolCallId: 'call-1',
          inputTextDelta: '}',
        } as unknown as UIMessageChunk,
        finishChunk(),
      ],
      sendAutomaticallyWhen,
    });

    await setup.chat.sendMessage({ text: 'search' });
    await setup.chat.stop();
    await setup.chat.addToolResult({
      tool: 'search',
      toolCallId: 'call-1',
      output: { ok: true },
    } as any);

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    expect(assistantToolPart(setup.state, 'call-1')).toMatchObject({
      state: 'output-available',
      input: { q: 'a' },
    });
  });

  it('tracks a BigInt pending tool input without throwing in the constructor', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const state = new InMemoryChatState();
    state.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: 1n,
      }),
    ];
    const setup = createTestSetup({ state, sendAutomaticallyWhen });

    await setup.chat.stop();
    await setup.chat['~addToolResultForMessage'](
      messageById(setup.state, 'assistant-1'),
      {
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      }
    );

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).not.toHaveBeenCalled();
    expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
      state: 'output-available',
      output: { ok: true },
    });
  });

  it('tracks a BigInt pending tool input without throwing in the messages setter', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const setup = createTestSetup({ sendAutomaticallyWhen });
    expect(() => {
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: 1n,
        }),
      ];
    }).not.toThrow();

    await setup.chat.stop();
    await setup.chat['~addToolResultForMessage'](
      messageById(setup.state, 'assistant-1'),
      {
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      }
    );

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).not.toHaveBeenCalled();
  });

  it.each([1, '1', '1n'])(
    'keeps a BigInt tool input distinct from %p after Stop',
    async (reusedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [[startChunk('assistant-next'), finishChunk()]],
        sendAutomaticallyWhen,
      });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: 1n,
        }),
      ];
      await setup.chat.stop();
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: reusedInput,
        }),
      ];

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    }
  );

  it.each([
    [
      'Maps',
      () => new Map<string, number>([['a', 1]]),
      () => new Map<string, number>([['b', 2]]),
    ],
    ['Sets', () => new Set([1]), () => new Set([2])],
    ['plain objects', () => ({ a: 1 }), () => ({ b: 2 })],
  ] as const)(
    'keeps distinct %s distinct as tool inputs after Stop',
    async (_name, createInput, createReusedInput) => {
      const sendAutomaticallyWhen = jest.fn(() => true);
      const setup = createTestSetup({
        chunksByRequest: [[startChunk('assistant-next'), finishChunk()]],
        sendAutomaticallyWhen,
      });
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createInput(),
        }),
      ];
      await setup.chat.stop();
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: createReusedInput(),
        }),
      ];

      await setup.chat['~addToolResultForMessage'](
        messageById(setup.state, 'assistant-1'),
        {
          tool: 'search',
          toolCallId: 'call-1',
          output: { ok: true },
        }
      );

      expect(sendAutomaticallyWhen).toHaveBeenCalledTimes(1);
      expect(setup.sendMessages).toHaveBeenCalledTimes(1);
    }
  );

  it('tracks circular tool input without throwing in the constructor and messages setter', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const state = new InMemoryChatState();
    state.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: circular,
      }),
    ];
    expect(
      () =>
        new ConcurrentTestChat({
          id: 'test-chat',
          state,
          generateId: () => 'gen-1',
        })
    ).not.toThrow();

    const setup = createTestSetup();
    expect(() => {
      setup.chat.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: circular,
        }),
      ];
    }).not.toThrow();
  });

  it('keeps two initial messages sharing a stateful tool part stopped for a scoped result on the first', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    let reads = 0;
    const sharedPart = {
      type: 'tool-search',
      toolCallId: 'call-1',
      state: 'input-available',
      input: {
        toJSON() {
          reads += 1;
          return reads;
        },
      },
    };
    const state = new RuntimeChatState<UIMessage>(
      'test-chat',
      [
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [sharedPart],
        },
        {
          id: 'assistant-2',
          role: 'assistant',
          parts: [sharedPart],
        },
      ] as unknown as UIMessage[],
      false
    );
    const setup = createTestSetup({ state, sendAutomaticallyWhen });

    await setup.chat.stop();
    await setup.chat['~addToolResultForMessage'](
      messageById(setup.state, 'assistant-1'),
      {
        tool: 'search',
        toolCallId: 'call-1',
        output: { ok: true },
      }
    );

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).not.toHaveBeenCalled();
    expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
      state: 'output-available',
      output: { ok: true },
    });
  });

  it('keeps Stop protection when committing one stopped call snapshots a sibling with stateful toJSON input', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const sendMessages = jest.fn(() => Promise.resolve(null));
    const statefulToolInput = () => {
      let reads = 0;
      return {
        toJSON() {
          reads += 1;
          return reads;
        },
      };
    };
    const chat = new RuntimeChat<UIMessage>({
      id: 'test-chat',
      messages: [
        {
          id: 'u1',
          role: 'user',
          parts: [{ type: 'text', text: 'go' }],
        },
        {
          id: 'a1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-search',
              toolCallId: 'call-1',
              state: 'input-available',
              input: statefulToolInput(),
            },
            {
              type: 'tool-search',
              toolCallId: 'call-2',
              state: 'input-available',
              input: statefulToolInput(),
            },
          ],
        },
      ] as unknown as UIMessage[],
      transport: {
        sendMessages,
        reconnectToStream: jest.fn(() => Promise.resolve(null)),
      } as any,
      sendAutomaticallyWhen,
      persistence: false,
    });

    await chat.stop();
    await chat.addToolResult({
      tool: 'search',
      toolCallId: 'call-1',
      output: { ok: true },
    } as any);
    await chat.addToolResult({
      tool: 'search',
      toolCallId: 'call-2',
      output: { ok: true },
    } as any);

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(sendMessages).not.toHaveBeenCalled();
    const committed = chat.messages.find((message) => message.id === 'a1')!;
    expect(committed.parts).toEqual([
      expect.objectContaining({
        toolCallId: 'call-1',
        state: 'output-available',
        output: { ok: true },
      }),
      expect.objectContaining({
        toolCallId: 'call-2',
        state: 'output-available',
        output: { ok: true },
      }),
    ]);
  });

  it.each(hostileToolInputs)(
    'does not throw while tracking a pending tool call whose input has %s on construction',
    (_name, makeInput) => {
      const state = new InMemoryChatState();
      state.messages = [
        assistantMessage({
          type: 'tool-search',
          toolCallId: 'call-1',
          state: 'input-available',
          input: makeInput(),
        }),
      ];

      expect(() =>
        createTestSetup({
          state,
          sendAutomaticallyWhen: jest.fn(() => true),
        })
      ).not.toThrow();
    }
  );

  it.each(hostileToolInputs)(
    'does not throw while tracking a pending tool call whose input has %s on messages assignment',
    (_name, makeInput) => {
      const setup = createTestSetup({
        sendAutomaticallyWhen: jest.fn(() => true),
      });

      expect(() => {
        setup.chat.messages = [
          assistantMessage({
            type: 'tool-search',
            toolCallId: 'call-1',
            state: 'input-available',
            input: makeInput(),
          }),
        ];
      }).not.toThrow();
      expect(setup.chat.messages).toHaveLength(1);
    }
  );

  it('keeps Stop protection when a pending tool call input has hostile getters', async () => {
    const sendAutomaticallyWhen = jest.fn(() => true);
    const hostileInput = {
      get toJSON() {
        throw new Error('boom-toJSON');
      },
      get secret() {
        throw new Error('boom-getter');
      },
      ok: true,
    };
    const state = new InMemoryChatState();
    state.messages = [
      assistantMessage({
        type: 'tool-search',
        toolCallId: 'call-1',
        state: 'input-available',
        input: hostileInput,
      }),
    ];
    const setup = createTestSetup({ state, sendAutomaticallyWhen });

    await setup.chat.stop();
    await setup.chat.addToolResult({
      tool: 'search',
      toolCallId: 'call-1',
      output: { ok: true },
    } as any);

    expect(sendAutomaticallyWhen).not.toHaveBeenCalled();
    expect(setup.sendMessages).not.toHaveBeenCalled();
    expect(messageById(setup.state, 'assistant-1').parts[0]).toMatchObject({
      state: 'output-available',
      output: { ok: true },
    });
  });
});

describe('AbstractChat clearError', () => {
  it('keeps a request an error observer starts while clearing the error', async () => {
    let finishResume: (() => void) | undefined;
    const chat = new RuntimeChat<UIMessage>({
      id: 'test-chat',
      persistence: false,
      transport: {
        sendMessages: () => Promise.reject(new Error('boom')),
        reconnectToStream: () =>
          new Promise<ReadableStream<UIMessageChunk>>((resolve) => {
            finishResume = () =>
              resolve(
                new ReadableStream<UIMessageChunk>({
                  start(controller) {
                    controller.enqueue(startChunk('assistant-1'));
                    controller.enqueue(finishChunk());
                    controller.close();
                  },
                })
              );
          }),
      } as any,
    });

    await chat.sendMessage({ text: 'first' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(chat.status).toBe('error');

    let resuming = false;
    chat['~registerErrorCallback'](() => {
      if (chat.error === undefined && !resuming) {
        resuming = true;
        chat.resumeStream();
      }
    });

    chat.clearError();

    expect(chat.status).toBe('submitted');
    finishResume?.();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it('resets an error to ready when no observer starts a request', async () => {
    const chat = new RuntimeChat<UIMessage>({
      id: 'test-chat',
      persistence: false,
      transport: {
        sendMessages: () => Promise.reject(new Error('boom')),
        reconnectToStream: () => Promise.resolve(null),
      } as any,
    });

    await chat.sendMessage({ text: 'first' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(chat.status).toBe('error');

    chat.clearError();

    expect(chat.status).toBe('ready');
    expect(chat.error).toBeUndefined();
  });
});
