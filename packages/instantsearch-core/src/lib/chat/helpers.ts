import { isPartText } from '../utils/chatMessage';
import { startsWith } from '../utils/startsWith';

import type {
  ApplyFiltersParams,
  ClientSideToolShouldRenderContext,
  ResolvedSearchParams,
  SearchToolInput,
  SearchToolQuery,
} from '../../connectors/chat/types';
import type { ChatMessageBase } from '../utils/chatMessage';

export const PROMPT_SHORTCUT_DECLINE_CODES = [
  'prompt_shortcut_unavailable',
  'prompt_shortcut_missing_value',
];

/**
 * The shape `getResolvedSearchParams` needs from a chat message: just its
 * parts, structurally. Kept local so the lookup works against any message
 * list, including one whose data-part registry does not declare
 * `tool-output-metadata`.
 */
type ChatMessageWithParts = {
  parts?: ReadonlyArray<{ type: string; data?: unknown }>;
};

/**
 * Whether a user message has nothing to show, so the transcript renders no
 * bubble for it and the shopper goes straight to the answer.
 *
 * That is a message whose text is empty — a silent prompt shortcut, which
 * Agent Studio persists without display text — or whose text is still the
 * shortcut sentinel the entry point sent (`metadata.promptShortcut.sentinel`)
 * while the server's resolved text is on its way. Any non-text part keeps the
 * message visible.
 */
export const isSilentUserMessage = (message: ChatMessageBase): boolean => {
  if (message.role !== 'user') {
    return false;
  }
  const sentinel = (
    message.metadata as { promptShortcut?: { sentinel?: unknown } } | undefined
  )?.promptShortcut?.sentinel;

  return message.parts.every((part) => {
    if (!isPartText(part)) {
      return false;
    }
    const text = part.text.trim();
    return !text || (typeof sentinel === 'string' && text === sentinel);
  });
};

export function isReasoningPartActive(
  parts: ChatMessageBase['parts'],
  index: number
): boolean {
  const part = parts[index];

  if (part?.type !== 'reasoning' || part.state !== 'streaming') {
    return false;
  }

  for (let laterIndex = index + 1; laterIndex < parts.length; laterIndex++) {
    const laterPart = parts[laterIndex];
    if (laterPart.type !== 'reasoning' || laterPart.state === 'streaming') {
      return false;
    }
  }

  return true;
}

/**
 * Whether a text part renders nothing. `text-start` creates the part before its
 * first delta, and `<context>` wrappers are a shim `ChatMessage` also drops.
 */
export const isPartTextEmpty = (
  part: Extract<ChatMessageBase['parts'][number], { type: 'text' }>
): boolean => {
  return (
    !part.text.trim() ||
    (part.text.startsWith('<context>') && part.text.endsWith('</context>'))
  );
};

/**
 * Whether a part says something about the turn's progress. Data parts and
 * unwritten text parts render nothing, so reading them would answer "what is
 * this turn doing" with a part that changed nothing on screen.
 */
export const isPartProgressSignal = (
  part: ChatMessageBase['parts'][number]
): boolean =>
  !startsWith(part.type, 'data-') &&
  (!isPartText(part) || !isPartTextEmpty(part));

export const findLastProgressPart = (
  parts: ChatMessageBase['parts'] | undefined
): ChatMessageBase['parts'][number] | undefined => {
  if (!parts) {
    return undefined;
  }

  for (let index = parts.length - 1; index >= 0; index--) {
    const part = parts[index];
    if (isPartProgressSignal(part)) {
      return part;
    }
  }

  return undefined;
};

const FACET_KEY_PREFIX = 'facet_';

/**
 * A numeric facet value as the Algolia MCP Server emits it: an operator
 * followed by a number (`'<=1500'`). Mirrors that server's own
 * `NUMERIC_FILTER_REGEX` so the two sides cannot drift.
 */
const NUMERIC_FACET_VALUE = /^(<=|>=|=|!=|<|>)\s*(-?\d+(\.\d+)?)$/;

