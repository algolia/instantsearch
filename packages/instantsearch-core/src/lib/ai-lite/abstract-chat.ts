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
  outcome: ResponseOutcome;
  retired: boolean;
  requiredIds: Set<string>;
  resolvedIds: Set<string>;
  returnedCallbacks: Array<Promise<void>>;
  pendingCallbacks: number;
  notifiedFinish: boolean;
  evaluatedContinuation: boolean;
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
function isPendingToolPart<TPart>(
  candidate: TPart & {
    type?: unknown;
    toolCallId?: unknown;
    state?: unknown;
    providerExecuted?: unknown;
  }
): candidate is TPart & {
  toolCallId: string;
  state: 'input-streaming' | 'input-available';
} {
  return (
    typeof candidate.type === 'string' &&
    typeof candidate.toolCallId === 'string' &&
    (candidate.state === 'input-streaming' ||
      candidate.state === 'input-available') &&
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
  private responsesByToolCallId = new Map<string, Set<ResponseRecord>>();
  private responseByMessage = new WeakMap<TUIMessage, ResponseRecord>();
  private restoredToolCalls: Map<string, Set<string>> | undefined;
  // Once tool ownership is discarded, an identifier-only result cannot prove
  // which response generation submitted it. Scoped submissions remain safe.
  private acceptsIdentifierOnlyToolResults = true;
  private jobExecutor = new SerialJobExecutor();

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
        message.parts?.some((part) => (part as any).toolCallId !== undefined)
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
            (part as any).toolCallId !== undefined
        )
        .map((part: any) => ({
          type: part.type,
          toolCallId: part.toolCallId,
          state: part.state,
          input: part.input,
          output: part.output,
          errorText: part.errorText,
          providerExecuted: part.providerExecuted,
        }));

    const messagesSet = new Set(messages);
    const messagesById = new Map<string, TUIMessage[]>();
    messages.forEach((message) => {
      const existing = messagesById.get(message.id);
      if (existing) {
        existing.push(message);
      } else {
        messagesById.set(message.id, [message]);
      }
    });
    const normalizeForComparison = (value: unknown) =>
      JSON.parse(JSON.stringify(value));
    const rehydrationCache = new WeakMap<TUIMessage, boolean>();
    const isEquivalentRehydration = (message: TUIMessage): boolean => {
      const cached = rehydrationCache.get(message);
      if (cached !== undefined) return cached;

      const replacements = messagesById.get(message.id);
      let equivalent = false;
      if (replacements && replacements.length === 1) {
        const toolOccurrences = getToolOccurrences(message);
        const replacementToolOccurrences = getToolOccurrences(replacements[0]);
        equivalent =
          toolOccurrences.length > 0 || replacementToolOccurrences.length > 0
            ? isEqual(
                normalizeForComparison(toolOccurrences),
                normalizeForComparison(replacementToolOccurrences)
              )
            : isEqual(
                normalizeForComparison(message.parts),
                normalizeForComparison(replacements[0].parts)
              );
      }

      rehydrationCache.set(message, equivalent);
      return equivalent;
    };

    const detachedResponses = new Set<ResponseRecord>();
    this.state.messages.forEach((message) => {
      if (!messagesSet.has(message)) {
        const response = this.responseByMessage.get(message);
        if (response && !isEquivalentRehydration(message)) {
          detachedResponses.add(response);
        }
      }
    });
    const removedToolOwner = this.state.messages.some(
      (message) =>
        message.parts?.some((part) => (part as any).toolCallId !== undefined) &&
        !messagesSet.has(message) &&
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
    this.state.messages = messages;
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
        ? messagesById.get(response.messageId)?.[0]
        : undefined;
      if (message && !response.retired && !detachedResponses.has(response)) {
        this.responseByMessage.set(message, response);
      }
    });
    responses.forEach((response) => {
      if (
        detachedResponses.has(response) ||
        (response.messageId && !messagesById.has(response.messageId))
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
      // Build the user message
      let userMessagePromise: Promise<TUIMessage | undefined>;

      if (message) {
        const messageId = message.messageId || this.generateId();

        if ((message as any).parts) {
          // Full message with parts provided
          userMessagePromise = Promise.resolve({
            id: messageId,
            role: 'user',
            ...message,
          } as TUIMessage);
        } else if ((message as any).text) {
          // Build from text
          const parts: TUIMessage['parts'] = [
            { type: 'text', text: (message as any).text },
          ];

          // Add file parts if provided
          if ((message as any).files) {
            userMessagePromise = this.convertFilesToParts(
              (message as any).files
            ).then((fileParts) => {
              parts.push(...fileParts);
              return {
                id: messageId,
                role: 'user',
                parts,
                metadata: message.metadata,
              } as TUIMessage;
            });
          } else {
            userMessagePromise = Promise.resolve({
              id: messageId,
              role: 'user',
              parts,
              metadata: message.metadata,
            } as TUIMessage);
          }
        } else if ((message as any).files) {
          // Files only
          userMessagePromise = this.convertFilesToParts(
            (message as any).files
          ).then(
            (fileParts) =>
              ({
                id: messageId,
                role: 'user',
                parts: fileParts,
                metadata: message.metadata,
              }) as TUIMessage
          );
        } else {
          userMessagePromise = Promise.resolve(undefined);
        }
      } else {
        userMessagePromise = Promise.resolve(undefined);
      }

      return userMessagePromise.then((userMessage) => {
        if (userMessage) {
          this.state.pushMessage(userMessage);
        }

        return this.makeRequest({
          trigger: 'submit-message',
          messageId: userMessage?.id,
          ...options,
        });
      });
    });
  };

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
    if (this.state.status === 'error') {
      this.setStatus({ status: 'ready', error: undefined });
    }
  };

  private replaceMessage(
    index: number,
    message: TUIMessage,
    response?: ResponseRecord,
    skipSnapshot = true
  ): TUIMessage {
    this.state.replaceMessage(index, message, skipSnapshot);
    const canonicalMessage = this.messages[index] ?? message;
    if (
      response &&
      (this.messages[index] === canonicalMessage ||
        this.messages.includes(canonicalMessage))
    ) {
      this.responseByMessage.set(canonicalMessage, response);
    }
    return canonicalMessage;
  }

  private commit(
    toolCallId: string,
    terminalState: TerminalToolState,
    messageId?: string,
    response?: ResponseRecord,
    expectedMessage?: TUIMessage
  ): boolean {
    const isTargetPart = (part: TUIMessage['parts'][number]): boolean =>
      (part as any).toolCallId === toolCallId;
    const messageIndex = this.messages.findIndex(
      (message) =>
        (!messageId || message.id === messageId) &&
        (!expectedMessage || message === expectedMessage) &&
        message.parts.some(isTargetPart)
    );

    if (messageIndex === -1) return false;

    const message = this.messages[messageIndex];
    const partIndex = message.parts.findIndex(isTargetPart);
    const part = message.parts[partIndex];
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
    this.replaceMessage(messageIndex, updatedMessage, response, false);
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

        let shouldRepair;
        try {
          shouldRepair = shouldRepairRestoredPendingToolPart({
            toolName: getToolName(part),
            toolCallId: part.toolCallId,
            input: (part as any).input,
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
        if (!isPendingToolPart(part)) return;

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
        input: (part as any).input,
      });
    } catch {
      // A throwing resolver is treated as declining to provide an output.
    }

    return cancellation
      ? { state: 'output-available', output: cancellation.output }
      : { state: 'output-error', errorText: TOOL_CALL_CANCELLED_ERROR_TEXT };
  }

  private continueResponse(response?: ResponseRecord): Promise<void> {
    if (response) {
      this.pruneDetachedResponse(response);
      if (
        response.retired ||
        response.outcome !== 'succeeded' ||
        response.requiredIds.size === 0 ||
        Array.from(response.requiredIds).some(
          (toolCallId) => !response.resolvedIds.has(toolCallId)
        ) ||
        !response.notifiedFinish ||
        response.evaluatedContinuation
      ) {
        return Promise.resolve();
      }
      response.evaluatedContinuation = true;
    }

    if (!this.sendAutomaticallyWhen) return Promise.resolve();

    return Promise.resolve()
      .then(() =>
        this.sendAutomaticallyWhen!({
          messages: this.messages,
        })
      )
      .then((shouldSend) => {
        if (response) {
          this.pruneDetachedResponse(response);
          if (response.retired) return undefined;
        }
        return shouldSend
          ? this.makeRequest({ trigger: 'submit-message' })
          : undefined;
      })
      .catch((error) => {
        if (response) {
          this.pruneDetachedResponse(response);
          if (response.retired) return;
          this.handleError(error as Error, {
            updateState: this.latestResponse === response,
          });
          return;
        }
        this.handleError(error as Error);
      });
  }

  private retireResponse(response: ResponseRecord): void {
    if (response.retired) return;

    response.retired = true;
    response.evaluatedContinuation = true;

    if (this.activeResponse === response) {
      response.outcome = 'aborted';
      this.activeResponse = null;
      response.abortController.abort();
      this.setStatus({ status: 'ready' });
    }
  }

  private pruneDetachedResponse(response: ResponseRecord): void {
    if (!response.retired) {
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
    if (response.pendingCallbacks > 0) return;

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
    if (response?.retired) return Promise.resolve();

    const commitResult = (): Promise<void> => {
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

      if (response?.requiredIds.has(options.toolCallId)) {
        response.resolvedIds.add(options.toolCallId);
      }
      return this.continueResponse(response);
    };

    if (
      response &&
      (this.activeResponse === response ||
        response.outcome !== 'succeeded' ||
        response.evaluatedContinuation)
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
          (part) => (part as any).toolCallId === options.toolCallId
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
      return this.continueResponse();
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
        (part) => (part as any).toolCallId === options.toolCallId
      ) === true;
    if (!hasToolCall(message)) {
      return Promise.resolve();
    }

    const response = this.responseByMessage.get(message);
    const currentMessage = this.messages.includes(message)
      ? message
      : response && !response.retired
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
    if (this.activeResponse) {
      const response = this.activeResponse;
      response.outcome = 'aborted';
      this.activeResponse = null;
      response.abortController.abort();
    }
    this.setStatus({ status: 'ready' });
    return Promise.resolve();
  };

  private makeRequest(
    options: {
      trigger: 'submit-message' | 'regenerate-message';
      messageId?: string;
    } & ChatRequestOptions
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

    return this.consume((abortSignal) =>
      this.transport!.sendMessages({
        chatId: this.id,
        messages,
        abortSignal,
        trigger: options.trigger,
        messageId: options.messageId,
        headers: options.headers,
        body: options.body,
        requestMetadata: options.metadata,
      })
    );
  }

  private consume(
    createStream: (
      abortSignal: AbortSignal
    ) => Promise<ReadableStream<InferUIMessageChunk<TUIMessage>> | null>
  ): Promise<void> {
    if (this.activeResponse) {
      this.activeResponse.outcome = 'aborted';
      this.activeResponse.abortController.abort();
    }
    const response: ResponseRecord = {
      abortController: new AbortController(),
      outcome: 'active',
      retired: false,
      requiredIds: new Set(),
      resolvedIds: new Set(),
      returnedCallbacks: [],
      pendingCallbacks: 0,
      notifiedFinish: false,
      evaluatedContinuation: false,
    };
    this.activeResponse = response;
    this.latestResponse = response;
    this.setStatus({ status: 'submitted' });

    return createStream(response.abortController.signal).then(
      (stream) => {
        if (this.activeResponse === response) {
          if (stream) return this.processStream(stream, response);
          response.outcome = 'succeeded';
          this.activeResponse = null;
          this.setStatus({ status: 'ready' });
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
        (part) => (part as any).toolCallId === toolCallId
      );
    const findActivePart = (type: 'text' | 'reasoning', id: string): number => {
      const index = activePartIndexById[type].get(id);
      if (index === undefined) return -1;
      const part = currentMessage!.parts[index];
      return part?.type === type && part.state === 'streaming' ? index : -1;
    };
    const snapshot = <T>(value: T): T =>
      value === undefined ? value : this.state.snapshot(value);
    const setPart = (index: number, part: any): void => {
      const parts = [...currentMessage!.parts];
      parts[index < 0 ? parts.length : index] = part;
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
        callProviderMetadata:
          snapshot(metadata) ?? existingPart.callProviderMetadata,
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
      if ((response.retired && !allowRetired) || response.notifiedFinish) {
        return;
      }
      response.notifiedFinish = true;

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
      const wasRetired = response.retired;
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
    // from `requiredIds` also keeps the turn from auto-continuing on
    // the server's behalf — a turn made of server-executed tool calls is
    // already complete, and resending it would repeat the whole answer.
    const acceptServerToolResult = (toolCallId: string): void => {
      if (response.requiredIds.delete(toolCallId)) {
        response.resolvedIds.add(toolCallId);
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
        resolve(isAbort || error ? undefined : this.continueResponse(response));
      };

      processStream<UIMessageChunk>(
        stream as ReadableStream<UIMessageChunk>,
        // eslint-disable-next-line complexity
        (chunk) => {
          if (this.activeResponse !== response || response.retired) return;

          if (currentMessageId) {
            // The message only moves when the state list is replaced; check the
            // cached index first instead of scanning the whole transcript per delta.
            if (
              currentMessageIndex < 0 ||
              this.messages[currentMessageIndex]?.id !== currentMessageId
            ) {
              currentMessageIndex = this.messages.findIndex(
                (message) => message.id === currentMessageId
              );
            }
            if (currentMessageIndex === -1) {
              this.pruneDetachedResponse(response);
              return;
            }
            currentMessage = this.messages[currentMessageIndex];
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
                if (
                  lastMessage.parts.some(
                    (part) => (part as any).toolCallId !== undefined
                  )
                ) {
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
                  metadata: snapshot(chunk.messageMetadata),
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
                providerMetadata: snapshot(chunk.providerMetadata),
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
                  (part as any).toolCallId === chunk.toolCallId &&
                  ((part as any).state === 'output-available' ||
                    (part as any).state === 'output-error')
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
                input: snapshot(chunk.input),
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
              const shouldRepair =
                !toolName || (this.shouldRepairToolInput?.(toolName) ?? true);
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

              if (response.requiredIds.has(chunk.toolCallId)) break;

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

              const toolInput = snapshot(chunk.input);
              const toolPart = {
                type: `tool-${chunk.toolName}` as const,
                toolCallId: chunk.toolCallId,
                state: 'input-available' as const,
                input: toolInput,
                callProviderMetadata: snapshot(chunk.callProviderMetadata),
                providerExecuted: chunk.providerExecuted,
              };

              setPart(existingIndex, toolPart);

              if (
                this.messages.some(
                  (message) =>
                    message !== currentMessage &&
                    message.parts?.some(
                      (part) => (part as any).toolCallId === chunk.toolCallId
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
                      !owner.retired &&
                      (owner.outcome === 'active' ||
                        (owner.outcome === 'succeeded' &&
                          (!owner.resolvedIds.has(chunk.toolCallId) ||
                            owner.pendingCallbacks > 0)))
                  );
                  if (conflictingOwner) {
                    // Neither response may continue once ownership is ambiguous.
                    conflictingOwner.evaluatedContinuation = true;
                    failToolCall(
                      new Error(
                        `Tool call "${chunk.toolCallId}" is already owned by another response.`
                      )
                    );
                    break;
                  }
                }
                response.requiredIds.add(chunk.toolCallId);
                owners.add(response);
                this.responsesByToolCallId.set(chunk.toolCallId, owners);
                response.pendingCallbacks++;

                try {
                  this.restoredToolCalls
                    ?.get(currentMessage.id)
                    ?.delete(chunk.toolCallId);
                  const result = this.onToolCall(
                    {
                      toolCall: {
                        toolName: chunk.toolName,
                        toolCallId: chunk.toolCallId,
                        input: snapshot(toolInput),
                        dynamic: (chunk as any).dynamic,
                      } as InferUIMessageToolCall<TUIMessage>,
                      signal: response.abortController.signal,
                    },
                    (options) =>
                      response.retired
                        ? Promise.resolve()
                        : this.submitToolResult(response, options)
                  );
                  if (result) {
                    response.returnedCallbacks.push(
                      Promise.resolve(result)
                        .catch(failToolCall)
                        .then(() => {
                          response.pendingCallbacks--;
                          this.pruneDetachedResponse(response);
                        })
                    );
                  } else {
                    response.pendingCallbacks--;
                    this.pruneDetachedResponse(response);
                  }
                } catch (error) {
                  response.pendingCallbacks--;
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
              if (response.resolvedIds.has(toolCallId)) break;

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
                if (response.resolvedIds.has(chunk.toolCallId)) {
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
                  output: snapshot(chunk.output),
                  callProviderMetadata: snapshot(chunk.callProviderMetadata),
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
              if (response.resolvedIds.has(chunk.toolCallId)) {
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
                rawInput: snapshot(chunk.input) ?? carryOver.rawInput,
                errorText: chunk.errorText,
                providerExecuted:
                  chunk.providerExecuted ?? carryOver.providerExecuted,
                callProviderMetadata:
                  snapshot(chunk.providerMetadata) ??
                  carryOver.callProviderMetadata,
              };

              setPart(toolIndex, nextToolPart);
              acceptServerToolResult(chunk.toolCallId);
              break;
            }

            case 'tool-output-error': {
              if (!currentMessage) break;
              if (response.resolvedIds.has(chunk.toolCallId)) {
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
                  snapshot(chunk.providerMetadata) ?? rest.callProviderMetadata,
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
                providerMetadata: snapshot(chunk.providerMetadata),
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
                metadata: snapshot(chunk.messageMetadata),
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
                  metadata: snapshot(chunk.messageMetadata),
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

                setPart(-1, snapshot(dataPart));

                // Trigger onData callback
                if (this.onData) {
                  this.onData(dataPart as any);
                }
              }
            }
          }
        },
        () => Promise.all(response.returnedCallbacks).then(() => finish()),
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
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}
