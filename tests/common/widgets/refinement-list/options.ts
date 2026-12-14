import {
  createMultiSearchResponse,
  createSearchClient,
  createSFFVResponse,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import {
  normalizeSnapshot as commonNormalizeSnapshot,
  wait,
} from '@instantsearch/testutils';
import userEvent from '@testing-library/user-event';

import { skippableTest } from '../../common';

import type { RefinementListWidgetSetup } from '.';
import type { TestOptions } from '../../common';

function normalizeSnapshot(html: string) {
  // Every flavor renders the shared markup; what's left is how Vue 2
  // serializes the search box DOM, not a markup difference.
  return (
    commonNormalizeSnapshot(html)
      // Vue 2 reflects the input's `value` (bound through `domProps`) as an
      // attribute; the other flavors only set the property.
      .replace('value="nothing"', '')
      // Vue 2 serializes boolean attributes with their name as value.
      .replace('novalidate="novalidate"', 'novalidate=""')
      .replace('hidden="hidden"', 'hidden=""')
  );
}

export function createOptionsTests(
  setup: RefinementListWidgetSetup,
  { act, skippedTests }: Required<TestOptions>
) {
  describe('options', () => {
    test('renders with props', async () => {
      const searchClient = createMockedSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: { attribute: 'brand' },
      });

      await act(async () => {
        await wait(0);
      });

      expect(
        document.querySelectorAll('.ais-RefinementList-item')
      ).toHaveLength(10);

      expect(searchClient.search).toHaveBeenCalledTimes(1);

      expect(
        document.querySelector('.ais-RefinementList')
      ).toMatchNormalizedInlineSnapshot(
        normalizeSnapshot,
        `
        <div
          class="ais-RefinementList"
        >
          <ul
            class="ais-RefinementList-list"
          >
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Insignia™"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Insignia™
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  746
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Samsung"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Samsung
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  633
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Metra"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Metra
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  591
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="HP"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  HP
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  530
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Apple"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Apple
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  442
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="GE"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  GE
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  394
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Sony"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Sony
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  350
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Incipio"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Incipio
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  320
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="KitchenAid"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  KitchenAid
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  318
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Whirlpool"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Whirlpool
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  298
                </span>
              </label>
            </li>
          </ul>
        </div>
      `
      );

      const firstCheckbox = document.querySelector(
        '.ais-RefinementList-checkbox'
      ) as HTMLInputElement;

      expect(firstCheckbox).not.toBeChecked();

      userEvent.click(firstCheckbox);

      await act(async () => {
        await wait(0);
      });

      expect(firstCheckbox).toBeChecked();

      // Once on load, once on check.
      expect(searchClient.search).toHaveBeenCalledTimes(2);
      expect(searchClient.search).toHaveBeenLastCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            params: expect.objectContaining({
              facetFilters: [['brand:Insignia™']],
            }),
          }),
        ])
      );
    });

    test('enables conjunctive faceting', async () => {
      const searchClient = createMockedSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: { attribute: 'brand', operator: 'and' },
      });

      await act(async () => {
        await wait(0);
      });

      expect(
        document.querySelectorAll('.ais-RefinementList-item').length
      ).toEqual(10);

      const [checkbox1, checkbox2] = [
        ...document.querySelectorAll<HTMLInputElement>(
          '.ais-RefinementList-checkbox'
        ),
      ].slice(0, 2);

      userEvent.click(checkbox1); // client.search call 2
      userEvent.click(checkbox2); // client.search call 3

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledTimes(3);

      expect(searchClient.search).toHaveBeenLastCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            params: expect.objectContaining({
              facetFilters: ['brand:Insignia™', 'brand:Samsung'],
            }),
          }),
        ])
      );
    });

    test('limits the number of items to display', async () => {
      const searchClient = createMockedSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: { attribute: 'brand', limit: 5 },
      });

      await act(async () => {
        await wait(0);
      });

      expect(
        document.querySelectorAll('.ais-RefinementList-item')
      ).toHaveLength(5);

      expect(
        document.querySelector('.ais-RefinementList')
      ).toMatchNormalizedInlineSnapshot(
        normalizeSnapshot,
        `
        <div
          class="ais-RefinementList"
        >
          <ul
            class="ais-RefinementList-list"
          >
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Insignia™"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Insignia™
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  746
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Samsung"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Samsung
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  633
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Metra"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Metra
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  591
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="HP"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  HP
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  530
                </span>
              </label>
            </li>
            <li
              class="ais-RefinementList-item"
            >
              <label
                class="ais-RefinementList-label"
              >
                <input
                  class="ais-RefinementList-checkbox"
                  type="checkbox"
                  value="Apple"
                />
                <span
                  class="ais-RefinementList-labelText"
                >
                  Apple
                </span>
                <span
                  class="ais-RefinementList-count"
                >
                  442
                </span>
              </label>
            </li>
          </ul>
        </div>
      `
      );
    });

    test('transforms the items', async () => {
      const searchClient = createMockedSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          attribute: 'brand',
          transformItems(items) {
            return items.map((item) => ({
              ...item,
              label: item.label.toUpperCase(),
              highlighted: item.highlighted!.toUpperCase(),
            }));
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(
        Array.from(
          document.querySelectorAll('.ais-RefinementList-labelText')
        ).map((item) => item.textContent)
      ).toEqual([
        'INSIGNIA™',
        'SAMSUNG',
        'METRA',
        'HP',
        'APPLE',
        'GE',
        'SONY',
        'INCIPIO',
        'KITCHENAID',
        'WHIRLPOOL',
      ]);
    });

    test('formats the counts with the locale', async () => {
      const searchClient = createMockedSearchClient(
        {},
        {
          Samsung: 12345,
          Apple: 42,
        }
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: { attribute: 'brand' },
      });

      await act(async () => {
        await wait(0);
      });

      expect(
        Array.from(document.querySelectorAll('.ais-RefinementList-count')).map(
          (item) => item.textContent
        )
      ).toEqual([(12345).toLocaleString(), '42']);
    });

    test('keeps focus on toggled input between re-renders', async () => {
      const searchClient = createMockedSearchClient(
        {},
        {
          Apple: 100,
          '2" inch': 200,
          Samsung: 300,
        }
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: { attribute: 'brand' },
      });

      await act(async () => {
        await wait(0);
      });

      expect(document.activeElement).toEqual(document.body);

      const initialTargetItem = document.querySelector(
        '.ais-RefinementList-checkbox[value="2\\" inch"]'
      )!;

      await act(async () => {
        /**
         * Jest wrongly fails the last assertion when running in Vue 3
         * (`activeElement` is reset to body).
         * Duplicating the following call fixes this as a workaround,
         * and doesn't change the objective of this test.
         */
        userEvent.click(initialTargetItem);
        userEvent.click(initialTargetItem);
        expect(document.activeElement).toEqual(initialTargetItem);
        await wait(0);
      });

      const updatedTargetItem = document.querySelector(
        '.ais-RefinementList-checkbox[value="2\\" inch"]'
      )!;

      expect(updatedTargetItem).not.toBeChecked();
      expect(document.activeElement).toEqual(updatedTargetItem);
    });

    // Unlike the test above, this one uses a single click so the item's
    // `isRefined` actually flips. Because the Preact key includes
    // `isRefined`, the old <input> unmounts and a fresh one mounts. The
    // click-focused element is gone; only the post-render focus
    // restoration in the JS flavor's `componentDidUpdate` can put focus on
    // the new input. If the restoration logic builds a CSS selector with
    // values that contain `"` but only escapes the first one,
    // `querySelector` throws and focus drops to body.
    // Vue 3 resets `activeElement` to body across re-renders without an
    // equivalent restoration mechanism, so this test is skipped there
    // (see `tests/common-widgets.test.js` in vue-instantsearch).
    skippableTest(
      'keeps focus on toggled input between re-renders (multiple values that should be escaped)',
      skippedTests,
      async () => {
        const searchClient = createMockedSearchClient(
          {},
          {
            Apple: 100,
            '7-1/2" - 9-1/2"': 200,
            Samsung: 300,
          }
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: { attribute: 'brand' },
        });

        await act(async () => {
          await wait(0);
        });

        const initialTargetItem = document.querySelector(
          '.ais-RefinementList-checkbox[value="7-1/2\\" - 9-1/2\\""]'
        )!;

        await act(async () => {
          userEvent.click(initialTargetItem);
          await wait(0);
        });

        const updatedTargetItem = document.querySelector(
          '.ais-RefinementList-checkbox[value="7-1/2\\" - 9-1/2\\""]'
        )!;

        expect(updatedTargetItem).toBeChecked();
        expect(document.activeElement).toEqual(updatedTargetItem);
      }
    );

    test('does not display facets that should be hidden based on the renderingContent', async () => {
      const searchClient = createMockedSearchClient(undefined, undefined, {
        facetOrdering: {
          values: {
            brand: {
              hide: ['Apple'],
            },
          },
        },
      });

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          attribute: 'brand',
          searchable: true,
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(
        Array.from(
          document.querySelectorAll('.ais-RefinementList-labelText')
        ).map((item) => item.textContent)
      ).toEqual([
        'Insignia™',
        'Samsung',
        'Metra',
        'HP',
        'GE',
        'Sony',
        'Incipio',
        'KitchenAid',
        'Whirlpool',
        'LG',
      ]);
    });

    describe('sorting', () => {
      test('sorts the items by ascending name', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            sortBy: ['name:asc'],
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'Apple',
          'Canon',
          'Dell',
          'Dynex™',
          'Epson',
          'Frigidaire',
          'GE',
          'HP',
          'Hamilton Beach',
          'Incipio',
        ]);
      });

      test('sorts the items by descending name', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            sortBy: ['name:desc'],
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'Whirlpool',
          'Speck',
          'Sony',
          'Samsung',
          'Platinum',
          'OtterBox',
          'Metra',
          'LG',
          'KitchenAid',
          'Insignia™',
        ]);
      });

      test('sorts the items by count', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            sortBy: ['count'],
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-count')
          ).map((item) => item.textContent)
        ).toEqual([
          '746',
          '633',
          '591',
          '530',
          '442',
          '394',
          '350',
          '320',
          '318',
          '298',
        ]);
      });

      test('sorts the items by refinement state', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            sortBy: ['isRefined'],
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'Insignia™',
          'Samsung',
          'Metra',
          'HP',
          'Apple',
          'GE',
          'Sony',
          'Incipio',
          'KitchenAid',
          'Whirlpool',
        ]);

        const [checkbox1, checkbox2] = Array.from(
          document.querySelectorAll<HTMLInputElement>(
            '.ais-RefinementList-checkbox'
          )
        ).slice(-2);

        userEvent.click(checkbox1);
        userEvent.click(checkbox2);

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'KitchenAid',
          'Whirlpool',
          'Insignia™',
          'Samsung',
          'Metra',
          'HP',
          'Apple',
          'GE',
          'Sony',
          'Incipio',
        ]);
      });

      test('sorts the items using a sorting function', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            sortBy: (a, b) => a.name.length - b.name.length,
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'HP',
          'GE',
          'LG',
          'Sony',
          'Dell',
          'Metra',
          'Apple',
          'Canon',
          'Speck',
          'Epson',
        ]);
      });
    });

    describe('searching', () => {
      test('displays a search box', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            searchable: true,
            searchablePlaceholder: 'Search brands',
          },
        });

        await act(async () => {
          await wait(0);
        });

        const searchInput = document.querySelector(
          '.ais-SearchBox-input'
        ) as HTMLInputElement;

        expect(
          document.querySelector('.ais-RefinementList-searchBox')
        ).toBeInTheDocument();
        expect(searchInput).toHaveAttribute('placeholder', 'Search brands');
        expect(
          document.querySelector('.ais-RefinementList-labelText')
        ).toMatchNormalizedInlineSnapshot(
          normalizeSnapshot,
          `
          <span
            class="ais-RefinementList-labelText"
          >
            Insignia™
          </span>
        `
        );
        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'Insignia™',
          'Samsung',
          'Metra',
          'HP',
          'Apple',
          'GE',
          'Sony',
          'Incipio',
          'KitchenAid',
          'Whirlpool',
        ]);

        userEvent.type(searchInput, 'app');

        await act(async () => {
          await wait(0);
        });

        // One facet search per keystroke
        const facetSearches = getFacetSearches(searchClient);
        expect(facetSearches).toHaveLength('app'.length);
        expect(facetSearches[facetSearches.length - 1]).toEqual([
          {
            type: 'facet',
            indexName: 'indexName',
            facet: 'brand',
            params: expect.objectContaining({ facetQuery: 'app' }),
          },
        ]);
        expect(
          document.querySelector('.ais-RefinementList-labelText')
        ).toMatchNormalizedInlineSnapshot(
          normalizeSnapshot,
          `
          <span
            class="ais-RefinementList-labelText"
          >
            <span
              class="ais-Highlight"
            >
              <mark
                class="ais-Highlight-highlighted"
              >
                App
              </mark>
              <span
                class="ais-Highlight-nonHighlighted"
              >
                le
              </span>
            </span>
          </span>
        `
        );
        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'Apple',
          'Alpine',
          'APC',
          'Amped Wireless',
          "Applebee's",
          'Amplicom',
          'Apollo Enclosures',
          'Apple®',
          'Applica',
          'Apricorn',
        ]);
      });

      test('displays a fallback when there are no results', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            searchable: true,
            searchablePlaceholder: 'Search brands',
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(1);

        userEvent.type(
          document.querySelector('.ais-SearchBox-input') as HTMLInputElement,
          'nothing'
        );

        await act(async () => {
          await wait(0);
        });

        expect(getFacetSearches(searchClient)).toHaveLength('nothing'.length);

        expect(
          document.querySelector('.ais-RefinementList-noResults')
        ).toHaveTextContent('No results.');

        expect(document.querySelector('.ais-RefinementList-list')).toBeNull();
        expect(
          document.querySelector('.ais-RefinementList')
        ).toMatchNormalizedInlineSnapshot(
          normalizeSnapshot,
          `
          <div
            class="ais-RefinementList ais-RefinementList--noRefinement"
          >
            <div
              class="ais-RefinementList-searchBox"
            >
              <div
                class="ais-SearchBox"
              >
                <form
                  action=""
                  class="ais-SearchBox-form"
                  novalidate=""
                  role="search"
                >
                  <input
                    aria-label="Search for filters"
                    autocapitalize="off"
                    autocomplete="off"
                    autocorrect="off"
                    class="ais-SearchBox-input"
                    maxlength="512"
                    placeholder="Search brands"
                    spellcheck="false"
                    type="search"
                  />
                  <button
                    aria-label="Submit the search query"
                    class="ais-SearchBox-submit"
                    title="Submit the search query"
                    type="submit"
                  >
                    <svg
                      aria-hidden="true"
                      class="ais-SearchBox-submitIcon"
                      height="10"
                      viewBox="0 0 40 40"
                      width="10"
                    >
                      <path
                        d="M26.804 29.01c-2.832 2.34-6.465 3.746-10.426 3.746C7.333 32.756 0 25.424 0 16.378 0 7.333 7.333 0 16.378 0c9.046 0 16.378 7.333 16.378 16.378 0 3.96-1.406 7.594-3.746 10.426l10.534 10.534c.607.607.61 1.59-.004 2.202-.61.61-1.597.61-2.202.004L26.804 29.01zm-10.426.627c7.323 0 13.26-5.936 13.26-13.26 0-7.32-5.937-13.257-13.26-13.257C9.056 3.12 3.12 9.056 3.12 16.378c0 7.323 5.936 13.26 13.258 13.26z"
                      />
                    </svg>
                  </button>
                  <button
                    aria-label="Clear the search query"
                    class="ais-SearchBox-reset"
                    title="Clear the search query"
                    type="reset"
                  >
                    <svg
                      aria-hidden="true"
                      class="ais-SearchBox-resetIcon"
                      height="10"
                      viewBox="0 0 20 20"
                      width="10"
                    >
                      <path
                        d="M8.114 10L.944 2.83 0 1.885 1.886 0l.943.943L10 8.113l7.17-7.17.944-.943L20 1.886l-.943.943-7.17 7.17 7.17 7.17.943.944L18.114 20l-.943-.943-7.17-7.17-7.17 7.17-.944.943L0 18.114l.943-.943L8.113 10z"
                      />
                    </svg>
                  </button>
                  <span
                    class="ais-SearchBox-loadingIndicator"
                    hidden=""
                  >
                    <svg
                      aria-hidden="true"
                      aria-label="Results are loading"
                      class="ais-SearchBox-loadingIcon"
                      height="16"
                      stroke="#444"
                      viewBox="0 0 38 38"
                      width="16"
                    >
                      <g
                        fill="none"
                        fill-rule="evenodd"
                      >
                        <g
                          stroke-width="2"
                          transform="translate(1 1)"
                        >
                          <circle
                            cx="18"
                            cy="18"
                            r="18"
                            stroke-opacity=".5"
                          />
                          <path
                            d="M36 18c0-9.94-8.06-18-18-18"
                          >
                            <animatetransform
                              attributeName="transform"
                              dur="1s"
                              from="0 18 18"
                              repeatCount="indefinite"
                              to="360 18 18"
                              type="rotate"
                            />
                          </path>
                        </g>
                      </g>
                    </svg>
                  </span>
                </form>
              </div>
            </div>
            <div
              class="ais-RefinementList-noResults"
            >
              No results.
            </div>
          </div>
        `
        );
      });

      test('does not display hidden items when searching', async () => {
        const searchClient = createMockedSearchClient(undefined, undefined, {
          facetOrdering: {
            values: {
              brand: {
                hide: ['Apple'],
              },
            },
          },
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            searchable: true,
            searchablePlaceholder: 'Search brands',
          },
        });

        await act(async () => {
          await wait(0);
        });

        const searchInput = document.querySelector(
          '.ais-SearchBox-input'
        ) as HTMLInputElement;
        userEvent.type(searchInput, 'app');

        await act(async () => {
          await wait(0);
        });

        expect(
          Array.from(
            document.querySelectorAll('.ais-RefinementList-labelText')
          ).map((item) => item.textContent)
        ).toEqual([
          'Apple',
          'Alpine',
          'APC',
          'Amped Wireless',
          "Applebee's",
          'Amplicom',
          'Apollo Enclosures',
          'Apple®',
          'Applica',
          'Apricorn',
        ]);
      });

      skippableTest(
        'selects first item on submitting the search (with searchableSelectOnSubmit: true)',
        skippedTests,
        async () => {
          const searchClient = createMockedSearchClient();
          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              attribute: 'brand',
              searchable: true,
              searchablePlaceholder: 'Search brands',
            },
          });
          await act(async () => {
            await wait(0);
          });
          const searchInput = document.querySelector(
            '.ais-SearchBox-input'
          ) as HTMLInputElement;

          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Insignia™ ☐
          Samsung ☐
          Metra ☐
          HP ☐
          Apple ☐
          GE ☐
          Sony ☐
          Incipio ☐
          KitchenAid ☐
          Whirlpool ☐"
        `);

          userEvent.type(searchInput, 'app');
          await act(async () => {
            await wait(0);
          });
          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Apple ☐
          Alpine ☐
          APC ☐
          Amped Wireless ☐
          Applebee's ☐
          Amplicom ☐
          Apollo Enclosures ☐
          Apple® ☐
          Applica ☐
          Apricorn ☐"
        `);

          userEvent.type(searchInput, '{enter}');
          await act(async () => {
            await wait(0);
          });
          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Apple ☒
          Insignia™ ☐
          Samsung ☐
          Metra ☐
          HP ☐
          GE ☐
          Sony ☐
          Incipio ☐
          KitchenAid ☐
          Whirlpool ☐"
        `);

          userEvent.type(searchInput, '{enter}');
          await act(async () => {
            await wait(0);
          });
          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Insignia™ ☐
          Samsung ☐
          Metra ☐
          HP ☐
          Apple ☐
          GE ☐
          Sony ☐
          Incipio ☐
          KitchenAid ☐
          Whirlpool ☐"
        `);
        }
      );

      skippableTest(
        'does not select first item on submitting the search (with searchableSelectOnSubmit: false)',
        skippedTests,
        async () => {
          const searchClient = createMockedSearchClient();
          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              attribute: 'brand',
              searchable: true,
              searchablePlaceholder: 'Search brands',
              searchableSelectOnSubmit: false,
            },
          });
          await act(async () => {
            await wait(0);
          });
          const searchInput = document.querySelector(
            '.ais-SearchBox-input'
          ) as HTMLInputElement;

          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Insignia™ ☐
          Samsung ☐
          Metra ☐
          HP ☐
          Apple ☐
          GE ☐
          Sony ☐
          Incipio ☐
          KitchenAid ☐
          Whirlpool ☐"
        `);

          userEvent.type(searchInput, 'app');
          await act(async () => {
            await wait(0);
          });
          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Apple ☐
          Alpine ☐
          APC ☐
          Amped Wireless ☐
          Applebee's ☐
          Amplicom ☐
          Apollo Enclosures ☐
          Apple® ☐
          Applica ☐
          Apricorn ☐"
        `);

          userEvent.type(searchInput, '{enter}');
          await act(async () => {
            await wait(0);
          });
          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Apple ☐
          Alpine ☐
          APC ☐
          Amped Wireless ☐
          Applebee's ☐
          Amplicom ☐
          Apollo Enclosures ☐
          Apple® ☐
          Applica ☐
          Apricorn ☐"
        `);

          userEvent.type(searchInput, '{enter}');
          await act(async () => {
            await wait(0);
          });
          expect(textRepresentation()).toMatchInlineSnapshot(`
          "Apple ☐
          Alpine ☐
          APC ☐
          Amped Wireless ☐
          Applebee's ☐
          Amplicom ☐
          Apollo Enclosures ☐
          Apple® ☐
          Applica ☐
          Apricorn ☐"
        `);
        }
      );
    });

    describe('Show more/less', () => {
      test('displays a "Show more" button', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            showMore: true,
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelectorAll('.ais-RefinementList-item')
        ).toHaveLength(10);

        const showMoreButton = document.querySelector(
          '.ais-RefinementList-showMore'
        ) as HTMLButtonElement;

        expect(showMoreButton).toHaveTextContent('Show more');
        expect(showMoreButton).toHaveAttribute('aria-expanded', 'false');

        expect(
          document.querySelector('.ais-RefinementList')
        ).toMatchNormalizedInlineSnapshot(
          normalizeSnapshot,
          `
          <div
            class="ais-RefinementList"
          >
            <ul
              class="ais-RefinementList-list"
            >
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Insignia™"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Insignia™
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    746
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Samsung"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Samsung
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    633
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Metra"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Metra
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    591
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="HP"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    HP
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    530
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Apple"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Apple
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    442
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="GE"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    GE
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    394
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Sony"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Sony
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    350
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Incipio"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Incipio
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    320
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="KitchenAid"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    KitchenAid
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    318
                  </span>
                </label>
              </li>
              <li
                class="ais-RefinementList-item"
              >
                <label
                  class="ais-RefinementList-label"
                >
                  <input
                    class="ais-RefinementList-checkbox"
                    type="checkbox"
                    value="Whirlpool"
                  />
                  <span
                    class="ais-RefinementList-labelText"
                  >
                    Whirlpool
                  </span>
                  <span
                    class="ais-RefinementList-count"
                  >
                    298
                  </span>
                </label>
              </li>
            </ul>
            <button
              aria-expanded="false"
              class="ais-RefinementList-showMore"
              type="button"
            >
              Show more
            </button>
          </div>
        `
        );

        userEvent.click(showMoreButton);

        await act(async () => {
          await wait(0);
        });

        expect(showMoreButton).toHaveTextContent('Show less');
        expect(showMoreButton).toHaveAttribute('aria-expanded', 'true');
        expect(
          document.querySelectorAll('.ais-RefinementList-item')
        ).toHaveLength(20);
      });

      test('limits the number of items to reveal', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            showMore: true,
            showMoreLimit: 11,
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelectorAll('.ais-RefinementList-item')
        ).toHaveLength(10);

        expect(
          document.querySelector('.ais-RefinementList-showMore')
        ).toBeInTheDocument();

        userEvent.click(
          document.querySelector(
            '.ais-RefinementList-showMore'
          ) as HTMLButtonElement
        );

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelectorAll('.ais-RefinementList-item')
        ).toHaveLength(11);
        expect(
          document.querySelector('.ais-RefinementList-showMore')
        ).toBeInTheDocument();
      });

      test('hides the "Show more" button while searching', async () => {
        const searchClient = createMockedSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            attribute: 'brand',
            showMore: true,
            searchable: true,
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelector('.ais-RefinementList-showMore')
        ).toBeInTheDocument();

        userEvent.type(
          document.querySelector('.ais-SearchBox-input') as HTMLInputElement,
          'app'
        );

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelectorAll('.ais-RefinementList-item').length
        ).toBeGreaterThan(0);
        expect(
          document.querySelector('.ais-RefinementList-showMore')
        ).toBeNull();

        userEvent.clear(
          document.querySelector('.ais-SearchBox-input') as HTMLInputElement
        );
        userEvent.type(
          document.querySelector('.ais-SearchBox-input') as HTMLInputElement,
          'nothing'
        );

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelector('.ais-RefinementList-noResults')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-RefinementList-showMore')
        ).toBeNull();
      });

      test.skip('does not accept a `showMoreLimit` limit below `limit`', async () => {
        const searchClient = createMockedSearchClient();

        await expect(
          async () =>
            await setup({
              instantSearchOptions: {
                indexName: 'indexName',
                searchClient,
              },
              widgetParams: {
                attribute: 'brand',
                showMore: true,
                limit: 100,
                showMoreLimit: 1,
              },
            })
        ).rejects.toThrowErrorMatchingInlineSnapshot(`
                "\`showMoreLimit\` should be greater than \`limit\`.

                See documentation: https://www.algolia.com/doc/api-reference/widgets/refinement-list/js/#connector"
              `);
      });
    });
  });
}

const FACET_HITS = [
  {
    value: 'Apple',
    highlighted: '__ais-highlight__App__/ais-highlight__le',
    count: 442,
  },
  {
    value: 'Alpine',
    highlighted: '__ais-highlight__Alp__/ais-highlight__ine',
    count: 30,
  },
  {
    value: 'APC',
    highlighted: '__ais-highlight__AP__/ais-highlight__C',
    count: 24,
  },
  {
    value: 'Amped Wireless',
    highlighted: '__ais-highlight__Amp__/ais-highlight__ed Wireless',
    count: 4,
  },
  {
    value: "Applebee's",
    highlighted: "__ais-highlight__App__/ais-highlight__lebee's",
    count: 2,
  },
  {
    value: 'Amplicom',
    highlighted: '__ais-highlight__Amp__/ais-highlight__licom',
    count: 1,
  },
  {
    value: 'Apollo Enclosures',
    highlighted: '__ais-highlight__Ap__/ais-highlight__ollo Enclosures',
    count: 1,
  },
  {
    value: 'Apple®',
    highlighted: '__ais-highlight__App__/ais-highlight__le®',
    count: 1,
  },
  {
    value: 'Applica',
    highlighted: '__ais-highlight__App__/ais-highlight__lica',
    count: 1,
  },
  {
    value: 'Apricorn',
    highlighted: '__ais-highlight__Ap__/ais-highlight__ricorn',
    count: 1,
  },
];

function createMockedSearchClient(
  parameters: Record<string, any> = {},
  values: Record<string, number> = {
    'Insignia™': 746,
    Samsung: 633,
    Metra: 591,
    HP: 530,
    Apple: 442,
    GE: 394,
    Sony: 350,
    Incipio: 320,
    KitchenAid: 318,
    Whirlpool: 298,
    LG: 291,
    Canon: 287,
    Frigidaire: 275,
    Speck: 216,
    OtterBox: 214,
    Epson: 204,
    'Dynex™': 184,
    Dell: 174,
    'Hamilton Beach': 173,
    Platinum: 155,
  },
  renderingContent: Record<string, any> = {}
) {
  return createSearchClient({
    search: jest.fn((requests) => {
      return Promise.resolve(
        createMultiSearchResponse(
          ...requests.map((request) =>
            'type' in request && request.type === 'facet'
              ? createSFFVResponse({
                  facetHits:
                    request.params.facetQuery === 'nothing' ? [] : FACET_HITS,
                })
              : createSingleSearchResponse({
                  renderingContent,
                  facets: {
                    brand: values,
                  },
                })
          )
        )
      );
    }),
    ...parameters,
  });
}

/**
 * The facet search requests sent through `searchClient.search`.
 */
function getFacetSearches(
  searchClient: ReturnType<typeof createMockedSearchClient>
) {
  return (searchClient.search as jest.Mock).mock.calls
    .map(([requests]) => requests)
    .filter((requests: Array<{ type?: string }>) =>
      requests.some((request) => request.type === 'facet')
    );
}

/**
 *
 * @returns A string representation of the refinement list items and their checked state.
 */
function textRepresentation() {
  return Array.from(document.querySelectorAll('.ais-RefinementList-item'))
    .map(
      (item) =>
        `${item.querySelector('.ais-RefinementList-labelText')!.textContent} ${
          item.querySelector<HTMLInputElement>('.ais-RefinementList-checkbox')!
            .checked
            ? '☒'
            : '☐'
        }`
    )
    .join('\n');
}
