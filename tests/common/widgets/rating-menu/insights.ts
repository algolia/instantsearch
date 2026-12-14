import {
  createSearchClient,
  createMultiSearchResponse,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import userEvent from '@testing-library/user-event';

import type { RatingMenuWidgetSetup } from '.';
import type { TestOptions } from '../../common';

declare const window: Window &
  typeof globalThis & {
    aa: jest.Mock;
  };

export function createInsightsTests(
  setup: RatingMenuWidgetSetup,
  { act }: Required<TestOptions>
) {
  describe('insights', () => {
    test(`doesn't send clickedFilters when refining`, async () => {
      const delay = 100;
      const margin = 10;
      const attribute = 'rating';

      window.aa = Object.assign(jest.fn(), { version: '2.17.2' });

      const options = {
        instantSearchOptions: {
          insights: true,
          indexName: 'indexName',
          searchClient: createSearchClient({
            search: jest.fn(async () => {
              await wait(delay);
              return createMultiSearchResponse(
                createSingleSearchResponse({
                  facets: {
                    [attribute]: {
                      0: 3422,
                      1: 156,
                      2: 194,
                      3: 1622,
                      4: 13925,
                      5: 2150,
                    },
                  },
                  facets_stats: {
                    [attribute]: { min: 1, max: 5, avg: 2, sum: 71860 },
                  },
                })
              );
            }),
          }),
        },
        widgetParams: { attribute },
      };

      await setup(options);

      // Wait for initial results to populate the widget
      await act(async () => {
        await wait(margin + delay);
        await wait(0);
      });

      const getLink = () => document.querySelector('.ais-RatingMenu-link')!;

      await act(async () => {
        userEvent.click(getLink());
        await wait(0);
      });
      await act(async () => {
        userEvent.click(getLink());
        await wait(0);
      });

      const methods = window.aa.mock.calls.map(([method]) => method);
      expect(methods).not.toContain('clickedFilters');
    });
  });
}
