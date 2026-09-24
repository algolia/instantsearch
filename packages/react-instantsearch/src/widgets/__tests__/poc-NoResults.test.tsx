/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC C (React) — <NoResults />, chat-free since POC E.

import {
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { act, render, screen, waitFor } from '@testing-library/react';
import { Chat } from 'instantsearch.js/es/lib/chat/chat';
import React from 'react';
import { InstantSearch, useChat, useSearchBox } from 'react-instantsearch-core';

import { NoResults } from '../NoResults';

import type { SearchClient } from 'instantsearch.js';
import type { UIMessage } from 'instantsearch.js/es/lib/chat';

const searchClient = createSearchClient({
  search: jest.fn((requests) =>
    Promise.resolve(
      createMultiSearchResponse(
        ...requests.map(({ params }: any) =>
          createSingleSearchResponse({
            query: params?.query ?? '',
            hits: params?.query === 'zzz' ? [] : [{ objectID: '1' }],
          })
        )
      )
    )
  ) as SearchClient['search'],
});

function ChatProbe({ chat }: { chat: Chat<UIMessage> }) {
  useChat<UIMessage>({
    chat,
    persistence: false,
    disableTriggerValidation: true,
  } as any);
  return null;
}

let refine: (q: string) => void = () => {};
function SearchBoxProbe() {
  refine = useSearchBox().refine;
  return null;
}

test('<NoResults /> renders only on no results, without any chat', async () => {
  const chat = new Chat<UIMessage>({
    persistence: false,
    transport: {} as any,
  });

  render(
    <InstantSearch searchClient={searchClient} indexName="indexName">
      <SearchBoxProbe />
      <ChatProbe chat={chat} />
      <NoResults />
    </InstantSearch>
  );

  await waitFor(() => expect(searchClient.search).toHaveBeenCalled());
  expect(screen.queryByText(/No results/)).toBeNull();

  await act(async () => {
    refine('zzz');
  });

  await screen.findByText('No results for “zzz”.');
  expect(screen.queryByRole('button')).toBeNull();
});
