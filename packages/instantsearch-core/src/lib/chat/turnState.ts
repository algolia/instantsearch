import { findTool } from '../utils/chatMessage';

import type {
  ChatTurnState,
  ClientSideTool,
  ClientSideTools,
  ClientSideToolShouldRenderContext,
} from '../../connectors/chat/types';
import type { AbstractChat, UIMessage } from '../ai-lite';
import type { ChatMessageBase, ChatToolMessage } from '../utils/chatMessage';

type ChatTurnStateOptions<TUiMessage extends UIMessage> = {
  chat: AbstractChat<TUiMessage>;
  tools: ClientSideTools;
  onReload: (messageId?: string) => void;
  onClose: () => void;
  onNewConversation?: () => void;
  setInput?: (input: string) => void;
  open: boolean;
};

/**
 * The chat's own account of the current turn, in the shape every chat
 * component reads it from `context`.
 *
 * All of it but `showLoader` is a plain read of the chat instance, which is
 * where these are defined. `showLoader` is the one decision that also needs
 * the tool registry, and the registry lives out here with the connector — so
 * this is the layer that can answer the whole thing at once.
 */
export function getChatTurnState<TUiMessage extends UIMessage>(
  options: ChatTurnStateOptions<TUiMessage>
): ChatTurnState<TUiMessage> {
  const { chat } = options;

  return {
    turnPhase: chat.phase,
    activePart: chat.activePart,
    hasActiveReasoning: chat.hasActiveReasoning,
    isBusy: chat.isBusy,
    lastMessage: chat.lastMessage,
    showLoader: getShowLoader(options),
  };
}

/**
 * Whether the progress loader should be shown below the transcript.
 *
 * The turn's own account of its progress, `phase`, comes from the chat
 * instance. On top of that sits what only the tool registry knows: whether a
 * tool renders its input as it streams, or declines to render for the turn.
 *
 * Streaming reasoning keeps the loader up, whether or not it is rendered: its
 * collapsed disclosure is a single line of text, and the answer has not
 * started, so taking the loader away reads as the turn having stalled.
 */
function getShowLoader<TUiMessage extends UIMessage>({
  chat,
  tools,
  onReload,
  onClose,
  onNewConversation,
  setInput,
  open,
}: ChatTurnStateOptions<TUiMessage>): boolean {
  const phase = chat.phase;

  if (phase === 'idle') {
    return false;
  }
  if (phase === 'awaiting-response') {
    return true;
  }

  if (phase === 'answering') {
    return false;
  }

  const lastMessage = chat.lastMessage;
  // The progress part, not the literal last one: a trailing part that renders
  // nothing must not be the thing that decides the loader is done.
  const lastPart = chat.lastProgressPart;
  const tool = lastPart
    ? findTool<ClientSideTool>(lastPart.type, tools)
    : undefined;

  // A part its tool declines to render leaves nothing on screen, so the turn
  // still reads as in progress: keep the loader up rather than letting a
  // settled-but-invisible part terminate it. Building the context is only
  // worth it for a tool that actually declares an opinion. It is the same
  // `context` the renderer passes, minus the three fields only a view knows.
  if (tool?.shouldRender && lastPart && lastMessage) {
    const context: ClientSideToolShouldRenderContext<ChatMessageBase> = {
      messages: chat.messages,
      status: chat.status,
      turnPhase: phase,
      error: chat.error,
      open,
      activePart: chat.activePart,
      hasActiveReasoning: chat.hasActiveReasoning,
      isBusy: chat.isBusy,
      lastMessage,
      tools,
      sendMessage:
        chat.sendMessage as ClientSideToolShouldRenderContext<ChatMessageBase>['sendMessage'],
      regenerate: chat.regenerate,
      stop: chat.stop,
      setInput,
      onReload,
      onNewConversation,
      onClose,
      message: lastPart as ChatToolMessage,
      parentMessage: lastMessage,
    };

    if (tool.shouldRender(context) === false) {
      return true;
    }
  }

  if (phase === 'calling-tool') {
    return !tool?.streamInput;
  }

  return true;
}