const isNumericFacetValues = (values: string[]): boolean =>
  values.length > 0 && values.every((value) => NUMERIC_FACET_VALUE.test(value));

/**
 * The key the Algolia MCP Server attaches its resolved search parameters under,
 * on the tool result's `_meta`. Agent Studio forwards this one key to the
 * browser by allowlist, as a `data-tool-output-metadata` part correlated by
 * `toolCallId`.
 *
 * These params are the filters the server actually searched with, after
 * defaults, clamping and the allow-list — including ones the model never saw.
 * That makes them exact where the raw `facet_` keys are ambiguous.
 */
const RESOLVED_SEARCH_PARAMS_META_KEY = 'com.algolia/resolved-search-params';

const TOOL_OUTPUT_METADATA_PART_TYPE = 'data-tool-output-metadata';

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const RESOLVED_SEARCH_PARAMS_KEYS = [
  'query',
  'facetFilters',
  'numericFilters',
] as const;

/**
 * Recognizes a single resolved-params bag by shape.
 *
 * The server attaches the same `_meta` key in three shapes: one bag for a
 * single-index search, one bag per variation (an array) for a bulk search, and
 * a per-index map for a multi-index search. Only the single bag can be read
 * here. An array or a map parses to nothing, and an empty bag would still beat
 * the raw `facet_` keys and search with the query alone — so the other two
 * shapes are left to the fallback path instead.
 */
const isResolvedSearchParamsBag = (
  value: unknown
): value is Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  RESOLVED_SEARCH_PARAMS_KEYS.some((key) => key in value);

/**
 * Reads the resolved search params a search tool call was answered with.
 *
 * The metadata arrives as a transient data part next to the tool call. It is
 * read from `messages` rather than through `onData` because the chat retains
 * every `data-*` part on the message, which covers the live and the replayed
 * conversation with one path. Returns `undefined` when the part is absent —
 * the case whenever the server does not emit `_meta` — or when its value is
 * not a single params bag, so that the caller falls back to the raw
 * `facet_` keys instead of searching with no filters at all.
 */
export const getResolvedSearchParams = (
  messages: readonly ChatMessageWithParts[] | undefined,
  toolCallId: string | undefined
): ResolvedSearchParams | undefined => {
  if (!messages || !toolCallId) {
    return undefined;
  }

  // Newest first: a re-answered tool call should win over its earlier result.
  for (let i = messages.length - 1; i >= 0; i--) {
    const parts = messages[i]?.parts;

    if (!Array.isArray(parts)) {
      continue;
    }

    for (let j = parts.length - 1; j >= 0; j--) {
      const part = parts[j];

      if (!part || part.type !== TOOL_OUTPUT_METADATA_PART_TYPE) {
        continue;
      }

      const data = part.data as
        | { toolCallId?: string; metadata?: Record<string, unknown> }
        | undefined;

      if (data?.toolCallId !== toolCallId) {
        continue;
      }

      const resolved = data.metadata?.[RESOLVED_SEARCH_PARAMS_META_KEY];

      if (!isResolvedSearchParamsBag(resolved)) {
        continue;
      }

      // Algolia reads a plain string entry as its own group, and the search
      // tool's schema accepts that mixed form
      // (`['category:Books', ['author:Alice', 'author:Bob']]`), so a flat
      // entry is a normal producer output.
      const facetFilters = Array.isArray(resolved.facetFilters)
        ? resolved.facetFilters
            .map((entry) => (typeof entry === 'string' ? [entry] : entry))
            .filter(isStringArray)
        : undefined;
      const numericFilters = isStringArray(resolved.numericFilters)
        ? resolved.numericFilters
        : undefined;

      return {
        query: typeof resolved.query === 'string' ? resolved.query : undefined,
        facetFilters:
          facetFilters && facetFilters.length > 0 ? facetFilters : undefined,
        numericFilters:
          numericFilters && numericFilters.length > 0
            ? numericFilters
            : undefined,
      };
    }
  }

  return undefined;
};

const getSearchToolQuery = (
  input: SearchToolInput | undefined
): SearchToolQuery | undefined => {
  if (!input) {
    return undefined;
  }

  return Array.isArray(input.queries)
    ? input.queries[0]
    : (input as SearchToolQuery);
};

