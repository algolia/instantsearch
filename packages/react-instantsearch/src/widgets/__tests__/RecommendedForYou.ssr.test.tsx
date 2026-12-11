/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import {
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils/wait';
import { act } from '@testing-library/react';
import { resetWidgetId } from 'instantsearch.js/es/lib/utils';
import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  InstantSearch,
  InstantSearchSSRProvider,
  getServerState,
  useInstantSearchContext,
  useSearchBox,
} from 'react-instantsearch-core';

import { Hits } from '../Hits';
import { RecommendedForYou } from '../RecommendedForYou';
import { TrendingItems } from '../TrendingItems';

import type { InstantSearchProps } from 'react-instantsearch-core';
import type { InstantSearchServerState } from 'react-instantsearch-core';

type RecommendRequest = {
  model: string;
  queryParameters?: { userToken?: string };
};

// Only `user-1` has a profile, so any other token gets no recommendations.
function createRecommendClient() {
  const getRecommendations = jest.fn((requests: RecommendRequest[]) =>
    Promise.resolve({
      results: requests.map((request) =>
        createSingleSearchResponse({
          hits:
            request.model === 'trending-items'
              ? [{ objectID: 'trending-1' }]
              : request.queryParameters?.userToken === 'user-1'
                ? [{ objectID: 'for-you-1' }]
                : [],
        })
      ),
    })
  );

  return {
    searchClient: createSearchClient({
      getRecommendations: getRecommendations as any,
    }),
    getRecommendations,
  };
}

let browserInstance: ReturnType<typeof useInstantSearchContext> | null = null;

function CaptureInstance() {
  browserInstance = useInstantSearchContext();

  return null;
}

function createApp({
  searchClient,
  insights,
  withTrendingItems = false,
  withHits = false,
}: {
  searchClient: InstantSearchProps['searchClient'];
  insights?: InstantSearchProps['insights'];
  withTrendingItems?: boolean;
  withHits?: boolean;
}) {
  return function App({
    serverState,
  }: {
    serverState?: InstantSearchServerState;
  }) {
    return (
      <InstantSearchSSRProvider {...serverState}>
        <InstantSearch
          searchClient={searchClient}
          indexName="indexName"
          insights={insights}
        >
          <RecommendedForYou
            itemComponent={({ item }) => <span>{item.objectID}</span>}
            emptyComponent={() => <p>No recommendations</p>}
          />
          {withHits && (
            <Hits hitComponent={({ hit }) => <span>{hit.objectID}</span>} />
          )}
          {withTrendingItems && (
            <TrendingItems
              itemComponent={({ item }) => <span>{item.objectID}</span>}
            />
          )}
          <CaptureInstance />
        </InstantSearch>
      </InstantSearchSSRProvider>
    );
  };
}

async function renderOnServer(App: ReturnType<typeof createApp>) {
  const serverState = await getServerState(<App />, { renderToString });
  const html = renderToString(<App serverState={serverState} />);

  return { serverState, html };
}

async function hydrate(
  App: ReturnType<typeof createApp>,
  { serverState, html }: Awaited<ReturnType<typeof renderOnServer>>
) {
  // A browser assigns Recommend widget ids from 0, like the server did.
  resetWidgetId();

  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.appendChild(container);

  await act(async () => {
    hydrateRoot(container, <App serverState={serverState} />);
    await wait(0);
  });

  return container;
}

function sentRecommendQueries(getRecommendations: jest.Mock) {
  return getRecommendations.mock.calls.map((call) =>
    (call[0] as RecommendRequest[]).map(({ model, queryParameters }) => ({
      model,
      userToken: queryParameters?.userToken,
    }))
  );
}

afterEach(() => {
  document.body.innerHTML = '';
  document.cookie = '_ALGOLIA=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
});

