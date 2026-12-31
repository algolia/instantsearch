/**
 * ai-lite module - a minimal reimplementation of the 'ai' package.
 *
 * This module provides the core chat functionality needed for InstantSearch
 * without the full weight of the Vercel AI SDK.
 */

// Classes
export { AbstractChat } from './abstract-chat';
export { DefaultChatTransport, HttpChatTransport } from './transport';

// Utilities
export {
  generateId,
  isToolPart,
  lastAssistantMessageIsCompleteWithToolCalls,
  SerialJobExecutor,
  resolveValue,
  tryParseErrorMessage,
} from './utils';

// Stream parsing
export { parseJsonEventStream, processStream } from './stream-parser';

export {
  parsePartialJson,
  repairPartialJson,
  tryParseJson,
} from './parse-partial-json';

// Types
export type { ToolResultSubmissionOptions } from './types';

export type {
  // Status
  ChatPhase,
  ChatStatus,

  // Message types
  UIMessage,
  UIMessagePart,
  UIMessageChunk,
  UIDataTypes,
  UITools,
  UITool,
  ProviderMetadata,

  // Message part types
  TextUIPart,
  ReasoningUIPart,
  ToolUIPart,
  DynamicToolUIPart,
  SourceUrlUIPart,
  SourceDocumentUIPart,
  FileUIPart,
  StepStartUIPart,
  DataUIPart,

  // Inference types
  InferUIMessageMetadata,
  InferUIMessageData,
  InferUIMessageTools,
  InferUIMessageToolCall,
  InferUIMessageChunk,

  // State types
  ChatState,

  // Transport types
  ChatTransport,
  ChatRequestOptions,
  HttpChatTransportInitOptions,
  PrepareSendMessagesRequest,
  PrepareReconnectToStreamRequest,
  Resolvable,
  FetchFunction,

  // Init types
  ChatInit,
  IdGenerator,
  ChatOnErrorCallback,
  ToolResultSubmission,
  ChatOnToolCallCallback,
  ChatOnFinishCallback,
  ChatOnDataCallback,
  CreateUIMessage,
} from './types';
