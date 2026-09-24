/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC E — the boundary knows nothing about chat: what to offer on no results
// is composed from existing widgets in its fallback slot.

import { wait } from '@instantsearch/testutils/wait';

import { createNoResultsSearchClient } from '../../../../test/poc/noResults';
import connectChat from '../../../connectors/chat/connectChat';
import connectRefinementList from '../../../connectors/refinement-list/connectRefinementList';
import connectSearchBox from '../../../connectors/search-box/connectSearchBox';
import connectTrendingItems from '../../../connectors/trending-items/connectTrendingItems';
import instantsearch from '../../../index.es';
import { Chat } from '../../../lib/chat';
import { warning } from '../../../lib/utils/logger';
import chatTrigger from '../../chat-trigger/chat-trigger';
import clearRefinements from '../../clear-refinements/clear-refinements';
import hits from '../../hits/hits';
import index from '../../index/index';
import panel from '../../panel/panel';
import noResultsBoundary from '../no-results-boundary';

import type { UIMessage } from '../../../lib/ai-lite';
import type { NoResultsBoundaryWidgetParams } from '../no-results-boundary';

function setup({ withChat = true } = {}) {
  const searchClient = createNoResultsSearchClient('zzz', (params) =>
    JSON.stringify(params.facetFilters ?? []).includes('brand:Nope')
  );
  const search = instantsearch({ indexName: 'indexName', searchClient });
  const chat = new Chat<UIMessage>({
    persistence: false,
    transport: {} as any,
  });
  const sendMessage = jest.fn();
  (chat as any).sendMessage = sendMessage;

  const api = {
    refineQuery: (_q: string) => {},
    refineBrand: (_v: string) => {},
  };
  const outside = [
    connectSearchBox((s) => {
      api.refineQuery = s.refine;
    })({}),
    connectRefinementList((s) => {
      api.refineBrand = s.refine;
    })({ attribute: 'brand' }),
    ...(withChat
      ? [
          connectChat(() => {})({
            chat,
            persistence: false,
            disableTriggerValidation: true,
          } as any),
        ]
      : []),
  ];

  const container = document.createElement('div');
  const mount = (
    params: Partial<NoResultsBoundaryWidgetParams>,
    parent: { addWidgets: (w: any[]) => unknown } = search
  ) => {
    parent.addWidgets([
      noResultsBoundary({
        container,
        widgets: [(c) => hits({ container: c })],
        ...params,
      }),
    ]);
  };
  const fallback = () =>
    container.querySelector<HTMLElement>('.ais-NoResults-fallback')!;
  const helper = () => search.mainIndex.getHelper()!;

  search.addWidgets(outside);
  return {
    search,
    searchClient,
    sendMessage,
    api,
    container,
    mount,
    fallback,
    helper,
  };
}

const askChat = (c: HTMLElement) =>
  chatTrigger({
    container: c,
    floating: false,
    // `results.query` is the query that returned nothing (see below).
    message: ({ results }) => results?.query,
  });

