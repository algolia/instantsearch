import { createRecommendSearchClient } from '@instantsearch/mocks/fixtures';
import { wait } from '@instantsearch/testutils';
import { screen } from '@testing-library/dom';

import { skippableDescribe } from '../../common';

import type { RecommendedForYouConnectorSetup } from '.';
import type { SetupOptions, TestOptions } from '../../common';

export function createOptionsTests(
  setup: RecommendedForYouConnectorSetup,
  { act, skippedTests }: Required<TestOptions>
) {
  skippableDescribe('options', skippedTests, () => {
    test('forwards parameters to the client', async () => {
      const searchClient = createRecommendSearchClient();
      const options: SetupOptions<RecommendedForYouConnectorSetup> = {
        instantSearchOptions: { indexName: 'indexName', searchClient },
        widgetParams: {
          limit: 2,
          threshold: 3,
          queryParameters: {
            userToken: 'user-1',
            facetFilters: ['brand:Apple'],
          },
          escapeHTML: false,
        },
      };

      await setup(options);

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.getRecommendations).toHaveBeenCalledTimes(1);
      expect(searchClient.getRecommendations).toHaveBeenCalledWith([
        {
          indexName: 'indexName',
          model: 'recommended-for-you',
          maxRecommendations: 2,
          threshold: 3,
          queryParameters: {
            userToken: 'user-1',
            facetFilters: ['brand:Apple'],
          },
        },
      ]);
    });

    test('sends no request and renders no items without a user token', async () => {
      const searchClient = createRecommendSearchClient();
      const options: SetupOptions<RecommendedForYouConnectorSetup> = {
        instantSearchOptions: { indexName: 'indexName', searchClient },
        widgetParams: {},
      };

      await setup(options);

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.getRecommendations).not.toHaveBeenCalled();
      expect(screen.getByRole('list')).toMatchInlineSnapshot(`<ul />`);
    });

    test('returns recommendations', async () => {
      const options: SetupOptions<RecommendedForYouConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createRecommendSearchClient(),
        },
        widgetParams: { queryParameters: { userToken: 'user-1' } },
      };

      await setup(options);

      expect(screen.getByRole('list')).toMatchInlineSnapshot(`<ul />`);

      await act(async () => {
        await wait(0);
      });

      expect(screen.getByRole('list')).toMatchInlineSnapshot(`
        <ul>
          <li>
            1
          </li>
          <li>
            2
          </li>
        </ul>
      `);
    });

    test('transforms recommendations', async () => {
      const options: SetupOptions<RecommendedForYouConnectorSetup> = {
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createRecommendSearchClient({
            minimal: true,
          }),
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
      };

      await setup(options);

      expect(screen.getByRole('list')).toMatchInlineSnapshot(`<ul />`);

      await act(async () => {
        await wait(0);
      });

      expect(screen.getByRole('list')).toMatchInlineSnapshot(`
        <ul>
          <li>
            (1)
          </li>
          <li>
            (2)
          </li>
        </ul>
      `);
    });
  });
}
