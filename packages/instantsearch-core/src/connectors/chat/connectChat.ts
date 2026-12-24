import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from '../../lib/ai-lite';
import { tryParseErrorMessage } from '../../lib/ai-lite/utils';
import {
  applyAgentFilters,
  Chat,
  matchesSearchIndexToolName,
  SearchIndexToolType,
} from '../../lib/chat';
import {
  checkRendering,
  createDocumentationMessageGenerator,
  createSendEventForHits,
  getAlgoliaAgent,
  getAppIdAndApiKey,
  collectChatRecords,
  createChatRecordsStore,
  findTool,
  noop,
  safelyRunOnBrowser,
  sendChatMessageFeedback,
  walkIndex,
  warning,
} from '../../lib/utils';
import { defer } from '../../lib/utils/defer';

import type {
  AddToolResultForToolCall,
  ApplyFiltersParams,
  ChatInsightsEventContext,
  ClientSideTool,
  ClientSideTools,
  UserClientSideTool,
} from './types';
import type {
  ChatOnToolCallCallback,
  FetchFunction,
  UIMessageChunk,
} from '../../lib/ai-lite';
import type {
  AbstractChat,
  ChatInit as ChatInitAi,
  UIMessage,
} from '../../lib/chat';
import type { SendEventForHits } from '../../lib/utils';
import type { ChatRecordsStore } from '../../lib/utils/chatRecords';
import type {
  Connector,
  Renderer,
  Unmounter,
  UnknownWidgetParams,
  InstantSearch,
  IndexUiState,
  IndexWidget,
  InitOptions,
  RenderOptions,
  WidgetRenderState,
  IndexRenderState,
} from '../../types';

export type * from './types';

const withUsage = createDocumentationMessageGenerator({
  name: 'chat',
  connector: true,
});

const DEFAULT_TOOL_TIMEOUT = 20_000;
const TOOL_TIMEOUT_ERROR_TEXT =
  'The tool call timed out before a result was received. The operation may have completed.';
const TOOL_ABORTED_ERROR_TEXT =
  'The tool call was cancelled before a result was received.';
const PROMPT_SHORTCUT_DECLINE_CODES = [
  'prompt_shortcut_unavailable',
  'prompt_shortcut_missing_value',
];

export type ChatRenderState<TUiMessage extends UIMessage = UIMessage> = {
  indexUiState: IndexUiState;
  input: string;
  open: boolean;
  /**
   * Sends an event to the Insights middleware.
   */
  sendEvent: SendEventForHits;
  setIndexUiState: IndexWidget['setIndexUiState'];
  setInput: (input: string) => void;
  setOpen: (open: boolean) => void;
  /**
   * Opens the chat (if needed) and focuses the prompt input.
   */
  focusInput: () => void;
  /** @internal */
  '~consumeInputFocus'?: () => boolean;
  /** @internal */
  '~isOpenStatePersistenceEnabled'?: boolean;
  /**
   * Updates the `messages` state locally. This is useful when you want to
   * edit the messages on the client, and then trigger the `reload` method
   * manually to regenerate the AI response.
   */
  setMessages: (
    messages: TUiMessage[] | ((m: TUiMessage[]) => TUiMessage[])
  ) => void;
  /**
   * Clear all messages. This is a synchronous, immediate commit; any fade-out
   * animation before clearing is handled by the view layer.
   */
  clearMessages: () => void;
  /**
   * Takes over a conversation started by another widget (e.g. `resultCard`).
   * An empty chat continues it under its `id`; a chat with messages appends
   * the exchange to its own conversation. The adopted messages are tagged
   * with `metadata.source` for attribution.
   *
   * While a reply runs, the handoff waits in the send queue and takes over
   * once that reply ends — including when the reply is stopped. If Clear
   * throws while this handoff is still waiting in a render callback, the
   * recorded handoff is discarded and the Clear caller sees the error.
   */
  adoptConversation: (conversation: {
    id: string;
    messages: TUiMessage[];
    source: string;
  }) => void;
  /**
   * Tools configuration with addToolResult bound, ready to be used by the UI.
   */
  tools: ClientSideTools;
  /**
   * The records the conversation holds, keyed by `objectID`: every tool call
   * that returned `hits` contributes them, as does the selection a `compare`
   * widget attaches to its message, last write winning. Attached to every tool
   * too, which is how a `layoutComponent` reads it.
   */
  records: ChatRecordsStore;
  /**
   * Suggestions received from the AI model.
   */
  suggestions?: string[];
  /**
   * Sends feedback (thumbs up/down) for an assistant message.
   * Only available when using `agentId` and `feedback` is true.
   * Returns `undefined` otherwise.
   */
  sendChatMessageFeedback?: (messageId: string, vote: 0 | 1) => void;
  /**
   * Map of message IDs to their feedback state.
   * 'sending' means the request is in flight, 0/1 means the vote was recorded.
   */
  feedbackState: Record<string, 'sending' | 0 | 1>;
  /**
   * Messages sent while a reply runs, oldest first. Each one is sent once the
   * replies before it end. Stop or an error pauses the queue until the next
   * send. `text` is `undefined` for a prompt shortcut, whose prompt only the
   * server knows. The queue lives in memory only: it is not persisted, so a
   * page reload empties it.
   *
   * The promise a queued `sendMessage` returns settles once the message is
   * sent and its reply ends, or as soon as the message is removed or the
   * queue is dropped.
   *
   * With a `chat` instance you provide, a `sendAutomaticallyWhen` that
   * answers asynchronously leaves a gap the connector cannot see: after a
   * tool result that arrives once its step has ended, a queued message can
   * be sent before the reply continues.
   */
  queuedMessages: Array<{ id: string; text?: string }>;
  /**
   * Takes a waiting message out of the queue, so it is never sent. Does
   * nothing for a message that already started sending. The queue lives in
   * memory only, so an id does not outlive a page reload.
   */
  removeQueuedMessage: (id: string) => void;
  /**
   * Sends a waiting message next. The reply in progress stops, the message
   * goes out once the stopped reply has settled, and the messages behind it
   * follow in order. Does nothing for an id that is not a waiting message,
   * such as an unknown id or a handoff entry.
   */
  sendQueuedMessageNow: (id: string) => void;
} & Pick<
  AbstractChat<TUiMessage>,
  | 'addToolResult'
  | 'clearError'
  | 'error'
  | 'id'
  | 'messages'
  | 'regenerate'
  | 'resumeStream'
  | 'sendMessage'
  | 'status'
  | 'stop'
>;

export type ChatPersistence =
  | boolean
  | {
      messages?: boolean;
      open?: boolean;
    };

export type ChatInitWithoutTransport<TUiMessage extends UIMessage> = Omit<
  ChatInitAi<TUiMessage>,
  'persistence' | 'transport'
> & {
  chat?: never;
  /**
   * Whether to persist messages and open state in sessionStorage.
   * An object configures each policy independently.
   *
   * @default true
   */
  persistence?: ChatPersistence;
};

export type ChatAgentRequestOptions = {
  /**
   * Query parameters to send with built-in Agent Studio completion requests.
   */
  queryParameters?: Record<string, string | number | boolean>;
  /**
   * Headers to send with built-in Agent Studio completion requests.
   */
  headers?: Record<string, string> | Headers;
};

export type ChatTransport =
  | {
      agentId: string;
      transport?: never;
      /**
       * Request options to send with built-in Agent Studio completion requests.
       */
      requestOptions?: ChatAgentRequestOptions;
      /**
       * Whether to enable feedback (thumbs up/down) on assistant messages.
       */
      feedback?: boolean;
      /**
       * Name of the index the agent searches. When set, the InstantSearch
       * `userToken` is sent with each request as a search parameter for this
       * index, so Personalization can apply to the agent's searches.
       *
       * Must be one of the indices configured on the agent.
       */
      agentIndexName?: string;
    }
  | {
      agentId: string;
      transport?: ConstructorParameters<typeof DefaultChatTransport>[0];
      feedback?: boolean;
      requestOptions?: never;
      agentIndexName?: never;
    }
  | {
      agentId?: undefined;
      transport?: ConstructorParameters<typeof DefaultChatTransport>[0];
      feedback?: never;
      requestOptions?: never;
      agentIndexName?: never;
    };

