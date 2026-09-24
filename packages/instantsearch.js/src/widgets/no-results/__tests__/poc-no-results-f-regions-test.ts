/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC F — the user owns the markup; `noResults` only toggles two regions.

import { wait } from '@instantsearch/testutils/wait';

import { createNoResultsSearchClient } from '../../../../test/poc/noResults';
import connectChat from '../../../connectors/chat/connectChat';
import instantsearch from '../../../index.es';
import { Chat } from '../../../lib/chat';
import { warning } from '../../../lib/utils/logger';
import chatTrigger from '../../chat-trigger/chat-trigger';
import clearRefinements from '../../clear-refinements/clear-refinements';
import hits from '../../hits/hits';
import pagination from '../../pagination/pagination';
import refinementList from '../../refinement-list/refinement-list';
import searchBox from '../../search-box/search-box';
import noResultsRegions from '../no-results-regions';

import type { UIMessage } from '../../../lib/ai-lite';

function setup(markup: string) {
  document.body.innerHTML = markup;
  const searchClient = createNoResultsSearchClient('zzz', (params) =>
    JSON.stringify(params.facetFilters ?? []).includes('brand:Nope')
  );
  const search = instantsearch({ indexName: 'indexName', searchClient });
  const helper = () => search.mainIndex.getHelper()!;
  const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
  const shown = (sel: string) => {
    // Visible if neither it nor an ancestor has an inline `display: none`.
    for (let el: HTMLElement | null = $(sel); el; el = el.parentElement) {
      if (el.style.display === 'none') return false;
    }
    return true;
  };
  return { search, helper, $, shown };
}

const PAGE = `
  <div id="searchbox"></div>
  <aside id="filters"></aside>
  <main id="results" style="display: grid">
    <h2 class="heading">Results</h2>
    <div id="hits"></div>
    <hr class="divider" />
    <div id="pagination"></div>
  </main>
  <section id="no-results">
    <p class="text">Nothing found.</p>
    <div id="ask-ai"></div>
    <div id="clear"></div>
  </section>
`;

describe('POC F — noResults({ content, fallback })', () => {
  test('arbitrary DOM between widgets hides with its region', async () => {
    const s = setup(PAGE);
    s.search.addWidgets([
      noResultsRegions({ content: '#results', fallback: '#no-results' }),
      hits({ container: '#hits' }),
      pagination({ container: '#pagination' }),
    ]);
    s.search.start();
    await wait(0);
    expect(s.shown('.heading')).toBe(true);

    s.helper().setQuery('zzz').search();
    await wait(0);

    expect(s.shown('.heading')).toBe(false);
    expect(s.shown('.divider')).toBe(false);
    expect(s.shown('.ais-Hits')).toBe(false);
    expect(s.shown('.text')).toBe(true);
  });

  test('the fallback is hidden before the first response', () => {
    const s = setup(PAGE);
    s.search.addWidgets([
      noResultsRegions({ content: '#results', fallback: '#no-results' }),
    ]);

    expect(s.shown('#no-results')).toBe(false);
    expect(s.shown('#results')).toBe(true);
  });

  test("restores the user's own inline display", async () => {
    const s = setup(PAGE);
    s.search.addWidgets([
      noResultsRegions({ content: '#results', fallback: '#no-results' }),
      hits({ container: '#hits' }),
    ]);
    s.search.start();
    s.helper().setQuery('zzz').search();
    await wait(0);
    expect(s.$('#results').style.display).toBe('none');

    s.helper().setQuery('shoes').search();
    await wait(0);
    expect(s.$('#results').style.display).toBe('grid');
  });

  test('widgets are plain siblings: no composite, state survives', async () => {
    const s = setup(PAGE);
    const widgets = [
      noResultsRegions({ content: '#results', fallback: '#no-results' }),
      hits({ container: '#hits' }),
      refinementList({ container: '#filters', attribute: 'brand' }),
    ];
    s.search.addWidgets(widgets);
    s.search.start();
    await wait(0);

    s.helper().addDisjunctiveFacetRefinement('brand', 'Nope').search();
    await wait(0);

    expect(s.shown('#no-results')).toBe(true);
    expect(s.helper().state.getDisjunctiveRefinements('brand')).toEqual([
      'Nope',
    ]);
    expect(s.search.mainIndex.getWidgets()).toEqual(widgets);
  });

  test('the fallback composes chat and clear refinements', async () => {
    const s = setup(PAGE);
    const chat = new Chat<UIMessage>({
      persistence: false,
      transport: {} as any,
    });
    const sendMessage = jest.fn();
    (chat as any).sendMessage = sendMessage;
    s.search.addWidgets([
      connectChat(() => {})({
        chat,
        persistence: false,
        disableTriggerValidation: true,
      } as any),
      noResultsRegions({ content: '#results', fallback: '#no-results' }),
      hits({ container: '#hits' }),
      chatTrigger({
        container: '#ask-ai',
        floating: false,
        message: ({ results }) => results?.query,
      }),
      clearRefinements({ container: '#clear' }),
    ]);
    s.search.start();
    s.helper().setQuery('zzz').search();
    await wait(0);

    s.$('#ask-ai button').click();
    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      expect.anything()
    );
  });

  test('warns when a recovery widget is inside the content', async () => {
    warning.cache = {};
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const s = setup(`
      <div id="results"><div id="searchbox"></div><div id="hits"></div></div>
      <div id="no-results"></div>
    `);
    s.search.addWidgets([
      noResultsRegions({ content: '#results', fallback: '#no-results' }),
      searchBox({ container: '#searchbox' }),
      hits({ container: '#hits' }),
    ]);
    s.search.start();
    await wait(0);

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('.ais-SearchBox')
    );
    warn.mockRestore();
  });

  test('removing it while on no results restores the page', async () => {
    const s = setup(PAGE);
    const widget = noResultsRegions({
      content: '#results',
      fallback: '#no-results',
    });
    s.search.addWidgets([widget, hits({ container: '#hits' })]);
    s.search.start();
    s.helper().setQuery('zzz').search();
    await wait(0);

    s.search.removeWidgets([widget]);
    await wait(0);

    expect(s.$('#results').style.display).toBe('grid');
    expect(s.shown('#no-results')).toBe(false);
  });

  test('flaw: the regions are resolved once, at construction', () => {
    document.body.innerHTML = '';
    // Same as every JS widget's `container`, but here a page that renders
    // its results area later (e.g. a SPA route) can't pass a selector early.
    expect(() =>
      noResultsRegions({ content: '#results', fallback: '#no-results' })
    ).toThrow();
  });
});
