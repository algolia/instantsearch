import { TAG_PLACEHOLDER } from 'instantsearch-core/internal';

import type {
  AutocompleteIndexConfig,
  UsePropGetters,
} from './createAutocompletePropGetters';
import type { Hooks } from '../../types';

type CreateAutocompleteStorageParams = Pick<
  Hooks,
  'useEffect' | 'useMemo' | 'useState'
>;

type ShowRecent = boolean | { storageKey?: string };

type UseStorageParams<TItem extends Record<string, unknown>> = {
  showRecent?: ShowRecent;
  query?: string;
  suggestionsIndexName?: string;
} & Pick<Parameters<UsePropGetters<TItem>>[0], 'indices' | 'indicesConfig'>;

/**
 * Whether two queries are the same, ignoring casing.
 */
export function isSameQuery(a: unknown, b: unknown): boolean {
  return (
    typeof a === 'string' &&
    typeof b === 'string' &&
    a.toLowerCase() === b.toLowerCase()
  );
}

export function createAutocompleteStorage({
  useEffect,
  useMemo,
  useState,
}: CreateAutocompleteStorageParams) {
  return function useStorage<TItem extends Record<string, unknown>>({
    showRecent,
    query,
    indices,
    indicesConfig,
    suggestionsIndexName,
  }: UseStorageParams<TItem>) {
    const storageKey = getRecentSearchStorageKey(showRecent);
    const storage = useMemo(
      () => createRecentSearchStorage({ storageKey }),
      [storageKey]
    );
    const [snapshot, setSnapshot] = useState(storage.getSnapshot());
    useEffect(() => {
      storage.registerUpdateListener(() => {
        setSnapshot(storage.getSnapshot());
      });
      return () => {
        storage.unregisterUpdateListener();
      };
    }, [storage]);

    if (!showRecent) {
      return {
        storage: { onAdd: () => {}, onRemove: () => {} },
        storageHits: [],
        indicesForPropGetters: indices,
        indicesConfigForPropGetters: indicesConfig,
      };
    }

    const normalizedQuery = query || '';
    const storageHits = snapshot.getAll(query).map((value) => ({
      objectID: value,
      query: value,
      __indexName: 'recent-searches',
      _highlightResult: normalizedQuery.trim()
        ? {
            query: {
              value: value.replace(
                new RegExp(
                  normalizedQuery.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&'),
                  'gi'
                ),
                (match) =>
                  `${TAG_PLACEHOLDER.highlightPreTag}${match}${TAG_PLACEHOLDER.highlightPostTag}`
              ),
            },
          }
        : { query: { matchLevel: 'none' } },
    }));

    const indicesForPropGetters = [
      {
        indexName: 'recent-searches',
        indexId: 'recent-searches',
        hits: storageHits,
      },
      ...indices.map((index) =>
        index.indexName === suggestionsIndexName
          ? {
              ...index,
              hits: index.hits.filter(
                (hit) =>
                  !storageHits.find((storageHit) =>
                    isSameQuery(storageHit.query, hit.query)
                  )
              ),
            }
          : index
      ),
    ];
    const indicesConfigForPropGetters: Array<AutocompleteIndexConfig<TItem>> = [
      {
        indexName: 'recent-searches',
        // @ts-expect-error - we know it has query as it's generated from storageHits
        getQuery: (item) => item.query,
      },
      ...indicesConfig,
    ];

    return {
      storage,
      storageHits,
      indicesForPropGetters,
      indicesConfigForPropGetters,
    };
  };
}

const LOCAL_STORAGE_KEY_TEST = 'test-localstorage-support';
const LOCAL_STORAGE_KEY = 'autocomplete-recent-searches';

function getRecentSearchStorageKey(showRecent?: ShowRecent) {
  return typeof showRecent === 'object' ? showRecent?.storageKey : undefined;
}

export function createRecentSearchStorage(showRecent?: ShowRecent) {
  return createStorage({
    limit: 5,
    storageKey: getRecentSearchStorageKey(showRecent),
  });
}

export function createStorage({
  limit = 5,
  storageKey,
}: {
  limit: number;
  storageKey?: string;
}) {
  let supported = false;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_TEST, '');
    localStorage.removeItem(LOCAL_STORAGE_KEY_TEST);
    supported = true;
  } catch {
    // localStorage is unavailable
  }
  const key = storageKey === undefined ? LOCAL_STORAGE_KEY : storageKey;
  const getItems = (): string[] => {
    if (!supported) {
      return [];
    }
    const items = window.localStorage.getItem(key);
    if (!items) {
      return [];
    }

    try {
      const parsed: unknown = JSON.parse(items);
      return Array.isArray(parsed)
        ? parsed.filter((query): query is string => typeof query === 'string')
        : [];
    } catch {
      return [];
    }
  };
  const setItems = (items: string[]) => {
    if (!supported) {
      return;
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // do nothing, this likely means the storage is full
    }
  };
  let updateListener: (() => void) | null = null;

  return {
    onAdd(query: string) {
      this.onRemove(query);
      setItems([query, ...getItems()]);
    },
    onRemove(query: string) {
      setItems(getItems().filter((q) => !isSameQuery(q, query)));

      updateListener?.();
    },
    registerUpdateListener(callback: () => void) {
      updateListener = callback;
    },
    unregisterUpdateListener() {
      updateListener = null;
    },
    getSnapshot() {
      return {
        getAll(query = ''): string[] {
          const normalizedQuery = query.toLowerCase();

          return getItems()
            .filter((q) => q.toLowerCase().includes(normalizedQuery))
            .slice(0, limit);
        },
      };
    },
  };
}