export type ChatCustomInstance<TUiMessage extends UIMessage> = {
  /**
   * A chat instance created by the page. The page owns its transport and
   * stream handling, so the connector does not replace a prompt shortcut
   * token with its display text, call the `onToolCall` of `tools`, or remove
   * data parts from outgoing messages.
   */
  chat: Chat<TUiMessage>;
  agentId?: undefined;
  transport?: ConstructorParameters<typeof DefaultChatTransport>[0];
  feedback?: never;
  requestOptions?: never;
  agentIndexName?: never;
  /**
   * Whether to persist open state in sessionStorage. Message persistence is
   * configured when constructing the Chat instance.
   *
   * @default { open: true }
   */
  persistence?: {
    open?: boolean;
    messages?: never;
  };
  sendAutomaticallyWhen?: never;
};

export type ChatInit<TUiMessage extends UIMessage> =
  ChatInitWithoutTransport<TUiMessage> & ChatTransport;

export type ChatConnectorParams<TUiMessage extends UIMessage = UIMessage> = (
  | ChatCustomInstance<TUiMessage>
  | ChatInit<TUiMessage>
) & {
  /**
   * Disable validation that requires either a dedicated trigger or AI mode.
   */
  disableTriggerValidation?: boolean;
  /**
   * Whether to resume an ongoing chat generation stream.
   * This option has no effect during server rendering.
   */
  resume?: boolean;
  /**
   * Whether this widget should make InstantSearch require a main search request.
   * If this is the only widget, and you mark `requiresSearch: false`, no search request will happen.
   *
   * @default true
   */
  requiresSearch?: boolean;
  /**
   * Configuration for client-side tools.
   */
  tools?: Record<string, Omit<UserClientSideTool, 'layoutComponent'>>;
  /**
   * Identifier of this type of chat widget. This is used for the key in renderState.
   * @default 'chat'
   */
  type?: string;
  /**
   * Ambient session facts to attach to the latest user turn (e.g. current page
   * URL, locale, product id). Sent over the wire as
   * `messages[last].metadata.turnContext` per the Agent Studio contract — never
   * rendered as a chat bubble and never persisted on assistant turns.
   *
   * The server validates the payload (flat `Record<string, string>`, key/value
   * length and shape) and rejects malformed contexts. Pass a function when the
   * values change per-turn — it is invoked once per send. If the source is
   * async, resolve it upstream and close over the value.
   *
   * Merged with any turn context an entry point attaches to the message it
   * sends (the compare bar's selected products, `openChat`'s `turnContext`);
   * on a key both provide, the entry point's value wins for that turn.
   */
  context?: Record<string, string> | (() => Record<string, string>);
  /**
   * A message to send automatically when the chat is initialized.
   * This message is sent only in the browser.
   *
   * This message is only sent when the chat has no existing messages yet. If
   * messages were restored or otherwise already exist when the widget starts,
   * this message is not sent.
   *
   * When `resume` is enabled, this message is not sent.
   */
  initialUserMessage?: string;
  /**
   * Messages to pre-populate the chat with when it is initialized.
   * These messages are applied only in the browser.
   *
   * These messages are set without triggering an AI response. They are only
   * applied when the chat has no existing messages yet. If messages were
   * restored or otherwise already exist when the widget starts, these messages
   * are not applied.
   *
   * When `resume` is enabled, these messages are not applied.
   *
   * `initialUserMessage` is sent after `initialMessages` are applied, so an
   * assistant welcome followed by a user prompt works.
   */
  initialMessages?: TUiMessage[];
};

export type ChatWidgetDescription<TUiMessage extends UIMessage = UIMessage> = {
  $$type: 'ais.chat';
  renderState: ChatRenderState<TUiMessage>;
  indexRenderState: {
    // In IndexRenderState, the key is always 'chat', but in the widgetParams you can customize it with the `type` parameter
    chat: WidgetRenderState<
      ChatRenderState<TUiMessage>,
      ChatConnectorParams<TUiMessage>
    >;
  };
};

export type ChatConnector<TUiMessage extends UIMessage = UIMessage> = Connector<
  ChatWidgetDescription<TUiMessage>,
  ChatConnectorParams<TUiMessage>
>;

const OPEN_STATE_CACHE_KEY = 'instantsearch-chat-open-state';

function normalizePersistence(
  persistence: ChatPersistence | undefined,
  hasCustomChat: boolean
) {
  if (hasCustomChat) {
    return {
      messages: false,
      open:
        persistence === undefined ||
        (typeof persistence === 'object' && persistence.open === true),
    };
  }

  if (persistence === undefined || persistence === true) {
    return { messages: true, open: true };
  }

  if (persistence === false) {
    return { messages: false, open: false };
  }

  return {
    messages: persistence.messages === true,
    open: persistence.open === true,
  };
}

function getOpenStateCacheKey(type: string) {
  return `${OPEN_STATE_CACHE_KEY}-${type}`;
}

function readPersistedOpen(type: string) {
  try {
    return safelyRunOnBrowser(
      ({ window: browserWindow }) =>
        browserWindow.sessionStorage.getItem(getOpenStateCacheKey(type)) ===
        'true',
      { fallback: () => false }
    );
  } catch {
    return false;
  }
}

function writePersistedOpen(type: string, open: boolean) {
  try {
    safelyRunOnBrowser(({ window: browserWindow }) => {
      browserWindow.sessionStorage.setItem(
        getOpenStateCacheKey(type),
        String(open)
      );
    });
  } catch {
    // Storage availability must not block the visible state change.
  }
}