const getFacetFilters = (
  query: SearchToolQuery | undefined
): string[][] | undefined => {
  if (!query) {
    return undefined;
  }

  if (Array.isArray(query.facet_filters)) {
    return query.facet_filters;
  }

  const facetFilters = Object.entries(query).reduce<string[][]>(
    (acc, [key, value]) => {
      if (!startsWith(key, FACET_KEY_PREFIX)) {
        return acc;
      }

      const attribute = key.slice(FACET_KEY_PREFIX.length);

      if (!attribute) {
        return acc;
      }

      // A boolean facet arrives as a primitive, not an array.
      if (typeof value === 'boolean') {
        acc.push([`${attribute}:${value}`]);
        return acc;
      }

      if (!Array.isArray(value)) {
        return acc;
      }

      const values = value.filter(
        (item): item is string => typeof item === 'string'
      );

      if (values.length === 0) {
        return acc;
      }

      // A numeric facet needs a numeric refinement, which this shape cannot
      // express. `price:<=1500` would refine on a value no record holds, so the
      // search would quietly return the wrong results. Dropping it loses the
      // filter instead, which the user can see. Where the tool's resolved
      // search params are available, `getResolvedSearchParams` applies the
      // numeric refinement properly and this path is not reached.
      if (isNumericFacetValues(values)) {
        return acc;
      }

      acc.push(values.map((item) => `${attribute}:${item}`));

      return acc;
    },
    []
  );

  return facetFilters.length > 0 ? facetFilters : undefined;
};

/**
 * Extracts the refinements a search tool searched with, in the shape
 * `applyFilters` expects.
 *
 * The default search tool provides a ready-to-use `facet_filters` array. The
 * Algolia MCP Server search tool instead expresses refinements as individual
 * `facet_<attribute>` keys (e.g. `facet_categories: ['Books', 'Toys']`), which
 * are converted here into `[['attribute:value']]`.
 *
 * Pass `resolved` (from `getResolvedSearchParams`) to use the filters the
 * server actually searched with instead of re-deriving them from the raw keys.
 * That is the only way to apply a numeric refinement.
 */
export const getApplyFiltersParamsFromToolInput = (
  input: SearchToolInput | undefined,
  resolved?: ResolvedSearchParams
): ApplyFiltersParams => {
  const query = getSearchToolQuery(input);

  // The resolved params are what the server actually searched with, so they win
  // wherever they exist. Only they can express a numeric refinement: a numeric
  // facet and a string facet whose value is literally `'<=1500'` are identical
  // in the raw `facet_` keys.
  if (resolved) {
    return {
      query: resolved.query ?? query?.query,
      facetFilters: resolved.facetFilters,
      numericFilters: resolved.numericFilters,
    };
  }

  return {
    query: query?.query,
    facetFilters: getFacetFilters(query),
  };
};

/**
 * Whether the agent handed the turn to the Grouped Results tool for this
 * message, i.e. that tool renders the records and the search tool must not.
 *
 * The backend sets exactly one of the two flags, depending on which tool name
 * the agent was configured with: `groupedResultsEnabled` for
 * `algolia_grouped_results`, `displayResultsEnabled` for agents still on the
 * legacy `algolia_display_results`.
 */
type GroupedResultsFlags = {
  groupedResultsEnabled?: boolean;
  displayResultsEnabled?: boolean;
};

export const isGroupedResultsEnabled = (metadata: unknown) =>
  (metadata as GroupedResultsFlags | undefined)?.groupedResultsEnabled ===
    true ||
  (metadata as GroupedResultsFlags | undefined)?.displayResultsEnabled === true;

/**
 * `shouldRender` for the search tool: it presents its own records only on turns
 * the agent did not hand to the Grouped Results tool, which would otherwise
 * present the same records a second time.
 */
export const shouldSearchToolRenderResults = ({
  parentMessage,
}: ClientSideToolShouldRenderContext) =>
  !isGroupedResultsEnabled(parentMessage.metadata);
