/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC B — the chat trigger can pick its message from the search state.

import { wait } from '@instantsearch/testutils/wait';

import instantsearch from '../../../index.es';
import { Chat } from '../../../lib/chat';
import chatTrigger from '../../../widgets/chat-trigger/chat-trigger';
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

describe('POC B — chat trigger picks from the search state', () => {
  test('connector: openChat({ message: fn }) resolves the state at call time', async () => {
    const { search, sendMessage, refine } = setup();
    let state: any;
    search.addWidgets([
      connectChatTrigger((s) => {
        state = s;
      })({}),
    ]);
    search.start();

    // Capture the callback before the query changes: it must still see the
    // latest search state when called.
    await wait(0);
    const { openChat } = state;
    refine('zzz');
    await wait(0);

    expect(state.query).toBe('zzz');

    openChat({
      message: ({ query, results }: any) =>
        results.nbHits === 0 ? `I couldn't find “${query}”, can you help?` : query,
    });

    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'I couldn’t find “zzz”, can you help?'.replace('’', "'") },
      undefined
    );
  });

  test('widget: chatTrigger({ message }) sends the query instead of toggling', async () => {
    const { search, sendMessage, refine } = setup();
    const container = document.createElement('div');
    search.addWidgets([
      chatTrigger({
        container,
        floating: false,
        message: ({ query }) => query,
      }),
    ]);
    search.start();

    refine('zzz');
    await wait(0);
    container.querySelector('button')!.click();

    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      { headers: { 'x-algolia-referer': 'chat-trigger' } }
    );
  });
});

describe('POC B — already-open chat', () => {
  test('a trigger with a message sends even when the chat is open', async () => {
    const { search, sendMessage, refine } = setup();
    const container = document.createElement('div');
    search.addWidgets([
      chatTrigger({ container, floating: false, message: ({ query }) => query }),
    ]);
    search.start();
    await wait(0);
    search.renderState.indexName.chat!.setOpen(true);

    refine('zzz');
    await wait(0);
    container.querySelector('button')!.click();

    expect(sendMessage).toHaveBeenCalledTimes(1);
    expect(search.renderState.indexName.chat!.open).toBe(true);
  });
});