export default (function connectChat<TWidgetParams extends UnknownWidgetParams>(
  renderFn: Renderer<ChatRenderState, TWidgetParams & ChatConnectorParams>,
  unmountFn: Unmounter = noop
) {
  checkRendering(renderFn, withUsage());

  return <TUiMessage extends UIMessage = UIMessage>(
    widgetParams: TWidgetParams & ChatConnectorParams<TUiMessage>
  ) => {
    const {
      resume = false,
      tools: tools_ = {},
      type = 'chat',
      persistence,
      context,
      initialUserMessage,
      initialMessages,
      disableTriggerValidation = false,
      sendAutomaticallyWhen = lastAssistantMessageIsCompleteWithToolCalls,
      requiresSearch = true,
      ...options
    } = widgetParams || {};
    const normalizedPersistence = normalizePersistence(
      persistence,
      'chat' in options
    );

    // The Algolia MCP Server exposes the search tool once per index and names
    // it after the index (`algolia_search_index_products`). A `matchesToolName`
    // set by the user wins, as does a tool registered under the derived name.
    const tools =
      tools_[SearchIndexToolType] &&
      tools_[SearchIndexToolType].matchesToolName === undefined
        ? {
            ...tools_,
            [SearchIndexToolType]: {
              ...tools_[SearchIndexToolType],
              matchesToolName: matchesSearchIndexToolName,
            },
          }
        : tools_;

    let _chatInstance: Chat<TUiMessage>;
    let disposeBuiltChatTransport: (() => void) | undefined;
    let input = '';
    let open = false;
    let sendEvent: SendEventForHits;
    let setInput: ChatRenderState<TUiMessage>['setInput'];
    let setOpen: ChatRenderState<TUiMessage>['setOpen'];
    let focusInput: ChatRenderState<TUiMessage>['focusInput'];
    let inputFocusRequested = false;
    let setFeedbackState: (messageId: string, state: 'sending' | 0 | 1) => void;
    let hasValidatedEntryPoints = false;

    const agentId = 'agentId' in options ? options.agentId : undefined;
    // Collected here rather than by the tool that searched: that tool renders
    // nothing while Grouped Results presents its records, and a record has to
    // outlive the render that produced it.
    const records = createChatRecordsStore();
    const collectRecords = () =>
      collectChatRecords(_chatInstance.messages, records);
    let feedbackState: ChatRenderState<TUiMessage>['feedbackState'] = {};
    let _sendChatMessageFeedback: ChatRenderState<TUiMessage>['sendChatMessageFeedback'];
    let feedbackAbortController: AbortController | undefined;
    let chatSubscriptionUnsubscribers: Array<() => void> = [];

    const unsubscribeChatCallbacks = () => {
      chatSubscriptionUnsubscribers
        .splice(0)
        .forEach((unsubscribe) => unsubscribe());
    };

    const findSuggestionsPart = (message: TUiMessage | undefined) =>
      message?.parts?.find(
        (
          part
        ): part is {
          type: `data-${string}`;
          data: { suggestions: string[] };
        } =>
          'type' in part &&
          part.type === 'data-suggestions' &&
          'data' in part &&
          Array.isArray(
            (part as { data?: { suggestions?: unknown } }).data?.suggestions
          )
      );

    const findLastAssistantMessage = (messages: TUiMessage[]) =>
      [...messages]
        .reverse()
        .find((message) => message.role === 'assistant' && message.parts);

    // Extract suggestions from the last assistant message's data-suggestions part
    const getSuggestionsFromMessages = (messages: TUiMessage[]) => {
      return findSuggestionsPart(findLastAssistantMessage(messages))?.data
        .suggestions;
    };

    const setMessages = (
      messagesParam: TUiMessage[] | ((m: TUiMessage[]) => TUiMessage[])
    ) => {
      if (typeof messagesParam === 'function') {
        messagesParam = messagesParam(_chatInstance.messages);
      }
      _chatInstance.messages = messagesParam;
    };

    const sendMessageWithContext: Chat<TUiMessage>['sendMessage'] = (
      message,
      ...rest
    ) => {
      if (!context || !message) {
        return _chatInstance.sendMessage(message, ...rest);
      }

      // Resolve once per send; let the server validate the payload and
      // surface any contract violations.
      const widgetContext = typeof context === 'function' ? context() : context;
      const metadata = message.metadata as Record<string, unknown> | undefined;
      // An entry point (compare bar, prompt suggestions, `openChat`) may
      // have attached its own turn context to the message — e.g. the
      // selected products of a comparison. Add the ambient widget context
      // to it rather than replacing it; on a key both provide, the entry
      // point knows the turn better.
      const messageTurnContext =
        metadata?.turnContext &&
        typeof metadata.turnContext === 'object' &&
        !Array.isArray(metadata.turnContext)
          ? (metadata.turnContext as Record<string, string>)
          : undefined;

      return _chatInstance.sendMessage(
        {
          ...message,
          metadata: {
            ...metadata,
            turnContext: { ...widgetContext, ...messageTurnContext },
          },
        } as Parameters<Chat<TUiMessage>['sendMessage']>[0],
        ...rest
      );
    };

    // Sends made while a reply runs wait here rather than in the chat's own
    // job queue, whose waiting jobs cannot be listed, removed or paused. A
    // handoff (e.g. from the result card) waits the same way: it takes over
    // the conversation once the reply it followed has ended.
    const queue: Array<{
      id: string;
      /** `false` for a handoff, which is not a message the log lists. */
      isMessage: boolean;
      /** Internal entry deferred behind a Send now choice, not listed or chosen. */
      hidden?: boolean;
      /** Chosen by Send now: runs even when an adopted transcript has unanswered tool calls. */
      userSendBypass?: boolean;
      text?: string;
      /** Runs when the queue reaches this item. */
      run: () => Promise<void>;
      /** Settles the promise `sendMessage` returned; handoffs have none. */
      resolve?: (sent?: Promise<void>) => void;
      reject?: (error: unknown) => void;
    }> = [];
    // The message Send now chose, waiting for the stopped reply to settle. It
    // runs before the queue and is no longer listed: moving it to the front
    // would move the bubbles under the user's focus and pointer.
    let queuedNext: (typeof queue)[number] | undefined;
    // Identifies the latest Send now or Stop, so render code run by a stop
    // cannot replace the chosen message after a later Stop.
    let queueSelection = 0;
    // Sends made by render code while Send now stops a reply wait behind the
    // chosen message instead of draining ahead of it.
    let sendQueuedNowStopDepth = 0;
    let nextQueuedId = 0;
    let isQueuePaused = false;
    // A paused queue lists the chosen message first again, so it can still be
    // removed or sent later.
    const pauseQueue = () => {
      isQueuePaused = true;
      if (queuedNext) {
        queue.unshift(queuedNext);
        queuedNext = undefined;
        renderQueue();
      }
    };
    // Set when Stop or an error pauses the queue, cleared once no reply runs
    // or a regenerate replaces that reply.
    let isPausedTurnSettling = false;
    // Unanswered tool calls of the last reply at that pause.
    let pausedToolCallIds: string[] = [];
    // Those calls, once a send resumes the queue while the reply settles: they
    // do not hold the queue, as they would not have held the drain of that
    // send. They are kept until the next message goes out or the queue is
    // dropped.
    let releasedToolCallIds: string[] = [];
    // Turns started through the connector whose promise (tool continuations
    // included) has not settled yet: the status alone reads `ready` between
    // the steps of a turn.
    let pendingTurns = 0;
    // Settles a pending asynchronous continuation decision as `false`, so an
    // interrupted reply does not start another request.
    const pendingContinuationCancels = new Set<() => void>();
    // Render-time sends and adoptions wait until Clear's reset has stopped the
    // previous turn and replay in their original call order.
    type DeferredClearOperation =
      | {
          kind: 'send';
          dispatched: boolean;
          run: () => void;
          reject: (error: unknown) => void;
        }
      | {
          kind: 'adopt';
          id: string;
          messages: TUiMessage[];
          source: string;
        };
    let deferredClearOperations: DeferredClearOperation[] | null = null;
    let replayingDeferredSend: Extract<
      DeferredClearOperation,
      { kind: 'send' }
    > | null = null;
    const markReplayingSendDispatched = () => {
      if (replayingDeferredSend) replayingDeferredSend.dispatched = true;
    };
    const cancelPendingContinuations = () => {
      pendingContinuationCancels.forEach((cancel) => cancel());
      pendingContinuationCancels.clear();
    };
    // Bumped when the counted turns stop mattering (cleared conversation,
    // replaced chat instance), so that their end no longer changes the count.
    let turnEpoch = 0;
    // Status changes seen so far: a turn that fails without one never reached
    // the error status, which is what pauses the queue otherwise.
    let statusChanges = 0;
    let drainTimer: ReturnType<typeof setTimeout> | undefined;
    let renderQueue: () => void = noop;

    // A render that throws must not leave the entry it was showing queued.
    const pushQueued = (entry: (typeof queue)[number]) => {
      queue.push(entry);
      try {
        renderQueue();
      } catch (error) {
        const index = queue.indexOf(entry);
        if (index !== -1) {
          queue.splice(index, 1);
        }
        if (queuedNext === entry) {
          queuedNext = undefined;
        }
        throw error;
      }
    };

    const isReplyRunning = () =>
      pendingTurns > 0 ||
      _chatInstance.status === 'submitted' ||
      _chatInstance.status === 'streaming';

    // Client tools still running, whose results continue the turn. Read from
    // the last reply: a user message appended after it keeps the hold, an
    // appended reply ends it. Calls with input still streaming are left out:
    // a finished reply cannot complete them.
    const unansweredToolCallIds = () =>
      (findLastAssistantMessage(_chatInstance.messages)?.parts || []).flatMap(
        (part) =>
          'toolCallId' in part &&
          part.state === 'input-available' &&
          part.providerExecuted !== true
            ? [part.toolCallId]
            : []
      );

    // `isUserSend`: the user moving on also ends a turn left on an unanswered
    // tool call, as a direct send would.
    // The front item may run now. A handoff is not a message: it still applies
    // after Stop or an error, which pause the messages behind it.
    const canRunNext = (isUserSend: boolean) => {
      const next = queuedNext || queue[0];
      if (!next || isReplyRunning()) {
        return false;
      }
      if (!next.isMessage) {
        return true;
      }
      return (
        !isQueuePaused &&
        (isUserSend ||
          next.userSendBypass === true ||
          !unansweredToolCallIds().some(
            (id) => !releasedToolCallIds.includes(id)
          ))
      );
    };

    const drainQueue = (isUserSend = false) => {
      if (!canRunNext(isUserSend)) {
        return;
      }
      const next = queuedNext || queue.shift()!;
      queuedNext = undefined;
      try {
        // Called before `resolve`, which a handoff does not have.
        const sent = next.run();
        next.resolve?.(sent);
      } catch (error) {
        pauseQueue();
        next.reject?.(error);
      }
      renderQueue();
    };

    // Deferred, so the next step of a turn has started (or not) by the time
    // the queue looks: between two steps the chat briefly reads as idle.
    const scheduleDrain = () => {
      if (!isReplyRunning()) {
        isPausedTurnSettling = false;
      }
      if (!canRunNext(false)) {
        return;
      }
      clearTimeout(drainTimer);
      drainTimer = setTimeout(drainQueue, 0);
    };

    const forgetPendingTurns = () => {
      turnEpoch++;
      pendingTurns = 0;
    };

    // `pausesOnRejection` is off for a continuation decision: the chat reports
    // its failure as the error status, which pauses the queue, or ignores it
    // (retired response) or reports it without a status change (a newer
    // response started), so that nothing waits on it.
    const trackTurn = <TResult>(
      startTurn: () => PromiseLike<TResult>,
      pausesOnRejection = true
    ) => {
      const epoch = turnEpoch;
      const statusChangesAtStart = statusChanges;
      pendingTurns++;
      const settle = () => {
        if (epoch === turnEpoch) {
          pendingTurns--;
          scheduleDrain();
        }
      };
      let turn: PromiseLike<TResult>;
      try {
        turn = startTurn();
      } catch (error) {
        // A throwing `context` function must not leave the queue waiting.
        settle();
        throw error;
      }
      // The caller gets this promise rather than `turn`, so that a rejection
      // it ignores still reaches `unhandledrejection`. `Promise.resolve`
      // because a caller-supplied `chat` may not return a promise.
      return Promise.resolve(turn).then(
        (result) => {
          settle();
          return result;
        },
        (error) => {
          // E.g. a file that cannot be read. A failure that went through the
          // error status has paused the queue already: the user may have
          // started it again since.
          if (
            pausesOnRejection &&
            epoch === turnEpoch &&
            statusChangesAtStart === statusChanges
          ) {
            pauseQueue();
          }
          settle();
          throw error;
        }
      );
    };

    const dispatchSend: Chat<TUiMessage>['sendMessage'] = (...args) => {
      releasedToolCallIds = [];
      return trackTurn(() => sendMessageWithContext(...args));
    };

    const sendMessageNow: Chat<TUiMessage>['sendMessage'] = (...args) => {
      const [message] = args;
      if (!message) {
        if (
          sendQueuedNowStopDepth > 0 ||
          queuedNext ||
          isReplyRunning() ||
          queue.length > 0 ||
          isQueuePaused
        ) {
          const resumesQueue = isQueuePaused;
          isQueuePaused = false;
          const previousReleasedToolCallIds = releasedToolCallIds;
          const releasedPausedToolCalls = resumesQueue && isPausedTurnSettling;
          if (releasedPausedToolCalls) {
            releasedToolCallIds = pausedToolCallIds;
          }
          return new Promise<void>((resolve, reject) => {
            const replayOperation = replayingDeferredSend;
            try {
              pushQueued({
                id: `queued-${nextQueuedId++}`,
                isMessage: true,
                hidden: true,
                run: () => {
                  if (replayOperation) replayOperation.dispatched = true;
                  return dispatchSend(...args);
                },
                resolve,
                reject,
              });
            } catch (error) {
              if (resumesQueue) {
                isQueuePaused = true;
              }
              if (releasedPausedToolCalls) {
                releasedToolCallIds = previousReleasedToolCallIds;
              }
              throw error;
            }
            if (sendQueuedNowStopDepth === 0) {
              drainQueue(true);
            }
          });
        }
        markReplayingSendDispatched();
        return dispatchSend(...args);
      }
      // Also when the stopped reply has not settled yet: the queue then
      // starts again once it has.
      const resumesQueue = isQueuePaused;
      isQueuePaused = false;
      if (!isReplyRunning() && queue.length === 0 && !queuedNext) {
        markReplayingSendDispatched();
        return dispatchSend(...args);
      }
      const previousReleasedToolCallIds = releasedToolCallIds;
      const releasedPausedToolCalls = resumesQueue && isPausedTurnSettling;
      if (releasedPausedToolCalls) {
        releasedToolCallIds = pausedToolCallIds;
      }

      const isPromptShortcut =
        typeof (
          message.metadata as
            | { promptShortcut?: { sentinel?: unknown } }
            | undefined
        )?.promptShortcut?.sentinel === 'string';
      const text =
        'text' in message && message.text !== undefined
          ? message.text
          : (message.parts || [])
              .map((part) => ('text' in part ? part.text : ''))
              .join('');
      return new Promise<void>((resolve, reject) => {
        const replayOperation = replayingDeferredSend;
        try {
          pushQueued({
            id: `queued-${nextQueuedId++}`,
            isMessage: true,
            text: isPromptShortcut ? undefined : text,
            run: () => {
              if (replayOperation) replayOperation.dispatched = true;
              return dispatchSend(...args);
            },
            resolve,
            reject,
          });
        } catch (error) {
          if (resumesQueue) {
            isQueuePaused = true;
          }
          if (releasedPausedToolCalls) {
            releasedToolCallIds = previousReleasedToolCallIds;
          }
          throw error;
        }
        if (sendQueuedNowStopDepth === 0) {
          drainQueue(true);
        }
      });
    };

    const sendMessage: Chat<TUiMessage>['sendMessage'] = (...args) => {
      if (deferredClearOperations) {
        const operations = deferredClearOperations;
        return new Promise<void>((resolve, reject) => {
          const operation: Extract<DeferredClearOperation, { kind: 'send' }> = {
            kind: 'send',
            dispatched: false,
            run: () => {
              const previous = replayingDeferredSend;
              replayingDeferredSend = operation;
              try {
                sendMessageNow(...args).then(resolve, reject);
              } catch (error) {
                reject(error);
              } finally {
                replayingDeferredSend = previous;
              }
            },
            reject,
          };
          operations.push(operation);
        });
      }
      return sendMessageNow(...args);
    };

    const removeQueuedMessage = (id: string) => {
      const index = queue.findIndex((queued) => queued.id === id);
      const removed =
        queuedNext?.id === id
          ? queuedNext
          : index !== -1
            ? queue.splice(index, 1)[0]
            : undefined;
      if (removed) {
        if (removed === queuedNext) {
          queuedNext = undefined;
        }
        removed.resolve?.();
        renderQueue();
        // The removed message may have been holding back a handoff, which
        // still runs while the messages behind it are paused.
        scheduleDrain();
      }
    };

    const sendQueuedMessageNow = (id: string) => {
      const chosen = queue.find(
        (queued) => queued.isMessage && !queued.hidden && queued.id === id
      );
      if (!chosen) {
        return;
      }
      const selection = ++queueSelection;

      sendQueuedNowStopDepth++;
      try {
        // Stop the reply in progress, and cancel a continuation decision left
        // pending by an earlier Stop that the chat can hold without reading as
        // running (a provided chat's late tool result). Either would start a
        // request in front of the chosen message.
        stopReply();

        // Render code run by the stop can change the queue or select another
        // message, which then takes over.
        if (queueSelection !== selection) {
          return;
        }
        const index = queue.indexOf(chosen);
        if (index === -1) {
          return;
        }
        const previousQueue = queue.slice();
        const previousQueuedNext = queuedNext;
        const previousBypass = previousQueue.map(
          (queued) => queued.userSendBypass
        );
        const previousQueuedNextBypass = queuedNext?.userSendBypass;
        if (queuedNext) queuedNext.userSendBypass = false;
        queue.forEach((queued) => {
          queued.userSendBypass = false;
        });
        const handoffIndex = queue.findIndex(
          (queued, queuedIndex) => queuedIndex < index && !queued.isMessage
        );
        if (handoffIndex === -1) {
          queue.splice(index, 1);
          queuedNext = chosen;
        } else {
          // A message queued behind a handoff (e.g. the Result Card's
          // follow-up) depends on the conversation that handoff adopts, so the
          // handoffs ahead of it run first and the chosen message follows
          // them; the other messages ahead of it stay behind it in order.
          const [handoff] = queue.splice(handoffIndex, 1);
          const chosenIndex = queue.indexOf(chosen);
          const before = queue.splice(0, chosenIndex);
          queue.shift();
          queue.unshift(
            ...before.filter((queued) => !queued.isMessage),
            chosen,
            ...before.filter((queued) => queued.isMessage)
          );
          queuedNext = handoff;
          chosen.userSendBypass = true;
        }
        const selectedNext = queuedNext;

        try {
          renderQueue();
        } catch (error) {
          queue.splice(0, queue.length, ...previousQueue);
          queuedNext = previousQueuedNext;
          previousQueue.forEach((queued, queuedIndex) => {
            queued.userSendBypass = previousBypass[queuedIndex];
          });
          if (previousQueuedNext) {
            previousQueuedNext.userSendBypass = previousQueuedNextBypass;
          }
          throw error;
        }
        if (
          queueSelection !== selection ||
          queuedNext !== selectedNext ||
          (queuedNext !== chosen && !queue.includes(chosen))
        ) {
          return;
        }

        // The chosen message is sent, so the queue resumes for it the way a send
        // after Stop does. It drains as a user send: the paused tool calls no
        // longer hold it, as the user has moved on to a new message.
        isQueuePaused = false;
        if (isPausedTurnSettling) {
          releasedToolCallIds = pausedToolCallIds;
        }

        drainQueue(true);
        renderQueue();
      } finally {
        sendQueuedNowStopDepth--;
      }
    };

    const dropQueue = () => {
      releasedToolCallIds = [];
      queuedNext?.resolve?.();
      queuedNext = undefined;
      if (queue.length > 0) {
        queue.splice(0).forEach((queued) => queued.resolve?.());
        renderQueue();
      }
    };

    // Replacing the conversation leaves the waiting messages without the
    // exchange they followed. An append or an edit keeps the current
    // messages, by id, at the start of the list.
    const replaceMessages: typeof setMessages = (messagesParam) => {
      const current = _chatInstance.messages;
      const next =
        typeof messagesParam === 'function'
          ? messagesParam(current)
          : messagesParam;
      if (!current.every((message, index) => next[index]?.id === message.id)) {
        dropQueue();
      }
      setMessages(next);
    };

    const stopReply = () => {
      pauseQueue();
      isPausedTurnSettling = true;
      // Retires turns that started before Stop from the rejection guard: a
      // send still reading a file rejects without a status change and must
      // not pause the queue again after Send now or a later send resumed it.
      statusChanges++;
      pausedToolCallIds = unansweredToolCallIds();
      cancelPendingContinuations();
      return _chatInstance.stop();
    };

    const stop = () => {
      queueSelection++;
      return stopReply();
    };

    const regenerate: Chat<TUiMessage>['regenerate'] = (...args) => {
      dropQueue();
      isPausedTurnSettling = false;
      return trackTurn(() => _chatInstance.regenerate(...args));
    };

    const resumeStream: Chat<TUiMessage>['resumeStream'] = (...args) =>
      trackTurn(() => _chatInstance.resumeStream(...args));

    const clearMessages = () => {
      const previousDeferredClearOperations = deferredClearOperations;
      const collectedOperations: DeferredClearOperation[] = [];
      deferredClearOperations = collectedOperations;
      let operationIndex = 0;
      try {
        // The drain that the `ready` status of `stop` schedules runs later and
        // finds the queue empty.
        dropQueue();
        cancelPendingContinuations();
        // The next send goes straight to the chat, which runs it once the
        // stopped reply has settled.
        forgetPendingTurns();
        // Update the non-reactive state and commit the cleared transcript and
        // rotated conversation id before stopping: stopping after the reset makes
        // the synchronous `ready` notification see only the cleared transcript and
        // rotated conversation id, and does not encode the discarded transcript.
        feedbackState = {};
        records.clear();
        _chatInstance.resetConversationId();
        setMessages([]);
        // Still stop when idle: a provided chat can hold a pending continuation
        // decision without reading as running, which would start a request on
        // the cleared conversation.
        _chatInstance.stop();
        _chatInstance.clearError();
        // Keep the deferral barrier installed through the replay: operations
        // requested by renders triggered during replay join the list behind the
        // ones already recorded.
        while (operationIndex < collectedOperations.length) {
          const operation = collectedOperations[operationIndex];
          operationIndex++;
          if (operation.kind === 'send') {
            operation.run();
          } else {
            adoptConversationNow({
              id: operation.id,
              messages: operation.messages,
              source: operation.source,
            });
          }
        }
      } catch (error) {
        try {
          _chatInstance.stop();
        } catch {
          // Keep the original Clear failure when stopping also throws.
        }
        try {
          dropQueue();
        } catch {
          // A cleanup render must not hide the original Clear failure.
        }
        // Stop and the queue drop can render synchronously and record more
        // sends. Reject only sends that never dispatched, including those
        // cleanup drops; a dispatched send keeps its own outcome.
        for (let index = 0; index < collectedOperations.length; index++) {
          const operation = collectedOperations[index];
          if (operation.kind === 'send' && !operation.dispatched) {
            operation.reject(error);
          }
        }
        throw error;
      } finally {
        deferredClearOperations = previousDeferredClearOperations;
      }
    };

    const adoptConversationNow: ChatRenderState<TUiMessage>['adoptConversation'] =
      ({ id, messages, source }) => {
        // The drain only runs once no reply is running, so the queued call
        // below takes the immediate path. `isReplyRunning` rather than the
        // status alone: a turn still deciding whether to continue reads as
        // `ready`, and the handoff has to wait for it too.
        if (isReplyRunning()) {
          pushQueued({
            id: `queued-${nextQueuedId++}`,
            isMessage: false,
            run: () => {
              // Adoption clears everything waiting behind it. Keep the entries
              // queued after this handoff — a message sent meanwhile, or
              // another handoff — even if it throws, so a failure pauses the
              // queue without losing its contents.
              const waiting = queue.splice(0);
              try {
                adoptConversationNow({ id, messages, source });
              } finally {
                queue.unshift(...waiting);
              }
              scheduleDrain();
              return Promise.resolve();
            },
          });
          return;
        }

        dropQueue();
        const tagged = messages.map(
          (message) =>
            ({
              ...message,
              metadata: {
                ...(message.metadata as Record<string, unknown> | undefined),
                source,
              },
            }) as TUiMessage
        );
        if (_chatInstance.messages.length === 0) {
          _chatInstance.setConversationId(id);
          setMessages(tagged);
        } else {
          // The handing-off widget may still be mounted and hand off again
          // (e.g. a second follow-up suggestion): only new turns are appended.
          const existingIds = new Set(
            _chatInstance.messages.map((message) => message.id)
          );
          setMessages([
            ..._chatInstance.messages,
            ...tagged.filter((message) => !existingIds.has(message.id)),
          ]);
        }
        _chatInstance.clearError();
      };

    const adoptConversation: ChatRenderState<TUiMessage>['adoptConversation'] =
      (params) => {
        if (deferredClearOperations) {
          deferredClearOperations.push({
            kind: 'adopt',
            id: params.id,
            messages: params.messages,
            source: params.source,
          });
          return;
        }
        adoptConversationNow(params);
      };

    const validateEntryPoints = (instantSearchInstance: InstantSearch) => {
      if (disableTriggerValidation || hasValidatedEntryPoints) {
        return;
      }

      // warning only relevant once mounted
      if (!instantSearchInstance.mainIndex) {
        return;
      }

      let hasEntryPoint = false;
      walkIndex(instantSearchInstance.mainIndex, (indexWidget) => {
        const widgets = indexWidget.getWidgets() as Array<{
          opensChat?: boolean;
        }>;
        if (widgets.some((w) => w.opensChat === true)) {
          hasEntryPoint = true;
        }
      });

      warning(
        hasEntryPoint,
        'The `chat` widget has no way to be opened. Add a `chatTrigger` widget, enable `aiMode` on a `searchBox`/`autocomplete`, or use the inline layout. Set `disableTriggerValidation: true` to silence this warning.'
      );

      hasValidatedEntryPoints = true;
    };

    // Deferred because entry points can be registered after the chat itself:
    // React adds widgets in mount order, so a trigger further down the tree
    // only lands after this widget's `init` has run.
    const deferredValidateEntryPoints = defer(validateEntryPoints);

    const makeChatInstance = (instantSearchInstance: InstantSearch) => {
      // A caller supplied `chat` already owns its transport, so it bypasses the
      // connector's transport construction and validation below.
      if ('chat' in options) {
        return options.chat!;
      }

      let transport;
      let isBuiltChatDisposed = false;
      const continuationAbortSignals = new WeakSet<AbortSignal>();
      const isContinuationRequest = (request: {
        trigger?: string;
        messageId?: string;
        '~continuation'?: unknown;
      }) =>
        request.trigger === 'submit-message' &&
        request['~continuation'] === true;
      const defaultFetch: FetchFunction = (input, init) => fetch(input, init);
      const guardBuiltChatFetch =
        (fetchFn: FetchFunction): FetchFunction =>
        (input, init) => {
          const signal = init?.signal;
          if (
            isBuiltChatDisposed &&
            signal &&
            continuationAbortSignals.has(signal)
          ) {
            const error = new Error('The operation was aborted.');
            error.name = 'AbortError';
            return Promise.reject(error);
          }
          return fetchFn(input, init);
        };
      const { client } = instantSearchInstance;
      const [appId, apiKey] = getAppIdAndApiKey(client);

      // Shapes the local transcript into what the backend accepts: drops the
      // custom data parts (like data-suggestions) it does not take, and puts a
      // prompt-shortcut sentinel back on the user message that displays its
      // resolved text (see `applyPromptShortcutEcho`). The wire always carries
      // the sentinel, so a regenerate or a follow-up turn still resolves the
      // configured prompt exactly like the first send did.
      const prepareOutgoingMessages = (messages: UIMessage[]): UIMessage[] =>
        messages.map((message) => {
          const { promptShortcut, ...metadata } =
            (message.metadata as
              | { promptShortcut?: { sentinel?: unknown } }
              | undefined) ?? {};
          const sentinel =
            typeof promptShortcut?.sentinel === 'string'
              ? promptShortcut.sentinel
              : undefined;

          return {
            ...message,
            ...(sentinel
              ? {
                  metadata: Object.keys(metadata).length ? metadata : undefined,
                }
              : {}),
            parts: message.parts
              ?.filter(
                (part) => !('type' in part && part.type.startsWith('data-'))
              )
              .map((part) =>
                sentinel && part.type === 'text'
                  ? { ...part, text: sentinel }
                  : part
              ),
          };
        });

      if ('transport' in options && options.transport) {
        const originalPrepare = options.transport.prepareSendMessagesRequest;
        transport = new DefaultChatTransport({
          ...options.transport,
          fetch: guardBuiltChatFetch(options.transport.fetch ?? defaultFetch),
          prepareSendMessagesRequest: (params) => {
            // Call the original prepareSendMessagesRequest if it exists,
            // otherwise construct a minimal default body containing only the
            // request payload — without leaking transport metadata such as
            // resolved headers, api URL, credentials, or `requestMetadata`.
            const preparedOrPromise = originalPrepare
              ? originalPrepare(params)
              : {
                  body: {
                    id: params.id,
                    messageId: params.messageId,
                    trigger: params.trigger,
                    messages: params.messages,
                    ...params.body,
                  },
                };
            // Then shape the messages for the wire
            const applyFilter = (prepared: { body: object }) => ({
              ...prepared,
              body: {
                ...prepared.body,
                messages: prepareOutgoingMessages(
                  (prepared.body as { messages: UIMessage[] }).messages
                ),
              },
            });

            // Handle both sync and async cases
            if (preparedOrPromise && 'then' in preparedOrPromise) {
              return preparedOrPromise.then(applyFilter);
            }
            return applyFilter(preparedOrPromise);
          },
        });
      }
      // A custom `transport` wins: `agentId` alongside it only serves feedback
      // (and, for the result card, the Rule context).
      if (!transport && 'agentId' in options && options.agentId) {
        if (!appId || !apiKey) {
          throw new Error(
            withUsage(
              'Could not extract Algolia credentials from the search client.'
            )
          );
        }

        const createApi = (bypassCache = false) => {
          const api = new URL(
            `https://${appId}.algolia.net/agent-studio/1/agents/${agentId}/completions`
          );
          const queryParameters: Record<string, string | number | boolean> = {
            ...options.requestOptions?.queryParameters,
            compatibilityMode: 'ai-sdk-5',
            ...(bypassCache ? { cache: false } : {}),
          };

          api.search = new URLSearchParams(
            queryParameters as Record<string, string>
          ).toString();
          return api.toString();
        };
        const baseApi = createApi();
        const { agentIndexName } = options;
        transport = new DefaultChatTransport({
          api: baseApi,
          headers: {
            // `Headers` is absent on runtimes without fetch globals, and a
            // server render reaches this while building the transport.
            ...(typeof Headers !== 'undefined' &&
            options.requestOptions?.headers instanceof Headers
              ? Object.fromEntries(options.requestOptions.headers.entries())
              : options.requestOptions?.headers),
            // Preserve the required Algolia identity headers and chat agent
            // marker, even when requestOptions.headers contains the same keys.
            'x-algolia-application-id': appId,
            'x-algolia-api-key': apiKey,
            'x-algolia-agent': `${getAlgoliaAgent(client)}; chat`,
          },
          prepareSendMessagesRequest: ({
            id,
            messages,
            trigger,
            messageId,
          }) => {
            // Read per send: the Insights middleware can switch the token
            // mid-conversation (e.g. once the shopper signs in).
            const userToken = instantSearchInstance.helper?.state.userToken;
            return {
              // Bypass cache when regenerating to ensure fresh responses
              api: trigger === 'regenerate-message' ? createApi(true) : baseApi,
              body: {
                id,
                messageId,
                messages: prepareOutgoingMessages(messages),
                ...(agentIndexName && userToken
                  ? {
                      algolia: {
                        searchParameters: { [agentIndexName]: { userToken } },
                      },
                    }
                  : {}),
              },
            };
          },
          // Agent Studio rejects search parameters for an index the agent
          // doesn't search with a 422 that doesn't say which option to fix.
          fetch: guardBuiltChatFetch(
            agentIndexName
              ? (input, init) =>
                  fetch(input, init).then((response) =>
                    response.status === 422
                      ? response
                          .clone()
                          .text()
                          .then((text) => {
                            if (text.indexOf('Indices not allowed') === -1) {
                              return response;
                            }
                            throw new Error(
                              `${tryParseErrorMessage(text) ?? text} Set \`agentIndexName\` to one of the agent's indices.`
                            );
                          })
                      : response
                  )
              : defaultFetch
          ),
        });
      }
      if (!transport) {
        throw new Error(
          withUsage('You need to provide either an `agentId` or a `transport`.')
        );
      }

      // Disposal invalidates continuations of the chat built here: once the
      // widget is disposed, an in-flight continuation sends nothing to the
      // transport. Explicit sends pass through unchanged. A provided chat keeps
      // its own transport and behavior.
      disposeBuiltChatTransport = () => {
        isBuiltChatDisposed = true;
      };
      const closedEmptyStream = () =>
        Promise.resolve(
          new ReadableStream<UIMessageChunk>({
            start(controller) {
              controller.close();
            },
          })
        );
      const originalSendMessages = transport.sendMessages.bind(transport);
      transport.sendMessages = (
        ...args: Parameters<DefaultChatTransport<UIMessage>['sendMessages']>
      ) => {
        const request = args[0];
        if (isContinuationRequest(request)) {
          if (request.abortSignal) {
            continuationAbortSignals.add(request.abortSignal);
          }
          if (isBuiltChatDisposed) {
            return closedEmptyStream();
          }
        }
        return originalSendMessages(...args);
      };

      // A prompt-shortcut turn (`__SHORTCUT_<id>__`, or the `compare` widget's
      // `__ALGOLIA_COMPARISON_<id>__`) sends a sentinel as the user message,
      // which Agent Studio resolves into the natural-language text it
      // persists on that row. The local transcript still holds the sentinel,
      // so the server echoes the persisted text as a transient
      // `data-prompt-shortcut` part right after `start`. Swapping it into the
      // message that sent it keeps the live bubble, the session-restored
      // transcript and a history reload in agreement, without the client
      // knowing how shortcuts are configured or rendered. The sentinel moves
      // to the message metadata so `prepareOutgoingMessages` can put it back
      // on the wire: the backend resolves the shortcut from the token, not
      // from its display text.
      const applyPromptShortcutEcho = (dataPart: {
        type: string;
        data?: unknown;
      }) => {
        if (dataPart.type !== 'data-prompt-shortcut') return;
        const data = dataPart.data as
          | { sentinel?: unknown; displayText?: unknown }
          | undefined;
        const sentinel = data?.sentinel;
        const displayText = data?.displayText;
        if (typeof sentinel !== 'string' || typeof displayText !== 'string') {
          return;
        }

        setMessages((messages) => {
          // Only the message being answered sent this sentinel: earlier turns
          // were rewritten by their own echo, and the same shortcut resolves
          // to a different text per selection.
          for (let index = messages.length - 1; index >= 0; index--) {
            const message = messages[index];
            if (message.role !== 'user' || message.parts?.length !== 1) {
              continue;
            }
            const part = message.parts[0];
            if (part.type !== 'text' || part.text.trim() !== sentinel) {
              continue;
            }

            const updated = [...messages];
            updated[index] = {
              ...message,
              parts: [{ ...part, text: displayText }],
              metadata: {
                ...(message.metadata as Record<string, unknown> | undefined),
                promptShortcut: { sentinel },
              },
            } as TUiMessage;
            return updated;
          }
          return messages;
        });
      };

      // Agent Studio declines a `__SHORTCUT_<id>__` it cannot run with this
      // 422 `message`, before it saves the turn. The hidden message then has
      // no display text coming, so it goes, leaving the error.
      const removeDeclinedPromptShortcut = (error: Error) => {
        if (
          !PROMPT_SHORTCUT_DECLINE_CODES.includes(error.message) ||
          _chatInstance !== chat
        ) {
          return;
        }
        const messages = _chatInstance.messages;
        const last = messages[messages.length - 1];
        const sentinel = (
          last?.metadata as { promptShortcut?: { sentinel?: unknown } }
        )?.promptShortcut?.sentinel;
        const isHidden =
          last?.role === 'user' &&
          typeof sentinel === 'string' &&
          last.parts.every(
            (part) => part.type === 'text' && part.text.trim() === sentinel
          );
        if (!isHidden) return;
        setMessages(messages.slice(0, -1));
        // Messages persist only in the `ready` status, and this runs in `error`.
        chat._state['~persistMessages']();
      };

      // Agent Studio runs its tools server-side without flagging the calls
      // `providerExecuted`, so the server may still answer a call no tool
      // handles later in the stream. Only a call still unanswered once its
      // response completes is the client's to answer.
      const unhandledToolCalls = new Map<string, () => Promise<void>>();

      let canRepairRestoredPendingToolParts = !resume;
      const chat = new Chat({
        ...options,
        onData: (dataPart) => {
          applyPromptShortcutEcho(dataPart);
          options.onData?.(dataPart);
        },
        onError: (error) => {
          removeDeclinedPromptShortcut(error);
          options.onError?.(error);
        },
        onFinish: (event) => {
          if (!event.isAbort && !event.isDisconnect && !event.isError) {
            // One at a time: a submission holds the message it commits to,
            // and each commit replaces that message.
            void event.message.parts.reduce<Promise<void>>((previous, part) => {
              const answer =
                'toolCallId' in part &&
                (part.state === 'input-streaming' ||
                  part.state === 'input-available')
                  ? unhandledToolCalls.get(part.toolCallId)
                  : undefined;
              return answer ? previous.then(answer) : previous;
            }, Promise.resolve());
          }
          unhandledToolCalls.clear();
          options.onFinish?.(event);
        },
        persistence: normalizedPersistence.messages,
        // Deciding whether a tool result continues the turn may take a
        // while, during which the chat reads as idle. A replaced chat's
        // decision does not belong to the current queue.
        sendAutomaticallyWhen: (predicateOptions) => {
          if (isBuiltChatDisposed) {
            return false;
          }
          if (_chatInstance !== chat) {
            return sendAutomaticallyWhen(predicateOptions);
          }
          let isCancelled = false;
          let cancel!: () => void;
          const cancelled = new Promise<false>((resolve) => {
            cancel = () => {
              isCancelled = true;
              resolve(false);
            };
          });
          const clearCancel = () => {
            pendingContinuationCancels.delete(cancel);
          };
          // Registered before the predicate runs, so a send it selects can
          // cancel a decision it has not returned yet.
          pendingContinuationCancels.add(cancel);
          let shouldSend: ReturnType<typeof sendAutomaticallyWhen>;
          try {
            shouldSend = sendAutomaticallyWhen(predicateOptions);
          } catch (error) {
            clearCancel();
            throw error;
          }
          if (typeof shouldSend === 'boolean') {
            clearCancel();
            return isCancelled ? false : shouldSend;
          }
          if (isCancelled) {
            clearCancel();
            void Promise.resolve(shouldSend).catch(() => undefined);
            return false;
          }
          if (_chatInstance !== chat) {
            clearCancel();
            return shouldSend;
          }
          return trackTurn(() => {
            const decision = Promise.resolve(shouldSend);
            return Promise.race([decision, cancelled]).then(
              (shouldContinue) => {
                clearCancel();
                return isCancelled ? false : shouldContinue;
              },
              (error) => {
                clearCancel();
                if (isCancelled) return false;
                throw error;
              }
            );
          }, false);
        },
        transport,
        shouldRepairToolInput(toolName) {
          const tool = findTool(toolName, tools);
          if (!tool) return true;
          return Boolean(tool.streamInput);
        },
        shouldRepairRestoredPendingToolPart({ toolName }) {
          const tool = findTool(toolName, tools);
          return Boolean(
            canRepairRestoredPendingToolParts &&
            tool?.onToolCall &&
            tool.timeout !== false
          );
        },
        resolveCancelledToolOutput({ toolName, toolCallId, input }) {
          const cancelOutput = findTool(toolName, tools)?.cancelOutput;
          if (!cancelOutput) return undefined;

          try {
            const output = cancelOutput({ toolCallId, input });
            // `undefined` means the tool declined to provide an output.
            return output === undefined ? undefined : { output };
          } catch {
            warning(
              false,
              `The \`cancelOutput\` of the "${toolName}" tool threw an error. The tool call is reported as failed instead.`
            );
            return undefined;
          }
        },
        onToolCall: (({ toolCall, signal }, submitToolResult) => {
          const tool = findTool(toolCall.toolName, tools);

          if (!tool) {
            unhandledToolCalls.set(toolCall.toolCallId, () => {
              warning(
                false,
                `No tool implementation found for "${toolCall.toolName}" and the server returned no result for it. Please provide a tool implementation in the \`tools\` prop.`
              );
              return submitToolResult({
                output: `No tool implemented for "${toolCall.toolName}".`,
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
              }).catch(() => undefined);
            });
            return Promise.resolve();
          }

          if (tool.onToolCall) {
            const toolAbortController = new AbortController();
            let timeoutId: ReturnType<typeof setTimeout> | undefined;
            let settled = false;
            let resolveExecution!: () => void;
            let rejectExecution!: (error: unknown) => void;
            const execution = new Promise<void>((resolve, reject) => {
              resolveExecution = resolve;
              rejectExecution = reject;
            });
            const cleanup = () => {
              if (timeoutId !== undefined) {
                clearTimeout(timeoutId);
              }
              signal.removeEventListener('abort', abortToolCall);
            };
            const addToolResult: AddToolResultForToolCall = (options) => {
              if (settled) return Promise.resolve();

              settled = true;
              cleanup();
              const submission = submitToolResult({
                ...options,
                tool: toolCall.toolName,
                toolCallId: toolCall.toolCallId,
              });
              submission.then(resolveExecution, rejectExecution);
              return submission;
            };
            const addToolError = (error: unknown) => {
              const errorText =
                error instanceof Error ? error.message : String(error ?? '');

              return addToolResult({
                state: 'output-error',
                errorText: errorText || 'Tool call failed.',
              });
            };
            function abortToolCall() {
              const submission = addToolResult({
                state: 'output-error',
                errorText: TOOL_ABORTED_ERROR_TEXT,
              });
              toolAbortController.abort();
              void submission.catch(() => undefined);
            }

            if (signal.aborted) {
              abortToolCall();
              return execution;
            }

            signal.addEventListener('abort', abortToolCall, { once: true });
            if (tool.timeout !== false) {
              timeoutId = setTimeout(() => {
                const submission = addToolResult({
                  state: 'output-error',
                  errorText: TOOL_TIMEOUT_ERROR_TEXT,
                });
                toolAbortController.abort();
                void submission.catch(() => undefined);
              }, tool.timeout ?? DEFAULT_TOOL_TIMEOUT);
            }

            let toolExecution: void | PromiseLike<void>;
            try {
              toolExecution = tool.onToolCall({
                ...toolCall,
                addToolResult,
                signal: toolAbortController.signal,
              });
            } catch (error) {
              return addToolError(error);
            }

            const returnedExecution =
              Promise.resolve(toolExecution).catch(addToolError);
            if (tool.timeout === false) {
              return Promise.race([returnedExecution.then(cleanup), execution]);
            }

            void returnedExecution.catch(() => undefined);
            return execution;
          }

          return Promise.resolve();
        }) satisfies ChatOnToolCallCallback<TUiMessage>,
      } as ChatInitAi<TUiMessage> & { agentId?: string });

      if (resume) {
        const resumeStream = chat.resumeStream;
        chat.resumeStream = (requestOptions) =>
          resumeStream(requestOptions).finally(() => {
            canRepairRestoredPendingToolParts = true;
            chat['~repairRestoredPendingToolParts']();
          });
      }

      return chat;
    };

    return {
      $$type: 'ais.chat',
      dependsOn: requiresSearch ? ('search' as const) : ('none' as const),

      init(initOptions) {
        const { instantSearchInstance } = initOptions;

        deferredValidateEntryPoints(instantSearchInstance);

        open = normalizedPersistence.open ? readPersistedOpen(type) : false;
        records.clear();
        const previousChatInstance = _chatInstance;
        _chatInstance = makeChatInstance(instantSearchInstance);
        if (_chatInstance !== previousChatInstance) {
          cancelPendingContinuations();
          forgetPendingTurns();
        }

        const render = () => {
          renderFn(
            {
              ...this.getWidgetRenderState(initOptions),
              instantSearchInstance: initOptions.instantSearchInstance,
            },
            false
          );
        };
        renderQueue = render;

        const updateOpen = (nextOpen: boolean, requestFocus: boolean) => {
          open = nextOpen;
          inputFocusRequested =
            nextOpen && (inputFocusRequested || requestFocus);
          if (normalizedPersistence.open) {
            writePersistedOpen(type, open);
          }
          render();
          // `open` is read by sibling widgets (e.g. `chatTrigger`) via the
          // shared `renderState`. Schedule a full re-render so they pick up
          // the new value instead of staying frozen on their initial state.
          // No search runs here, so it must not settle the main search.
          initOptions.instantSearchInstance.scheduleRender(false);
        };

        setOpen = (nextOpen) => {
          updateOpen(nextOpen, nextOpen && !open);
        };

        focusInput = () => {
          updateOpen(true, true);
        };

        setInput = (i) => {
          input = i;
          render();
        };

        setFeedbackState = (messageId, state) => {
          feedbackState = { ...feedbackState, [messageId]: state };
          render();
        };

        const feedback = 'feedback' in options ? options.feedback : undefined;
        if (agentId && feedback) {
          const [appId, apiKey] = getAppIdAndApiKey(
            initOptions.instantSearchInstance.client
          );

          if (!appId || !apiKey) {
            throw new Error(
              withUsage(
                'Could not extract Algolia credentials from the search client.'
              )
            );
          }

          feedbackAbortController = new AbortController();
          _sendChatMessageFeedback = (messageId: string, vote: 0 | 1) => {
            if (feedbackState[messageId] !== undefined) {
              return;
            }
            setFeedbackState(messageId, 'sending');
            sendChatMessageFeedback({
              agentId,
              vote,
              messageId,
              appId,
              apiKey,
            }).finally(() => {
              setFeedbackState(messageId, vote);
            });
          };
        }

        const hasExistingMessages = _chatInstance.messages.length > 0;

        // Unsubscribe previous callbacks before setting initialMessages, then
        // register the current callbacks after to avoid re-renders during init.
        // A server render owns no conversation, so it leaves the instance empty.
        safelyRunOnBrowser(() => {
          unsubscribeChatCallbacks();
          if (initialMessages?.length && !resume && !hasExistingMessages) {
            _chatInstance.messages = initialMessages;
          }
        });

        // Sibling entry points read `status` through the shared `renderState` to
        // disable themselves, so a transition has to escape this widget's own
        // render. Message deltas deliberately don't: they stay local to keep
        // streaming cheap. The `status` setter notifies on every write, hence
        // the comparison. A chat turn is not a search, so the render it
        // schedules must not settle the main search.
        let lastStatus = _chatInstance.status;
        const renderOnStatusChange = () => {
          const statusChanged = _chatInstance.status !== lastStatus;
          // Leaving `error` is the caller moving on, not the outcome of a turn.
          if (statusChanged && lastStatus !== 'error') {
            statusChanges++;
          }
          lastStatus = _chatInstance.status;
          if (statusChanged && _chatInstance.status === 'error') {
            pauseQueue();
            isPausedTurnSettling = true;
            pausedToolCallIds = unansweredToolCallIds();
          }
          scheduleDrain();
          render();
          if (statusChanged) {
            initOptions.instantSearchInstance.scheduleRender(false);
          }
        };

        safelyRunOnBrowser(() => {
          chatSubscriptionUnsubscribers = [
            _chatInstance['~registerErrorCallback'](render),
            // Before `render`, so a delta's records are collected by the time
            // the tools of that delta render.
            _chatInstance['~registerMessagesCallback'](collectRecords),
            _chatInstance['~registerMessagesCallback'](render),
            // A tool result that does not continue the turn ends it without
            // a status change.
            _chatInstance['~registerMessagesCallback'](scheduleDrain),
            _chatInstance['~registerStatusCallback'](renderOnStatusChange),
          ];
        });

        // Resuming and sending reach the network, which a server render must
        // not: the HTML pass repeats what `getServerState` already rendered, so
        // each send happens at least twice, and each failure resolves into chat
        // state well after the render that started it has finished.
        safelyRunOnBrowser(() => {
          if (resume) {
            resumeStream();
          }

          if (initialUserMessage && !resume && !hasExistingMessages) {
            trackTurn(() =>
              _chatInstance.sendMessage({ text: initialUserMessage })
            );
          }
        });

        renderFn(
          {
            ...this.getWidgetRenderState(initOptions),
            instantSearchInstance,
          },
          true
        );

        // A restored open panel is new to the sibling entry points, but it is
        // not a search result.
        if (open) {
          instantSearchInstance.scheduleRender(false);
        }
      },

      render(renderOptions) {
        validateEntryPoints(renderOptions.instantSearchInstance);

        renderFn(
          {
            ...this.getWidgetRenderState(renderOptions),
            instantSearchInstance: renderOptions.instantSearchInstance,
          },
          false
        );
      },

      getRenderState(
        renderState: IndexRenderState,
        renderOptions: InitOptions | RenderOptions
        // Type is explicitly redefined, to avoid having the TWidgetParams type in the definition
      ): IndexRenderState & ChatWidgetDescription['indexRenderState'] {
        return {
          ...renderState,
          // Type is casted to 'chat' here, because in the IndexRenderState the key is always 'chat'
          [type as 'chat']: this.getWidgetRenderState(renderOptions),
        };
      },

      getWidgetRenderState(
        renderOptions: InitOptions | RenderOptions
      ): WidgetRenderState<
        ChatRenderState<TUiMessage>,
        TWidgetParams & ChatConnectorParams<TUiMessage>
      > {
        const { instantSearchInstance, parent, helper } = renderOptions;
        if (!_chatInstance) {
          this.init!({ ...renderOptions, uiState: {}, results: undefined });
        }

        if (!sendEvent) {
          sendEvent = createSendEventForHits({
            instantSearchInstance: renderOptions.instantSearchInstance,
            helper: renderOptions.helper,
            widgetType: this.$$type,
          });
        }

        function applyFilters(params: ApplyFiltersParams) {
          return applyAgentFilters(params, helper);
        }

        // A restored or server-rendered conversation never emitted the messages
        // callback above; collecting is idempotent, so covering it here is free.
        collectRecords();

        const insightsEventContext: ChatInsightsEventContext = {
          agentId,
          instantSearchStatus: instantSearchInstance.status,
        };
        const toolsWithAddToolResult: ClientSideTools = {};
        Object.entries(tools).forEach(([key, tool]) => {
          const toolWithAddToolResult = {
            ...tool,
            addToolResult: _chatInstance.addToolResult,
            '~addToolResultForMessage':
              _chatInstance['~addToolResultForMessage'],
            applyFilters,
            sendEvent,
            insightsEventContext,
            records,
          } satisfies ClientSideTool & {
            '~addToolResultForMessage': (typeof _chatInstance)['~addToolResultForMessage'];
          };
          toolsWithAddToolResult[key] = toolWithAddToolResult;
        });

        const renderState = {
          indexUiState: instantSearchInstance.getUiState()[parent.getIndexId()],
          input,
          open,
          sendEvent,
          setIndexUiState: parent.setIndexUiState.bind(parent),
          setInput,
          setOpen,
          focusInput,
          '~consumeInputFocus'() {
            const shouldFocus = inputFocusRequested;
            inputFocusRequested = false;
            return shouldFocus;
          },
          '~isOpenStatePersistenceEnabled': normalizedPersistence.open,
          setMessages: replaceMessages,
          suggestions: getSuggestionsFromMessages(_chatInstance.messages),
          clearMessages,
          adoptConversation,
          tools: toolsWithAddToolResult,
          records,
          sendChatMessageFeedback: _sendChatMessageFeedback,
          feedbackState,
          queuedMessages: queue
            .filter((queued) => queued.isMessage && !queued.hidden)
            .map(({ id, text }) => ({ id, text })),
          removeQueuedMessage,
          sendQueuedMessageNow,
          widgetParams,

          // Chat instance render state
          addToolResult: _chatInstance.addToolResult,
          clearError: _chatInstance.clearError,
          error: _chatInstance.error,
          id: _chatInstance.id,
          messages: _chatInstance.messages,
          regenerate,
          resumeStream,
          sendMessage,
          status: _chatInstance.status,
          stop,
        };

        return renderState;
      },

      dispose() {
        deferredValidateEntryPoints.cancel();
        feedbackAbortController?.abort();
        cancelPendingContinuations();
        unsubscribeChatCallbacks();
        disposeBuiltChatTransport?.();
        renderQueue = noop;
        dropQueue();
        unmountFn();
      },

      shouldRender() {
        return true;
      },

      get chatInstance() {
        return _chatInstance;
      },
    };
  };
} satisfies ChatConnector);
