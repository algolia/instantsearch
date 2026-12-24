import { AbstractChat } from '../ai-lite';
import { safelyRunOnBrowser } from '../utils/safelyRunOnBrowser';

import type {
  UIMessage,
  ChatState as BaseChatState,
  ChatStatus,
  ChatInit as BaseChatInit,
} from '../ai-lite';

export type { UIMessage };
export { AbstractChat };

export type ChatInit<TUiMessage extends UIMessage> =
  BaseChatInit<TUiMessage> & {
    agentId?: string;
    /**
     * Whether to persist and restore messages from sessionStorage.
     *
     * @default true
     */
    persistence?: boolean;
  };

export const CACHE_KEY = 'instantsearch-chat-initial-messages';
export const CONVERSATION_ID_CACHE_KEY = 'instantsearch-chat-conversation-id';

// Message history is a browser concern, and a server render constructs a Chat
// too. Reading storage there throws during rendering; the write below only
// throws into its own `catch`, so gating it just stops a pointless attempt.
function readFromSessionStorage(key: string): string | null {
  return safelyRunOnBrowser<string | null>(
    () => {
      try {
        // `sessionStorage` is not available in every environment with a
        // `window` (e.g. React Native), and some browsers throw on access
        // when storage is disabled.
        return sessionStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },
    { fallback: () => null }
  );
}

function writeToSessionStorage(key: string, value: string): void {
  safelyRunOnBrowser(() => {
    try {
      sessionStorage.setItem(key, value);
    } catch (e) {
      // Do nothing if sessionStorage is not available or full
    }
  });
}

function getDefaultInitialMessages<TUIMessage extends UIMessage>(
  id?: string
): TUIMessage[] {
  try {
    const initialMessages = readFromSessionStorage(
      CACHE_KEY + (id ? `-${id}` : '')
    );
    return initialMessages ? JSON.parse(initialMessages) : [];
  } catch (e) {
    return [];
  }
}

export interface ChatState<TUiMessage extends UIMessage> {
  _messages: TUiMessage[];
  _status: ChatStatus;
  _error: Error | undefined;

  _messagesCallbacks: Set<() => void>;
  _statusCallbacks: Set<() => void>;
  _errorCallbacks: Set<() => void>;
  restoredConversationId: string | undefined;

  pushMessage: (message: TUiMessage) => void;
  popMessage: () => void;
  replaceMessage: (
    index: number,
    message: TUiMessage,
    skipSnapshot?: boolean
  ) => void;
  snapshot: <T>(thing: T) => T;
  '~persistMessages': () => void;
  '~persistConversationId': (conversationId: string) => void;
  '~registerMessagesCallback': (onChange: () => void) => () => void;
  '~registerStatusCallback': (onChange: () => void) => () => void;
  '~registerErrorCallback': (onChange: () => void) => () => void;
  _callMessagesCallbacks: () => void;
  _callStatusCallbacks: () => void;
  _callErrorCallbacks: () => void;
}

export class ChatState<
  TUiMessage extends UIMessage,
> implements BaseChatState<TUiMessage> {
  constructor(
    id: string | undefined = undefined,
    initialMessages: TUiMessage[] | undefined = undefined,
    persistence = true
  ) {
    let persistenceKey: string | undefined;
    let conversationIdKey: string | undefined;
    this._messages =
      initialMessages !== undefined
        ? initialMessages
        : persistence
          ? getDefaultInitialMessages<TUiMessage>(id)
          : [];
    this._status = 'ready';
    this._error = undefined;
    this._messagesCallbacks = new Set();
    this._statusCallbacks = new Set();
    this._errorCallbacks = new Set();
    this.restoredConversationId = undefined;

    this.pushMessage = (message) => {
      this._messages = this._messages.concat(message);
      this._callMessagesCallbacks();
    };
    this.popMessage = () => {
      this._messages = this._messages.slice(0, -1);
      this._callMessagesCallbacks();
    };
    this.replaceMessage = (index, message, skipSnapshot = false) => {
      this._messages = [
        ...this._messages.slice(0, index),
        // Clone external messages so React Compiler (currently in RC) sees deeply
        // nested parts/metadata changes. AbstractChat already builds fresh
        // immutable message/parts objects for every update and opts out.
        skipSnapshot ? message : this.snapshot(message),
        ...this._messages.slice(index + 1),
      ];
      this._callMessagesCallbacks();
    };
    this.snapshot = <T>(thing: T): T => {
      return JSON.parse(JSON.stringify(thing)) as T;
    };
    this['~persistMessages'] = (): void => {
      if (!persistenceKey) return;

      writeToSessionStorage(persistenceKey, JSON.stringify(this.messages));
    };
    this['~persistConversationId'] = (conversationId): void => {
      if (!conversationIdKey) return;

      writeToSessionStorage(conversationIdKey, conversationId);
    };
    this['~registerMessagesCallback'] = (onChange) => {
      this._messagesCallbacks.add(onChange);
      return () => {
        this._messagesCallbacks.delete(onChange);
      };
    };
    this['~registerStatusCallback'] = (onChange) => {
      this._statusCallbacks.add(onChange);
      return () => {
        this._statusCallbacks.delete(onChange);
      };
    };
    this['~registerErrorCallback'] = (onChange) => {
      this._errorCallbacks.add(onChange);
      return () => {
        this._errorCallbacks.delete(onChange);
      };
    };
    this._callMessagesCallbacks = () => {
      this._messagesCallbacks.forEach((callback) => callback());
    };
    this._callStatusCallbacks = () => {
      this._statusCallbacks.forEach((callback) => callback());
    };
    this._callErrorCallbacks = () => {
      this._errorCallbacks.forEach((callback) => callback());
    };

    if (!persistence) {
      return;
    }

    const suffix = id ? `-${id}` : '';
    persistenceKey = CACHE_KEY + suffix;
    conversationIdKey = CONVERSATION_ID_CACHE_KEY + suffix;
    if (initialMessages === undefined) {
      this.restoredConversationId =
        readFromSessionStorage(conversationIdKey) || undefined;
    }
    const saveMessagesInSessionStorage = () => {
      if (this.status === 'ready') {
        this['~persistMessages']();
      }
    };
    this['~registerMessagesCallback'](saveMessagesInSessionStorage);
    this['~registerStatusCallback'](saveMessagesInSessionStorage);
  }

  get status(): ChatStatus {
    return this._status;
  }

  set status(newStatus: ChatStatus) {
    this._status = newStatus;
    this._callStatusCallbacks();
  }

  get error(): Error | undefined {
    return this._error;
  }

  set error(newError: Error | undefined) {
    this._error = newError;
    this._callErrorCallbacks();
  }

  get messages(): TUiMessage[] {
    return this._messages;
  }

  set messages(newMessages: TUiMessage[]) {
    this._messages = [...newMessages];
    this._callMessagesCallbacks();
  }
}

export interface Chat<TUiMessage extends UIMessage> {
  _state: ChatState<TUiMessage>;
  '~repairRestoredPendingToolParts': () => void;
  '~registerMessagesCallback': (onChange: () => void) => () => void;
  '~registerStatusCallback': (onChange: () => void) => () => void;
  '~registerErrorCallback': (onChange: () => void) => () => void;
}

export class Chat<
  TUiMessage extends UIMessage,
> extends AbstractChat<TUiMessage> {
  constructor({
    messages,
    agentId,
    persistence = true,
    ...init
  }: ChatInit<TUiMessage>) {
    const state = new ChatState(agentId, messages, persistence);
    super({ ...init, id: init.id ?? state.restoredConversationId, state });
    let hasRestoredMessages = false;
    this._state = state;
    this['~repairRestoredPendingToolParts'] = (): void => {
      if (!hasRestoredMessages) return;

      hasRestoredMessages = false;
      this.repairRestoredPendingToolParts();
      this.clearRestoredToolCalls();
      this._state['~persistMessages']();
    };
    this['~registerMessagesCallback'] = (onChange) =>
      this._state['~registerMessagesCallback'](onChange);
    this['~registerStatusCallback'] = (onChange) =>
      this._state['~registerStatusCallback'](onChange);
    this['~registerErrorCallback'] = (onChange) =>
      this._state['~registerErrorCallback'](onChange);
    if (init.id === undefined && messages === undefined) {
      state['~persistConversationId'](this.id);
    }
    if (messages === undefined && persistence) {
      hasRestoredMessages = true;
      this.captureRestoredToolCalls();
      this.repairRestoredPendingToolParts();
    }
  }

  resetConversationId(): void {
    super.resetConversationId();
    this._state['~persistConversationId'](this.id);
  }

  setConversationId(id: string): void {
    super.setConversationId(id);
    this._state['~persistConversationId'](this.id);
  }
}
