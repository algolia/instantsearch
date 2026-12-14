import { createRecommendSearchClient } from '@instantsearch/mocks/fixtures';
import { wait } from '@instantsearch/testutils';

import type { RecommendedForYouWidgetSetup } from '.';
import type { TestOptions } from '../../common';

export function createOptionsTests(
  setup: RecommendedForYouWidgetSetup,
  { act }: Required<TestOptions>
) {
  describe('options', () => {
    test('renders with default props', async () => {
      const searchClient = createRecommendSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: { queryParameters: { userToken: 'user-1' } },
      });

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
        <section
          class="ais-RecommendedForYou"
        >
          <h3
            class="ais-RecommendedForYou-title"
          >
            Recommended for you
          </h3>
          <div
            class="ais-RecommendedForYou-container"
          >
            <ol
              class="ais-RecommendedForYou-list"
            >
              <li
                class="ais-RecommendedForYou-item"
              >
                {
          "_highlightResult": {
            "name": {
              "matchLevel": "none",
              "matchedWords": [],
              "value": "&lt;em&gt;Moschino Love&lt;/em&gt; – Shoulder bag"
            }
          },
          "name": "Moschino Love – Shoulder bag",
          "objectID": "1",
          "__position": 1
        }
              </li>
              <li
                class="ais-RecommendedForYou-item"
              >
                {
          "_highlightResult": {
            "name": {
              "matchLevel": "none",
              "matchedWords": [],
              "value": "&lt;em&gt;Bag&lt;/em&gt; “Sabrina“ medium Gabs"
            }
          },
          "name": "Bag “Sabrina“ medium Gabs",
          "objectID": "2",
          "__position": 2
        }
              </li>
            </ol>
          </div>
        </section>
      `);
    });

    test('renders transformed items', async () => {
      const searchClient = createRecommendSearchClient({
        minimal: true,
      });

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          queryParameters: { userToken: 'user-1' },
          transformItems(items) {
            return items.map((item) => ({
              ...item,
              objectID: `(${item.objectID})`,
            }));
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
        <section
          class="ais-RecommendedForYou"
        >
          <h3
            class="ais-RecommendedForYou-title"
          >
            Recommended for you
          </h3>
          <div
            class="ais-RecommendedForYou-container"
          >
            <ol
              class="ais-RecommendedForYou-list"
            >
              <li
                class="ais-RecommendedForYou-item"
              >
                {
          "objectID": "(1)",
          "__position": 1
        }
              </li>
              <li
                class="ais-RecommendedForYou-item"
              >
                {
          "objectID": "(2)",
          "__position": 2
        }
              </li>
            </ol>
          </div>
        </section>
      `);
    });

    test('renders with no results', async () => {
      const searchClient = createRecommendSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          queryParameters: { userToken: 'user-1' },
          // This simulates receiving no recommendations
          limit: 0,
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
        <section
          class="ais-RecommendedForYou ais-RecommendedForYou--empty"
        >
          No results
        </section>
      `);
    });

    test('renders the empty state and sends no request without a user token', async () => {
      const searchClient = createRecommendSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {},
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.getRecommendations).not.toHaveBeenCalled();
      expect(document.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
        <section
          class="ais-RecommendedForYou ais-RecommendedForYou--empty"
        >
          No results
        </section>
      `);
    });

    test('passes parameters correctly', async () => {
      const searchClient = createRecommendSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          queryParameters: {
            userToken: 'user-1',
            filters: 'brand:Apple',
          },
          threshold: 80,
          limit: 3,
          escapeHTML: false,
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
      expect(searchClient.getRecommendations).toHaveBeenCalledWith([
        {
          indexName: 'indexName',
          model: 'recommended-for-you',
          queryParameters: {
            userToken: 'user-1',
            filters: 'brand:Apple',
          },
          threshold: 80,
          maxRecommendations: 3,
        },
      ]);
    });

    test('escapes the hits but sends no highlight tags when `escapeHTML` is true', async () => {
      const searchClient = createRecommendSearchClient();
      let recommendItems: Parameters<
        NonNullable<
          Parameters<RecommendedForYouWidgetSetup>[0]['widgetParams']['transformItems']
        >
      >[0] = [];

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          queryParameters: { userToken: 'user-1' },
          transformItems: (items) => {
            recommendItems = items;
            return items;
          },
          escapeHTML: true,
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.getRecommendations).toHaveBeenCalledWith([
        expect.objectContaining({
          queryParameters: { userToken: 'user-1' },
        }),
      ]);

      expect(recommendItems[0]._highlightResult!.name).toEqual({
        matchLevel: 'none',
        matchedWords: [],
        value: '&lt;em&gt;Moschino Love&lt;/em&gt; – Shoulder bag',
      });
    });
  });
}
