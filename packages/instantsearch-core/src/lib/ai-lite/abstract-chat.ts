/* eslint-disable @typescript-eslint/consistent-type-assertions */
import { isEqual } from '../utils/isEqual';
import { warning } from '../utils/logger';

import { parsePartialJson } from './parse-partial-json';
import { processStream } from './stream-parser';
import {
  generateId as defaultGenerateId,
  SerialJobExecutor,
  tryParseErrorMessage,
} from './utils';

import type {
  ChatInit,
  ChatRequestOptions,
  ChatState,
  ChatStatus,
  ChatTransport,
  CreateUIMessage,
  FileUIPart,
  IdGenerator,
  InferUIMessageChunk,
  InferUIMessageMetadata,
  InferUIMessageToolCall,
  InferUIMessageTools,
  ProviderMetadata,
  ToolResultSubmission,
  ToolResultSubmissionOptions,
  UIMessage,
  UIMessageChunk,
  ChatOnErrorCallback,
  ChatOnToolCallCallback,
  ChatOnFinishCallback,
  ChatOnDataCallback,
} from './types';

type ResponseOutcome = 'active' | 'succeeded' | 'aborted' | 'failed';

type ResponseRecord = {
  abortController: AbortController;
  messageId?: string;
  stopGeneration: number;
  outcome: ResponseOutcome;
  isRetired: boolean;
  requiredToolCallIds: Set<string>;
  resolvedToolCallIds: Set<string>;
  returnedToolCallbacks: Array<Promise<void>>;
  pendingToolCallbacks: number;
  didNotifyFinish: boolean;
  didEvaluateContinuation: boolean;
};

const defaultGuardrailFallbackResponse =
  'Sorry, we are not able to generate a response at the moment.';

const TOOL_CALL_CANCELLED_ERROR_TEXT =
  'The tool call was cancelled: the conversation moved on before a result was provided.';
const RESTORED_TOOL_CALL_ERROR_TEXT =
  'The page was reloaded before a tool result was received. The operation may have completed.';
const RESTORED_TOOL_INPUT_ERROR_TEXT =
  'The page was reloaded before the tool input was complete. The operation was not started.';

type TerminalToolState =
  | { state: 'output-available'; output: unknown }
  | { state: 'output-error'; errorText: string };

function getTerminalToolState(
  options:
    | { state?: 'output-available'; output: unknown }
    | { state: 'output-error'; errorText: string }
): TerminalToolState {
  if (options.state === 'output-error') {
    return {
      state: 'output-error',
      errorText: options.errorText || 'Tool call failed.',
    };
  }

  if (
    options.state === undefined &&
    'errorText' in options &&
    typeof options.errorText === 'string'
  ) {
    return {
      state: 'output-error',
      errorText: options.errorText || 'Tool call failed.',
    };
  }

  return { state: 'output-available', output: options.output };
}

function getToolName(part: { type: string; toolName?: string }): string {
  if (part.type === 'dynamic-tool') {
    return part.toolName ?? part.type;
  }
  return part.type.slice('tool-'.length);
}

function warnInvalidGlobalToolResult(toolCallId: string): void {
  warning(
    false,
    `addToolResult ignored because toolCallId "${toolCallId}" does not identify one pending tool call. Use the scoped addToolResult callback when call IDs may be reused.`
  );
}

// A tool call awaiting an output that the client owns. Provider-executed calls
// are resolved server-side, so they are left alone.
function isPendingToolPart<TPart>(part: TPart): part is TPart & {
  toolCallId: string;
  state: 'input-streaming' | 'input-available';
} {
  const candidate = part as {
    type?: unknown;
    toolCallId?: unknown;
    state?: unknown;
    providerExecuted?: unknown;
  };

  return (
    typeof candidate.type === 'string' &&
    typeof candidate.toolCallId === 'string' &&
    (candidate.state === 'input-streaming' ||
      candidate.state === 'input-available') &&
    candidate.providerExecuted !== true
  );
}

// A tool call whose final output has not arrived yet. A preliminary output
// streams before the final result, so the call stays open until it is replaced.
function isToolCallAwaitingResult<TPart>(part: TPart): part is TPart & {
  toolCallId: string;
} {
  if (isPendingToolPart(part)) return true;
  const candidate = part as {
    type?: unknown;
    toolCallId?: unknown;
    state?: unknown;
    preliminary?: unknown;
    providerExecuted?: unknown;
  };

  return (
    typeof candidate.type === 'string' &&
    typeof candidate.toolCallId === 'string' &&
    candidate.state === 'output-available' &&
    candidate.preliminary === true &&
    candidate.providerExecuted !== true
  );
}

// Drops the fields that only belong to the state being left behind:
// `output-error` forbids `output`, and a committed output is not `preliminary`.
function withTerminalToolState<TPart>(
  part: TPart,
  terminalState: TerminalToolState
): TPart {
  const {
    // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
    preliminary: _ignoredPreliminary,
    // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
    rawOutput: _ignoredRawOutput,
    // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
    output: _ignoredOutput,
    // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
    errorText: _ignoredErrorText,
    ...retainedPart
  } = part as any;

  return { ...retainedPart, ...terminalState } as TPart;
}

type PendingToolCallOccurrence = {
  generation: number;
  count: number;
};

type PreviousPendingToolCall = {
  part: Record<string, unknown>;
  occurrenceKey: string;
  generation: number;
  used: boolean;
};

