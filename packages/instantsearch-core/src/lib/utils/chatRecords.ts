import { isPartTool } from './chatMessage';

import type { ChatMessageBase } from './chatMessage';

/** A record as a tool returned it, before any display-time annotation. */
export type ChatRecord = Record<string, unknown> & { objectID: string };

export type ChatRecords = Record<string, ChatRecord>;

/**
 * The records the conversation holds, keyed by `objectID`: what the chat's
 * tools fetched plus what the shopper selected for a comparison — the shared
 * lookup between the tools that search and the tools handed only identifiers.
 */
export type ChatRecordsStore = {
  get: (objectID: string) => ChatRecord | undefined;
  has: (objectID: string) => boolean;
  /** The current map, not a copy — read-only, and replaced by `clear()`. */
  getAll: () => ChatRecords;
  /** Last write wins per `objectID`; records without one are skipped. */
  merge: (records: Array<ChatRecord | null | undefined>) => void;
  clear: () => void;
};

const createRecords = (): ChatRecords => Object.create(null) as ChatRecords;

const hasOwn = (records: ChatRecords, objectID: string) =>
  Object.prototype.hasOwnProperty.call(records, objectID);

export function createChatRecordsStore(): ChatRecordsStore {
  let records = createRecords();

  return {
    get: (objectID) =>
      hasOwn(records, objectID) ? records[objectID] : undefined,
    has: (objectID) => hasOwn(records, objectID),
    getAll: () => records,
    merge: (contributed) => {
      contributed.forEach((record) => {
        if (
          record &&
          typeof record.objectID === 'string' &&
          record.objectID !== ''
        ) {
          records[record.objectID] = record;
        }
      });
    },
    clear: () => {
      records = createRecords();
    },
  };
}

/**
 * Turn-context key under which the compare connector attaches the shopper's
 * selection to its user message (`metadata.turnContext.selected_products`), as
 * a JSON-encoded array of records — the Agent Studio comparison contract.
 */
const SELECTED_PRODUCTS_KEY = 'selected_products';

/**
 * The records a user message carries as a comparison selection, or `[]` when
 * it carries none. The payload is client-authored, so anything unexpected
 * (not JSON, not an array) is treated as "no records" rather than thrown.
 */
function selectedRecords(message: ChatMessageBase): ChatRecord[] {
  if (message.role !== 'user') {
    return [];
  }

  const turnContext = (
    message.metadata as
      | { turnContext?: Record<string, unknown> | null }
      | undefined
      | null
  )?.turnContext;
  const raw = turnContext?.[SELECTED_PRODUCTS_KEY];

  if (typeof raw !== 'string') {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatRecord[]) : [];
  } catch {
    return [];
  }
}

/**
 * Collects into `store` the records of every completed tool call in `messages`
 * whose output holds `hits`, plus the records a user message carries as a
 * comparison selection. Matching on the output rather than on a tool name
 * means any tool that fetches records contributes them by returning them; the
 * selection counts because the compare flow already hands the agent the very
 * records it is asked to compare, so the table can be built from them without
 * a search round-trip.
 *
 * Idempotent, so it can re-run over the whole conversation on every update:
 * streaming deltas and a conversation restored from storage are one code path.
 * Later messages win per `objectID`, so a record the agent re-fetched after the
 * selection replaces the selected copy.
 */
type CollectState = {
  records: ChatRecords;
  messages: ChatMessageBase[];
  entries: Array<Map<string, ChatRecord>>;
  occurrences: Map<string, Array<{ index: number; record: ChatRecord }>>;
};

const collectStates = new WeakMap<ChatRecordsStore, CollectState>();

function getMessageRecords(message: ChatMessageBase): Map<string, ChatRecord> {
  const records = new Map<string, ChatRecord>();
  const addRecords = (candidates: Array<ChatRecord | null | undefined>) => {
    candidates.forEach((record) => {
      if (
        record &&
        typeof record.objectID === 'string' &&
        record.objectID !== ''
      ) {
        records.set(record.objectID, record);
      }
    });
  };

  addRecords(selectedRecords(message));

  message.parts.forEach((part) => {
    if (!isPartTool(part) || part.state !== 'output-available') {
      return;
    }

    const { hits } = (part.output ?? {}) as { hits?: ChatRecord[] };

    if (Array.isArray(hits)) {
      addRecords(hits);
    }
  });

  return records;
}

export function collectChatRecords(
  messages: ChatMessageBase[] | undefined,
  store: ChatRecordsStore = createChatRecordsStore()
): ChatRecordsStore {
  if (!messages) {
    return store;
  }

  const currentRecords = store.getAll();
  let state = collectStates.get(store);
  if (!state || state.records !== currentRecords) {
    state = {
      records: currentRecords,
      messages: [],
      entries: [],
      occurrences: new Map(),
    };
    collectStates.set(store, state);
  }

  const previousMessages = state.messages;
  const commonLength = Math.min(previousMessages.length, messages.length);
  let firstChanged = 0;
  while (
    firstChanged < commonLength &&
    previousMessages[firstChanged] === messages[firstChanged]
  ) {
    firstChanged += 1;
  }

  if (
    firstChanged === messages.length &&
    messages.length === previousMessages.length
  ) {
    return store;
  }

  const affected = new Set<string>();

  for (let index = firstChanged; index < state.entries.length; index += 1) {
    state.entries[index].forEach((_record, objectID) => {
      affected.add(objectID);
      const occurrences = state.occurrences.get(objectID);
      if (!occurrences) return;
      const remaining = occurrences.filter(
        (occurrence) => occurrence.index !== index
      );
      if (remaining.length === 0) {
        state.occurrences.delete(objectID);
      } else {
        state.occurrences.set(objectID, remaining);
      }
    });
  }

  const entries = state.entries.slice(0, firstChanged);
  for (let index = firstChanged; index < messages.length; index += 1) {
    const records = getMessageRecords(messages[index]);
    entries.push(records);
    records.forEach((record, objectID) => {
      affected.add(objectID);
      const occurrences = state.occurrences.get(objectID) ?? [];
      occurrences.push({ index, record });
      state.occurrences.set(objectID, occurrences);
    });
  }

  state.messages = messages.slice();
  state.entries = entries;

  const recordsToMerge: ChatRecord[] = [];
  affected.forEach((objectID) => {
    const occurrences = state.occurrences.get(objectID);
    if (!occurrences || occurrences.length === 0) {
      return;
    }
    const lastRecord = occurrences[occurrences.length - 1].record;
    if (store.get(objectID) !== lastRecord) {
      recordsToMerge.push(lastRecord);
    }
  });
  if (recordsToMerge.length > 0) {
    store.merge(recordsToMerge);
  }

  return store;
}
