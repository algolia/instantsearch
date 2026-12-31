import type { ChatPhase, ChatStatus } from '../../lib/ai-lite';
import type { AbstractChat, ChatInit, UIMessage } from '../../lib/chat';
import type { ChatToolMessage } from '../../lib/utils/chatMessage';
import type { ChatRecordsStore } from '../../lib/utils/chatRecords';
import type { SendEventForHits } from '../../lib/utils/createSendEventForHits';
import type { SearchParameters } from 'algoliasearch-helper';

export type ChatRole = 'data' | 'user' | 'assistant' | 'system';

export type AddToolResult = AbstractChat<UIMessage>['addToolResult'];

export type AddToolResultWithOutput = (params: {
  output: unknown;
}) => ReturnType<AddToolResult>;

export type AddToolResultForToolCall = (
  params:
    | {
        state?: 'output-available';
        output: unknown;
        errorText?: never;
      }
    | {
        state: 'output-error';
        output?: never;
        errorText: string;
      }
) => ReturnType<AddToolResult>;

type SearchToolExtraFields = {
  [key: string]: unknown;
};

type SearchToolQueryBase = SearchToolExtraFields & {
  query: string;
  number_of_results?: number;
};

type FacetFiltersSearchToolQuery = SearchToolQueryBase & {
  facet_filters?: string[][];
};

type FacetKeysSearchToolQuery = SearchToolQueryBase & {
  facet_filters?: undefined;
  [facetKey: `facet_${string}`]: string[] | boolean | undefined;
};

/**
 * A single query of a search tool input: the query string along with its
 * refinements, either as a ready-to-use `facet_filters` array or as individual
 * `facet_<attribute>` keys.
 */
export type SearchToolQuery =
  | FacetFiltersSearchToolQuery
  | FacetKeysSearchToolQuery;

/** Search tool input holding the query and its refinements at the root. */
type SingleQuerySearchToolInput = SearchToolQuery & { queries?: undefined };

/** Search tool input nesting one or more queries in a `queries` array. */
type MultiQuerySearchToolInput = SearchToolExtraFields & {
  query?: undefined;
  facet_filters?: undefined;
  queries: SearchToolQuery[];
};

export type SearchToolInput =
  | SingleQuerySearchToolInput
  | MultiQuerySearchToolInput;

export type ApplyFiltersParams = {
  query?: string;
  facetFilters?: string[][];
  /**
   * Numeric refinements, in the Algolia `numericFilters` format
   * (e.g. `['price <= 1500']`). Only the search tool's resolved search params
   * can express these; the raw `facet_<attribute>` keys cannot.
   */
  numericFilters?: string[];
};

/**
 * The search parameters a search tool call was actually answered with, as the
 * Algolia MCP Server resolved them: after defaults, clamping and the
 * allow-list, and including parameters the model never sent.
 *
 * Read with `getResolvedSearchParams`. Absent whenever the server emits no
 * `_meta` for the tool result.
 */
export type ResolvedSearchParams = {
  query?: string;
  facetFilters?: string[][];
  numericFilters?: string[];
};

/**
 * Where the chat loader renders: as its own row after the last message
 * (`messages-end`, the default), or inside the streaming assistant message
 * (`message-inline`, falling back to a row when there is none to host it).
 */
export type ChatLoaderPosition = 'messages-end' | 'message-inline';

/**
 * What the turn is doing while the loader shows: the request is `submitted` with
 * nothing back yet, a `tool` call is in flight, `reasoning` settled before the
 * answer started, or `thinking` for anything else.
 *
 * @deprecated Use `ChatPhase`, the type of `context.turnPhase`, instead.
 */
export type ChatLoaderPhase = 'submitted' | 'tool' | 'reasoning' | 'thinking';

/**
 * The turn state the chat instance reports about itself, derived once from
 * `messages` and `status` outside the view and forwarded verbatim.
 *
 * Everything here is a pure function of state the chat already owns, which is
 * why it is computed by the chat instance rather than re-derived by whichever
 * component happens to need it. Components read these off `context`; none of
 * them should be inspecting `messages` or comparing `status` to work the same
 * answers out again.
 */
