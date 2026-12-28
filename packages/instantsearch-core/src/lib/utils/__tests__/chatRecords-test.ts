import { collectChatRecords, createChatRecordsStore } from '../chatRecords';

import type { ChatMessageBase, ChatToolMessage } from '../chatMessage';
import type { ChatRecord } from '../chatRecords';

const searchPart = (
  toolCallId: string,
  hits: unknown[],
  type = 'tool-algolia_search_index'
) =>
  ({
    type,
    toolCallId,
    state: 'output-available',
    input: {},
    output: { hits },
  }) as ChatToolMessage;

const assistantMessage = (id: string, parts: unknown[]) =>
  ({ id, role: 'assistant', parts }) as ChatMessageBase;

describe('createChatRecordsStore', () => {
  test('keys merged records by objectID', () => {
    const store = createChatRecordsStore();

    store.merge([
      { objectID: '1', name: 'Runner' },
      { objectID: '2', name: 'Sneaker' },
    ]);

    expect(store.getAll()).toEqual({
      1: { objectID: '1', name: 'Runner' },
      2: { objectID: '2', name: 'Sneaker' },
    });
    expect(store.get('1')).toEqual({ objectID: '1', name: 'Runner' });
    expect(store.has('2')).toBe(true);
    expect(store.get('nope')).toBeUndefined();
    expect(store.has('nope')).toBe(false);
  });

  test('lets a later merge replace a stale record', () => {
    const store = createChatRecordsStore();

    store.merge([{ objectID: '1', name: 'Runner', __queryID: 'q1' }]);
    store.merge([{ objectID: '1', name: 'Runner Pro', __queryID: 'q2' }]);

    expect(store.get('1')).toEqual({
      objectID: '1',
      name: 'Runner Pro',
      __queryID: 'q2',
    });
  });

  test('is idempotent, so re-merging the same records changes nothing', () => {
    const store = createChatRecordsStore();
    const records = [{ objectID: '1', name: 'Runner' }];

    store.merge(records);
    store.merge(records);

    expect(store.getAll()).toEqual({ 1: { objectID: '1', name: 'Runner' } });
  });

  test('skips records without a usable objectID', () => {
    const store = createChatRecordsStore();

    store.merge([
      { objectID: '1', name: 'Runner' },
      { objectID: '' },
      null,
      undefined,
      { name: 'No ID' } as unknown as ChatRecord,
    ]);

    expect(store.getAll()).toEqual({ 1: { objectID: '1', name: 'Runner' } });
  });

  test('starts empty, with no inherited keys', () => {
    const records = createChatRecordsStore().getAll();

    expect(records).toEqual({});
    expect(records.constructor).toBeUndefined();
    expect(records.__proto__).toBeUndefined();
  });

  test('stores prototype-named object IDs as own records', () => {
    const constructorRecord = {
      objectID: 'constructor',
      name: 'Constructor record',
    };
    const protoRecord = { objectID: '__proto__', name: 'Prototype record' };
    const store = createChatRecordsStore();

    store.merge([constructorRecord, protoRecord]);
    const records = store.getAll();

    expect(Object.prototype.hasOwnProperty.call(records, 'constructor')).toBe(
      true
    );
    expect(Object.prototype.hasOwnProperty.call(records, '__proto__')).toBe(
      true
    );
    expect(store.get('constructor')).toEqual(constructorRecord);
    expect(store.get('__proto__')).toEqual(protoRecord);
    expect(store.has('toString')).toBe(false);
  });

  describe('clear', () => {
    test('drops every record but keeps collecting', () => {
      const store = createChatRecordsStore();

      store.merge([{ objectID: '1', name: 'Runner' }]);
      store.clear();

      expect(store.getAll()).toEqual({});
      expect(store.get('1')).toBeUndefined();

      store.merge([{ objectID: '2', name: 'Sneaker' }]);

      expect(store.get('2')).toEqual({ objectID: '2', name: 'Sneaker' });
    });

    test('leaves a map handed out earlier alone', () => {
      const store = createChatRecordsStore();

      store.merge([{ objectID: '1', name: 'Runner' }]);
      const before = store.getAll();

      store.clear();

      expect(before).toEqual({ 1: { objectID: '1', name: 'Runner' } });
      expect(store.getAll()).toEqual({});
    });
  });
});

