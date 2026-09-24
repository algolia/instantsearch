/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC C — a dedicated noResults connector/widget with a chat hand-off.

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

  test('askChat() sends the query that returned nothing', async () => {
    const { search, refine, sendMessage } = setup();
    let state: any;
    search.addWidgets([connectNoResults((s) => (state = s))({})]);
    search.start();
    refine('zzz');
    await wait(0);

    // The user starts typing again before clicking: the query that returned
    // nothing is still what gets sent.
    search.mainIndex.getHelper()!.setQuery('zz');

    expect(state.canAskChat).toBe(true);
    state.askChat();
    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      { headers: { 'x-algolia-referer': 'no-results' } }
    );
  });

  test('askChat({ message }) can build the message from the search state', async () => {
    const { search, refine, sendMessage } = setup();
    let state: any;
    search.addWidgets([connectNoResults((s) => (state = s))({})]);
    search.start();
    refine('zzz');
    await wait(0);

    state.askChat({
      message: ({ query }: { query: string }) =>
        `Find me something like ${query}`,
    });
    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'Find me something like zzz' },
      expect.anything()
    );
  });

  test('without a chat, it is a plain no-results state', async () => {
    const { search, refine } = setup({ withChat: false });
    let state: any;
    search.addWidgets([connectNoResults((s) => (state = s))({})]);
    search.start();
    refine('zzz');
    await wait(0);

    expect(state.hasNoResults).toBe(true);
    expect(state.canAskChat).toBe(false);
    expect(state.askChat()).toBe(false);
  });

  test('widget: renders the CTA only on no results', async () => {
    const { search, refine, sendMessage } = setup();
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
    container
      .querySelector<HTMLButtonElement>('.ais-NoResults-askChatButton')!
      .click();
    expect(sendMessage).toHaveBeenCalledTimes(1);

    refine('apple');
    await wait(0);
    expect(container.innerHTML).toBe('');
  });
});