export type ChatTurnState<TMessage extends UIMessage = UIMessage> = {
  /**
   * What the current turn is doing.
   */
  turnPhase: ChatPhase;
  /**
   * The message part currently being produced, if any.
   */
  activePart?: TMessage['parts'][number];
  /**
   * Whether the turn is mid-reasoning: a reasoning part is still streaming and
   * nothing settled has followed it.
   */
  hasActiveReasoning: boolean;
  /**
   * Whether a request is in flight — the `turnPhase !== 'idle'` shorthand, so no
   * component has to re-test `status` against its two in-flight values.
   */
  isBusy: boolean;
  /**
   * The last message in the conversation, for components asking "is this row
   * the current one?".
   */
  lastMessage?: TMessage;
  /**
   * Whether to show the progress loader below the transcript.
   *
   * Decided outside the view, by the layer that owns the messages, the turn
   * phase and the tool registry the decision reads.
   */
  showLoader: boolean;
};

/**
 * Shared chat state and callbacks injected into every overridable chat
 * component by the widget. This is the component-layer analog of the templates
 * system's `params` argument: a single, consistent object every component can
 * read, regardless of which override point it plugs into.
 */
export type ChatComponentContext<TMessage extends UIMessage = UIMessage> =
  ChatTurnState<TMessage> & {
    /**
     * The messages currently in the chat.
     */
    messages: TMessage[];
    /**
     * Current chat status.
     */
    status: ChatStatus;
    /**
     * The current error, when the chat is in an error state.
     */
    error?: Error;
    /**
     * Whether the messages are being cleared (drives the clearing animation).
     */
    isClearing: boolean;
    /**
     * Whether the chat panel is open.
     */
    open: boolean;
    /**
     * Whether the chat panel is maximized.
     */
    maximized: boolean;
    /**
     * Tools registered for the assistant.
     */
    tools: ClientSideTools;
    /**
     * Send a message to the chat.
     */
    sendMessage?: AbstractChat<UIMessage>['sendMessage'];
    /**
     * Regenerate the last assistant response.
     */
    regenerate: AbstractChat<UIMessage>['regenerate'];
    /**
     * Stop the current streaming response.
     */
    stop: AbstractChat<UIMessage>['stop'];
    /**
     * Set the prompt input value.
     */
    setInput?: (input: string) => void;
    /**
     * Reload (regenerate) a message, optionally targeting a specific message id.
     */
    onReload: (messageId?: string) => void;
    /**
     * Clear the conversation and start a new one, when available.
     */
    onNewConversation?: () => void;
    /**
     * Close the chat.
     */
    onClose: () => void;
  };

/**
 * The `context` the loader receives: the shared `ChatComponentContext`, plus the
 * fields that described the turn before the shared context did.
 */
export type ChatLoaderContext<TMessage extends UIMessage = UIMessage> =
  ChatComponentContext<TMessage> & {
    /**
     * What the turn is doing right now.
     *
     * @deprecated Use `turnPhase` instead. Its values differ: `submitted` is
     * `awaiting-response`, and `tool` is `calling-tool` or `ran-tool`.
     */
    phase: ChatLoaderPhase;
    /**
     * The message the loader belongs to, when there is one.
     *
     * @deprecated Use `lastMessage` instead. It is also set while the last
     * message is the user's own, so check its `role`.
     */
    message?: TMessage;
  };

/**
 * Augments a chat component's own props with the shared `context` the widget
 * always injects. `TOwnProps` is the per-component presentational config that
 * stays at the root; `context` is the shared chat state and callbacks.
 */
export type ChatComponentPropsWithContext<
  TOwnProps = {},
  TMessage extends UIMessage = UIMessage,
> = TOwnProps & {
  context: ChatComponentContext<TMessage>;
};

/**
 * The `context` a tool layout component receives: the shared
 * `ChatComponentContext` merged with the tool's own injected data (the tool
 * `message`, event/filter callbacks, and index UI state).
 */
export type ClientSideToolContext<TMessage extends UIMessage = UIMessage> =
  ChatComponentContext<TMessage> & {
    message: ChatToolMessage;
    /**
     * The chat message the tool call belongs to. `message` is the tool part
     * itself, which carries no metadata of its own; per-turn decisions the
     * backend records on the message are read from here.
     */
    parentMessage: TMessage;
    /**
     * The records the conversation holds (fetched by tools or selected for a
     * comparison). A tool handed plain object IDs hydrates them with
     * `records.get(objectID)`.
     */
    records?: ChatRecordsStore;
    insightsEventContext?: ChatInsightsEventContext;
    indexUiState: object;
    setIndexUiState: (state: object) => void;
    addToolResult: AddToolResultWithOutput;
    applyFilters: (params: ApplyFiltersParams) => SearchParameters;
    sendEvent: SendEventForHits;
  };

/**
 * Tool layout components receive a single `context` object holding everything
 * they render from.
 */
export type ClientSideToolComponentProps<
  TMessage extends UIMessage = UIMessage,
