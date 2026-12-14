'use strict';

var algoliasearchHelper = require('../../index');

describe('recommend()', () => {
  test('calls the algolia client with the correct number of queries', (done) => {
    var testData =
      require('../datasets/RecommendParameters/recommend.dataset')();

    var client = {
      getRecommendations: jest.fn().mockImplementationOnce(() => {
        return Promise.resolve(testData.response);
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addFrequentlyBoughtTogether({
      $$id: 1,
      objectID: 'A0E20000000279B',
    });
    helper.addFrequentlyBoughtTogether({
      $$id: 1,
      objectID: 'A0E20000000279C',
    });
    helper.addTrendingFacets({ $$id: 2, facetName: 'brand' });

    // eslint-disable-next-line no-warning-comments
    // TODO: listen to "result" event when events for Recommend are implemented
    helper.on('recommend:result', (event) => {
      var results = event.recommend.results;
      // As it also includes '_state' and '_rawResults'
      expect(Object.keys(results)).toHaveLength(4);

      // This one should be sorted
      var hits = testData.response.results[0].hits;
      expect(results[1].hits).toEqual([hits[1], hits[0], hits[2]]);
      expect(results[2]).toBe(testData.response.results[2]);

      var state = event.recommend.state;
      expect(state.params).toEqual(testData.recommendParams.params);
      done();
    });

    helper.recommend();

    expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    expect(client.getRecommendations).toHaveBeenCalledWith([
      {
        indexName: 'indexName',
        model: 'bought-together',
        objectID: 'A0E20000000279B',
        threshold: 0,
      },
      {
        indexName: 'indexName',
        model: 'bought-together',
        objectID: 'A0E20000000279C',
        threshold: 0,
      },
      {
        indexName: 'indexName',
        model: 'trending-facets',
        facetName: 'brand',
        threshold: 0,
      },
    ]);
  });

  test('triggers a fetch event', (done) => {
    var client = {
      getRecommendations: jest.fn().mockImplementationOnce(() => {
        return Promise.resolve({ results: [] });
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});
    helper.addTrendingFacets({ $$id: 2, facetName: 'brand' });

    helper.on('fetch', (event) => {
      var state = event.recommend.state;
      expect(state).toEqual(helper.recommendState);
      done();
    });

    helper.recommend();
  });

  test('does not call the algolia client if there are no queries', () => {
    var client = {
      getRecommendations: jest.fn().mockImplementationOnce(() => {
        return Promise.resolve({ results: [] });
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});
    helper.recommend();

    expect(client.getRecommendations).not.toHaveBeenCalled();
  });

  test('sends a recommended-for-you query with its parameters unchanged', () => {
    var client = {
      getRecommendations: jest.fn().mockImplementationOnce(() => {
        return Promise.resolve({ results: [{ hits: [] }] });
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});
    helper.addRecommendedForYou({
      $$id: 1,
      maxRecommendations: 5,
      queryParameters: {
        userToken: 'user-1',
        clickAnalytics: true,
        facetFilters: ['brand:Apple'],
        ruleContexts: ['home'],
      },
    });
    helper.recommend();

    expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    expect(client.getRecommendations).toHaveBeenCalledWith([
      {
        indexName: 'indexName',
        model: 'recommended-for-you',
        threshold: 0,
        maxRecommendations: 5,
        queryParameters: {
          userToken: 'user-1',
          clickAnalytics: true,
          facetFilters: ['brand:Apple'],
          ruleContexts: ['home'],
        },
      },
    ]);
  });

  test('warns if the client is not compatible with recommend', () => {
    var message =
      'Please update algoliasearch/lite to the latest version in order to use recommend widgets.';
    var client = {};
    console.warn = jest.fn();

    var helper = algoliasearchHelper(client, 'indexName', {});
    helper.addFrequentlyBoughtTogether({ $$id: 1 }).recommend();

    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenLastCalledWith(message);
  });

  test('is not called by mutating methods', () => {
    var client = {
      getRecommendations: jest.fn().mockImplementationOnce(() => {
        return Promise.resolve({ results: [] });
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addFrequentlyBoughtTogether({ $$id: 1 });
    helper.removeFrequentlyBoughtTogether(1);
    helper.addRelatedProducts({ $$id: 2 });
    helper.removeRelatedProducts(2);
    helper.addTrendingItems({ $$id: 3 });
    helper.removeTrendingItems(3);
    helper.addTrendingFacets({ $$id: 4 });
    helper.removeTrendingFacets(4);
    helper.addLookingSimilar({ $$id: 5 });
    helper.removeLookingSimilar(5);
    helper.addRecommendedForYou({ $$id: 7 });
    helper.removeRecommendedForYou(7);

    expect(client.getRecommendations).not.toHaveBeenCalled();

    helper.addFrequentlyBoughtTogether({ $$id: 6 });
    helper.recommend();

    expect(client.getRecommendations).toHaveBeenCalledTimes(1);
  });

  test('does not re-request for cached queries', () => {
    var testData =
      require('../datasets/RecommendParameters/recommend.dataset')();

    var client = {
      getRecommendations: jest.fn().mockImplementation(() => {
        return Promise.resolve(testData.response);
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addFrequentlyBoughtTogether({
      $$id: 1,
      objectID: 'A0E20000000279B',
    });

    helper.recommend();

    expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    expect(client.getRecommendations).toHaveBeenLastCalledWith([
      {
        indexName: 'indexName',
        model: 'bought-together',
        objectID: 'A0E20000000279B',
        threshold: 0,
      },
    ]);

    helper.once('recommend:result', () => {
      helper.addFrequentlyBoughtTogether({
        $$id: 2,
        objectID: 'A0E20000000279C',
      });

      helper.recommend();

      expect(client.getRecommendations).toHaveBeenCalledTimes(2);
      expect(client.getRecommendations).toHaveBeenLastCalledWith([
        {
          indexName: 'indexName',
          model: 'bought-together',
          objectID: 'A0E20000000279C',
          threshold: 0,
        },
      ]);
    });
  });
  test('matches each response to the queries its request sent', async () => {
    var resolvers = [];
    var client = {
      getRecommendations: jest.fn((requests) => {
        var requestNumber = resolvers.length + 1;
        return new Promise((resolve) => {
          resolvers.push(() => {
            resolve({
              results: requests.map((request) => {
                return {
                  hits: [{ objectID: request.model + '-' + requestNumber }],
                };
              }),
            });
          });
        });
      }),
    };
    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addTrendingItems({ $$id: 1 });
    helper.recommend();
    // The trending-items query is sent again: it isn't cached yet.
    helper.addRelatedProducts({ $$id: 2, objectID: 'A' });
    helper.recommend();

    resolvers[0]();
    await new Promise(setImmediate);
    expect(helper.lastRecommendResults[1].hits).toEqual([
      { objectID: 'trending-items-1' },
    ]);
    resolvers[1]();
    await new Promise(setImmediate);

    expect(
      client.getRecommendations.mock.calls.map((call) => {
        return call[0].map((request) => request.model);
      })
    ).toEqual([['trending-items'], ['trending-items', 'related-products']]);
    expect(helper.lastRecommendResults[1].hits).toEqual([
      { objectID: 'trending-items-2' },
    ]);
    expect(helper.lastRecommendResults[2].hits).toEqual([
      { objectID: 'related-products-2' },
    ]);
  });

  test('excludes the input objectIDs from merged results', (done) => {
    var client = {
      getRecommendations: jest.fn().mockResolvedValue({
        results: [
          { hits: [{ objectID: 'a' }, { objectID: 'cart2' }] },
          { hits: [{ objectID: 'cart1' }, { objectID: 'c' }] },
        ],
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addFrequentlyBoughtTogether({ $$id: 1, objectID: 'cart1' });
    helper.addFrequentlyBoughtTogether({ $$id: 1, objectID: 'cart2' });

    // The helper reports a throwing listener as an `error` event.
    helper.on('error', (event) => done(event.error));
    helper.on('recommend:result', (event) => {
      var hits = event.recommend.results[1].hits;

      expect(
        hits.map(function (hit) {
          return hit.objectID;
        })
      ).toEqual(['a', 'c']);
      done();
    });

    helper.recommend();
  });
  test('excludes numeric input objectIDs', (done) => {
    var client = {
      getRecommendations: jest.fn().mockResolvedValue({
        results: [
          { hits: [{ objectID: 'a' }, { objectID: '2' }] },
          { hits: [{ objectID: '0' }, { objectID: 'c' }] },
        ],
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addFrequentlyBoughtTogether({ $$id: 1, objectID: 0 });
    helper.addFrequentlyBoughtTogether({ $$id: 1, objectID: 2 });

    helper.on('error', (event) => done(event.error));
    helper.on('recommend:result', (event) => {
      expect(
        event.recommend.results[1].hits.map(function (hit) {
          return hit.objectID;
        })
      ).toEqual(['a', 'c']);
      done();
    });

    helper.recommend();
  });
  test('attributes merged hits to the queryID of the response they come from', (done) => {
    var client = {
      getRecommendations: jest.fn().mockResolvedValue({
        results: [
          { queryID: 'q1', hits: [{ objectID: 'a' }, { objectID: 'b' }] },
          { queryID: 'q2', hits: [{ objectID: 'c' }, { objectID: 'a' }] },
        ],
      }),
    };

    var helper = algoliasearchHelper(client, 'indexName', {});

    helper.addFrequentlyBoughtTogether({ $$id: 1, objectID: 'cart1' });
    helper.addFrequentlyBoughtTogether({ $$id: 1, objectID: 'cart2' });

    helper.on('recommend:result', (event) => {
      var results = event.recommend.results;

      expect(results[1].hits).toEqual([
        { objectID: 'a', __queryID: 'q1' },
        { objectID: 'c', __queryID: 'q2' },
        { objectID: 'b', __queryID: 'q1' },
      ]);
      done();
    });

    helper.recommend();
  });
});
