/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { createSearchClient } from '@instantsearch/mocks';
import algoliasearchHelper, { RecommendParameters } from 'algoliasearch-helper';

import {
  createInitOptions,
  createRenderOptions,
} from '../../../../test/createWidget';
import { warning } from '../../../lib/utils';
import connectRecommendedForYou from '../connectRecommendedForYou';

describe('connectRecommendedForYou', () => {
  beforeEach(() => {
    warning.cache = {};
  });

  it('throws without render function', () => {
    expect(() => {
      // @ts-expect-error
      connectRecommendedForYou()({});
    }).toThrowErrorMatchingInlineSnapshot(`
      "The render function is not valid (received type Undefined).

      See documentation: https://www.algolia.com/doc/api-reference/widgets/recommended-for-you/js/#connector"
    `);
  });

  it('is a widget', () => {
    const render = jest.fn();
    const unmount = jest.fn();

    const customRecommendedForYou = connectRecommendedForYou(render, unmount);
    const widget = customRecommendedForYou({});

    expect(widget).toEqual(
      expect.objectContaining({
        $$type: 'ais.recommendedForYou',
        dependsOn: 'recommend',
        init: expect.any(Function),
        render: expect.any(Function),
        dispose: expect.any(Function),
      })
    );
  });

  it('accepts custom parameters', () => {
    const render = jest.fn();
    const unmount = jest.fn();

    const customRecommendedForYou = connectRecommendedForYou<{
      container: string;
    }>(render, unmount);
    const widget = customRecommendedForYou({ container: '#container' });

    expect(widget.$$type).toBe('ais.recommendedForYou');
  });

  it('renders during init and render', () => {
    const renderFn = jest.fn();
    const makeWidget = connectRecommendedForYou(renderFn);
    const widget = makeWidget({});

    expect(renderFn).toHaveBeenCalledTimes(0);

    const helper = algoliasearchHelper(createSearchClient(), '', {});
    helper.search = jest.fn();

    widget.init(createInitOptions({ helper, state: helper.state }));

    expect(renderFn).toHaveBeenCalledTimes(1);
    expect(renderFn).toHaveBeenLastCalledWith(
      expect.objectContaining({ items: [], widgetParams: {} }),
      true
    );

    widget.render(createRenderOptions({ helper }));

    expect(renderFn).toHaveBeenCalledTimes(2);
    expect(renderFn).toHaveBeenLastCalledWith(
      expect.objectContaining({ items: [], widgetParams: {} }),
      false
    );
  });

  describe('getWidgetParameters', () => {
    it('forwards widgetParams to the recommend state', () => {
      const makeWidget = connectRecommendedForYou(() => {});
      const widget = makeWidget({
        limit: 10,
        threshold: 95,
        queryParameters: {
          userToken: 'token',
          facetFilters: ['brand:Apple'],
          ruleContexts: ['home'],
        },
      });

      // @ts-expect-error
      const actual = widget.getWidgetParameters(new RecommendParameters(), {
        uiState: {},
      });

      expect(actual.params).toEqual([
        {
          // @ts-expect-error $$id is set when the widget is added
          $$id: widget.$$id,
          model: 'recommended-for-you',
          maxRecommendations: 10,
          threshold: 95,
          queryParameters: {
            userToken: 'token',
            facetFilters: ['brand:Apple'],
            ruleContexts: ['home'],
          },
        },
      ]);
    });

    it('never adds highlight tags, which the API rejects for this model', () => {
      const makeWidget = connectRecommendedForYou(() => {});
      const widget = makeWidget({
        escapeHTML: true,
        queryParameters: { userToken: 'token' },
      });

      // @ts-expect-error
      const actual = widget.getWidgetParameters(new RecommendParameters(), {
        uiState: {},
      });

      expect(actual.params[0]).toEqual({
        // @ts-expect-error $$id is set when the widget is added
        $$id: widget.$$id,
        model: 'recommended-for-you',
        maxRecommendations: undefined,
        threshold: undefined,
        queryParameters: { userToken: 'token' },
      });
    });

    it('replaces its own parameters', () => {
      const makeWidget = connectRecommendedForYou(() => {});
      const widget = makeWidget({ queryParameters: { userToken: 'token' } });

      const state = widget.getWidgetParameters(
        widget.getWidgetParameters(new RecommendParameters())
      );

      expect(state.params).toHaveLength(1);
    });
  });

  describe('getWidgetRenderState', () => {
    const results = () => ({
      hits: [
        {
          objectID: '1',
          name: '<b>Apple</b>',
          _highlightResult: {
            name: {
              value: '<b>Apple</b>',
              matchLevel: 'none',
              matchedWords: [],
            },
          },
        },
      ],
      queryID: 'queryID',
    });

    it('escapes the hits by default', () => {
      const makeWidget = connectRecommendedForYou(() => {});
      const widget = makeWidget({});
      const helper = algoliasearchHelper(createSearchClient(), '', {});

      const { items } = widget.getWidgetRenderState({
        ...createRenderOptions({ helper }),
        // @ts-ignore v4 and v5 client types expect search results here, v3 types are `any`
        results: results(),
      });

      expect(items).toEqual([
        expect.objectContaining({
          objectID: '1',
          name: '<b>Apple</b>',
          __position: 1,
          __queryID: 'queryID',
          _highlightResult: {
            name: {
              value: '&lt;b&gt;Apple&lt;/b&gt;',
              matchLevel: 'none',
              matchedWords: [],
            },
          },
        }),
      ]);
    });

    it('does not escape the hits with escapeHTML: false', () => {
      const makeWidget = connectRecommendedForYou(() => {});
      const widget = makeWidget({ escapeHTML: false });
      const helper = algoliasearchHelper(createSearchClient(), '', {});

      const { items } = widget.getWidgetRenderState({
        ...createRenderOptions({ helper }),
        // @ts-ignore v4 and v5 client types expect search results here, v3 types are `any`
        results: results(),
      });

      expect(items[0]._highlightResult).toEqual({
        name: { value: '<b>Apple</b>', matchLevel: 'none', matchedWords: [] },
      });
    });
  });

  describe('queryParameters warning', () => {
    it('warns about keys the API rejects', () => {
      expect(() =>
        connectRecommendedForYou(() => {})({
          queryParameters: {
            userToken: 'token',
            // @ts-ignore not supported for this model; v3 and v4 client types accept any search parameter
            query: 'phone',
            optionalFilters: ['brand:Apple'],
          },
        })
      ).toWarnDev(
        "[InstantSearch.js]: The Recommend API doesn't support these `queryParameters` for recommended-for-you, and rejects the request: `query`, `optionalFilters`.\n\nSee documentation: https://www.algolia.com/doc/api-reference/widgets/recommended-for-you/js/#connector"
      );
    });

    it('does not warn about supported keys', () => {
      expect(() =>
        connectRecommendedForYou(() => {})({
          queryParameters: {
            userToken: 'token',
            analytics: true,
            clickAnalytics: true,
            analyticsTags: ['tag'],
            filters: 'brand:Apple',
            facetFilters: ['brand:Apple'],
            numericFilters: ['price > 10'],
            tagFilters: ['tag'],
            attributesToRetrieve: ['name'],
            enableRules: true,
            ruleContexts: ['home'],
            getRankingInfo: true,
          },
        })
      ).not.toWarnDev();
    });
  });
});
