/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC E (React) — the boundary knows nothing about chat; the fallback is
// composed from existing widgets.

import { act, render, screen, waitFor } from '@testing-library/react';
import { Chat } from 'instantsearch.js/es/lib/chat/chat';
import React from 'react';
import {
  InstantSearch,
  useChat,
  useRefinementList,
  useSearchBox,
} from 'react-instantsearch-core';

import { createNoResultsSearchClient } from '../../../../instantsearch.js/test/poc/noResults';
import { ChatTrigger } from '../ChatTrigger';
import { ClearRefinements } from '../ClearRefinements';
import { NoResultsBoundary } from '../NoResults';

import type { UIMessage } from 'instantsearch.js/es/lib/chat';

const api = {
  refineQuery: (_q: string) => {},
  refineBrand: (_v: string) => {},
};

function SearchBoxProbe() {
  api.refineQuery = useSearchBox().refine;
  return null;
}
function BrandProbe() {
  api.refineBrand = useRefinementList({ attribute: 'brand' }).refine;
  return null;
}
function ChatProbe({ chat }: { chat: Chat<UIMessage> }) {
  useChat<UIMessage>({
    chat,
    persistence: false,
    disableTriggerValidation: true,
  } as any);
  return null;
}

function renderApp(mountFallback: 'always' | 'onNoResults') {
  const searchClient = createNoResultsSearchClient('zzz', (params) =>
    JSON.stringify(params.facetFilters ?? []).includes('brand:Nope')
  );
  const chat = new Chat<UIMessage>({
    persistence: false,
    transport: {} as any,
  });
  const sendMessage = jest.fn();
  (chat as any).sendMessage = sendMessage;

  render(
    <InstantSearch searchClient={searchClient} indexName="indexName">
      <SearchBoxProbe />
      <BrandProbe />
      <ChatProbe chat={chat} />
      <NoResultsBoundary
        mountFallback={mountFallback}
        fallback={
          <>
            <p>Nothing found.</p>
            <ChatTrigger
              floating={false}
              aria-label="Ask AI"
              message={({ results }) => results?.query}
            />
            <ClearRefinements />
          </>
        }
      >
        <div data-testid="hits">hits</div>
      </NoResultsBoundary>
    </InstantSearch>
  );

  const searches = () => (searchClient.search as jest.Mock).mock.calls.length;
  return { sendMessage, searches };
}

describe('POC E (React) — composed fallback', () => {
  test('chat trigger and clear refinements compose in the fallback', async () => {
    const { sendMessage } = renderApp('always');
    await waitFor(() => expect(screen.getByTestId('hits')).toBeVisible());

    await act(async () => {
      api.refineQuery('zzz');
    });
    await waitFor(() =>
      expect(screen.getByText('Nothing found.')).toBeVisible()
    );

    await act(async () => {
      screen.getByRole('button', { name: 'Ask AI' }).click();
    });
    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      expect.anything()
    );
  });

  test("toggle cost: 'always' vs 'onNoResults'", async () => {
    const costs: Record<string, number> = {};
    for (const mode of ['always', 'onNoResults'] as const) {
      const { searches } = renderApp(mode);
      await waitFor(() => expect(searches()).toBeGreaterThan(0));
      await act(async () => {
        api.refineQuery('shoes');
      });
      const before = searches();
      await act(async () => {
        api.refineQuery('zzz');
      });
      await waitFor(() =>
        expect(screen.getAllByText('Nothing found.').at(-1)).toBeVisible()
      );
      await act(async () => {
        api.refineQuery('shoes');
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      costs[mode] = searches() - before;
    }
    // Two query changes. Mounting widgets on demand adds searches.
    expect(costs).toEqual({ always: 2, onNoResults: 4 });
  });
});