describe('collectChatRecords', () => {
  const compareMessage = (id: string, selectedProducts: unknown) =>
    ({
      id,
      role: 'user',
      parts: [
        { type: 'text', text: 'Compare these products: Runner vs Trail' },
      ],
      metadata: { turnContext: { selected_products: selectedProducts } },
    }) as ChatMessageBase;

  test('collects the records a comparison selection carries', () => {
    // The compare connector attaches the selected records to its user message
    // (JSON-encoded, per the Agent Studio contract), so the comparison table
    // can be built from them without the agent searching for them again.
    const store = collectChatRecords([
      compareMessage(
        '1',
        JSON.stringify([
          { objectID: '1', name: 'Runner', price: 120 },
          { objectID: '3', name: 'Trail', price: 140 },
        ])
      ),
    ]);

    expect(store.getAll()).toEqual({
      1: { objectID: '1', name: 'Runner', price: 120 },
      3: { objectID: '3', name: 'Trail', price: 140 },
    });
  });

  test('lets a record the agent re-fetched after the selection win', () => {
    const store = collectChatRecords([
      compareMessage('1', JSON.stringify([{ objectID: '1', name: 'Runner' }])),
      assistantMessage('2', [
        searchPart('search', [{ objectID: '1', name: 'Runner Pro' }]),
      ]),
    ]);

    expect(store.get('1')).toEqual({ objectID: '1', name: 'Runner Pro' });
  });

  test('ignores a malformed or absent selection', () => {
    const store = collectChatRecords([
      compareMessage('1', 'not json'),
      compareMessage('2', JSON.stringify({ objectID: 'not-an-array' })),
      compareMessage('3', JSON.stringify(['1', null, { name: 'no objectID' }])),
      compareMessage('4', undefined),
      { id: '5', role: 'user', parts: [{ type: 'text', text: 'hi' }] },
      // Only the user's own selection counts, not a look-alike on a reply.
      {
        ...assistantMessage('6', []),
        metadata: {
          turnContext: {
            selected_products: JSON.stringify([{ objectID: '9' }]),
          },
        },
      },
    ]);

    expect(store.getAll()).toEqual({});
  });

  test('combines the records of every tool call of the conversation', () => {
    const store = collectChatRecords([
      assistantMessage('1', [
        searchPart('search-1', [{ objectID: '1', name: 'Runner' }]),
        searchPart('search-2', [{ objectID: '2', name: 'Sneaker' }]),
      ]),
      assistantMessage('2', [
        searchPart('search-3', [
          { objectID: '1', name: 'Runner Pro' },
          { objectID: '3', name: 'Trail' },
        ]),
      ]),
    ]);

    // Every call contributes, and the newest copy of a record wins.
    expect(store.getAll()).toEqual({
      1: { objectID: '1', name: 'Runner Pro' },
      2: { objectID: '2', name: 'Sneaker' },
      3: { objectID: '3', name: 'Trail' },
    });
  });

  test('resolves a record a tool of an earlier turn fetched', () => {
    const store = collectChatRecords([
      assistantMessage('1', [
        searchPart('search', [{ objectID: '1', name: 'Runner' }]),
      ]),
      assistantMessage('2', [
        {
          type: 'tool-algolia_grouped_results',
          toolCallId: 'grouped',
          state: 'output-available',
          input: { groups: [{ results: [{ objectID: '1' }] }] },
          output: {},
        },
      ]),
    ]);

    expect(store.get('1')).toEqual({ objectID: '1', name: 'Runner' });
  });

  test('ignores parts that are not a completed tool call', () => {
    const store = collectChatRecords([
      assistantMessage('1', [
        { type: 'text', text: 'Here you go' },
        // Still streaming its input, so it holds no output to read.
        {
          type: 'tool-algolia_search_index',
          toolCallId: 'pending',
          state: 'input-available',
          input: { query: 'shoes' },
        },
        // Completed, but its output holds no records.
        {
          type: 'tool-algolia_memorize',
          toolCallId: 'memorize',
          state: 'output-available',
          input: {},
          output: { status: 'success' },
        },
        searchPart('search', [{ objectID: '1', name: 'Runner' }]),
      ]),
    ]);

    expect(store.getAll()).toEqual({ 1: { objectID: '1', name: 'Runner' } });
  });

  test('collects by output shape, so any tool name contributes', () => {
    // Recommend and the MCP Server's suffixed search name alike: what matters
    // is that the call returned hits.
    const store = collectChatRecords([
      assistantMessage('1', [
        searchPart(
          'search',
          [{ objectID: '1', name: 'Runner' }],
          'tool-algolia_search_index_products'
        ),
        searchPart(
          'recommend',
          [{ objectID: '2', name: 'Sneaker' }],
          'tool-algolia_recommend'
        ),
        searchPart(
          'catalog',
          [{ objectID: '3', name: 'Trail' }],
          'tool-my_own_catalog'
        ),
      ]),
    ]);

    expect(store.getAll()).toEqual({
      1: { objectID: '1', name: 'Runner' },
      2: { objectID: '2', name: 'Sneaker' },
      3: { objectID: '3', name: 'Trail' },
    });
  });

  test('merges into a store it is given, across repeated collections', () => {
    const store = createChatRecordsStore();
    const first = assistantMessage('1', [
      searchPart('search-1', [{ objectID: '1', name: 'Runner' }]),
    ]);

    expect(collectChatRecords([first], store)).toBe(store);

    // A later turn's records join the same store.
    collectChatRecords(
      [
        first,
        assistantMessage('2', [
          searchPart('search-2', [{ objectID: '2', name: 'Sneaker' }]),
        ]),
      ],
      store
    );

    expect(store.getAll()).toEqual({
      1: { objectID: '1', name: 'Runner' },
      2: { objectID: '2', name: 'Sneaker' },
    });
  });

  test('replays later messages when an earlier message is replaced', () => {
    const store = createChatRecordsStore();
    const later = assistantMessage('2', [
      searchPart('search-2', [{ objectID: '1', name: 'Newer' }]),
    ]);

    collectChatRecords(
      [
        assistantMessage('1', [
          searchPart('search-1', [{ objectID: '1', name: 'Older' }]),
        ]),
        later,
      ],
      store
    );

    collectChatRecords(
      [
        assistantMessage('1', [
          searchPart('search-1', [{ objectID: '1', name: 'Rewritten' }]),
        ]),
        later,
      ],
      store
    );

    // The unchanged later message still wins over its rewritten predecessor.
    expect(store.get('1')).toEqual({ objectID: '1', name: 'Newer' });
  });

  test('restores an earlier record when a later output is replaced', () => {
    const store = createChatRecordsStore();
    const older = assistantMessage('1', [
      searchPart('search-1', [{ objectID: '1', name: 'Older' }]),
    ]);

    collectChatRecords(
      [
        older,
        assistantMessage('2', [
          searchPart('search-2', [{ objectID: '1', name: 'Newer' }]),
        ]),
      ],
      store
    );
    collectChatRecords(
      [older, assistantMessage('2', [{ type: 'text', text: 'Redone' }])],
      store
    );

    expect(store.get('1')).toEqual({ objectID: '1', name: 'Older' });
  });

  test('retains records absent from a shortened transcript', () => {
    const store = createChatRecordsStore();
    const first = assistantMessage('1', [
      searchPart('search-1', [{ objectID: '1', name: 'Older' }]),
    ]);

    collectChatRecords(
      [
        first,
        assistantMessage('2', [
          searchPart('search-2', [
            { objectID: '1', name: 'Newer' },
            { objectID: '2', name: 'Only in removed message' },
          ]),
        ]),
      ],
      store
    );
    collectChatRecords([first], store);

    expect(store.get('1')).toEqual({ objectID: '1', name: 'Older' });
    expect(store.get('2')).toEqual({
      objectID: '2',
      name: 'Only in removed message',
    });
  });

  test('keeps records of a message that is no longer in the conversation', () => {
    // A regenerated turn drops its search call, but the record stays resolvable
    // until a newer call replaces it.
    const store = createChatRecordsStore();

    collectChatRecords(
      [
        assistantMessage('1', [
          searchPart('search', [{ objectID: '1', name: 'Runner' }]),
        ]),
      ],
      store
    );
    collectChatRecords(
      [assistantMessage('1', [{ type: 'text', text: 'Redone' }])],
      store
    );

    expect(store.get('1')).toEqual({ objectID: '1', name: 'Runner' });
  });

  test('collects a conversation restored from storage', () => {
    // The rehydration path: restored messages resolve the same records.
    const restored = JSON.parse(
      JSON.stringify([
        assistantMessage('1', [
          searchPart('search', [{ objectID: '1', name: 'Runner' }]),
        ]),
      ])
    ) as ChatMessageBase[];

    expect(collectChatRecords(restored).get('1')).toEqual({
      objectID: '1',
      name: 'Runner',
    });
  });

  test('handles a missing conversation', () => {
    expect(collectChatRecords(undefined).getAll()).toEqual({});
  });
});