> = {
  context: ClientSideToolContext<TMessage>;
};

/**
 * The renderer-agnostic shape of a tool layout component. Each flavor narrows
 * the return type to what its renderer produces (for example `JSX.Element`).
 */
export type ClientSideToolComponent = (
  props: ClientSideToolComponentProps
) => any;

export type ChatInsightsEventContext = {
  agentId?: string;
  instantSearchStatus?: 'idle' | 'loading' | 'stalled' | 'error';
};

/**
 * The `context` a tool's `shouldRender` predicate receives: the shared
 * `ChatComponentContext`, the tool part under consideration, and the chat
 * message that part belongs to.
 *
 * Narrower than `ClientSideToolContext` on purpose. The predicate decides
 * whether anything renders at all, and it also runs from the loader, which has
 * none of the render-time callbacks a layout component is handed.
 *
 * Three fields of the shared context are withheld too, because the predicate
 * runs where the messages and the tools live rather than in the view.
 * `maximized` is per-flavor panel state and `isClearing` drives a fade-out
 * transition, so only a renderer knows them; `showLoader` is withheld for the
 * opposite reason — it partly *depends* on this predicate, so reading it here
 * would be circular.
 */
export type ClientSideToolShouldRenderContext<
  TMessage extends UIMessage = UIMessage,
> = Omit<
  ChatComponentContext<TMessage>,
  'isClearing' | 'maximized' | 'showLoader'
> & {
  /**
   * The tool part being considered for rendering.
   */
  message: ChatToolMessage;
  /**
   * The chat message the tool part belongs to.
   */
  parentMessage: TMessage;
};

export type ClientSideTool = {
  layoutComponent?: ClientSideToolComponent;
  streamInput?: boolean;
  /**
   * Whether this tool also handles a call sent under `toolName`.
   *
   * Consulted only when no tool is registered under that exact name, so it
   * can't shadow another registration. Needed when the server names a call
   * after the registered tool: the Algolia MCP Server appends the index name,
   * so `algolia_search_index` has to answer to `algolia_search_index_products`.
   *
   * Omitted means the tool only handles its own name.
   */
  matchesToolName?: (toolName: string) => boolean;
  /**
   * Whether this tool call renders anything for the turn it belongs to.
   *
   * Receives the same `context` as `layoutComponent` minus `maximized` and
   * `isClearing`, so the decision and the rendering read identical data while
   * the connector — which owns neither of those — can still make the call.
   *
   * Returning `false` skips the part and keeps the loader up, since a part that
   * renders nothing leaves the turn looking unfinished — that lets a tool stand
   * aside for another one covering the same turn, as the search tool does for
   * the richer display-results tool. Omitted means always render.
   */
  shouldRender?: (context: ClientSideToolShouldRenderContext) => boolean;
  addToolResult: AddToolResult;
  /** Attached by the connector, one per chat; reaches `layoutComponent`. */
  records?: ChatRecordsStore;
  sendEvent?: SendEventForHits;
  insightsEventContext?: ChatInsightsEventContext;
  onToolCall?: (
    params: Parameters<
      NonNullable<ChatInit<UIMessage>['onToolCall']>
    >[0]['toolCall'] & {
      addToolResult: AddToolResultForToolCall;
      signal: AbortSignal;
    }
  ) => void | PromiseLike<void>;
  /**
   * Maximum time in milliseconds for `onToolCall` to submit a result.
   * Set to `false` to disable the timeout.
   *
   * @default 20000
   */
  timeout?: number | false;
  /**
   * Whether the default failed state shows a retry action.
   *
   * Retrying regenerates the assistant response and may execute the tool
   * again. Enable this only when repeating the operation is safe. Custom
   * layouts can implement recovery with `context.onReload`.
   *
   * @default false
   */
  retryOnError?: boolean;
  /**
   * Output reported for this tool call when a request is sent while it is still
   * waiting for a result, for example `{ confirmed: false }` for a confirmation
   * prompt. Without it, the call is reported as failed.
   *
   * This only affects what is sent: the tool keeps waiting locally, so a result
   * submitted later still lands.
   */
  cancelOutput?: (params: { toolCallId: string; input: unknown }) => unknown;
  applyFilters: (params: ApplyFiltersParams) => SearchParameters;
};
export type ClientSideTools = Record<string, ClientSideTool>;

export type UserClientSideTool = Omit<
  ClientSideTool,
  | 'addToolResult'
  | 'applyFilters'
  | 'sendEvent'
  | 'insightsEventContext'
  | 'records'
>;
export type UserClientSideTools = Record<string, UserClientSideTool>;
