/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC D — hiding the results column on no results, in JS.
// D0: naive unmount (the trap), D1: `panel` per widget, D2: compound.

import { wait } from '@instantsearch/testutils/wait';

import { createNoResultsSearchClient } from '../../../../test/poc/noResults';
import connectChat from '../../../connectors/chat/connectChat';
import connectNoResults from '../../../connectors/no-results/connectNoResults';
import connectPagination from '../../../connectors/pagination/connectPagination';
import connectRefinementList from '../../../connectors/refinement-list/connectRefinementList';
import connectSearchBox from '../../../connectors/search-box/connectSearchBox';
import instantsearch from '../../../index.es';
import { Chat } from '../../../lib/chat';
import configure from '../../configure/configure';
import hits from '../../hits/hits';
import index from '../../index/index';
import panel from '../../panel/panel';
import noResultsBoundary from '../no-results-boundary';

import type { UIMessage } from '../../../lib/ai-lite';
import type { Widget } from '../../../types';

type Api = {
  refineQuery: (q: string) => void;
  refineBrand: (value: string) => void;
  setPage: (page: number) => void;
};

function setup() {
  const searchClient = createNoResultsSearchClient('zzz', (params) =>
    JSON.stringify(params.facetFilters ?? []).includes('brand:Nope')
  );
  const search = instantsearch({ indexName: 'indexName', searchClient });
  const api: Api = {
    refineQuery: () => {},
    refineBrand: () => {},
    setPage: () => {},
  };

  const searchBox = connectSearchBox((s) => {
    api.refineQuery = s.refine;
  })({});
  // Lives *outside* the results column, as filters should.
  const brandList = () =>
    connectRefinementList((s) => {
      api.refineBrand = s.refine;
    })({ attribute: 'brand' });
  const paginationWidget = () =>
    connectPagination((s) => {
      api.setPage = s.refine;
    })({});

  const lastParams = () => {
    const calls = (searchClient.search as jest.Mock).mock.calls;
    return calls[calls.length - 1][0][0].params;
  };

  const hasBrandRefinement = () =>
    search.mainIndex
      .getHelper()!
      .state.getDisjunctiveRefinements('brand')
      .includes('Nope');

  return {
    search,
    searchClient,
    api,
    searchBox,
    brandList,
    paginationWidget,
    lastParams,
    hasBrandRefinement,
  };
}

describe('D0 — naive boundary that unmounts (the trap)', () => {
  test('unmounting a widget inside the boundary drops its state', async () => {
    const { search, api, searchBox, brandList, hasBrandRefinement } = setup();
    // Worst case: a filter inside the boundary. `dispose` removes the facet
    // (and its refinement) from the search state.
    const inner: Widget[] = [brandList()];
    let mounted = true;
    const naive = connectNoResults(({ hasNoResults }) => {
      if (hasNoResults && mounted) {
        mounted = false;
        search.mainIndex.removeWidgets(inner);
      } else if (!hasNoResults && !mounted) {
        mounted = true;
        search.mainIndex.addWidgets(inner);
      }
    })({});
    search.addWidgets([searchBox, naive, ...inner]);
    search.start();
    await wait(0);

    api.refineBrand('Nope');
    await wait(0);
    await wait(0);

    // No results → list unmounted → refinement dropped → results come back →
    // list remounted without the user's filter. The user never sees why.
    expect(hasBrandRefinement()).toBe(false);
    expect(mounted).toBe(true);
  });
});

describe('D1 — panel({ hidden }) per widget', () => {
  test('keeps the widget mounted and its state through no results', async () => {
    const { search, api, searchBox, brandList, hasBrandRefinement } = setup();
    const hitsContainer = document.createElement('div');
    const hiddenOnNoResults = panel<typeof hits>({
      hidden: ({ results }) => results.nbHits === 0,
    });
    search.addWidgets([
      searchBox,
      brandList(),
      hiddenOnNoResults(hits)({ container: hitsContainer }),
    ]);
    search.start();
    await wait(0);

    const panelRoot = hitsContainer.querySelector<HTMLElement>('.ais-Panel')!;
    expect(panelRoot.hidden).toBe(false);

    api.refineBrand('Nope');
    await wait(0);
    expect(panelRoot.hidden).toBe(true);
    expect(hasBrandRefinement()).toBe(true);
  });

  test('flaw: the panel is hidden before the first response', () => {
    const { search, searchBox } = setup();
    const hitsContainer = document.createElement('div');
    search.addWidgets([
      searchBox,
      panel<typeof hits>({
        hidden: ({ results }) => results.nbHits === 0,
      })(hits)({ container: hitsContainer }),
    ]);
    search.start();

    // `panel` renders `hidden: true` at init, whatever `hidden()` says: the
    // results column blinks out until the first response (and any skeleton
    // or stale SSR markup inside it is hidden too).
    expect(hitsContainer.querySelector<HTMLElement>('.ais-Panel')!.hidden).toBe(
      true
    );
  });
});

