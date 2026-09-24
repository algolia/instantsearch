/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// POC A (React) — "no results → chat" with today's public hooks only.

import {
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { act, render, screen, waitFor } from '@testing-library/react';
import { Chat } from 'instantsearch.js/es/lib/chat/chat';
import React from 'react';

import { InstantSearch } from '../../components/InstantSearch';
import { useInstantSearch } from '../../hooks/useInstantSearch';
import { useChat } from '../useChat';
import { useChatTrigger } from '../useChatTrigger';
import { useSearchBox } from '../useSearchBox';

import type { SearchClient } from 'instantsearch.js';
import type { UIMessage } from 'instantsearch.js/es/lib/chat';

function createNoResultsSearchClient(emptyQuery = 'zzz') {
  return createSearchClient({
    search: jest.fn((requests) =>
      Promise.resolve(
        createMultiSearchResponse(
          ...requests.map(({ params }: any) =>
            params?.query === emptyQuery
              ? createSingleSearchResponse({ query: emptyQuery, hits: [] })
              : createSingleSearchResponse({
                  query: params?.query ?? '',
                  hits: [{ objectID: '1' }],
                })
          )
        )
      )
    ) as SearchClient['search'],
  });
}

function ChatProbe({ chat }: { chat: Chat<UIMessage> }) {
  useChat<UIMessage>({ chat, disableTriggerValidation: true } as any);
  return null;
}

let refine: (q: string) => void = () => {};
function SearchBoxProbe() {
  refine = useSearchBox().refine;
  return null;
}

// This is the whole user-land implementation today.
function NoResultsChat() {
  const { results } = useInstantSearch();
  const { openChat, isChatBusy } = useChatTrigger();

  if (results.__isArtificial || results.nbHits > 0) {
    return null;
  }

  return (
    <button
      disabled={isChatBusy}
      onClick={() => openChat({ message: results.query, referer: 'no-results' })}
    >
      Ask AI about “{results.query}”
    </button>
  );
}

describe('POC A (React) — useInstantSearch + useChatTrigger', () => {
  test('renders a CTA on no results and sends the searched query', async () => {
    const chat = new Chat<UIMessage>({ persistence: false, transport: {} as any });
    const sendMessage = jest.fn();
    (chat as any).sendMessage = sendMessage;

    render(
      <InstantSearch
        searchClient={createNoResultsSearchClient()}
        indexName="indexName"
      >
        <SearchBoxProbe />
        <ChatProbe chat={chat} />
        <NoResultsChat />
      </InstantSearch>
    );

    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());

    await act(async () => {
      refine('zzz');
    });

    const button = await screen.findByRole('button');
    expect(button).toHaveTextContent('Ask AI about “zzz”');

    await act(async () => {
      button.click();
    });

    expect(sendMessage).toHaveBeenCalledWith(
      { text: 'zzz' },
      { headers: { 'x-algolia-referer': 'no-results' } }
    );
  });
});