describe('RecommendedForYou server-side rendering', () => {
  test('renders the empty state when it is the only Recommend widget', async () => {
    const { searchClient, getRecommendations } = createRecommendClient();
    const App = createApp({ searchClient });

    const { html } = await renderOnServer(App);

    expect(getRecommendations).not.toHaveBeenCalled();
    expect(html).toContain('ais-RecommendedForYou--empty');
    expect(html).toContain('No recommendations');
  });

  test('renders the empty state, not the search hits, next to a search widget', async () => {
    const { searchClient, getRecommendations } = createRecommendClient();
    searchClient.search = jest.fn((requests: unknown[]) =>
      Promise.resolve({
        results: requests.map(() =>
          createSingleSearchResponse({ hits: [{ objectID: 'search-1' }] })
        ),
      })
    ) as any;
    const App = createApp({ searchClient, withHits: true });

    const serverResult = await renderOnServer(App);
    const serverContainer = document.createElement('div');
    serverContainer.innerHTML = serverResult.html;

    expect(getRecommendations).not.toHaveBeenCalled();
    expect(serverContainer.querySelector('.ais-Hits')!.textContent).toBe(
      'search-1'
    );
    expect(
      serverContainer.querySelector('.ais-RecommendedForYou')!.textContent
    ).toBe('No recommendations');

    const container = await hydrate(App, serverResult);

    expect(getRecommendations).not.toHaveBeenCalled();
    expect(container.querySelector('.ais-RecommendedForYou')!.textContent).toBe(
      'No recommendations'
    );
  });

  describe('without insights', () => {
    test('renders the empty state, and the other Recommend widgets get their results', async () => {
      const { searchClient, getRecommendations } = createRecommendClient();
      const App = createApp({ searchClient, withTrendingItems: true });

      const serverResult = await renderOnServer(App);

      expect(sentRecommendQueries(getRecommendations)).toEqual([
        [{ model: 'trending-items', userToken: undefined }],
      ]);
      expect(serverResult.html).toContain('ais-RecommendedForYou--empty');
      expect(serverResult.html).toContain('trending-1');

      const container = await hydrate(App, serverResult);

      expect(getRecommendations).toHaveBeenCalledTimes(1);
      expect(
        container.querySelector('.ais-RecommendedForYou')!.textContent
      ).toBe('No recommendations');
      expect(container.querySelector('.ais-TrendingItems')!.textContent).toBe(
        'Trending itemstrending-1'
      );
    });
  });

  describe('with `insights: true` and no user token on the server', () => {
    // The server generates an anonymous token, which has no profile, and the
    // browser keeps it over its own insights token. Pass the visitor's token
    // with `insightsInitParams.userToken` to personalize server-rendered pages.
    test('keeps the server anonymous token in the browser, without a new request', async () => {
      const { searchClient, getRecommendations } = createRecommendClient();
      const App = createApp({ searchClient, insights: true });

      const serverResult = await renderOnServer(App);

      expect(sentRecommendQueries(getRecommendations)).toEqual([
        [
          {
            model: 'recommended-for-you',
            userToken: expect.stringMatching(/^anonymous-/),
          },
        ],
      ]);
      const serverToken =
        getRecommendations.mock.calls[0][0][0].queryParameters!.userToken;
      expect(serverResult.html).toContain('ais-RecommendedForYou--empty');

      document.cookie = '_ALGOLIA=anonymous-browser-token';

      const container = await hydrate(App, serverResult);

      expect(getRecommendations).toHaveBeenCalledTimes(1);
      expect(
        container.querySelector('.ais-RecommendedForYou')!.textContent
      ).toBe('No recommendations');

      expect(
        (browserInstance!.mainHelper!.state as { userToken?: string }).userToken
      ).toBe(serverToken);
    });
  });

  describe('with `insightsInitParams.userToken`', () => {
    test('personalizes the server render and keeps the token in the browser', async () => {
      const { searchClient, getRecommendations } = createRecommendClient();
      const App = createApp({
        searchClient,
        insights: { insightsInitParams: { userToken: 'user-1' } },
      });

      const serverResult = await renderOnServer(App);

      expect(sentRecommendQueries(getRecommendations)).toEqual([
        [{ model: 'recommended-for-you', userToken: 'user-1' }],
      ]);
      expect(serverResult.html).toContain('for-you-1');

      const container = await hydrate(App, serverResult);

      expect(getRecommendations).toHaveBeenCalledTimes(1);
      expect(
        container.querySelector('.ais-RecommendedForYou-list')!.textContent
      ).toBe('for-you-1');
    });
  });
  test('keeps each widget its own results when the automatic insights token arrives mid-request', async () => {
    // Not a literal: the v4 client's response type has no `_automaticInsights`.
    const automaticInsightsResponse = {
      _automaticInsights: true,
      queryID: 'queryID',
    };
    const getRecommendations = jest.fn(
      (requests: RecommendRequest[]) =>
        // Recommend answers after search, so the token arrives mid-request.
        new Promise((resolve) =>
          setTimeout(() =>
            resolve({
              results: requests.map(({ model }) =>
                createSingleSearchResponse({
                  hits: [{ objectID: `${model}-hit` }],
                })
              ),
            })
          )
        )
    );
    const searchClient = createSearchClient({
      search: jest.fn((requests: unknown[]) =>
        Promise.resolve({
          results: requests.map(() =>
            createSingleSearchResponse<any>(automaticInsightsResponse)
          ),
        })
      ) as any,
      getRecommendations: getRecommendations as any,
    });

    function VirtualSearchBox() {
      useSearchBox();

      return null;
    }

    function App({ serverState }: { serverState?: InstantSearchServerState }) {
      return (
        <InstantSearchSSRProvider {...serverState}>
          <InstantSearch searchClient={searchClient} indexName="indexName">
            <VirtualSearchBox />
            <TrendingItems
              itemComponent={({ item }) => <span>{item.objectID}</span>}
            />
            <RecommendedForYou
              itemComponent={({ item }) => <span>{item.objectID}</span>}
            />
          </InstantSearch>
        </InstantSearchSSRProvider>
      );
    }

    const serverState = await getServerState(<App />, { renderToString });
    // Let the late request answer, as it may on a server.
    await wait(10);
    const html = renderToString(<App serverState={serverState} />);
    const container = document.createElement('div');
    container.innerHTML = html;

    expect(
      getRecommendations.mock.calls.map(([requests]) =>
        requests.map(({ model }) => model)
      )
    ).toEqual([['trending-items'], ['recommended-for-you']]);
    expect(
      container.querySelector('.ais-RecommendedForYou')!.textContent
    ).not.toContain('trending-items-hit');
  });
});
