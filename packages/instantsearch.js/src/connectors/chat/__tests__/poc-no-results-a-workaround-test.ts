/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC A — "no results → chat" with today's public APIs only (no library change).

import { wait } from '@instantsearch/testutils/wait';

import instantsearch from '../../../index.es';
import { Chat } from '../../../lib/chat';
import connectHits from '../../hits/connectHits';
import connectSearchBox from '../../search-box/connectSearchBox';
import connectChat from '../connectChat';
import connectChatTrigger from '../connectChatTrigger';

import { createNoResultsSearchClient } from '../../../../test/poc/noResults';

import type { UIMessage } from '../../../lib/ai-lite';

function setup() {
  const chat = new Chat<UIMessage>({ persistence: false, transport: {} as any });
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
    connectChat(() => {})({
      chat,
      persistence: false,
      disableTriggerValidation: true,
    } as any),
  ]);

  return { search, sendMessage, refine: (q: string) => refine(q) };
}

describe('POC A — workaround with existing APIs', () => {
  test('A1: custom widget from connectChatTrigger + mainIndex.getResults()', async () => {
    const { search, sendMessage, refine } = setup();
    const container = document.createElement('div');

    // What a JS user has to write today: the trigger connector gives
    // `openChat`, but not the search results, so they are fished out of
    // the index. `connectChatTrigger` is `dependsOn: 'none'`, so it only has
    // results because another widget (the search box) requires a search.
    const noResultsChat = connectChatTrigger(
      ({ openChat, isChatBusy, instantSearchInstance }) => {
        const results = instantSearchInstance.mainIndex.getResults();
        const hasNoResults =
          results !== null && !results.__isArtificial && results.nbHits === 0;

        container.innerHTML = hasNoResults
          ? `<button ${isChatBusy ? 'disabled' : ''}>Ask AI about “${
              results!.query
            }”</button>`
          : '';
        container.querySelector('button')?.addEventListener('click', () =>
          openChat({ message: results!.query, referer: 'no-results' })
        );
      }
    );
    search.addWidgets([noResultsChat({})]);
    search.start();

    await wait(0);
    expect(container.innerHTML).toBe('');

    refine('zzz');
    await wait(0);
    expect(container.textContent).toBe('Ask AI about “zzz”');

    container.querySelector('button')!.click();
    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      { headers: { 'x-algolia-referer': 'no-results' } }
    );
  });

  test('A2: connectHits empty state + reading chat render state by hand', async () => {
    const { search, sendMessage, refine } = setup();
    const container = document.createElement('div');

    // The other direction: start from the results-aware connector and reach
    // for the chat. Works, but `renderState[indexId].chat` and the
    // `openChat` helper are internal-ish; users re-implement busy checks.
    const hitsWithChat = connectHits(({ results, instantSearchInstance }) => {
      const hasNoResults =
        results && !results.__isArtificial && results.nbHits === 0;
      container.innerHTML = hasNoResults ? '<button>Ask AI</button>' : '';
      container.querySelector('button')?.addEventListener('click', () => {
        const chatState = instantSearchInstance.renderState.indexName?.chat;
        chatState?.setOpen(true);
        chatState?.sendMessage({ text: results!.query });
      });
    });
    search.addWidgets([hitsWithChat({})]);
    search.start();

    refine('zzz');
    await wait(0);
    container.querySelector('button')!.click();
    expect(sendMessage).toHaveBeenCalledWith({ text: 'zzz' });
  });
});
