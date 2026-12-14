/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import {
  createInsights,
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils/wait';

import {
  connectRecommendedForYou,
  connectSearchBox,
  connectTrendingItems,
} from '../../connectors';
import instantsearch from '../../index.es';
import { createInsightsMiddleware } from '../../middlewares';
import { warning } from '../utils';

import type { SearchClient } from '../../index.es';

type RecommendClient = SearchClient & { getRecommendations: jest.Mock };

const virtualRecommendedForYou = connectRecommendedForYou(() => {});
const virtualTrendingItems = connectTrendingItems(() => {});
const virtualSearchBox = connectSearchBox(() => {});

function sentModels(searchClient: RecommendClient) {
  return searchClient.getRecommendations.mock.calls.map((call) =>
    call[0].map((query: { model: string }) => query.model)
  );
}

describe('recommended-for-you', () => {
  beforeEach(() => {
    warning.cache = {};
  });

  describe('without a user token', () => {
    test('sends no request and renders the widget with the idle status', async () => {
      const searchClient = createSearchClient() as RecommendClient;
      const search = instantsearch({ indexName: 'indexName', searchClient });
      const renders: Array<{ items: unknown[]; status: string }> = [];
      const onRender = jest.fn(() => search.status);

      search.on('render', onRender);
      search.addWidgets([
        connectRecommendedForYou(({ items, instantSearchInstance }) => {
          renders.push({ items, status: instantSearchInstance.status });
        })({}),
      ]);
      search.start();

      await wait(0);

      expect(searchClient.getRecommendations).not.toHaveBeenCalled();
      expect(search.status).toBe('idle');
      expect(onRender).toHaveLastReturnedWith('idle');
      // The second render is what shows the empty state: the index has no
      // Recommend results, and the first render happens before the search.
      expect(renders).toEqual([
        { items: [], status: 'idle' },
        { items: [], status: 'idle' },
      ]);
    });

    test('warns once in development', async () => {
      const searchClient = createSearchClient() as RecommendClient;
      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([virtualRecommendedForYou({})]);

      // The second search holds the query back again, without a second warning.
      await expect(async () => {
        search.start();
        await wait(0);
        search.refresh();
        await wait(0);
      }).toWarnDev(
        '[InstantSearch.js]: The RecommendedForYou widget has no user token, so it renders its empty state and sends no request until one is set. Pass the token of the signed-in user in `insights: { insightsInitParams: { userToken } }` on InstantSearch, or in `queryParameters.userToken` on the widget.'
      );
    });

    test('still sends the other Recommend queries', async () => {
      const searchClient = createSearchClient() as RecommendClient;
      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([
        virtualRecommendedForYou({}),
        virtualTrendingItems({}),
      ]);
      search.start();

      await wait(0);

      expect(sentModels(searchClient)).toEqual([['trending-items']]);
      expect(search.status).toBe('idle');
    });

    test('holds back an empty user token', async () => {
      const searchClient = createSearchClient() as RecommendClient;
      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([
        virtualRecommendedForYou({ queryParameters: { userToken: '' } }),
      ]);
      search.start();

      await wait(0);

      expect(searchClient.getRecommendations).not.toHaveBeenCalled();
      expect(search.status).toBe('idle');
    });
  });

  test('sends the widget user token', async () => {
    const searchClient = createSearchClient() as RecommendClient;
    const search = instantsearch({ indexName: 'indexName', searchClient });

    search.addWidgets([
      virtualRecommendedForYou({
        limit: 5,
        queryParameters: { userToken: 'user-1' },
      }),
    ]);
    search.start();

    await wait(0);

    expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
    expect(searchClient.getRecommendations).toHaveBeenLastCalledWith([
      {
        indexName: 'indexName',
        model: 'recommended-for-you',
        threshold: 0,
        maxRecommendations: 5,
        queryParameters: { userToken: 'user-1' },
      },
    ]);
  });

  test('sends the insights user token with `insights: true`', async () => {
    const searchClient = createSearchClient() as RecommendClient;
    const search = instantsearch({
      indexName: 'indexName',
      searchClient,
      insights: true,
    });

    search.addWidgets([virtualRecommendedForYou({})]);
    search.start();

    await wait(0);

    expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
    expect(searchClient.getRecommendations).toHaveBeenLastCalledWith([
      expect.objectContaining({
        model: 'recommended-for-you',
        queryParameters: {
          clickAnalytics: true,
          userToken: expect.stringMatching(/^anonymous-/),
        },
      }),
    ]);
  });

  test('requests it once when a middleware is added after start', async () => {
    const searchClient = createSearchClient() as RecommendClient;
    const search = instantsearch({
      indexName: 'indexName',
      searchClient,
      insights: false,
    });

    search.addWidgets([virtualRecommendedForYou({})]);
    search.start();

    await wait(0);

    expect(searchClient.getRecommendations).not.toHaveBeenCalled();

    search.use(
      createInsightsMiddleware({
        insightsClient: createInsights().insightsClient,
      })
    );

    await wait(0);

    expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
    expect(
      searchClient.getRecommendations.mock.calls[0][0][0].queryParameters
        .userToken
    ).toEqual(expect.stringMatching(/^anonymous-/));
  });

  test('requests it once the automatic insights middleware sets a token', async () => {
    // Not a literal: the v4 client's response type has no `_automaticInsights`.
    const automaticInsightsResponse = {
      _automaticInsights: true,
      queryID: 'queryID',
    };
    const searchClient = createSearchClient({
      search: jest.fn((requests) =>
        Promise.resolve(
          createMultiSearchResponse(
            ...requests.map(() =>
              createSingleSearchResponse<any>(automaticInsightsResponse)
            )
          )
        )
      ),
    }) as RecommendClient;
    const search = instantsearch({ indexName: 'indexName', searchClient });

    search.addWidgets([virtualSearchBox({}), virtualRecommendedForYou({})]);
    search.start();

    await wait(0);
    await wait(0);

    expect(searchClient.search).toHaveBeenCalledTimes(1);
    expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
    expect(searchClient.getRecommendations).toHaveBeenLastCalledWith([
      expect.objectContaining({
        model: 'recommended-for-you',
        queryParameters: {
          userToken: expect.stringMatching(/^anonymous-/),
        },
      }),
    ]);
  });
  test('gives each widget its own results when the automatic middleware sets a token mid-request', async () => {
    // Not a literal: the v4 client's response type has no `_automaticInsights`.
    const automaticInsightsResponse = {
      _automaticInsights: true,
      queryID: 'queryID',
    };
    const pendingResponses: Array<() => void> = [];
    const searchClient = createSearchClient({
      search: jest.fn((requests) =>
        Promise.resolve(
          createMultiSearchResponse(
            ...requests.map(() =>
              createSingleSearchResponse<any>(automaticInsightsResponse)
            )
          )
        )
      ),
      // Recommend answers after search, so the token arrives mid-request.
      getRecommendations: jest.fn(
        (requests: Array<{ model: string }>) =>
          new Promise((resolve) => {
            pendingResponses.push(() =>
              resolve({
                results: requests.map(({ model }) =>
                  createSingleSearchResponse({
                    hits: [{ objectID: `${model}-hit` }],
                  })
                ),
              })
            );
          })
        // The v4 client types `getRecommendations` as generic over the hit type.
      ) as any,
    }) as RecommendClient;
    const search = instantsearch({ indexName: 'indexName', searchClient });
    let trendingItems: Array<{ objectID: string }> = [];
    let recommendedForYouItems: Array<{ objectID: string }> = [];

    search.addWidgets([
      virtualSearchBox({}),
      connectTrendingItems(({ items }) => {
        trendingItems = items;
      })({}),
      connectRecommendedForYou(({ items }) => {
        recommendedForYouItems = items;
      })({}),
    ]);
    search.start();

    await wait(0);
    await wait(0);
    while (pendingResponses.length > 0) {
      pendingResponses.shift()!();
      await wait(0);
      await wait(0);
    }

    expect(sentModels(searchClient)).toEqual([
      ['trending-items'],
      ['recommended-for-you'],
    ]);
    expect(trendingItems.map(({ objectID }) => objectID)).toEqual([
      'trending-items-hit',
    ]);
    expect(recommendedForYouItems.map(({ objectID }) => objectID)).toEqual([
      'recommended-for-you-hit',
    ]);
  });

  test("doesn't repeat the held-back query when a request is sent before the replay", async () => {
    // Not a literal: the v4 client's response type has no `_automaticInsights`.
    const automaticInsightsResponse = {
      _automaticInsights: true,
      queryID: 'queryID',
    };
    const pendingResponses: Array<() => void> = [];
    const searchClient = createSearchClient({
      search: jest.fn((requests) =>
        Promise.resolve(
          createMultiSearchResponse(
            ...requests.map(() =>
              createSingleSearchResponse<any>(automaticInsightsResponse)
            )
          )
        )
      ),
      getRecommendations: jest.fn(
        (requests: Array<{ model: string }>) =>
          new Promise((resolve) => {
            pendingResponses.push(() =>
              resolve({
                results: requests.map(() => createSingleSearchResponse()),
              })
            );
          })
        // The v4 client types `getRecommendations` as generic over the hit type.
      ) as any,
    }) as RecommendClient;
    const search = instantsearch({ indexName: 'indexName', searchClient });

    search.addWidgets([
      virtualSearchBox({}),
      virtualTrendingItems({}),
      virtualRecommendedForYou({}),
    ]);
    search.start();
    // Registered before the middleware's listener, so it runs first: a
    // request sent between the last response and the replay.
    search.mainHelper!.once('recommendQueueEmpty', () => {
      search.mainHelper!.recommend();
    });

    await wait(0);
    await wait(0);
    while (pendingResponses.length > 0) {
      pendingResponses.shift()!();
      await wait(0);
      await wait(0);
    }

    expect(
      sentModels(searchClient)
        .flat()
        .filter((model) => model === 'recommended-for-you')
    ).toHaveLength(1);
  });

  test.each([undefined, ''])(
    'sends the insights user token when the widget one is %p',
    async (userToken) => {
      const searchClient = createSearchClient() as RecommendClient;
      const search = instantsearch({
        indexName: 'indexName',
        searchClient,
        insights: true,
      });

      search.addWidgets([
        virtualRecommendedForYou({ queryParameters: { userToken } }),
      ]);
      search.start();

      await wait(0);

      expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
      expect(searchClient.getRecommendations).toHaveBeenLastCalledWith([
        expect.objectContaining({
          queryParameters: expect.objectContaining({
            userToken: expect.stringMatching(/^anonymous-/),
          }),
        }),
      ]);
    }
  );

  test.each([
    ['alone', false],
    ['with a search widget', true],
  ])(
    'renders the empty state once the token is removed (%s)',
    async (_name, withSearchWidget) => {
      const searchClient = createSearchClient({
        getRecommendations: jest.fn(
          (requests: Array<{ queryParameters?: { userToken?: string } }>) =>
            Promise.resolve({
              results: requests.map((request) =>
                createSingleSearchResponse({
                  hits: [
                    { objectID: `for-${request.queryParameters?.userToken}` },
                  ],
                })
              ),
            })
          // The mock reads `queryParameters`, which not every model has.
        ) as any,
      }) as RecommendClient;
      const search = instantsearch({
        indexName: 'indexName',
        searchClient,
        insights: false,
      });
      let items: Array<{ objectID: string }> = [];

      search.addWidgets([
        ...(withSearchWidget ? [virtualSearchBox({})] : []),
        connectRecommendedForYou((renderState) => {
          items = renderState.items;
        })({}),
      ]);
      search.start();
      await wait(0);

      const { insightsClient } = createInsights();
      const middleware = createInsightsMiddleware({
        insightsClient,
        insightsInitParams: { userToken: 'alice' },
      });
      search.use(middleware);
      await wait(0);
      await wait(0);

      expect(items.map(({ objectID }) => objectID)).toEqual(['for-alice']);

      search.unuse(middleware);
      await wait(0);
      await wait(0);

      expect(items).toEqual([]);
    }
  );

  test('stops counting a held-back query once its widget is removed, or on dispose', async () => {
    const searchClient = createSearchClient() as RecommendClient;
    const search = instantsearch({ indexName: 'indexName', searchClient });
    const recommendedForYou = virtualRecommendedForYou({});

    search.addWidgets([virtualTrendingItems({}), recommendedForYou]);
    search.start();
    await wait(0);

    expect(search._hasHeldBackRecommendedForYou).toBe(true);

    search.removeWidgets([recommendedForYou]);
    await wait(0);

    expect(search._hasHeldBackRecommendedForYou).toBe(false);

    search.addWidgets([virtualRecommendedForYou({})]);
    await wait(0);

    expect(search._hasHeldBackRecommendedForYou).toBe(true);

    search.dispose();

    expect(search._hasHeldBackRecommendedForYou).toBe(false);
  });

  describe('with a Recommend request in flight', () => {
    // Each response waits until its function in `pending` is called. A hit is
    // named after the model and the user token of the query it answers.
    function createPendingClient(searchOverrides: Partial<SearchClient> = {}) {
      const pending: Array<() => void> = [];
      const searchClient = createSearchClient({
        ...searchOverrides,
        getRecommendations: jest.fn(
          (
            requests: Array<{
              model: string;
              queryParameters?: { userToken?: string };
            }>
          ) =>
            new Promise((resolve) => {
              pending.push(() =>
                resolve({
                  results: requests.map(({ model, queryParameters }) =>
                    createSingleSearchResponse({
                      hits: [
                        {
                          objectID: `${model}:${queryParameters?.userToken}`,
                        },
                      ],
                    })
                  ),
                })
              );
            })
          // The mock reads `queryParameters`, which not every model has.
        ) as any,
      }) as RecommendClient;

      async function respondToAll() {
        while (pending.length > 0) {
          pending.shift()!();
          // eslint-disable-next-line no-await-in-loop
          await wait(0);
          // eslint-disable-next-line no-await-in-loop
          await wait(0);
        }
      }

      return { searchClient, pending, respondToAll };
    }

    function models(items: Array<{ objectID: string }>) {
      return items.map(({ objectID }) => objectID.split(':')[0]);
    }

    test('gives each widget its own results when a middleware with a token is added', async () => {
      const { searchClient, pending, respondToAll } = createPendingClient();
      const search = instantsearch({
        indexName: 'indexName',
        searchClient,
        insights: false,
      });
      let trendingItems: Array<{ objectID: string }> = [];
      let recommendedForYouItems: Array<{ objectID: string }> = [];

      search.addWidgets([
        connectTrendingItems(({ items }) => {
          trendingItems = items;
        })({}),
        connectRecommendedForYou(({ items }) => {
          recommendedForYouItems = items;
        })({}),
      ]);
      search.start();
      await wait(0);

      expect(pending).toHaveLength(1);

      search.use(
        createInsightsMiddleware({
          insightsClient: createInsights().insightsClient,
          insightsInitParams: { userToken: 'user-1' },
        })
      );
      await wait(0);
      await respondToAll();

      expect(sentModels(searchClient)).toEqual([
        ['trending-items'],
        ['trending-items', 'recommended-for-you'],
      ]);
      expect(models(trendingItems)).toEqual(['trending-items']);
      expect(recommendedForYouItems.map(({ objectID }) => objectID)).toEqual([
        'recommended-for-you:user-1',
      ]);
    });

    test('gives each widget its own results when the user searches before the automatic middleware request', async () => {
      // Not a literal: the v4 client's response type has no `_automaticInsights`.
      const automaticInsightsResponse = {
        _automaticInsights: true,
        queryID: 'queryID',
      };
      const { searchClient, pending, respondToAll } = createPendingClient({
        search: jest.fn((requests) =>
          Promise.resolve(
            createMultiSearchResponse(
              ...requests.map(() =>
                createSingleSearchResponse<any>(automaticInsightsResponse)
              )
            )
          )
        ),
      });
      const search = instantsearch({ indexName: 'indexName', searchClient });
      let refine: (query: string) => void = () => {};
      let trendingItems: Array<{ objectID: string }> = [];
      let recommendedForYouItems: Array<{ objectID: string }> = [];

      search.addWidgets([
        connectSearchBox((renderState) => {
          refine = renderState.refine;
        })({}),
        connectTrendingItems(({ items }) => {
          trendingItems = items;
        })({}),
        connectRecommendedForYou(({ items }) => {
          recommendedForYouItems = items;
        })({}),
      ]);
      search.start();
      await wait(0);
      await wait(0);

      expect(pending).toHaveLength(1);

      refine('query');
      await wait(0);
      await respondToAll();

      expect(models(trendingItems)).toEqual(['trending-items']);
      expect(models(recommendedForYouItems)).toEqual(['recommended-for-you']);
    });

    test('shows the new user results when the token changes', async () => {
      const { searchClient, pending } = createPendingClient();
      const { insightsClient } = createInsights();
      const search = instantsearch({
        indexName: 'indexName',
        searchClient,
        insights: {
          insightsClient,
          insightsInitParams: { userToken: 'user-1' },
        },
      });
      let recommendedForYouItems: Array<{ objectID: string }> = [];

      search.addWidgets([
        connectRecommendedForYou(({ items }) => {
          recommendedForYouItems = items;
        })({}),
      ]);
      search.start();
      await wait(0);

      insightsClient('setUserToken', 'user-2');
      await wait(0);

      expect(pending).toHaveLength(2);

      pending[0]();
      await wait(0);
      pending[1]();
      await wait(0);

      expect(recommendedForYouItems.map(({ objectID }) => objectID)).toEqual([
        'recommended-for-you:user-2',
      ]);
    });
  });
});
