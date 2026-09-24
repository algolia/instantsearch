/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC D3 (React) — <NoResultsBoundary> keeps the results column mounted.

import { act, render, screen, waitFor } from '@testing-library/react';
import { Chat } from 'instantsearch.js/es/lib/chat/chat';
import React from 'react';
import {
  InstantSearch,
  useChat,
  useInstantSearch,
  useRefinementList,
  useSearchBox,
} from 'react-instantsearch-core';

import { createNoResultsSearchClient } from '../../../../instantsearch.js/test/poc/noResults';
import { NoResultsBoundary } from '../NoResults';

import type { UIMessage } from 'instantsearch.js/es/lib/chat';

const api = {
  refineQuery: (_q: string) => {},
  refineBrand: (_v: string) => {},
};
let brandRefined: () => boolean = () => false;

function SearchBoxProbe() {
  api.refineQuery = useSearchBox().refine;
  return null;
}

function BrandList() {
  const { refine, items } = useRefinementList({ attribute: 'brand' });
  api.refineBrand = refine;
  brandRefined = () => items.some((i) => i.value === 'Nope' && i.isRefined);
  return <ul data-testid="brands" />;
}

function HelperProbe({ onState }: { onState: (refined: boolean) => void }) {
  const { indexUiState } = useInstantSearch();
  onState(Boolean(indexUiState.refinementList?.brand?.includes('Nope')));
  return null;
}

function ChatProbe() {
  const [chat] = React.useState(
    () => new Chat<UIMessage>({ persistence: false, transport: {} as any })
  );
  useChat<UIMessage>({
    chat,
    persistence: false,
    disableTriggerValidation: true,
  } as any);
  return null;
}

function Naive({ children }: { children: React.ReactNode }) {
  const { results } = useInstantSearch();
  return !results.__isArtificial && results.nbHits === 0 ? (
    <p>No results</p>
  ) : (
    <>{children}</>
  );
}

function renderApp(
  Boundary: React.ComponentType<{ children: React.ReactNode }>
) {
  let refined = false;
  const searchClient = createNoResultsSearchClient('zzz', (params) =>
    JSON.stringify(params.facetFilters ?? []).includes('brand:Nope')
  );
  const utils = render(
    <InstantSearch searchClient={searchClient} indexName="indexName">
      <SearchBoxProbe />
      <ChatProbe />
      <HelperProbe onState={(r) => (refined = r)} />
      <Boundary>
        {/* Worst case: a filter inside the results column. */}
        <BrandList />
        <div data-testid="hits">hits</div>
      </Boundary>
    </InstantSearch>
  );
  return { ...utils, searchClient, isRefined: () => refined };
}

describe('POC D3 — NoResultsBoundary (React)', () => {
  test('contrast: conditional rendering unmounts and drops the filter', async () => {
    const { isRefined } = renderApp(Naive);
    await screen.findByTestId('brands');

    await act(async () => {
      api.refineBrand('Nope');
    });
    await waitFor(() =>
      expect(screen.getByTestId('brands')).toBeInTheDocument()
    );

    // The list unmounted on no results, its facet was disposed, results came
    // back, and it remounted without the user's filter.
    expect(isRefined()).toBe(false);
  });

  test('keeps children mounted and their state through no results', async () => {
    const { isRefined } = renderApp(NoResultsBoundary);
    await screen.findByTestId('brands');

    await act(async () => {
      api.refineBrand('Nope');
    });

    await screen.findByRole('button', { name: 'Ask AI about “”' });
    expect(isRefined()).toBe(true);
    expect(brandRefined()).toBe(true);
    expect(
      screen.getByTestId('hits').closest<HTMLElement>('.ais-NoResults-content')!
        .style.display
    ).toBe('none');
  });

  test('children are visible (layout-transparent) before the first response', () => {
    renderApp(NoResultsBoundary);
    const content = screen
      .getByTestId('hits')
      .closest<HTMLElement>('.ais-NoResults-content')!;
    expect(content.style.display).toBe('contents');
  });

  test('an inline display: none beats author display rules (unlike `hidden`)', async () => {
    const style = document.createElement('style');
    style.textContent = '.ais-NoResults-content { display: flex; }';
    document.head.appendChild(style);
    renderApp(NoResultsBoundary);
    await act(async () => {
      api.refineQuery('zzz');
    });
    await screen.findByRole('button');

    const content = screen
      .getByTestId('hits')
      .closest<HTMLElement>('.ais-NoResults-content')!;
    // Browsers (not jsdom) still let an author `!important` rule win.
    expect(getComputedStyle(content).display).toBe('none');
    style.remove();
  });
});
