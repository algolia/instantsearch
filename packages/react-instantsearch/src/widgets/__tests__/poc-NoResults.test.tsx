/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC C (React) — <NoResults /> with a chat hand-off.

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

test('<NoResults /> offers to ask the chat about the query', async () => {
  const chat = new Chat<UIMessage>({
    persistence: false,
    transport: {} as any,
  });
  const sendMessage = jest.fn();
  (chat as any).sendMessage = sendMessage;

  render(
    <InstantSearch searchClient={searchClient} indexName="indexName">
      <SearchBoxProbe />
      <ChatProbe chat={chat} />
      <NoResults />
    </InstantSearch>
  );

  await waitFor(() => expect(searchClient.search).toHaveBeenCalled());
  expect(screen.queryByRole('button')).toBeNull();

  await act(async () => {
    refine('zzz');
  });

  const button = await screen.findByRole('button', {
    name: 'Ask AI about “zzz”',
  });
  await act(async () => {
    button.click();
  });

  expect(sendMessage).toHaveBeenCalledWith(
    { text: 'zzz' },
    { headers: { 'x-algolia-referer': 'no-results' } }
  );
});