describe('D2 — noResultsBoundary compound', () => {
  function mountBoundary(
    s: ReturnType<typeof setup>,
    extra: Array<(c: HTMLElement) => Widget> = []
  ) {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const boundary = noResultsBoundary({
      container,
      widgets: [
        (c) => hits({ container: c }),
        () => configure({ hitsPerPage: 5 }),
        () => s.paginationWidget(),
        ...extra,
      ],
    });
    const content = () =>
      container.querySelector<HTMLElement>('.ais-NoResults-content')!;
    const fallback = () =>
      container.querySelector<HTMLElement>('.ais-NoResults-fallback')!;
    const isShown = (el: HTMLElement) => el.style.display !== 'none';
    return { container, boundary, content, fallback, isShown };
  }

  test('children take part in the first search, in a single request', async () => {
    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, s.brandList(), b.boundary]);
    s.search.start();
    await wait(0);

    expect(s.searchClient.search).toHaveBeenCalledTimes(1);
    expect(s.lastParams().hitsPerPage).toBe(5);
  });

  test('adding the boundary after start (nested addWidgets) works', async () => {
    const s = setup();
    s.search.addWidgets([s.searchBox]);
    s.search.start();
    await wait(0);
    const before = (s.searchClient.search as jest.Mock).mock.calls.length;

    const b = mountBoundary(s);
    s.search.addWidgets([b.boundary]);
    await wait(0);

    expect(s.search.mainIndex.getWidgets()).toHaveLength(5);
    expect(s.lastParams().hitsPerPage).toBe(5);
    // Both `addWidgets` schedule a search; they are batched into one.
    expect((s.searchClient.search as jest.Mock).mock.calls.length).toBe(
      before + 1
    );
    expect(b.container.querySelector('.ais-Hits')).not.toBeNull();
  });

  test('flaw: a search box inside the boundary hides itself on no results', async () => {
    const s = setup();
    const b = mountBoundary(s, [
      () =>
        connectSearchBox((state) => {
          s.api.refineQuery = state.refine;
        })({}),
    ]);
    s.search.addWidgets([b.boundary]);
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    // The one control the user needs to recover is gone. The compound knows
    // its children's `$$type`, so it could warn about search box/filters.
    expect(b.isShown(b.content())).toBe(false);
  });

  test('children are visible before the first response', () => {
    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, b.boundary]);
    s.search.start();

    expect(b.isShown(b.content())).toBe(true);
    expect(b.isShown(b.fallback())).toBe(false);
  });

  test('hides (never unmounts) the children, keeping their parameters', async () => {
    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, s.brandList(), b.boundary]);
    s.search.start();
    await wait(0);
    const widgetCount = s.search.mainIndex.getWidgets().length;

    s.api.refineBrand('Nope');
    await wait(0);

    expect(b.isShown(b.content())).toBe(false);
    expect(b.isShown(b.fallback())).toBe(true);
    expect(b.fallback().textContent).toContain('No results for “”');
    expect(s.search.mainIndex.getWidgets()).toHaveLength(widgetCount);
    expect(s.lastParams().hitsPerPage).toBe(5);
    expect(s.hasBrandRefinement()).toBe(true);

    s.api.refineBrand('Nope');
    await wait(0);
    expect(b.isShown(b.content())).toBe(true);
    expect(s.lastParams().hitsPerPage).toBe(5);
  });

  test('a page past the last one is not "no results": pagination stays', async () => {
    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, b.boundary]);
    s.search.start();
    await wait(0);

    s.api.setPage(5);
    await wait(0);

    expect(b.content().querySelector('.ais-Hits--empty')).not.toBeNull();
    expect(b.isShown(b.content())).toBe(true);
  });

  test('author display rules would beat `hidden`, so it hides with an inline style', async () => {
    const style = document.createElement('style');
    style.textContent = '.probe, .ais-NoResults-content { display: flex; }';
    document.head.appendChild(style);

    // What a `hidden`-based boundary would get:
    const probe = document.createElement('div');
    probe.className = 'probe';
    probe.hidden = true;
    document.body.appendChild(probe);
    expect(getComputedStyle(probe).display).toBe('flex');

    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, b.boundary]);
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    expect(getComputedStyle(b.content()).display).toBe('none');
    probe.remove();
    style.remove();
  });

  test('flaw: in a nested index, the chat at the root is not found', async () => {
    const s = setup();
    const chat = new Chat<UIMessage>({
      persistence: false,
      transport: {} as any,
    });
    const b = mountBoundary(s);
    s.search.addWidgets([
      s.searchBox,
      connectChat(() => {})({
        chat,
        persistence: false,
        disableTriggerValidation: true,
      } as any),
      index({ indexName: 'products' }).addWidgets([b.boundary]),
    ]);
    s.search.start();
    s.api.refineQuery('zzz');
    await wait(0);

    expect(b.isShown(b.fallback())).toBe(true);
    expect(
      b.fallback().querySelector('.ais-NoResults-askChatButton')
    ).toBeNull();
  });

  test('removing the boundary removes its children and markup', async () => {
    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, b.boundary]);
    s.search.start();
    await wait(0);
    expect(s.search.mainIndex.getWidgets()).toHaveLength(5);

    s.search.removeWidgets([b.boundary]);
    await wait(0);

    expect(s.search.mainIndex.getWidgets()).toHaveLength(1);
    expect(b.container.innerHTML).toBe('');
    expect(s.lastParams().hitsPerPage).toBeUndefined();
  });

  test('flaw: children are separate top-level widgets of the index', async () => {
    const s = setup();
    const b = mountBoundary(s);
    s.search.addWidgets([s.searchBox, b.boundary]);
    s.search.start();
    await wait(0);

    // Anything walking `getWidgets()` (devtools, telemetry, `dynamicWidgets`
    // style checks, a user's `removeWidgets(getWidgets())`) sees the children
    // as siblings of the boundary, not inside it.
    expect(
      s.search.mainIndex.getWidgets().map((w) => w.$$widgetType ?? w.$$type)
    ).toEqual([
      'ais.searchBox',
      'ais.noResultsBoundary',
      'ais.hits',
      'ais.configure',
      'ais.pagination',
    ]);
  });
});
