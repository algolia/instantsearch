/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx h */
import {
  createSearchClient,
  createMultiSearchResponse,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils/wait';
import { findAllByRole, findByRole } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { historyRouter } from 'instantsearch-core';
import { cx } from 'instantsearch-ui-components';
import { h } from 'preact';

import { instantsearch } from '../../../index.es';
import ratingMenu from '../rating-menu';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('ratingMenu', () => {
  test('has correct URLs', async () => {
    const container = document.createElement('div');
    const router = historyRouter();
    const searchClient = createSearchClient({
      search: jest.fn((requests) =>
        Promise.resolve(
          createMultiSearchResponse(
            ...requests.map((request) =>
              createSingleSearchResponse({
                index: request.indexName,
                nbHits: 674,
                facets: { price: { 1: 42, 2: 104, 3: 127, 4: 189, 5: 212 } },
              })
            )
          )
        )
      ),
    });

    const search = instantsearch({
      indexName: 'indexName',
      searchClient,
      routing: {
        router,
      },
    });

    search.addWidgets([
      ratingMenu({
        container,
        attribute: 'price',
      }),
    ]);

    search.start();
    await wait(0);

    const [link4, link3, link2, link1] = [...container.querySelectorAll('a')];
    expect(link4).toHaveAttribute(
      'href',
      router.createURL({ indexName: { ratingMenu: { price: 4 } } })
    );
    expect(link3).toHaveAttribute(
      'href',
      router.createURL({ indexName: { ratingMenu: { price: 3 } } })
    );
    expect(link2).toHaveAttribute(
      'href',
      router.createURL({ indexName: { ratingMenu: { price: 2 } } })
    );
    expect(link1).toHaveAttribute(
      'href',
      router.createURL({ indexName: { ratingMenu: { price: 1 } } })
    );

    userEvent.click(link4);
    await wait(0);

    expect(container.querySelector('a:first-of-type')).toHaveAttribute(
      'href',
      router.createURL({})
    );
  });

  test('clears a selected rating without results', async () => {
    const container = document.createElement('div');
    const searchClient = createSearchClient({
      search: jest.fn((requests) =>
        Promise.resolve(
          createMultiSearchResponse(
            ...requests.map((request) =>
              createSingleSearchResponse({
                index: request.indexName,
                nbHits: 0,
                facets: { price: {} },
              })
            )
          )
        )
      ),
    });
    const search = instantsearch({
      indexName: 'indexName',
      searchClient,
      initialUiState: { indexName: { ratingMenu: { price: 4 } } },
    });

    search.addWidgets([ratingMenu({ container, attribute: 'price' })]);
    search.start();
    await wait(0);

    const selectedItem = container.querySelector(
      '.ais-RatingMenu-item--selected'
    )!;
    expect(selectedItem).not.toHaveClass('ais-RatingMenu-item--disabled');

    userEvent.click(selectedItem.querySelector('.ais-RatingMenu-link')!);
    await wait(0);

    expect(search.getUiState().indexName.ratingMenu).toBeUndefined();
  });

  test('keeps the focus on an input of a custom `item` template', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const search = instantsearch({
      indexName: 'indexName',
      searchClient: createMockedSearchClient(),
    });

    search.addWidgets([
      ratingMenu({
        container,
        attribute: 'price',
        templates: {
          item: ({ value, isRefined }) => (
            <label>
              <input type="radio" value={value} defaultChecked={isRefined} />
              {value} & up
            </label>
          ),
        },
      }),
    ]);
    search.start();
    await wait(0);

    userEvent.click(await findByRole(container, 'radio', { name: '3 & up' }));
    await wait(0);

    expect(search.getUiState().indexName.ratingMenu).toEqual({ price: 3 });
    expect(
      await findByRole(container, 'radio', { name: '3 & up' })
    ).toHaveFocus();

    container.remove();
  });

  describe('options', () => {
    test('throws without a `container`', () => {
      expect(() => {
        ratingMenu({
          // @ts-expect-error
          container: undefined,
        });
      }).toThrowErrorMatchingInlineSnapshot(`
        "The \`container\` option is required.

        See documentation: https://www.algolia.com/doc/api-reference/widgets/rating-menu/js/"
      `);
    });

    test('adds custom CSS classes', async () => {
      const container = document.createElement('div');
      const searchClient = createMockedSearchClient();

      const search = instantsearch({
        searchClient,
        indexName: 'indexName',
      });

      const widget = ratingMenu({
        container,
        attribute: 'price',
        cssClasses: {
          root: 'ROOT',
          // `connectRatingMenu` provides facet values with count: 0
          // if the attribute does not match so this cannot be tested
          noRefinementRoot: 'NO-REFINEMENT-ROOT',
          list: 'LIST',
          item: 'ITEM',
          disabledItem: 'DISABLED-ITEM',
          selectedItem: 'SELECTED-ITEM',
          label: 'LABEL',
          link: 'LINK',
          count: 'COUNT',
          starIcon: 'STAR-ICON',
          emptyStarIcon: 'EMPTY-STAR-ICON',
          fullStarIcon: 'FULL-STAR-ICON',
        },
      });

      search.addWidgets([widget]);

      search.start();
      await wait(0);

      const root = container.firstChild;
      const list = await findByRole(container, 'list');
      const items = await findAllByRole(container, 'listitem');
      const labels = container.querySelectorAll('.ais-RatingMenu-label');
      const links = container.querySelectorAll('.ais-RatingMenu-link');
      const counts = container.querySelectorAll('.ais-RatingMenu-count');
      const starIcons = container.querySelectorAll('.ais-RatingMenu-starIcon');
      const emptyStarIcons = container.querySelectorAll(
        '.ais-RatingMenu-starIcon--empty'
      );
      const fullStarIcons = container.querySelectorAll(
        '.ais-RatingMenu-starIcon--full'
      );

      expect(root).toHaveClass('ROOT');
      expect(list).toHaveClass('LIST');
      items.forEach((item) => expect(item).toHaveClass('ITEM'));
      labels.forEach((label) => expect(label).toHaveClass('LABEL'));
      links.forEach((link) => expect(link).toHaveClass('LINK'));
      counts.forEach((count) => expect(count).toHaveClass('COUNT'));
      starIcons.forEach((starIcon) =>
        expect(starIcon).toHaveClass('STAR-ICON')
      );
      emptyStarIcons.forEach((emptyStarIcon) =>
        expect(emptyStarIcon).toHaveClass('EMPTY-STAR-ICON')
      );
      fullStarIcons.forEach((fullStarIcon) =>
        expect(fullStarIcon).toHaveClass('FULL-STAR-ICON')
      );

      // Check for selected item
      userEvent.click(items[0]);
      await wait(0);

      const selectedItem = container.querySelector(
        '.ais-RatingMenu-item--selected'
      )!;
      expect(selectedItem).toHaveClass('SELECTED-ITEM');

      // Check for disabled item
      search.removeWidgets([widget]).addWidgets([
        ratingMenu({
          container,
          attribute: 'emptyFacetValues',
          cssClasses: {
            disabledItem: 'DISABLED-ITEM',
          },
        }),
      ]);

      await wait(0);

      const disabledItem = container.querySelectorAll(
        '.ais-RatingMenu-item--disabled'
      );
      disabledItem.forEach((item) => expect(item).toHaveClass('DISABLED-ITEM'));
    });
  });

  describe('templates', () => {
    test('renders default templates', async () => {
      const container = document.createElement('div');
      const searchClient = createMockedSearchClient();

      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([ratingMenu({ container, attribute: 'price' })]);

      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <div
            class="ais-RatingMenu"
          >
            <svg
              style="display: none;"
            >
              <symbol
                id="ais-RatingMenu-starSymbol"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 .288l2.833 8.718h9.167l-7.417 5.389 2.833 8.718-7.416-5.388-7.417 5.388 2.833-8.718-7.416-5.389h9.167z"
                />
              </symbol>
              <symbol
                id="ais-RatingMenu-starEmptySymbol"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 6.76l1.379 4.246h4.465l-3.612 2.625 1.379 4.246-3.611-2.625-3.612 2.625 1.379-4.246-3.612-2.625h4.465l1.38-4.246zm0-6.472l-2.833 8.718h-9.167l7.416 5.389-2.833 8.718 7.417-5.388 7.416 5.388-2.833-8.718 7.417-5.389h-9.167l-2.833-8.718z"
                />
              </symbol>
            </svg>
            <ul
              class="ais-RatingMenu-list"
            >
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="4 & up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <span
                    aria-hidden="true"
                    class="ais-RatingMenu-label"
                  >
                    & Up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    401
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="3 & up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <span
                    aria-hidden="true"
                    class="ais-RatingMenu-label"
                  >
                    & Up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    528
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="2 & up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <span
                    aria-hidden="true"
                    class="ais-RatingMenu-label"
                  >
                    & Up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    632
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="1 & up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starSymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <svg
                    aria-hidden="true"
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                    height="24"
                    width="24"
                  >
                    <use
                      href="#ais-RatingMenu-starEmptySymbol"
                    />
                  </svg>
                  <span
                    aria-hidden="true"
                    class="ais-RatingMenu-label"
                  >
                    & Up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    674
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      `);
    });

    test('renders with templates using `html`', async () => {
      const container = document.createElement('div');
      const searchClient = createMockedSearchClient();

      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([
        ratingMenu({
          container,
          attribute: 'price',
          templates: {
            item({ url, cssClasses, name, count, stars }, { html }) {
              return html`<a
                href="${url}"
                class="${cx(cssClasses.link)}"
                aria-label="${`${name} and up`}"
              >
                ${stars.map(
                  (isFilled, index) =>
                    html`<svg
                      key="${index}"
                      class="${`${cx(cssClasses.starIcon)} ${
                        isFilled
                          ? cx(cssClasses.fullStarIcon)
                          : cx(cssClasses.emptyStarIcon)
                      }`}"
                    />`
                )}
                <span class="${cx(cssClasses.label)}">and up</span>
                <span class="${cx(cssClasses.count)}">${count}</span>
              </a>`;
            },
          },
        }),
      ]);

      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <div
            class="ais-RatingMenu"
          >
            <svg
              style="display: none;"
            >
              <symbol
                id="ais-RatingMenu-starSymbol"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 .288l2.833 8.718h9.167l-7.417 5.389 2.833 8.718-7.416-5.388-7.417 5.388 2.833-8.718-7.416-5.389h9.167z"
                />
              </symbol>
              <symbol
                id="ais-RatingMenu-starEmptySymbol"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 6.76l1.379 4.246h4.465l-3.612 2.625 1.379 4.246-3.611-2.625-3.612 2.625 1.379-4.246-3.612-2.625h4.465l1.38-4.246zm0-6.472l-2.833 8.718h-9.167l7.416 5.389-2.833 8.718 7.417-5.388 7.416 5.388-2.833-8.718 7.417-5.389h-9.167l-2.833-8.718z"
                />
              </symbol>
            </svg>
            <ul
              class="ais-RatingMenu-list"
            >
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="4 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    401
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="3 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    528
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="2 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    632
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="1 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    674
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      `);
    });

    test('renders with templates using JSX', async () => {
      const container = document.createElement('div');
      const searchClient = createMockedSearchClient();

      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([
        ratingMenu({
          container,
          attribute: 'price',
          templates: {
            item({ url, cssClasses, name, count, stars }) {
              return (
                <a
                  href={url}
                  className={cx(cssClasses.link)}
                  aria-label={`${name} and up`}
                >
                  {stars.map((isFilled, index) => (
                    <svg
                      key={index}
                      className={`${cx(cssClasses.starIcon)} ${
                        isFilled
                          ? cx(cssClasses.fullStarIcon)
                          : cx(cssClasses.emptyStarIcon)
                      }`}
                    />
                  ))}
                  <span className={cx(cssClasses.label)}>and up</span>
                  <span className={cx(cssClasses.count)}>{count}</span>
                </a>
              );
            },
          },
        }),
      ]);

      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <div
            class="ais-RatingMenu"
          >
            <svg
              style="display: none;"
            >
              <symbol
                id="ais-RatingMenu-starSymbol"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 .288l2.833 8.718h9.167l-7.417 5.389 2.833 8.718-7.416-5.388-7.417 5.388 2.833-8.718-7.416-5.389h9.167z"
                />
              </symbol>
              <symbol
                id="ais-RatingMenu-starEmptySymbol"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 6.76l1.379 4.246h4.465l-3.612 2.625 1.379 4.246-3.611-2.625-3.612 2.625 1.379-4.246-3.612-2.625h4.465l1.38-4.246zm0-6.472l-2.833 8.718h-9.167l7.416 5.389-2.833 8.718 7.417-5.388 7.416 5.388-2.833-8.718 7.417-5.389h-9.167l-2.833-8.718z"
                />
              </symbol>
            </svg>
            <ul
              class="ais-RatingMenu-list"
            >
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="4 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    401
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="3 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    528
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="2 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    632
                  </span>
                </a>
              </li>
              <li
                class="ais-RatingMenu-item"
              >
                <a
                  aria-label="1 and up"
                  class="ais-RatingMenu-link"
                  href="#"
                >
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--full"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <svg
                    class="ais-RatingMenu-starIcon ais-RatingMenu-starIcon--empty"
                  />
                  <span
                    class="ais-RatingMenu-label"
                  >
                    and up
                  </span>
                  <span
                    class="ais-RatingMenu-count"
                  >
                    674
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      `);
    });
  });

  function createMockedSearchClient() {
    return createSearchClient({
      search: jest.fn((requests) =>
        Promise.resolve(
          createMultiSearchResponse(
            ...requests.map((request) =>
              createSingleSearchResponse({
                index: request.indexName,
                nbHits: 674,
                facets: { price: { 1: 42, 2: 104, 3: 127, 4: 189, 5: 212 } },
              })
            )
          )
        )
      ),
    });
  }
});