describe('POC E — composing the fallback', () => {
  test('chat trigger in the fallback sends the query that returned nothing', async () => {
    const s = setup();
    s.mount({ fallbackWidgets: [askChat] });
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    s.fallback().querySelector('button')!.click();
    expect(s.sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      { headers: { 'x-algolia-referer': 'chat-trigger' } }
    );
  });

  test('flaw: ({ query }) => query sends what is typed, not what failed', async () => {
    const s = setup();
    s.mount({
      fallbackWidgets: [
        (c) =>
          chatTrigger({
            container: c,
            floating: false,
            message: ({ query }) => query,
          }),
      ],
    });
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    // Typed, search not answered yet: the fallback is still on screen.
    s.helper().setQuery('zzz shoes');
    s.fallback().querySelector('button')!.click();

    expect(s.sendMessage).toHaveBeenCalledWith(
      { text: 'zzz shoes' },
      expect.anything()
    );
  });

  test('clear refinements in the fallback recovers, keeping the query', async () => {
    const s = setup();
    s.mount({
      fallbackWidgets: [(c) => clearRefinements({ container: c })],
    });
    s.search.start();
    s.api.refineQuery('shoes');
    await wait(0);
    s.api.refineBrand('Nope');
    await wait(0);
    expect(s.fallback().style.display).toBe('');

    s.fallback()
      .querySelector<HTMLButtonElement>('.ais-ClearRefinements-button')!
      .click();
    await wait(0);

    expect(s.fallback().style.display).toBe('none');
    expect(s.helper().state.query).toBe('shoes');
    expect(s.helper().state.getDisjunctiveRefinements('brand')).toEqual([]);
  });

  test('flaw: fallback widgets decide their own relevance (clear is shown disabled)', async () => {
    const s = setup();
    s.mount({ fallbackWidgets: [(c) => clearRefinements({ container: c })] });
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    // Only the query failed: nothing to clear, but the button is still there.
    expect(
      s.fallback().querySelector('.ais-ClearRefinements-button--disabled')
    ).not.toBeNull();
  });

  test('…which panel already solves: hide clear refinements when it can’t refine', async () => {
    const s = setup();
    s.mount({
      fallbackWidgets: [
        (c) =>
          panel<typeof clearRefinements>({
            hidden: ({ canRefine }) => !canRefine,
          })(clearRefinements)({ container: c }),
      ],
    });
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    expect(s.fallback().querySelector<HTMLElement>('.ais-Panel')!.hidden).toBe(
      true
    );
  });

  describe('mountFallback: request cost', () => {
    const trending = () => connectTrendingItems(() => {})({});

    test("'always': fallback widgets request on every page load, results or not", async () => {
      const s = setup();
      s.mount({ fallbackWidgets: [trending], mountFallback: 'always' });
      s.search.start();
      await wait(0);
      s.api.refineQuery('shoes');
      await wait(0);
      // Trending items are fetched although no results state ever happened
      // (once per page load, not per search).
      expect(s.searchClient.getRecommendations).toHaveBeenCalledTimes(1);
    });

    test("'onNoResults': no cost until needed, but each toggle adds a search", async () => {
      const s = setup();
      s.mount({ fallbackWidgets: [trending], mountFallback: 'onNoResults' });
      s.search.start();
      await wait(0);
      s.api.refineQuery('shoes');
      await wait(0);
      expect(s.searchClient.getRecommendations).not.toHaveBeenCalled();

      const searches = () =>
        (s.searchClient.search as jest.Mock).mock.calls.length;
      const before = searches();
      s.api.refineQuery('zzz'); // 1 search → no results → mount fallback
      await wait(0);
      await wait(10);
      expect(s.searchClient.getRecommendations).toHaveBeenCalled();
      const afterNoResults = searches();

      s.api.refineQuery('shoes'); // 1 search → results → unmount fallback
      await wait(0);
      await wait(10);
      // Mounting and unmounting each schedule a search of their own: every
      // toggle costs 2 searches instead of 1.
      expect(afterNoResults - before).toBe(2);
      expect(searches() - afterNoResults).toBe(2);
    });
  });

  describe('chat entry-point validation', () => {
    beforeEach(() => {
      warning.cache = {};
    });

    function setupWithValidation(mountFallback: 'always' | 'onNoResults') {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const s = setup({ withChat: false });
      s.search.addWidgets([
        connectChat(() => {})({
          chat: new Chat<UIMessage>({
            persistence: false,
            transport: {} as any,
          }),
          persistence: false,
        } as any),
      ]);
      s.mount({ fallbackWidgets: [askChat], mountFallback });
      return { s, warn };
    }

    test("flaw: 'always' silences the warning though the trigger is rarely visible", async () => {
      const { s, warn } = setupWithValidation('always');
      s.search.start();
      await wait(10);
      expect(warn).not.toHaveBeenCalledWith(
        expect.stringContaining('has no way to be opened')
      );
      warn.mockRestore();
    });

    test("'onNoResults' keeps the warning (the trigger isn't mounted yet)", async () => {
      const { s, warn } = setupWithValidation('onNoResults');
      s.search.start();
      await wait(10);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('has no way to be opened')
      );
      warn.mockRestore();
    });
  });

  test('flaw: in a nested index, the chat trigger does not find the root chat', async () => {
    const s = setup();
    const child = index({ indexName: 'products' });
    s.search.addWidgets([child]);
    s.mount({ fallbackWidgets: [askChat] }, child);
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    // Not the boundary's problem any more, but still the composition's.
    // (The child index doesn't inherit the query here, so force no results.)
    child.getHelper()!.setQuery('zzz').search();
    await wait(0);
    expect(s.fallback().style.display).toBe('');
    s.fallback().querySelector('button')!.click();
    expect(s.sendMessage).not.toHaveBeenCalled();
  });
});