function createAbortError(): Error {
  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

function abortableStream<T>(
  stream: ReadableStream<T>,
  signal: AbortSignal
): ReadableStream<T> {
  const reader = stream.getReader();
  let removeAbortListener = () => undefined;
  let settled = false;
  return new ReadableStream<T>({
    start(controller) {
      const onAbort = () => {
        if (settled) return;
        settled = true;
        removeAbortListener();
        reader.cancel().catch(() => undefined);
        controller.error(createAbortError());
      };
      removeAbortListener = () => {
        signal.removeEventListener('abort', onAbort);
        removeAbortListener = () => undefined;
      };
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
      const pump = (): void => {
        reader.read().then(
          ({ done, value }) => {
            if (settled) return;
            if (done) {
              settled = true;
              removeAbortListener();
              controller.close();
              return;
            }
            controller.enqueue(value);
            pump();
          },
          (error) => {
            if (settled) return;
            settled = true;
            removeAbortListener();
            controller.error(error);
          }
        );
      };
      pump();
    },
    cancel(reason) {
      if (settled) return;
      settled = true;
      removeAbortListener();
      return reader.cancel(reason);
    },
  });
}

function serializeJsonValue(
  value: unknown,
  key: string,
  seen: Set<object>,
  converting: Set<unknown>
): string | undefined {
  const canConvert =
    typeof value === 'bigint' ||
    (typeof value === 'object' && value !== null) ||
    typeof value === 'function';
  if (canConvert) {
    let toJSON: unknown;
    try {
      toJSON = (value as { toJSON?: unknown }).toJSON;
    } catch {
      toJSON = undefined;
    }
    if (typeof toJSON === 'function') {
      if (converting.has(value)) return '~circular~';
      converting.add(value);
      try {
        let converted: unknown;
        let didConvert = false;
        try {
          converted = Reflect.apply(toJSON as (key: string) => unknown, value, [
            key,
          ]);
          didConvert = true;
        } catch {
          didConvert = false;
        }
        if (didConvert) {
          return serializeConvertedValue(converted, seen, converting);
        }
      } finally {
        converting.delete(value);
      }
    }
  }
  return serializeConvertedValue(value, seen, converting);
}

function hasBoxedNumberData(value: object): boolean {
  try {
    Number.prototype.valueOf.call(value);
    return true;
  } catch {
    return false;
  }
}

function hasBoxedStringData(value: object): boolean {
  try {
    String.prototype.valueOf.call(value);
    return true;
  } catch {
    return false;
  }
}

function hasBoxedBooleanData(value: object): boolean {
  try {
    Boolean.prototype.valueOf.call(value);
    return true;
  } catch {
    return false;
  }
}

function isOrdinaryJsonContainer(value: object): boolean {
  let prototype: object | null;
  try {
    prototype = Object.getPrototypeOf(value);
  } catch {
    return false;
  }
  if (prototype !== Object.prototype && prototype !== Array.prototype) {
    return false;
  }
  const isExpectedArray = prototype === Array.prototype;
  try {
    if (Array.isArray(value) !== isExpectedArray) {
      return false;
    }
  } catch {
    return false;
  }
  try {
    if (Symbol.toStringTag in value) {
      return false;
    }
  } catch {
    return false;
  }
  try {
    const tag = Object.prototype.toString.call(value);
    return isExpectedArray
      ? tag === '[object Array]'
      : tag === '[object Object]';
  } catch {
    return false;
  }
}

function unboxBoxedPrimitive(value: object): { value: unknown } | undefined {
  if (isOrdinaryJsonContainer(value)) {
    return undefined;
  }
  if (hasBoxedNumberData(value)) {
    // Match JSON serialization, and fall back to the internal value when a
    // coercion override throws.
    try {
      return { value: Number(value) };
    } catch {
      return { value: Number.prototype.valueOf.call(value) };
    }
  }
  if (hasBoxedStringData(value)) {
    try {
      return { value: String(value) };
    } catch {
      return { value: String.prototype.valueOf.call(value) };
    }
  }
  if (hasBoxedBooleanData(value)) {
    return { value: Boolean.prototype.valueOf.call(value) };
  }
  return undefined;
}

function serializeMapEntries(
  value: object,
  seen: Set<object>,
  converting: Set<unknown>
): string | undefined {
  const entries: string[] = [];
  let isMap = true;
  try {
    Map.prototype.forEach.call(
      value as Map<unknown, unknown>,
      (entryValue: unknown, entryKey: unknown) => {
        const serializedKey =
          serializeJsonValue(entryKey, 'key', seen, converting) ?? 'undefined';
        const serializedValue =
          serializeJsonValue(entryValue, 'value', seen, converting) ??
          'undefined';
        entries.push(`${serializedKey}=>${serializedValue}`);
      }
    );
  } catch {
    isMap = false;
  }
  if (!isMap) return undefined;
  entries.sort();
  return `~map~[${entries.join(',')}]`;
}

function serializeSetEntries(
  value: object,
  seen: Set<object>,
  converting: Set<unknown>
): string | undefined {
  const values: string[] = [];
  let isSet = true;
  try {
    Set.prototype.forEach.call(value as Set<unknown>, (entryValue: unknown) => {
      values.push(
        serializeJsonValue(entryValue, 'value', seen, converting) ?? 'undefined'
      );
    });
  } catch {
    isSet = false;
  }
  if (!isSet) return undefined;
  values.sort();
  return `~set~[${values.join(',')}]`;
}

function getContainerPrefix(value: Record<string, unknown>): string {
  try {
    if (isOrdinaryJsonContainer(value)) return '';
    const tag = Object.prototype.toString.call(value);
    if (tag === '[object Object]' || tag === '[object Array]') return '';
    if (tag === '[object RegExp]') {
      let source = '';
      let flags = '';
      try {
        source = String((value as unknown as RegExp).source);
        flags = String((value as unknown as RegExp).flags);
      } catch {
        source = '';
        flags = '';
      }
      return `~${tag}~[${JSON.stringify(source)},${JSON.stringify(flags)}]`;
    }
    if (tag === '[object Error]') {
      let name = '';
      let message = '';
      try {
        name = String((value as unknown as Error).name);
        message = String((value as unknown as Error).message);
      } catch {
        name = '';
        message = '';
      }
      return `~${tag}~[${JSON.stringify(name)},${JSON.stringify(message)}]`;
    }
    return `~${tag}~`;
  } catch {
    return '';
  }
}

function serializeConvertedValue(
  value: unknown,
  seen: Set<object>,
  converting: Set<unknown>
): string | undefined {
  if (value === null) return 'null';

  if (typeof value === 'object' && value !== null) {
    const unboxed = unboxBoxedPrimitive(value);
    if (unboxed !== undefined) {
      return serializeConvertedValue(unboxed.value, seen, converting);
    }
  }

  switch (typeof value) {
    case 'undefined':
    case 'function':
    case 'symbol':
      return undefined;
    case 'bigint':
      return `${value}n`;
    case 'number':
      return Number.isFinite(value) ? JSON.stringify(value) : 'null';
    case 'string':
    case 'boolean':
      return JSON.stringify(value);
    default:
      break;
  }

  if (seen.has(value as object)) return '~circular~';
  const record = value as Record<string, unknown>;
  seen.add(record);
  try {
    const mapEntries = serializeMapEntries(record, seen, converting);
    if (mapEntries !== undefined) {
      return mapEntries;
    }
    const setEntries = serializeSetEntries(record, seen, converting);
    if (setEntries !== undefined) {
      return setEntries;
    }
    let isArray = false;
    try {
      isArray = Array.isArray(value);
    } catch {
      isArray = false;
    }
    if (isArray) {
      let length = 0;
      try {
        const candidateLength = Number(record.length);
        if (Number.isFinite(candidateLength) && candidateLength > 0) {
          length = Math.floor(candidateLength);
        }
      } catch {
        length = 0;
      }
      const items: string[] = [];
      for (let i = 0; i < length; i += 1) {
        let itemValue: unknown;
        try {
          itemValue = record[String(i)];
        } catch {
          itemValue = undefined;
        }
        const serialized = serializeJsonValue(
          itemValue,
          String(i),
          seen,
          converting
        );
        items.push(serialized ?? 'null');
      }
      return `[${items.join(',')}]`;
    }
    const entries: string[] = [];
    let keys: string[];
    try {
      keys = Object.keys(record);
    } catch {
      keys = [];
    }
    keys.sort().forEach((propertyKey) => {
      let propertyValue: unknown;
      try {
        propertyValue = record[propertyKey];
      } catch {
        propertyValue = undefined;
      }
      const serialized = serializeJsonValue(
        propertyValue,
        propertyKey,
        seen,
        converting
      );
      if (serialized !== undefined) {
        entries.push(`${JSON.stringify(propertyKey)}:${serialized}`);
      }
    });
    return `${getContainerPrefix(record)}{${entries.join(',')}}`;
  } finally {
    seen.delete(record);
  }
}

function serializeOccurrenceValue(value: unknown, key: string): string {
  if (value === undefined) return 'undefined';
  return serializeJsonValue(value, key, new Set(), new Set()) ?? 'undefined';
}

function serializeOccurrenceKey(fields: Array<[string, unknown]>): string {
  return `[${fields
    .map(([key, value]) => serializeOccurrenceValue(value, key))
    .join(',')}]`;
}

function getAwaitedToolCallStateRank(state: unknown): number {
  if (state === 'input-streaming') return 0;
  if (state === 'input-available') return 1;
  if (state === 'output-available') return 2;
  return -1;
}

// A rehydrated awaiting call that only advances its state (or streams more
// fields) keeps its Stop marker; a fresh call at a settled state does not.
function isProgressedAwaitedToolCall(
  previousPart: Record<string, unknown>,
  nextPart: Record<string, unknown>
): boolean {
  const previousState = previousPart.state;
  const nextState = nextPart.state;
  const previousRank = getAwaitedToolCallStateRank(previousState);
  const nextRank = getAwaitedToolCallStateRank(nextState);
  if (previousRank === -1 || nextRank === -1 || nextRank < previousRank) {
    return false;
  }
  if (nextRank > previousRank) return true;
  return (
    previousState === 'input-streaming' || previousState === 'output-available'
  );
}

/**
 * Abstract base class for chat implementations.
 */
export abstract class AbstractChat<TUIMessage extends UIMessage> {
  private conversationId: string;
  readonly generateId: IdGenerator;

  get id(): string {
    return this.conversationId;
  }
  protected state: ChatState<TUIMessage>;

  private readonly transport?: ChatTransport<TUIMessage>;
  private onError?: ChatOnErrorCallback;
  private onToolCall?: ChatOnToolCallCallback<TUIMessage>;
  private onFinish?: ChatOnFinishCallback<TUIMessage>;
  private onData?: ChatOnDataCallback<TUIMessage>;
  private sendAutomaticallyWhen?: (options: {
    messages: TUIMessage[];
  }) => boolean | PromiseLike<boolean>;
  private shouldRepairToolInput?: (toolName: string) => boolean;
  private shouldRepairRestoredPendingToolPart?: ChatInit<TUIMessage>['shouldRepairRestoredPendingToolPart'];
  private resolveCancelledToolOutput?: ChatInit<TUIMessage>['resolveCancelledToolOutput'];

  private activeResponse: ResponseRecord | null = null;
  private latestResponse: ResponseRecord | null = null;
  // Settles a pending asynchronous continuation decision as `false`, so a
  // stopped reply does not start another request.
  private pendingContinuationCancels = new Set<() => void>();
  // Bumped by Stop so a finish that already reached its callbacks does not
  // start a continuation request.
  private stopGeneration = 0;
  // Stop generation when each unowned pending tool call was first seen and how
  // many matching awaiting occurrences remain, keyed by message id and
  // structural call fields. An entry stays until every matching occurrence
  // settles, so a Stop still cancels duplicates.
  private pendingToolCallOccurrences = new Map<
    string,
    PendingToolCallOccurrence
  >();
  // A stateful `toJSON` returns a new value per call, so remember occurrence
  // keys per part object and message id. Awaiting parts' keys also transfer
  // across a replacement until they are cached on the published parts.
  private toolCallOccurrenceKeys = new WeakMap<object, Map<string, string>>();
  private toolCallOccurrenceKeyTransfers = new Map<
    string,
    Map<number, string>
  >();
  private responsesByToolCallId = new Map<string, Set<ResponseRecord>>();
  private responseByMessage = new WeakMap<TUIMessage, ResponseRecord>();
  private restoredToolCalls: Map<string, Set<string>> | undefined;
  // Once tool ownership is discarded, an identifier-only result cannot prove
  // which response generation submitted it. Scoped submissions remain safe.
  private acceptsIdentifierOnlyToolResults = true;
  private jobExecutor = new SerialJobExecutor();
  private activeFileReaders = new Set<FileReader>();

  constructor({
    generateId = defaultGenerateId,
    id = generateId(),
    transport,
    state,
    onError,
    onToolCall,
    onFinish,
    onData,
    sendAutomaticallyWhen,
    shouldRepairToolInput,
    shouldRepairRestoredPendingToolPart,
    resolveCancelledToolOutput,
  }: Omit<ChatInit<TUIMessage>, 'messages'> & {
    state: ChatState<TUIMessage>;
  }) {
    this.conversationId = id;
    this.generateId = generateId;
    this.state = state;
    this.transport = transport;
    this.onError = onError;
    this.onToolCall = onToolCall;
    this.onFinish = onFinish;
    this.onData = onData;
    this.sendAutomaticallyWhen = sendAutomaticallyWhen;
    this.shouldRepairToolInput = shouldRepairToolInput;
    this.shouldRepairRestoredPendingToolPart =
      shouldRepairRestoredPendingToolPart;
    this.resolveCancelledToolOutput = resolveCancelledToolOutput;
    this.trackPendingToolCalls(this.state.messages);
  }

  private getCachedToolCallOccurrenceKey(
    messageId: string,
    part: TUIMessage['parts'][number] | Record<string, unknown>
  ): string | undefined {
    return this.toolCallOccurrenceKeys.get(part as object)?.get(messageId);
  }

  private setCachedToolCallOccurrenceKey(
    messageId: string,
    part: TUIMessage['parts'][number] | Record<string, unknown>,
    key: string
  ): void {
    const keysByMessage = this.toolCallOccurrenceKeys.get(part as object);
    if (keysByMessage) {
      keysByMessage.set(messageId, key);
      return;
    }
    this.toolCallOccurrenceKeys.set(
      part as object,
      new Map([[messageId, key]])
    );
  }

  private getTransferredToolCallOccurrenceKey(
    messageId: string,
    part: TUIMessage['parts'][number] | Record<string, unknown>
  ): string | undefined {
    const transfers = this.toolCallOccurrenceKeyTransfers.get(messageId);
    if (!transfers) return undefined;
    let transferred: string | undefined;
    this.messages.forEach((message) => {
      if (transferred !== undefined || message.id !== messageId) return;
      const partIndex = message.parts.indexOf(
        part as TUIMessage['parts'][number]
      );
      if (partIndex === -1) return;
      transferred = transfers.get(partIndex);
    });
    return transferred;
  }

  private getToolCallOccurrenceKey(
    messageId: string,
    part: TUIMessage['parts'][number] | Record<string, unknown>
  ): string | undefined {
    const candidate = part as {
      type?: unknown;
      toolName?: unknown;
      toolCallId?: unknown;
      state?: unknown;
      input?: unknown;
      output?: unknown;
      errorText?: unknown;
      providerExecuted?: unknown;
      preliminary?: unknown;
    };
    if (typeof candidate.toolCallId !== 'string') return undefined;

    const cached = this.getCachedToolCallOccurrenceKey(messageId, part);
    if (cached !== undefined) return cached;
    const transferred = this.getTransferredToolCallOccurrenceKey(
      messageId,
      part
    );
    if (transferred !== undefined) {
      this.setCachedToolCallOccurrenceKey(messageId, part, transferred);
      return transferred;
    }
    const key = serializeOccurrenceKey([
      ['messageId', messageId],
      ['type', candidate.type],
      ['toolName', candidate.toolName],
      ['toolCallId', candidate.toolCallId],
      ['state', candidate.state],
      ['input', candidate.input],
      ['output', candidate.output],
      ['errorText', candidate.errorText],
      ['providerExecuted', candidate.providerExecuted === true],
      ['preliminary', candidate.preliminary === true],
    ]);
    this.setCachedToolCallOccurrenceKey(messageId, part, key);
    return key;
  }

  private getToolCallOccurrenceIdentityKey(
    messageId: string,
    part: TUIMessage['parts'][number] | Record<string, unknown>
  ): string {
    const candidate = part as {
      type?: unknown;
      toolName?: unknown;
      toolCallId?: unknown;
      providerExecuted?: unknown;
    };
    return serializeOccurrenceKey([
      ['messageId', messageId],
      ['type', candidate.type],
      ['toolName', candidate.toolName],
      ['toolCallId', candidate.toolCallId],
      ['providerExecuted', candidate.providerExecuted === true],
    ]);
  }

  private trackPendingToolCalls(messages: TUIMessage[]): void {
    const previousOccurrences = this.pendingToolCallOccurrences;
    const previousMessages =
      previousOccurrences.size > 0 ? this.state.messages : undefined;
    let previousByIdentity: Map<string, PreviousPendingToolCall[]> | undefined;
    const getPreviousByIdentity = (): Map<
      string,
      PreviousPendingToolCall[]
    > => {
      if (previousByIdentity) return previousByIdentity;
      previousByIdentity = new Map();
      previousMessages?.forEach((message) => {
        message.parts?.forEach((part) => {
          if (!isToolCallAwaitingResult(part)) return;
          const occurrenceKey = this.getToolCallOccurrenceKey(message.id, part);
          if (!occurrenceKey) return;
          const identityKey = this.getToolCallOccurrenceIdentityKey(
            message.id,
            part
          );
          const candidates = previousByIdentity!.get(identityKey) ?? [];
          candidates.push({
            part: part as Record<string, unknown>,
            occurrenceKey,
            generation:
              previousOccurrences.get(occurrenceKey)?.generation ??
              this.stopGeneration,
            used: false,
          });
          previousByIdentity!.set(identityKey, candidates);
        });
      });
      return previousByIdentity;
    };
    const remainingExactMatches = new Map<string, number>();
    previousOccurrences.forEach((pending, occurrenceKey) => {
      if (pending.count > 0) {
        remainingExactMatches.set(occurrenceKey, pending.count);
      }
    });
    const reserveExactMatch = (
      messageId: string,
      part: TUIMessage['parts'][number] | Record<string, unknown>,
      occurrenceKey: string
    ): void => {
      const remaining = remainingExactMatches.get(occurrenceKey) ?? 0;
      if (remaining <= 0) return;
      remainingExactMatches.set(occurrenceKey, remaining - 1);
      const candidates = getPreviousByIdentity().get(
        this.getToolCallOccurrenceIdentityKey(messageId, part)
      );
      const candidate = candidates?.find(
        (entry) => !entry.used && entry.occurrenceKey === occurrenceKey
      );
      if (candidate) candidate.used = true;
    };
    if (previousOccurrences.size > 0) {
      messages.forEach((message) => {
        message.parts?.forEach((part) => {
          if (!isToolCallAwaitingResult(part)) return;
          const occurrenceKey = this.getToolCallOccurrenceKey(message.id, part);
          if (
            occurrenceKey &&
            previousOccurrences.has(occurrenceKey) &&
            (remainingExactMatches.get(occurrenceKey) ?? 0) > 0
          ) {
            reserveExactMatch(message.id, part, occurrenceKey);
          }
        });
      });
    }
    const getProgressedGeneration = (
      messageId: string,
      part: TUIMessage['parts'][number] | Record<string, unknown>
    ): number | undefined => {
      const candidates = getPreviousByIdentity().get(
        this.getToolCallOccurrenceIdentityKey(messageId, part)
      );
      if (!candidates) return undefined;
      const nextPart = part as Record<string, unknown>;
      let best: PreviousPendingToolCall | undefined;
      candidates.forEach((candidate) => {
        if (candidate.used) return;
        if (!isProgressedAwaitedToolCall(candidate.part, nextPart)) return;
        if (
          !best ||
          getAwaitedToolCallStateRank(candidate.part.state) >
            getAwaitedToolCallStateRank(best.part.state)
        ) {
          best = candidate;
        }
      });
      if (!best) return undefined;
      best.used = true;
      return best.generation;
    };
    const occurrences = new Map<string, PendingToolCallOccurrence>();
    messages.forEach((message) => {
      message.parts?.forEach((part) => {
        if (!isToolCallAwaitingResult(part)) return;
        const occurrenceKey = this.getToolCallOccurrenceKey(message.id, part);
        if (!occurrenceKey) return;
        let generation = previousOccurrences.get(occurrenceKey)?.generation;
        if (generation === undefined && previousOccurrences.size > 0) {
          generation = getProgressedGeneration(message.id, part);
        }
        if (generation === undefined) generation = this.stopGeneration;
        const existing = occurrences.get(occurrenceKey);
        if (existing) {
          existing.count += 1;
          existing.generation = Math.min(existing.generation, generation);
        } else {
          occurrences.set(occurrenceKey, { generation, count: 1 });
        }
      });
    });
    this.pendingToolCallOccurrences = occurrences;
  }

  private adjustPendingToolCallOccurrence(
    occurrenceKey: string,
    delta: number
  ): void {
    const existing = this.pendingToolCallOccurrences.get(occurrenceKey);
    if (!existing) return;
    const count = existing.count + delta;
    if (count <= 0) {
      this.pendingToolCallOccurrences.delete(occurrenceKey);
      return;
    }
    this.pendingToolCallOccurrences.set(occurrenceKey, {
      generation: existing.generation,
      count,
    });
  }

  private addPendingToolCallOccurrence(
    occurrenceKey: string,
    generation: number
  ): void {
    const existing = this.pendingToolCallOccurrences.get(occurrenceKey);
    if (existing) {
      this.pendingToolCallOccurrences.set(occurrenceKey, {
        generation: Math.min(existing.generation, generation),
        count: existing.count + 1,
      });
      return;
    }
    this.pendingToolCallOccurrences.set(occurrenceKey, {
      generation,
      count: 1,
    });
  }

  private releasePendingToolCall(
    messageId: string,
    part: TUIMessage['parts'][number] | Record<string, unknown>
  ): void {
    const occurrenceKey = this.getToolCallOccurrenceKey(messageId, part);
    if (!occurrenceKey) return;
    if (isToolCallAwaitingResult(part)) {
      this.adjustPendingToolCallOccurrence(occurrenceKey, -1);
      return;
    }
    const existing = this.pendingToolCallOccurrences.get(occurrenceKey);
    if (existing && existing.count === 0) {
      this.pendingToolCallOccurrences.delete(occurrenceKey);
    }
  }

  private getToolCallStopGeneration(
    occurrenceKey: string | undefined,
    response?: ResponseRecord
  ): number {
    return (
      response?.stopGeneration ??
      (occurrenceKey !== undefined
        ? this.pendingToolCallOccurrences.get(occurrenceKey)?.generation
        : undefined) ??
      this.stopGeneration
    );
  }

  /**
   * Hook status:
   *
   * - `submitted`: The message has been sent to the API and we're awaiting the start of the response stream.
   * - `streaming`: The response is actively streaming in from the API, receiving chunks of data.
   * - `ready`: The full response has been received and processed; a new user message can be submitted.
   * - `error`: An error occurred during the API request, preventing successful completion.
   */
  get status(): ChatStatus {
    return this.state.status;
  }

  protected setStatus({
    status,
    error,
  }: {
    status: ChatStatus;
    error?: Error;
  }): void {
    this.state.status = status;
    if (error !== undefined) {
      this.state.error = error;
    }
  }

  get error(): Error | undefined {
    return this.state.error;
  }

  /**
   * Starts a new server-side conversation thread by rotating the id sent as
   * `chatId` / `id` on the next request. The InstantSearch connector calls this
   * after the user clears the transcript so completions are not tied to prior
   * context.
   */
  resetConversationId(): void {
    if (
      this.responsesByToolCallId.size > 0 ||
      this.messages.some((message) =>
        message.parts?.some((part) => 'toolCallId' in part)
      )
    ) {
      this.acceptsIdentifierOnlyToolResults = false;
    }
    this.conversationId = this.generateId();
  }

  /**
   * Continues a conversation started elsewhere (e.g. by a Result Card) under
   * its server-side id, so the next request carries that thread's context.
   */
  setConversationId(id: string): void {
    this.conversationId = id;
  }

  get messages(): TUIMessage[] {
    return this.state.messages;
  }

  set messages(messages: TUIMessage[]) {
    const getToolOccurrences = (message: TUIMessage) =>
      message.parts
        .filter(
          (
            part
          ): part is TUIMessage['parts'][number] & { toolCallId: string } =>
            'toolCallId' in part
        )
        .map((part) => ({
          type: part.type,
          toolCallId: part.toolCallId,
          state: 'state' in part ? part.state : undefined,
          input: 'input' in part ? part.input : undefined,
          output: 'output' in part ? part.output : undefined,
          errorText: 'errorText' in part ? part.errorText : undefined,
          providerExecuted:
            'providerExecuted' in part ? part.providerExecuted : undefined,
        }));
    const isEquivalentRehydration = (message: TUIMessage): boolean => {
      const replacements = messages.filter(
        (candidate) => candidate.id === message.id
      );
      if (replacements.length !== 1) return false;

      const toolOccurrences = getToolOccurrences(message);
      const replacementToolOccurrences = getToolOccurrences(replacements[0]);
      return toolOccurrences.length > 0 || replacementToolOccurrences.length > 0
        ? isEqual(toolOccurrences, replacementToolOccurrences)
        : isEqual(message.parts, replacements[0].parts);
    };
    const detachedResponses = new Set<ResponseRecord>();
    this.state.messages.forEach((message) => {
      if (!messages.includes(message)) {
        const response = this.responseByMessage.get(message);
        if (response && !isEquivalentRehydration(message)) {
          detachedResponses.add(response);
        }
      }
    });
    const removedToolOwner = this.state.messages.some(
      (message) =>
        message.parts?.some((part) => 'toolCallId' in part) &&
        !messages.includes(message) &&
        !isEquivalentRehydration(message)
    );
    const toolCallIds = new Set<string>();
    const hasDuplicateToolCallId = messages.some(
      (message) =>
        message.parts?.some((part) => {
          if (!('toolCallId' in part)) {
            return false;
          }
          if (toolCallIds.has(part.toolCallId)) {
            return true;
          }
          toolCallIds.add(part.toolCallId);
          return false;
        }) === true
    );
    if (removedToolOwner || hasDuplicateToolCallId) {
      this.acceptsIdentifierOnlyToolResults = false;
    }
    this.trackPendingToolCalls(messages);
    this.state.messages = messages;
    const retainedMessageIds = new Set(messages.map((message) => message.id));
    const responses = new Set<ResponseRecord>();
    this.responsesByToolCallId.forEach((owners) => {
      owners.forEach((response) => responses.add(response));
    });
    if (this.activeResponse) {
      responses.add(this.activeResponse);
    }
    detachedResponses.forEach((response) => {
      responses.add(response);
      this.retireResponse(response);
    });
    responses.forEach((response) => {
      const message = response.messageId
        ? messages.find((candidate) => candidate.id === response.messageId)
        : undefined;
      if (message && !response.isRetired && !detachedResponses.has(response)) {
        this.responseByMessage.set(message, response);
      }
    });
    responses.forEach((response) => {
      if (
        detachedResponses.has(response) ||
        (response.messageId && !retainedMessageIds.has(response.messageId))
      ) {
        this.pruneDetachedResponse(response);
      }
    });
  }

  get lastMessage(): TUIMessage | undefined {
    return this.state.messages[this.state.messages.length - 1];
  }

  /**
   * Appends or replaces a user message to the chat list. This triggers the API call to fetch
   * the assistant's response.
   */
  sendMessage = (
    message?:
      | (CreateUIMessage<TUIMessage> & {
          text?: never;
          files?: never;
          messageId?: string;
        })
      | {
          text: string;
          files?: FileList | FileUIPart[];
          metadata?: InferUIMessageMetadata<TUIMessage>;
          parts?: never;
          messageId?: string;
        }
      | {
          files: FileList | FileUIPart[];
          metadata?: InferUIMessageMetadata<TUIMessage>;
          parts?: never;
          messageId?: string;
        },
    options?: ChatRequestOptions
  ): Promise<void> => {
    return this.jobExecutor.run(() => {
      // A send stopped after its job starts does not submit; a message waiting
      // behind a stopped reply starts after Stop and still submits.
      let stopGeneration = this.stopGeneration;
      // Build the user message
      let userMessagePromise: Promise<TUIMessage | undefined>;

      if (message) {
        const messageId = message.messageId || this.generateId();

        if ('parts' in message && message.parts) {
          // Full message with parts provided
          userMessagePromise = Promise.resolve({
            id: messageId,
            role: 'user',
            ...message,
          } as TUIMessage);
        } else if ('text' in message && message.text) {
          // Build from text
          const parts: TUIMessage['parts'] = [
            { type: 'text', text: message.text },
          ];

          // Add file parts if provided
          if (message.files) {
            userMessagePromise = this.convertFilesToParts(message.files).then(
              (fileParts) => {
                if (stopGeneration !== this.stopGeneration) {
                  return undefined;
                }
                parts.push(...fileParts);
                return {
                  id: messageId,
                  role: 'user',
                  parts,
                  metadata: message.metadata,
                } as TUIMessage;
              },
              (error) => {
                if (
                  stopGeneration !== this.stopGeneration &&
                  (error as Error)?.name === 'AbortError'
                ) {
                  return undefined;
                }
                throw error;
              }
            );
          } else {
            userMessagePromise = Promise.resolve({
              id: messageId,
              role: 'user',
              parts,
              metadata: message.metadata,
            } as TUIMessage);
          }
        } else if ('files' in message && message.files) {
          // Files only
          userMessagePromise = this.convertFilesToParts(message.files).then(
            (fileParts) => {
              if (stopGeneration !== this.stopGeneration) {
                return undefined;
              }
              return {
                id: messageId,
                role: 'user',
                parts: fileParts,
                metadata: message.metadata,
              } as TUIMessage;
            },
            (error) => {
              if (
                stopGeneration !== this.stopGeneration &&
                (error as Error)?.name === 'AbortError'
              ) {
                return undefined;
              }
              throw error;
            }
          );
        } else {
          userMessagePromise = Promise.resolve(undefined);
        }
      } else {
        userMessagePromise = Promise.resolve(undefined);
      }

      return userMessagePromise.then((userMessage) => {
        if (stopGeneration !== this.stopGeneration) {
          return Promise.resolve();
        }
        if (userMessage) {
          this.state.pushMessage(userMessage);
          if (stopGeneration !== this.stopGeneration) {
            this.removeOwnedAppendedMessage(userMessage);
            return Promise.resolve();
          }
        }

        return this.makeRequest(
          {
            trigger: 'submit-message',
            messageId: userMessage?.id,
            ...options,
          },
          stopGeneration,
          () => {
            if (userMessage) {
              this.removeOwnedAppendedMessage(userMessage);
            }
          }
        );
      });
    });
  };

  private removeOwnedAppendedMessage(appendedMessage: TUIMessage): void {
    const current = this.state.messages;
    const index = current.indexOf(appendedMessage);
    if (index === -1) return;
    this.state.messages = current.filter(
      (_, messageIndex) => messageIndex !== index
    );
  }

  /**
   * Regenerate the assistant message with the provided message id.
   * If no message id is provided, the last assistant message will be regenerated.
   */
  regenerate = ({
    messageId,
    ...options
  }: { messageId?: string } & ChatRequestOptions = {}): Promise<void> => {
    return this.jobExecutor.run(() => {
      // Find the message to regenerate from
      let targetIndex = -1;

      if (messageId) {
        targetIndex = this.messages.findIndex((m) => m.id === messageId);
      } else {
        // Find the last assistant message
        for (let i = this.messages.length - 1; i >= 0; i--) {
          if (this.messages[i].role === 'assistant') {
            targetIndex = i;
            break;
          }
        }
      }

      if (targetIndex >= 0) {
        // Remove the assistant message and all messages after it
        this.messages = this.messages.slice(0, targetIndex);
      }

      return this.makeRequest({
        trigger: 'regenerate-message',
        messageId,
        ...options,
      });
    });
  };

  /**
   * Attempt to resume an ongoing streaming response.
   */
  resumeStream = (options?: ChatRequestOptions): Promise<void> => {
    return this.jobExecutor.run(() => {
      if (!this.transport) {
        return Promise.reject(
          new Error(
            'Transport is required for resuming stream. Please provide a transport when initializing the chat.'
          )
        );
      }

      return this.consume(() =>
        this.transport!.reconnectToStream({
          chatId: this.id,
          ...options,
        })
      );
    });
  };

  /**
   * Clear the error state and set the status to ready if the chat is in an error state.
   */
  clearError = (): void => {
    const isErrorStatus = this.state.status === 'error';
    if (this.state.error !== undefined) {
      this.state.error = undefined;
    }
    // An error observer can start a request synchronously while clearing the
    // error, so only reset a status that is still the error it was.
    if (isErrorStatus && this.state.status === 'error') {
      this.setStatus({ status: 'ready' });
    }
  };

  private replaceMessage(
    index: number,
    message: TUIMessage,
    response?: ResponseRecord
  ): TUIMessage {
    const messageId = message.id;
    const transferredKeys = new Map<number, string>();
    message.parts.forEach((part, partIndex) => {
      if (!isToolCallAwaitingResult(part)) return;
      const key = this.getCachedToolCallOccurrenceKey(messageId, part);
      if (key !== undefined) transferredKeys.set(partIndex, key);
    });
    const previousTransfers =
      this.toolCallOccurrenceKeyTransfers.get(messageId);
    if (transferredKeys.size > 0) {
      this.toolCallOccurrenceKeyTransfers.set(messageId, transferredKeys);
    }
    try {
      this.state.replaceMessage(index, message);
    } finally {
      if (previousTransfers) {
        this.toolCallOccurrenceKeyTransfers.set(messageId, previousTransfers);
      } else {
        this.toolCallOccurrenceKeyTransfers.delete(messageId);
      }
    }
    const canonicalMessage = this.messages[index] ?? message;
    if (transferredKeys.size > 0 && canonicalMessage.id === messageId) {
      canonicalMessage.parts.forEach((part, partIndex) => {
        const key = transferredKeys.get(partIndex);
        if (
          key !== undefined &&
          isToolCallAwaitingResult(part) &&
          this.getCachedToolCallOccurrenceKey(messageId, part) === undefined
        ) {
          this.setCachedToolCallOccurrenceKey(messageId, part, key);
        }
      });
    }
    if (response && this.messages.includes(canonicalMessage)) {
      this.responseByMessage.set(canonicalMessage, response);
    }
    return canonicalMessage;
  }

  private findToolCallTarget(
    toolCallId: string,
    messageId?: string,
    expectedMessage?: TUIMessage
  ):
    | {
        messageIndex: number;
        partIndex: number;
        message: TUIMessage;
        part: TUIMessage['parts'][number];
      }
    | undefined {
    const isTargetPart = (part: TUIMessage['parts'][number]): boolean =>
      'toolCallId' in part && part.toolCallId === toolCallId;
    const messageIndex = this.messages.findIndex(
      (message) =>
        (!messageId || message.id === messageId) &&
        (!expectedMessage || message === expectedMessage) &&
        message.parts.some(isTargetPart)
    );

    if (messageIndex === -1) return undefined;

    const message = this.messages[messageIndex];
    const partIndex = message.parts.findIndex(isTargetPart);
    return { messageIndex, partIndex, message, part: message.parts[partIndex] };
  }

  private commit(
    toolCallId: string,
    terminalState: TerminalToolState,
    messageId?: string,
    response?: ResponseRecord,
    expectedMessage?: TUIMessage
  ): boolean {
    const target = this.findToolCallTarget(
      toolCallId,
      messageId,
      expectedMessage
    );
    if (!target) return false;

    const { messageIndex, partIndex, message, part } = target;
    if (
      !('state' in part) ||
      (part.state === 'output-available' && !part.preliminary) ||
      part.state === 'output-error'
    ) {
      return false;
    }
    const updatedParts = [...message.parts];
    updatedParts[partIndex] = withTerminalToolState(part, terminalState);

    const updatedMessage = {
      ...message,
      parts: updatedParts,
    } as TUIMessage;
    const occurrences = this.pendingToolCallOccurrences;
    this.replaceMessage(messageIndex, updatedMessage, response);
    if (this.pendingToolCallOccurrences === occurrences) {
      this.releasePendingToolCall(message.id, part);
    }
    return true;
  }

  protected captureRestoredToolCalls(): void {
    const restoredToolCalls = new Map<string, Set<string>>();
    this.messages.forEach((message) => {
      message.parts.forEach((part) => {
        if (!isPendingToolPart(part)) return;

        const toolCallIds =
          restoredToolCalls.get(message.id) ?? new Set<string>();
        toolCallIds.add(part.toolCallId);
        restoredToolCalls.set(message.id, toolCallIds);
      });
    });
    this.restoredToolCalls = restoredToolCalls;
  }

  protected clearRestoredToolCalls(): void {
    this.restoredToolCalls = undefined;
  }

  protected repairRestoredPendingToolParts(): void {
    const shouldRepairRestoredPendingToolPart =
      this.shouldRepairRestoredPendingToolPart;
    if (!shouldRepairRestoredPendingToolPart) return;

    this.messages.forEach((message, messageIndex) => {
      message.parts.forEach((part) => {
        if (!isPendingToolPart(part)) return;
        if (
          this.restoredToolCalls &&
          !this.restoredToolCalls.get(message.id)?.has(part.toolCallId)
        ) {
          return;
        }

        let shouldRepair = false;
        try {
          shouldRepair = shouldRepairRestoredPendingToolPart({
            toolName: getToolName(part),
            toolCallId: part.toolCallId,
            input: 'input' in part ? part.input : undefined,
          });
        } catch {
          return;
        }
        if (!shouldRepair) return;

        this.commit(
          part.toolCallId,
          {
            state: 'output-error',
            errorText:
              part.state === 'input-streaming'
                ? RESTORED_TOOL_INPUT_ERROR_TEXT
                : RESTORED_TOOL_CALL_ERROR_TEXT,
          },
          message.id,
          undefined,
          this.messages[messageIndex]
        );
      });
    });
  }

  /**
   * The transcript to send, with every tool call still awaiting an output
   * reported as cancelled — a provider rejects a turn holding a tool call with
   * no matching result.
   *
   * The repair stays on this copy rather than being committed to `messages`:
   * the card is still mounted, so a result submitted after the send must still
   * land, and is sent as the real output from then on.
   */
  private getOutboundMessages(): TUIMessage[] {
    let outboundMessages: TUIMessage[] | undefined;

    this.messages.forEach((message, messageIndex) => {
      let repairedParts: TUIMessage['parts'] | undefined;

      message.parts.forEach((part, partIndex) => {
        if (!isToolCallAwaitingResult(part)) return;

        repairedParts = repairedParts || [...message.parts];
        repairedParts[partIndex] = withTerminalToolState(
          part,
          this.resolveToolCallCancellation(part)
        );
      });

      if (repairedParts) {
        outboundMessages = outboundMessages || [...this.messages];
        outboundMessages[messageIndex] = {
          ...message,
          parts: repairedParts,
        } as TUIMessage;
      }
    });

    return outboundMessages || this.messages;
  }

  private resolveToolCallCancellation(
    part: TUIMessage['parts'][number] & { toolCallId: string }
  ): TerminalToolState {
    let cancellation;

    // Repairing the outbound transcript must never fail the request build.
    try {
      cancellation = this.resolveCancelledToolOutput?.({
        toolName: getToolName(part),
        toolCallId: part.toolCallId,
        input: 'input' in part ? part.input : undefined,
      });
    } catch {
      cancellation = undefined;
    }

    return cancellation
      ? { state: 'output-available', output: cancellation.output }
      : { state: 'output-error', errorText: TOOL_CALL_CANCELLED_ERROR_TEXT };
  }

  private continueResponse(
    response?: ResponseRecord,
    stopGeneration = response?.stopGeneration ?? this.stopGeneration
  ): Promise<void> {
    if (response) {
      this.pruneDetachedResponse(response);
      if (
        response.isRetired ||
        response.outcome !== 'succeeded' ||
        response.requiredToolCallIds.size === 0 ||
        Array.from(response.requiredToolCallIds).some(
          (toolCallId) => !response.resolvedToolCallIds.has(toolCallId)
        ) ||
        !response.didNotifyFinish ||
        response.didEvaluateContinuation
      ) {
        return Promise.resolve();
      }
      response.didEvaluateContinuation = true;
    }

    if (stopGeneration !== this.stopGeneration) return Promise.resolve();

    if (!this.sendAutomaticallyWhen) return Promise.resolve();

    // Read before the decision is asked and again before its request starts:
    // a stop in either gap comes too late to win the race below.
    let isCancelled = false;
    let cancel!: () => void;
    const cancelled = new Promise<false>((resolve) => {
      cancel = () => {
        isCancelled = true;
        resolve(false);
      };
    });
    this.pendingContinuationCancels.add(cancel);
    const clearCancel = () => {
      this.pendingContinuationCancels.delete(cancel);
    };
    const decision = Promise.resolve().then(
      () =>
        !isCancelled &&
        this.sendAutomaticallyWhen!({
          messages: this.messages,
        })
    );

    return Promise.race([decision, cancelled])
      .then(
        (shouldSend) => {
          clearCancel();
          if (response) {
            this.pruneDetachedResponse(response);
            if (response.isRetired) return undefined;
          }
          return shouldSend && !isCancelled
            ? this.makeRequest(
                { trigger: 'submit-message' },
                stopGeneration,
                undefined,
                true
              )
            : undefined;
        },
        (error) => {
          clearCancel();
          throw error;
        }
      )
      .catch((error) => {
        if (response) {
          this.pruneDetachedResponse(response);
          if (response.isRetired) return;
        }
        if (stopGeneration !== this.stopGeneration) return;
        if (response) {
          this.handleError(error as Error, {
            updateState: this.latestResponse === response,
          });
          return;
        }
        this.handleError(error as Error);
      });
  }

  private retireResponse(response: ResponseRecord): void {
    if (response.isRetired) return;

    response.isRetired = true;
    response.didEvaluateContinuation = true;

    if (this.activeResponse === response) {
      response.outcome = 'aborted';
      this.activeResponse = null;
      response.abortController.abort();
      this.setStatus({ status: 'ready' });
    }
  }

  private pruneDetachedResponse(response: ResponseRecord): void {
    if (!response.isRetired) {
      if (
        !response.messageId ||
        this.messages.some((message) => message.id === response.messageId)
      ) {
        return;
      }

      this.retireResponse(response);
    }

    // Keep a routing tombstone while a callback is running so public
    // addToolResult calls settle directly instead of entering the executor.
    if (response.pendingToolCallbacks > 0) return;

    this.responsesByToolCallId.forEach((owners, toolCallId) => {
      owners.delete(response);
      if (owners.size === 0) {
        this.responsesByToolCallId.delete(toolCallId);
      }
    });
  }

  private submitToolResult<TTool extends keyof InferUIMessageTools<TUIMessage>>(
    response: ResponseRecord | undefined,
    options: ToolResultSubmissionOptions<TUIMessage, TTool>,
    messageId = response?.messageId,
    expectedMessage = messageId
      ? this.messages.find((message) => message.id === messageId)
      : undefined
  ): Promise<void> {
    if (response?.isRetired) return Promise.resolve();

    const commitResult = (): Promise<void> => {
      const target = this.findToolCallTarget(
        options.toolCallId,
        messageId,
        expectedMessage
      );
      const stopGeneration = this.getToolCallStopGeneration(
        target
          ? this.getToolCallOccurrenceKey(target.message.id, target.part)
          : undefined,
        response
      );
      if (
        !this.commit(
          options.toolCallId,
          getTerminalToolState(options),
          messageId,
          response,
          expectedMessage
        )
      ) {
        return Promise.resolve();
      }

      if (response?.requiredToolCallIds.has(options.toolCallId)) {
        response.resolvedToolCallIds.add(options.toolCallId);
      }
      return this.continueResponse(response, stopGeneration);
    };

    if (
      response &&
      (this.activeResponse === response ||
        response.outcome !== 'succeeded' ||
        response.didEvaluateContinuation)
    ) {
      return commitResult();
    }

    return this.jobExecutor.run(commitResult);
  }

  /**
   * Add a tool result for a tool call.
   */
  addToolResult: ToolResultSubmission<TUIMessage> = (options) => {
    if (!this.acceptsIdentifierOnlyToolResults) {
      warnInvalidGlobalToolResult(options.toolCallId);
      return Promise.resolve();
    }

    const owners = this.responsesByToolCallId.get(options.toolCallId);
    const response =
      owners?.size === 1 ? owners.values().next().value : undefined;
    if (response) return this.submitToolResult(response, options);

    const findMatchingMessage = (): TUIMessage | undefined => {
      const matchingMessages = this.messages.filter((message) =>
        message.parts?.some(
          (part) =>
            'toolCallId' in part && part.toolCallId === options.toolCallId
        )
      );
      return matchingMessages.length === 1 ? matchingMessages[0] : undefined;
    };
    if (!findMatchingMessage()) {
      warnInvalidGlobalToolResult(options.toolCallId);
      return Promise.resolve();
    }

    return this.jobExecutor.run(() => {
      if (!this.acceptsIdentifierOnlyToolResults) {
        warnInvalidGlobalToolResult(options.toolCallId);
        return Promise.resolve();
      }

      const message = findMatchingMessage();
      if (!message) {
        warnInvalidGlobalToolResult(options.toolCallId);
        return Promise.resolve();
      }
      const target = this.findToolCallTarget(
        options.toolCallId,
        message.id,
        message
      );
      const stopGeneration = this.getToolCallStopGeneration(
        target
          ? this.getToolCallOccurrenceKey(target.message.id, target.part)
          : undefined
      );
      if (
        !this.commit(
          options.toolCallId,
          getTerminalToolState(options),
          message.id,
          undefined,
          message
        )
      ) {
        return Promise.resolve();
      }
      return this.continueResponse(undefined, stopGeneration);
    });
  };

  /** @internal */
  '~addToolResultForMessage' = <
    TTool extends keyof InferUIMessageTools<TUIMessage>,
  >(
    message: TUIMessage,
    options: ToolResultSubmissionOptions<TUIMessage, TTool>
  ): Promise<void> => {
    const hasToolCall = (candidate: TUIMessage): boolean =>
      candidate.parts?.some(
        (part) => 'toolCallId' in part && part.toolCallId === options.toolCallId
      ) === true;
    if (!hasToolCall(message)) {
      return Promise.resolve();
    }

    const response = this.responseByMessage.get(message);
    const currentMessage = this.messages.includes(message)
      ? message
      : response && !response.isRetired
        ? this.messages.find(
            (candidate) =>
              candidate.id === message.id &&
              this.responseByMessage.get(candidate) === response &&
              hasToolCall(candidate)
          )
        : undefined;
    if (!currentMessage) return Promise.resolve();

    return this.submitToolResult(
      response,
      options,
      currentMessage.id,
      currentMessage
    );
  };

  /**
   * Abort the current request immediately, keep the generated tokens if any.
   */
  stop = (): Promise<void> => {
    this.stopGeneration++;
    if (this.activeResponse) {
      const response = this.activeResponse;
      response.outcome = 'aborted';
      this.activeResponse = null;
      response.abortController.abort();
    }
    this.pendingContinuationCancels.forEach((cancel) => cancel());
    this.pendingContinuationCancels.clear();
    this.activeFileReaders.forEach((reader) => reader.abort());
    this.activeFileReaders.clear();
    this.setStatus({ status: 'ready' });
    return Promise.resolve();
  };

  private makeRequest(
    options: {
      trigger: 'submit-message' | 'regenerate-message';
      messageId?: string;
    } & ChatRequestOptions,
    stopGeneration?: number,
    onCancelledBeforeDispatch?: () => void,
    isContinuation = false
  ): Promise<void> {
    if (!this.transport) {
      return Promise.reject(
        new Error(
          'Transport is required for sending messages. Please provide a transport when initializing the chat.'
        )
      );
    }

    // Resolved as late as possible, so a tool that submits its output in the
    // meantime is sent as answered.
    const messages = this.getOutboundMessages();

    if (
      stopGeneration !== undefined &&
      stopGeneration !== this.stopGeneration
    ) {
      onCancelledBeforeDispatch?.();
      return Promise.resolve();
    }

    return this.consume((abortSignal) => {
      const request = {
        chatId: this.id,
        messages,
        abortSignal,
        trigger: options.trigger,
        messageId: options.messageId,
        headers: options.headers,
        body: options.body,
        requestMetadata: options.metadata,
      };
      if (isContinuation) {
        Object.defineProperty(request, '~continuation', { value: true });
      }
      return this.transport!.sendMessages(request);
    }, onCancelledBeforeDispatch);
  }

  private consume(
    createStream: (
      abortSignal: AbortSignal
    ) => Promise<ReadableStream<InferUIMessageChunk<TUIMessage>> | null>,
    onAbortedBeforeStream?: () => void
  ): Promise<void> {
    if (this.activeResponse) {
      this.activeResponse.outcome = 'aborted';
      this.activeResponse.abortController.abort();
    }
    const response: ResponseRecord = {
      abortController: new AbortController(),
      stopGeneration: this.stopGeneration,
      outcome: 'active',
      isRetired: false,
      requiredToolCallIds: new Set(),
      resolvedToolCallIds: new Set(),
      returnedToolCallbacks: [],
      pendingToolCallbacks: 0,
      didNotifyFinish: false,
      didEvaluateContinuation: false,
    };
    this.activeResponse = response;
    this.latestResponse = response;
    this.setStatus({ status: 'submitted' });

    const signal = response.abortController.signal;
    const streamPromise = createStream(signal);
    const streamOrAbort = new Promise<ReadableStream<
      InferUIMessageChunk<TUIMessage>
    > | null>((resolve, reject) => {
      let settled = false;
      const onAbort = () => {
        if (settled) return;
        settled = true;
        resolve(null);
      };
      if (signal.aborted) {
        onAbort();
      } else {
        signal.addEventListener('abort', onAbort, { once: true });
      }
      streamPromise.then(
        (stream) => {
          signal.removeEventListener('abort', onAbort);
          if (settled) {
            stream?.cancel().catch(() => undefined);
            return;
          }
          settled = true;
          resolve(stream);
        },
        (error) => {
          signal.removeEventListener('abort', onAbort);
          if (settled) return;
          settled = true;
          reject(error);
        }
      );
    });

    return streamOrAbort.then(
      (stream) => {
        if (this.activeResponse === response) {
          if (stream) return this.processStream(stream, response);
          if (response.outcome === 'aborted') {
            onAbortedBeforeStream?.();
            return undefined;
          }
          if (response.outcome === 'active') {
            response.outcome = 'succeeded';
            this.activeResponse = null;
            this.setStatus({ status: 'ready' });
          }
        } else {
          if (stream) {
            stream.cancel().catch(() => undefined);
          } else if (response.outcome === 'aborted') {
            onAbortedBeforeStream?.();
          }
        }
        return undefined;
      },
      (error) => {
        if (this.activeResponse !== response) return;
        this.activeResponse = null;
        if ((error as Error).name === 'AbortError') {
          response.outcome = 'aborted';
          this.setStatus({ status: 'ready' });
        } else {
          response.outcome = 'failed';
          this.handleError(error as Error);
        }
      }
    );
  }

  private processStream(
    stream: ReadableStream<InferUIMessageChunk<TUIMessage>>,
    response: ResponseRecord
  ): Promise<void> {
    this.setStatus({ status: 'streaming' });

    let currentMessageId: string | undefined;
    let currentMessage: TUIMessage | undefined;
    let currentMessageIndex = -1;
    let isAbort = false;
    let isError = false;

    const toolRawInputByCallId: Record<string, string> = {};
    const toolRawOutputByCallId: Record<string, string> = {};
    const activePartIndexById: Record<
      'text' | 'reasoning',
      Map<string, number>
    > = { text: new Map(), reasoning: new Map() };

    const findToolPart = (toolCallId: string): number =>
      currentMessage!.parts.findIndex(
        (part) => 'toolCallId' in part && part.toolCallId === toolCallId
      );
    const findActivePart = (type: 'text' | 'reasoning', id: string): number => {
      const index = activePartIndexById[type].get(id);
      if (index === undefined) return -1;
      const part = currentMessage!.parts[index];
      return part?.type === type && part.state === 'streaming' ? index : -1;
    };
    const setPart = (index: number, part: any): void => {
      const nextPart = 'toolCallId' in part ? this.state.snapshot(part) : part;
      const resolvedIndex = index < 0 ? currentMessage!.parts.length : index;
      const previousPart = currentMessage!.parts[resolvedIndex];
      const previousKey =
        previousPart && 'toolCallId' in previousPart
          ? this.getToolCallOccurrenceKey(currentMessage!.id, previousPart)
          : undefined;
      const nextKey =
        'toolCallId' in nextPart
          ? this.getToolCallOccurrenceKey(currentMessage!.id, nextPart)
          : undefined;
      if (previousKey !== nextKey) {
        const previousGeneration =
          previousKey !== undefined
            ? this.pendingToolCallOccurrences.get(previousKey)?.generation
            : undefined;
        if (
          previousKey !== undefined &&
          previousPart &&
          isToolCallAwaitingResult(previousPart)
        ) {
          this.adjustPendingToolCallOccurrence(previousKey, -1);
        }
        if (nextKey !== undefined && isToolCallAwaitingResult(nextPart)) {
          this.addPendingToolCallOccurrence(
            nextKey,
            previousGeneration ?? this.stopGeneration
          );
        }
      }
      const parts = [...currentMessage!.parts];
      parts[resolvedIndex] = nextPart;
      currentMessage = { ...currentMessage!, parts } as TUIMessage;
      currentMessage = this.replaceMessage(
        currentMessageIndex,
        currentMessage,
        response
      );
    };
    const mergeCallProviderMetadata = (
      toolCallId: string,
      metadata?: ProviderMetadata
    ): void => {
      const toolIndex = findToolPart(toolCallId);
      if (toolIndex < 0) return;

      const existingPart = currentMessage!.parts[toolIndex] as any;
      setPart(toolIndex, {
        ...existingPart,
        callProviderMetadata: metadata ?? existingPart.callProviderMetadata,
      });
    };
    const getCanonicalMessage = (): TUIMessage | undefined =>
      response.messageId
        ? (this.messages.find((message) => message.id === response.messageId) ??
          currentMessage)
        : currentMessage;
    const notifyFinish = ({
      isAbort,
      isDisconnect,
      isError,
      message,
      allowRetired = false,
    }: {
      isAbort: boolean;
      isDisconnect: boolean;
      isError: boolean;
      message?: TUIMessage;
      allowRetired?: boolean;
    }): void => {
      this.pruneDetachedResponse(response);
      if ((response.isRetired && !allowRetired) || response.didNotifyFinish) {
        return;
      }
      response.didNotifyFinish = true;

      const canonicalMessage = message ?? getCanonicalMessage();
      if (this.onFinish && canonicalMessage) {
        this.onFinish({
          message: canonicalMessage,
          messages: this.messages,
          isAbort,
          isDisconnect,
          isError,
        });
      }
    };
    const failToolCall = (reason: unknown): void => {
      if (response.outcome !== 'active') return;
      const message = getCanonicalMessage();
      const wasRetired = response.isRetired;
      const error =
        reason instanceof Error ? reason : new Error(String(reason));
      response.outcome = 'failed';
      response.abortController.abort();

      if (this.activeResponse === response) {
        this.activeResponse = null;
        this.handleError(error);
      }
      notifyFinish({
        isAbort: false,
        isDisconnect: false,
        isError: true,
        message,
        allowRetired: !wasRetired,
      });
    };
    // A tool call the server answers itself is server-owned, even when the
    // stream omits `providerExecuted`: nothing is left for the client to
    // submit, so the response must stop requiring a result for it. Dropping it
    // from `requiredToolCallIds` also keeps the turn from auto-continuing on
    // the server's behalf — a turn made of server-executed tool calls is
    // already complete, and resending it would repeat the whole answer.
    const acceptServerToolResult = (toolCallId: string): void => {
      if (response.requiredToolCallIds.delete(toolCallId)) {
        response.resolvedToolCallIds.add(toolCallId);
      }
    };

    return new Promise((resolve) => {
      const finish = (error?: Error): void => {
        if (response.outcome === 'failed') {
          resolve();
          return;
        }

        isAbort ||=
          response.outcome === 'aborted' ||
          (!!error && error.name === 'AbortError');
        response.outcome = isAbort ? 'aborted' : error ? 'failed' : 'succeeded';
        // Stop can run from the status or finish callbacks below and must
        // cancel this continuation.
        const stopGeneration = this.stopGeneration;
        if (this.activeResponse === response) {
          this.activeResponse = null;
          if (error && !isAbort) {
            this.handleError(error);
          } else {
            this.setStatus({ status: 'ready' });
          }
        }

        notifyFinish({
          isAbort,
          isDisconnect: !!error && !isAbort,
          isError,
        });
        resolve(
          isAbort || error
            ? undefined
            : this.continueResponse(response, stopGeneration)
        );
      };

      processStream<UIMessageChunk>(
        abortableStream(
          stream as ReadableStream<UIMessageChunk>,
          response.abortController.signal
        ),
        // eslint-disable-next-line complexity
        (chunk) => {
          if (this.activeResponse !== response || response.isRetired) return;

          if (currentMessageId) {
            const canonicalMessageIndex = this.messages.findIndex(
              (message) => message.id === currentMessageId
            );
            if (canonicalMessageIndex === -1) {
              this.pruneDetachedResponse(response);
              return;
            }
            currentMessageIndex = canonicalMessageIndex;
            currentMessage = this.messages[canonicalMessageIndex];
            this.responseByMessage.set(currentMessage, response);
          }

          switch (chunk.type) {
            case 'start': {
              currentMessageId = chunk.messageId || this.generateId();
              response.messageId = currentMessageId;

              // Check if we're continuing an existing message or creating a new one
              const lastMessage = this.lastMessage;
              if (
                lastMessage &&
                lastMessage.role === 'assistant' &&
                lastMessage.id === currentMessageId
              ) {
                if (lastMessage.parts.some((part) => 'toolCallId' in part)) {
                  this.acceptsIdentifierOnlyToolResults = false;
                }
                currentMessage = {
                  ...lastMessage,
                  parts: [...lastMessage.parts],
                } as TUIMessage;
                currentMessageIndex = this.messages.length - 1;
                currentMessage = this.replaceMessage(
                  currentMessageIndex,
                  currentMessage,
                  response
                );
              } else {
                currentMessage = {
                  id: currentMessageId,
                  role: 'assistant',
                  parts: [],
                  metadata: chunk.messageMetadata,
                } as unknown as TUIMessage;
                this.state.pushMessage(currentMessage);
                currentMessageIndex = this.messages.length - 1;
                this.responseByMessage.set(currentMessage, response);
              }
              break;
            }

            case 'text-start':
            case 'reasoning-start': {
              if (!currentMessage) break;
              const type = chunk.type === 'text-start' ? 'text' : 'reasoning';
              activePartIndexById[type].set(
                chunk.id,
                currentMessage.parts.length
              );
              setPart(-1, {
                type,
                text: '',
                state: 'streaming' as const,
                providerMetadata: chunk.providerMetadata,
              });
              break;
            }

            case 'text-delta':
            case 'reasoning-delta': {
              const type = chunk.type === 'text-delta' ? 'text' : 'reasoning';
              if (!currentMessage) break;

              const partIndex = findActivePart(type, chunk.id);
              if (partIndex === -1) break;

              const part = currentMessage.parts[partIndex] as {
                type: 'text' | 'reasoning';
                text: string;
                state?: 'streaming' | 'done';
              };
              setPart(partIndex, { ...part, text: part.text + chunk.delta });
              break;
            }

            case 'text-end':
            case 'reasoning-end': {
              if (!currentMessage) break;
              const type = chunk.type === 'text-end' ? 'text' : 'reasoning';

              const partIndex = findActivePart(type, chunk.id);
              if (partIndex === -1) break;
              activePartIndexById[type].delete(chunk.id);

              setPart(partIndex, {
                ...currentMessage.parts[partIndex],
                state: 'done',
              });
              break;
            }

            case 'tool-input-start': {
              if (!currentMessage) break;

              const completedPart = currentMessage.parts.find(
                (part) =>
                  'toolCallId' in part &&
                  part.toolCallId === chunk.toolCallId &&
                  'state' in part &&
                  (part.state === 'output-available' ||
                    part.state === 'output-error')
              );
              if (completedPart) break;

              const initialRawInput =
                typeof chunk.input === 'string'
                  ? chunk.input
                  : chunk.input !== undefined
                    ? JSON.stringify(chunk.input)
                    : '';

              toolRawInputByCallId[chunk.toolCallId] = initialRawInput;

              const toolPart = {
                type: `tool-${chunk.toolName}` as const,
                toolCallId: chunk.toolCallId,
                state: 'input-streaming' as const,
                input: chunk.input,
                rawInput: initialRawInput || undefined,
                providerExecuted: chunk.providerExecuted,
              };

              setPart(-1, toolPart);
              break;
            }

            case 'tool-input-delta': {
              if (!currentMessage) break;

              const toolIndex = findToolPart(chunk.toolCallId);

              const existingPart =
                toolIndex >= 0
                  ? (currentMessage.parts[toolIndex] as any)
                  : null;
              if (
                existingPart?.state === 'output-available' ||
                existingPart?.state === 'output-error'
              ) {
                break;
              }
              const previousRawInput =
                existingPart?.rawInput ??
                toolRawInputByCallId[chunk.toolCallId] ??
                '';
              const nextRawInput = `${previousRawInput}${chunk.inputTextDelta}`;
              toolRawInputByCallId[chunk.toolCallId] = nextRawInput;

              const toolName =
                chunk.toolName ?? existingPart?.type?.replace('tool-', '');
              const shouldRepair = toolName
                ? (this.shouldRepairToolInput?.(toolName) ?? true)
                : true;
              const parsedInput = shouldRepair
                ? parsePartialJson(nextRawInput, existingPart?.input)
                : existingPart?.input;

              const nextToolPart = {
                ...(existingPart ?? {
                  type: `tool-${chunk.toolName}` as const,
                  toolCallId: chunk.toolCallId,
                }),
                state: 'input-streaming' as const,
                input: parsedInput,
                rawInput: nextRawInput,
              };

              setPart(toolIndex, nextToolPart);
              break;
            }

            case 'tool-input-available': {
              if (!currentMessage) break;

              if (response.requiredToolCallIds.has(chunk.toolCallId)) break;

              delete toolRawInputByCallId[chunk.toolCallId];

              // Find existing tool part or create new one
              const existingIndex = findToolPart(chunk.toolCallId);
              const existingPart =
                existingIndex >= 0
                  ? (currentMessage.parts[existingIndex] as any)
                  : null;
              if (
                existingPart?.state === 'output-available' ||
                existingPart?.state === 'output-error'
              ) {
                break;
              }

              const toolPart = {
                type: `tool-${chunk.toolName}` as const,
                toolCallId: chunk.toolCallId,
                state: 'input-available' as const,
                input: chunk.input,
                callProviderMetadata: chunk.callProviderMetadata,
                providerExecuted: chunk.providerExecuted,
              };

              setPart(existingIndex, toolPart);

              if (
                this.activeResponse !== response ||
                response.isRetired ||
                response.abortController.signal.aborted
              ) {
                break;
              }

              if (
                this.messages.some(
                  (message) =>
                    message !== currentMessage &&
                    message.parts?.some(
                      (part) =>
                        'toolCallId' in part &&
                        part.toolCallId === chunk.toolCallId
                    )
                )
              ) {
                this.acceptsIdentifierOnlyToolResults = false;
              }

              // Trigger onToolCall callback only for client-executed tools
              // (server-executed tools have providerExecuted: true and don't need client handling)
              if (this.onToolCall && !chunk.providerExecuted) {
                const owners =
                  this.responsesByToolCallId.get(chunk.toolCallId) ??
                  new Set<ResponseRecord>();
                const existingOwners = Array.from(owners).filter(
                  (owner) => owner !== response
                );
                if (existingOwners.length > 0) {
                  this.acceptsIdentifierOnlyToolResults = false;
                  const conflictingOwner = existingOwners.find(
                    (owner) =>
                      !owner.isRetired &&
                      (owner.outcome === 'active' ||
                        (owner.outcome === 'succeeded' &&
                          (!owner.resolvedToolCallIds.has(chunk.toolCallId) ||
                            owner.pendingToolCallbacks > 0)))
                  );
                  if (conflictingOwner) {
                    // Neither response may continue once ownership is ambiguous.
                    conflictingOwner.didEvaluateContinuation = true;
                    failToolCall(
                      new Error(
                        `Tool call "${chunk.toolCallId}" is already owned by another response.`
                      )
                    );
                    break;
                  }
                }
                response.requiredToolCallIds.add(chunk.toolCallId);
                owners.add(response);
                this.responsesByToolCallId.set(chunk.toolCallId, owners);
                response.pendingToolCallbacks++;

                try {
                  this.restoredToolCalls
                    ?.get(currentMessage.id)
                    ?.delete(chunk.toolCallId);
                  const result = this.onToolCall(
                    {
                      toolCall: {
                        toolName: chunk.toolName,
                        toolCallId: chunk.toolCallId,
                        input: chunk.input,
                        dynamic: 'dynamic' in chunk ? chunk.dynamic : undefined,
                      } as InferUIMessageToolCall<TUIMessage>,
                      signal: response.abortController.signal,
                    },
                    (options) =>
                      response.isRetired
                        ? Promise.resolve()
                        : this.submitToolResult(response, options)
                  );
                  if (result) {
                    response.returnedToolCallbacks.push(
                      Promise.resolve(result)
                        .catch(failToolCall)
                        .then(() => {
                          response.pendingToolCallbacks--;
                          this.pruneDetachedResponse(response);
                        })
                    );
                  } else {
                    response.pendingToolCallbacks--;
                    this.pruneDetachedResponse(response);
                  }
                } catch (error) {
                  response.pendingToolCallbacks--;
                  failToolCall(error);
                  this.pruneDetachedResponse(response);
                }
              }
              break;
            }

            case 'data-tool-output-delta': {
              if (!currentMessage) break;

              const { toolCallId, toolName, delta } = chunk.data as {
                toolCallId: string;
                toolName: string;
                delta: string;
              };
              if (response.resolvedToolCallIds.has(toolCallId)) break;

              const toolIndex = findToolPart(toolCallId);

              const existingPart =
                toolIndex >= 0
                  ? (currentMessage.parts[toolIndex] as any)
                  : null;
              const previousRawOutput =
                existingPart?.rawOutput ??
                toolRawOutputByCallId[toolCallId] ??
                '';
              const nextRawOutput = `${previousRawOutput}${delta}`;
              toolRawOutputByCallId[toolCallId] = nextRawOutput;

              const parsedOutput = parsePartialJson(
                nextRawOutput,
                existingPart?.output
              );

              const nextToolPart = {
                ...(existingPart ?? {
                  type: `tool-${toolName}` as const,
                  toolCallId,
                  input: undefined,
                }),
                state: 'output-available' as const,
                output: parsedOutput,
                rawOutput: nextRawOutput,
                preliminary: true,
              };

              setPart(toolIndex, nextToolPart);
              break;
            }

            case 'tool-output-available': {
              if (!currentMessage) break;
              const toolIndex = findToolPart(chunk.toolCallId);

              if (toolIndex >= 0) {
                delete toolRawInputByCallId[chunk.toolCallId];
                delete toolRawOutputByCallId[chunk.toolCallId];

                const existingPart = currentMessage.parts[toolIndex] as any;
                if (response.resolvedToolCallIds.has(chunk.toolCallId)) {
                  mergeCallProviderMetadata(
                    chunk.toolCallId,
                    chunk.callProviderMetadata
                  );
                  break;
                }

                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                const { rawOutput: _ignored, ...rest } = existingPart;
                setPart(toolIndex, {
                  ...rest,
                  state: 'output-available',
                  output: chunk.output,
                  callProviderMetadata: chunk.callProviderMetadata,
                  preliminary: chunk.preliminary,
                });
                if (!chunk.preliminary) {
                  acceptServerToolResult(chunk.toolCallId);
                }
              }
              break;
            }

            case 'tool-input-error': {
              if (!currentMessage) break;
              if (response.resolvedToolCallIds.has(chunk.toolCallId)) {
                mergeCallProviderMetadata(
                  chunk.toolCallId,
                  chunk.providerMetadata
                );
                break;
              }
              delete toolRawInputByCallId[chunk.toolCallId];
              delete toolRawOutputByCallId[chunk.toolCallId];

              const toolIndex = findToolPart(chunk.toolCallId);
              const existingPart =
                toolIndex >= 0
                  ? (currentMessage.parts[toolIndex] as any)
                  : null;

              const {
                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                output: _ignoredOutput,
                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                rawOutput: _ignoredRawOutput,
                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                preliminary: _ignoredPreliminary,
                ...carryOver
              } = existingPart ?? {};

              const nextToolPart = {
                ...carryOver,
                type: `tool-${chunk.toolName}` as const,
                toolCallId: chunk.toolCallId,
                state: 'output-error' as const,
                input: undefined,
                rawInput: chunk.input ?? carryOver.rawInput,
                errorText: chunk.errorText,
                providerExecuted:
                  chunk.providerExecuted ?? carryOver.providerExecuted,
                callProviderMetadata:
                  chunk.providerMetadata ?? carryOver.callProviderMetadata,
              };

              setPart(toolIndex, nextToolPart);
              acceptServerToolResult(chunk.toolCallId);
              break;
            }

            case 'tool-output-error': {
              if (!currentMessage) break;
              if (response.resolvedToolCallIds.has(chunk.toolCallId)) {
                mergeCallProviderMetadata(
                  chunk.toolCallId,
                  chunk.providerMetadata
                );
                break;
              }

              const toolIndex = findToolPart(chunk.toolCallId);
              if (toolIndex < 0) break;

              delete toolRawInputByCallId[chunk.toolCallId];
              delete toolRawOutputByCallId[chunk.toolCallId];

              const existingPart = currentMessage.parts[toolIndex] as any;
              const {
                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                rawOutput: _ignoredRawOutput,
                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                preliminary: _ignoredPreliminary,
                // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
                output: _ignoredOutput,
                ...rest
              } = existingPart;
              setPart(toolIndex, {
                ...rest,
                state: 'output-error',
                errorText: chunk.errorText,
                providerExecuted:
                  chunk.providerExecuted ?? rest.providerExecuted,
                callProviderMetadata:
                  chunk.providerMetadata ?? rest.callProviderMetadata,
              });
              acceptServerToolResult(chunk.toolCallId);
              break;
            }

            case 'source-url': {
              if (!currentMessage) break;

              const sourcePart = {
                type: 'source-url' as const,
                sourceId: chunk.sourceId,
                url: chunk.url,
                title: chunk.title,
              };

              setPart(-1, sourcePart);
              break;
            }

            case 'source-document': {
              if (!currentMessage) break;

              const docPart = {
                type: 'source-document' as const,
                sourceId: chunk.sourceId,
                mediaType: chunk.mediaType,
                title: chunk.title,
                filename: chunk.filename,
                providerMetadata: chunk.providerMetadata,
              };

              setPart(-1, docPart);
              break;
            }

            case 'file': {
              if (!currentMessage) break;

              const filePart = {
                type: 'file' as const,
                url: chunk.url,
                mediaType: chunk.mediaType,
              };

              setPart(-1, filePart);
              break;
            }

            case 'start-step': {
              if (!currentMessage) break;

              setPart(-1, { type: 'step-start' });
              break;
            }

            case 'message-metadata': {
              if (!currentMessage) break;

              currentMessage = {
                ...currentMessage,
                metadata: chunk.messageMetadata,
              } as TUIMessage;
              currentMessage = this.replaceMessage(
                currentMessageIndex,
                currentMessage,
                response
              );
              break;
            }

            case 'error': {
              isError = true;
              const text = chunk.errorText.trim();
              throw new Error(
                tryParseErrorMessage(text) || text || 'Unknown error'
              );
            }

            case 'abort': {
              isAbort = true;
              break;
            }

            case 'finish': {
              if (currentMessage && chunk.messageMetadata !== undefined) {
                currentMessage = {
                  ...currentMessage,
                  metadata: chunk.messageMetadata,
                } as TUIMessage;
                currentMessage = this.replaceMessage(
                  currentMessageIndex,
                  currentMessage,
                  response
                );
              }
              break;
            }

            case 'data-guardrail-violation': {
              // `chunk.data` widens to `unknown` here: the chunk union also
              // carries a generic `data-${string}` member, and the literal
              // matches both, so narrowing can't pick the specific shape.
              const { fallbackResponse } = chunk.data as {
                fallbackResponse?: string;
              };
              const fallbackText =
                fallbackResponse || defaultGuardrailFallbackResponse;

              // The stream closes after a guardrail violation; keep the
              // fallback as the current message so the normal finish path runs.
              currentMessage = {
                id: currentMessage?.id || currentMessageId || this.generateId(),
                role: 'assistant',
                metadata: currentMessage?.metadata,
                parts: [
                  {
                    type: 'text',
                    text: fallbackText,
                    state: 'done',
                  },
                ],
              } as unknown as TUIMessage;
              if (currentMessageIndex >= 0) {
                currentMessage = this.replaceMessage(
                  currentMessageIndex,
                  currentMessage,
                  response
                );
                this.trackPendingToolCalls(this.messages);
              } else {
                this.state.pushMessage(currentMessage);
                currentMessageIndex = this.messages.length - 1;
                this.responseByMessage.set(currentMessage, response);
              }

              currentMessageId = currentMessage.id;
              break;
            }

            default: {
              // Handle generic data parts (data-*)
              const chunkType = (chunk as any).type as string;
              if (chunkType?.startsWith('data-') && currentMessage) {
                const dataPart = {
                  type: chunkType,
                  id: (chunk as any).id,
                  data: (chunk as any).data,
                };

                setPart(-1, dataPart);

                // Trigger onData callback
                if (this.onData) {
                  this.onData(dataPart as any);
                }
              }
            }
          }
        },
        () => {
          const { signal } = response.abortController;
          let didFinish = false;
          const finishOnce = () => {
            if (didFinish) return;
            didFinish = true;
            finish();
          };
          if (signal.aborted) {
            finishOnce();
            return;
          }
          const onAbort = () => {
            // Stop sets the status to ready after aborting, so let that run
            // before onFinish observes it.
            Promise.resolve().then(finishOnce);
          };
          signal.addEventListener('abort', onAbort, { once: true });
          Promise.all(response.returnedToolCallbacks).then(() => {
            signal.removeEventListener('abort', onAbort);
            finishOnce();
          });
        },
        (error) => finish(error)
      );
    });
  }

  private handleError(
    error: Error,
    { updateState = true }: { updateState?: boolean } = {}
  ): void {
    if (updateState) {
      this.setStatus({ status: 'error', error });
    }

    if (this.onError) {
      this.onError(error);
    }
  }

  private convertFilesToParts(
    files: FileList | FileUIPart[]
  ): Promise<FileUIPart[]> {
    if (Array.isArray(files)) {
      return Promise.resolve(files);
    }

    const promises: Array<Promise<FileUIPart>> = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      promises.push(
        this.fileToDataUrl(file).then((dataUrl) => ({
          type: 'file' as const,
          mediaType: file.type,
          filename: file.name,
          url: dataUrl,
        }))
      );
    }
    return Promise.all(promises);
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      const cleanup = () => {
        this.activeFileReaders.delete(reader);
      };
      reader.onload = () => {
        cleanup();
        resolve(reader.result as string);
      };
      reader.onerror = () => {
        cleanup();
        reject(reader.error);
      };
      reader.onabort = () => {
        cleanup();
        reject(createAbortError());
      };
      this.activeFileReaders.add(reader);
      try {
        reader.readAsDataURL(file);
      } catch (error) {
        cleanup();
        reject(error);
      }
    });
  }
}
