/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC C — a dedicated noResults connector/widget (chat-free since POC E:
// the chat hand-off is composed, see poc-no-results-e-compose-test.ts).

import { wait } from '@instantsearch/testutils/wait';

import { createNoResultsSearchClient } from '../../../../test/poc/noResults';
import instantsearch from '../../../index.es';
import { Chat } from '../../../lib/chat';
import noResults from '../../../widgets/no-results/no-results';
import connectChat from '../../chat/connectChat';
import connectSearchBox from '../../search-box/connectSearchBox';
import connectNoResults from '../connectNoResults';

import type { UIMessage } from '../../../lib/ai-lite';

function setup({ withChat = true } = {}) {
  const chat = new Chat<UIMessage>({
    persistence: false,
    transport: {} as any,
  });
  const sendMessage = jest.fn();
  (chat as any).sendMessage = sendMessage;

  const search = instantsearch({
    indexName: 'indexName',
    searchClient: createNoResultsSearchClient(),
  });

  let refine: (query: string) => void = () => {};
  search.addWidgets([
    connectSearchBox((state) => {
      refine = state.refine;
    })({}),
    ...(withChat
      ? [
          connectChat(() => {})({
            chat,
            persistence: false,
            disableTriggerValidation: true,
          } as any),
        ]
      : []),
  ]);

  return { search, sendMessage, refine: (q: string) => refine(q) };
}

describe('POC C — connectNoResults', () => {
  test('is false before the first response and on results', async () => {
    const { search, refine } = setup();
    const states: boolean[] = [];
    search.addWidgets([
      connectNoResults(({ hasNoResults }) => states.push(hasNoResults))({}),
    ]);
    search.start();
    await wait(0);
    refine('zzz');
    await wait(0);

    // init (no results yet), first response (1 hit), 'zzz' (0 hits)
    expect(states[0]).toBe(false);
    expect(states[states.length - 1]).toBe(true);
    expect(states.slice(0, -1).every((s) => s === false)).toBe(true);
  });

  test('exposes the query that returned nothing and refinements', async () => {
    const { search, refine } = setup({ withChat: false });
    let state: any;
    search.addWidgets([connectNoResults((s) => (state = s))({})]);
    search.start();
    refine('zzz');
    await wait(0);

    // The user starts typing again: `query` is still the one that failed.
    search.mainIndex.getHelper()!.setQuery('zz');

    expect(state.hasNoResults).toBe(true);
    expect(state.query).toBe('zzz');
    expect(state.hasRefinements).toBe(false);
    expect(state).not.toHaveProperty('askChat');
  });

  test('widget: renders only on no results', async () => {
    const { search, refine } = setup();
    const container = document.createElement('div');
    search.addWidgets([noResults({ container })]);
    search.start();
    await wait(0);
    expect(container.innerHTML).toBe('');

    refine('zzz');
    await wait(0);
    expect(container.querySelector('.ais-NoResults-text')!.textContent).toBe(
      'No results for “zzz”.'
    );

    refine('apple');
    await wait(0);
    expect(container.innerHTML).toBe('');
  });
});
