/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx h */
import { createRecommendSearchClient } from '@instantsearch/mocks/fixtures';
import { wait } from '@instantsearch/testutils/wait';
import { h } from 'preact';

import instantsearch from '../../../index.es';
import { carousel } from '../../../templates';
import recommendedForYou from '../recommended-for-you';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('recommendedForYou', () => {
  describe('options', () => {
    test('throws without a `container`', () => {
      expect(() => {
        const searchClient = createRecommendSearchClient();

        const search = instantsearch({
          indexName: 'indexName',
          searchClient,
        });

        search.addWidgets([
          recommendedForYou({
            queryParameters: { userToken: 'user-1' },
            // @ts-expect-error
            container: undefined,
          }),
        ]);
      }).toThrowErrorMatchingInlineSnapshot(`
        "The \`container\` option is required.

        See documentation: https://www.algolia.com/doc/api-reference/widgets/recommended-for-you/js/"
      `);
    });

    test('adds custom CSS classes', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        cssClasses: {
          root: 'ROOT',
          emptyRoot: 'EMPTY_ROOT',
          title: 'TITLE',
          container: 'CONTAINER',
          list: 'LIST',
          item: 'ITEM',
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const recommendedForYouWidget = recommendedForYou(options);

      search.addWidgets([recommendedForYouWidget]);

      search.start();

      await wait(0);

      expect(container.querySelector('.ais-RecommendedForYou')).toHaveClass(
        'ROOT'
      );
      expect(
        container.querySelector('.ais-RecommendedForYou-title')
      ).toHaveClass('TITLE');
      expect(
        container.querySelector('.ais-RecommendedForYou-container')
      ).toHaveClass('CONTAINER');
      expect(
        container.querySelector('.ais-RecommendedForYou-list')
      ).toHaveClass('LIST');
      expect(
        container.querySelector('.ais-RecommendedForYou-item')
      ).toHaveClass('ITEM');

      search.removeWidgets([recommendedForYouWidget]);

      search.addWidgets([
        recommendedForYou({
          queryParameters: { userToken: 'user-1' },
          ...options,
          limit: 0,
        }),
      ]);

      await wait(0);

      expect(container.querySelector('.ais-RecommendedForYou')).toHaveClass(
        'ROOT',
        'EMPTY_ROOT'
      );
    });
  });

  describe('without a user token', () => {
    test('renders the empty template and sends no request', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([
        recommendedForYou({
          container,
          templates: { empty: () => 'Sign in to see recommendations' },
        }),
      ]);
      search.start();

      await wait(0);

      expect(searchClient.getRecommendations).not.toHaveBeenCalled();
      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou ais-RecommendedForYou--empty"
          >
            Sign in to see recommendations
          </section>
        </div>
      `);
    });
  });

  describe('templates', () => {
    test('renders default templates', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient({
        minimal: true,
      });
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const recommendedForYouWidget = recommendedForYou(options);

      search.addWidgets([recommendedForYouWidget]);

      // @MAJOR Once Hogan.js and string-based templates are removed,
      // `search.start()` can be moved to the test body and the following
      // assertion can go away.
      expect(async () => {
        search.start();

        await wait(0);
      }).not.toWarnDev();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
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
          "objectID": "1",
          "__position": 1
        }
                </li>
                <li
                  class="ais-RecommendedForYou-item"
                >
                  {
          "objectID": "2",
          "__position": 2
        }
                </li>
              </ol>
            </div>
          </section>
        </div>
      `);

      search.removeWidgets([recommendedForYouWidget]);

      search.addWidgets([
        recommendedForYou({
          queryParameters: { userToken: 'user-1' },
          ...options,
          limit: 0,
        }),
      ]);

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou ais-RecommendedForYou--empty"
          >
            No results
          </section>
        </div>
      `);
    });

    test('renders with templates using `html`', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          header({ items, cssClasses }, { html }) {
            return html`<h4 class="${cssClasses.title}">
              Recommended for you (${items.length})
            </h4>`;
          },
          item(item, { html }) {
            return html`<p>${item.objectID}</p>`;
          },
          empty(_, { html }) {
            return html`<p>No recommendations.</p>`;
          },
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const recommendedForYouWidget = recommendedForYou(options);

      search.addWidgets([recommendedForYouWidget]);

      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h4
              class="ais-RecommendedForYou-title"
            >
              Recommended for you (
              2
              )
            </h4>
            <div
              class="ais-RecommendedForYou-container"
            >
              <ol
                class="ais-RecommendedForYou-list"
              >
                <li
                  class="ais-RecommendedForYou-item"
                >
                  <p>
                    1
                  </p>
                </li>
                <li
                  class="ais-RecommendedForYou-item"
                >
                  <p>
                    2
                  </p>
                </li>
              </ol>
            </div>
          </section>
        </div>
      `);

      search.removeWidgets([recommendedForYouWidget]);

      search.addWidgets([
        recommendedForYou({
          queryParameters: { userToken: 'user-1' },
          ...options,
          limit: 0,
        }),
      ]);

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou ais-RecommendedForYou--empty"
          >
            <p>
              No recommendations.
            </p>
          </section>
        </div>
      `);
    });

    test('renders with a custom layout using `html`', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          layout({ items }, { html }) {
            return html`<ul>
              ${items.map((item) => html`<li><p>${item.objectID}</p></li>`)}
            </ul>`;
          },
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const widget = recommendedForYou(options);

      search.addWidgets([widget]);
      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h3
              class="ais-RecommendedForYou-title"
            >
              Recommended for you
            </h3>
            <ul>
              <li>
                <p>
                  1
                </p>
              </li>
              <li>
                <p>
                  2
                </p>
              </li>
            </ul>
          </section>
        </div>
      `);
    });

    test('keeps the layout and its items mounted across renders', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const search = instantsearch({ indexName: 'indexName', searchClient });

      search.addWidgets([
        recommendedForYou({
          container,
          queryParameters: { userToken: 'user-1' },
          templates: {
            item: (hit, { html }) => html`<p>${hit.objectID}</p>`,
            layout: carousel(),
          },
        }),
      ]);
      search.start();

      await wait(0);

      const list = container.querySelector('.ais-Carousel-list');
      const item = container.querySelector('.ais-Carousel-item p');
      expect(list).not.toBeNull();
      expect(item).not.toBeNull();

      // A search renders every widget again.
      search.mainHelper!.setQuery('query').search();
      await wait(0);

      expect(container.querySelector('.ais-Carousel-list')).toBe(list);
      expect(container.querySelector('.ais-Carousel-item p')).toBe(item);
    });

    test('renders with a carousel layout without options using `html`', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          item(hit, { html }) {
            return html`<p>${hit.objectID}</p>`;
          },
          layout: carousel(),
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const widget = recommendedForYou(options);

      search.addWidgets([widget]);
      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h3
              class="ais-RecommendedForYou-title"
            >
              Recommended for you
            </h3>
            <div
              class="ais-Carousel"
            >
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Previous"
                class="ais-Carousel-navigation ais-Carousel-navigation--previous"
                hidden=""
                title="Previous"
              >
                <svg
                  fill="none"
                  height="16"
                  viewBox="0 0 8 16"
                  width="8"
                >
                  <path
                    clipRule="evenodd"
                    d="M7.13809 0.744078C7.39844 1.06951 7.39844 1.59715 7.13809 1.92259L2.27616 8L7.13809 14.0774C7.39844 14.4028 7.39844 14.9305 7.13809 15.2559C6.87774 15.5814 6.45563 15.5814 6.19528 15.2559L0.861949 8.58926C0.6016 8.26382 0.6016 7.73618 0.861949 7.41074L6.19528 0.744078C6.45563 0.418641 6.87774 0.418641 7.13809 0.744078Z"
                    fill="currentColor"
                    fillRule="evenodd"
                  />
                </svg>
              </button>
              <ol
                aria-label="Items"
                aria-live="polite"
                aria-roledescription="carousel"
                class="ais-Carousel-list ais-RecommendedForYou-list"
                id="ais-Carousel-0"
                tabindex="0"
              >
                <li
                  aria-label="1 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ais-RecommendedForYou-item"
                >
                  <p>
                    1
                  </p>
                </li>
                <li
                  aria-label="2 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ais-RecommendedForYou-item"
                >
                  <p>
                    2
                  </p>
                </li>
              </ol>
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Next"
                class="ais-Carousel-navigation ais-Carousel-navigation--next"
                title="Next"
              >
                <svg
                  fill="none"
                  height="16"
                  viewBox="0 0 8 16"
                  width="8"
                >
                  <path
                    clipRule="evenodd"
                    d="M0.861908 15.2559C0.601559 14.9305 0.601559 14.4028 0.861908 14.0774L5.72384 8L0.861908 1.92259C0.601559 1.59715 0.601559 1.06952 0.861908 0.744079C1.12226 0.418642 1.54437 0.418642 1.80472 0.744079L7.13805 7.41074C7.3984 7.73618 7.3984 8.26382 7.13805 8.58926L1.80472 15.2559C1.54437 15.5814 1.12226 15.5814 0.861908 15.2559Z"
                    fill="currentColor"
                    fillRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </section>
        </div>
      `);
    });

    test('renders with a carousel layout with options using `html`', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          item(hit, { html }) {
            return html`<p>${hit.objectID}</p>`;
          },
          layout: carousel({
            cssClasses: {
              root: 'ROOT',
              list: 'LIST',
              item: 'ITEM',
              navigation: 'NAVIGATION',
              navigationNext: 'NAVIGATION_NEXT',
              navigationPrevious: 'NAVIGATION_PREVIOUS',
            },
            templates: {
              previous({ html }) {
                return html`<p>Previous</p>`;
              },
              next({ html }) {
                return html`<p>Next</p>`;
              },
            },
          }),
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const widget = recommendedForYou(options);

      search.addWidgets([widget]);
      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h3
              class="ais-RecommendedForYou-title"
            >
              Recommended for you
            </h3>
            <div
              class="ais-Carousel ROOT"
            >
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Previous"
                class="ais-Carousel-navigation NAVIGATION ais-Carousel-navigation--previous NAVIGATION_PREVIOUS"
                hidden=""
                title="Previous"
              >
                <p>
                  Previous
                </p>
              </button>
              <ol
                aria-label="Items"
                aria-live="polite"
                aria-roledescription="carousel"
                class="ais-Carousel-list LIST ais-RecommendedForYou-list"
                id="ais-Carousel-0"
                tabindex="0"
              >
                <li
                  aria-label="1 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ITEM ais-RecommendedForYou-item"
                >
                  <p>
                    1
                  </p>
                </li>
                <li
                  aria-label="2 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ITEM ais-RecommendedForYou-item"
                >
                  <p>
                    2
                  </p>
                </li>
              </ol>
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Next"
                class="ais-Carousel-navigation NAVIGATION ais-Carousel-navigation--next NAVIGATION_NEXT"
                title="Next"
              >
                <p>
                  Next
                </p>
              </button>
            </div>
          </section>
        </div>
      `);
    });

    test('renders with templates using JSX', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          header({ items, cssClasses }) {
            return (
              <h4 className={cssClasses.title}>
                Recommended for you ({items.length})
              </h4>
            );
          },
          item(item) {
            return <p>{item.objectID}</p>;
          },
          empty() {
            return <p>No recommendations.</p>;
          },
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const recommendedForYouWidget = recommendedForYou(options);

      search.addWidgets([recommendedForYouWidget]);

      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h4
              class="ais-RecommendedForYou-title"
            >
              Recommended for you (
              2
              )
            </h4>
            <div
              class="ais-RecommendedForYou-container"
            >
              <ol
                class="ais-RecommendedForYou-list"
              >
                <li
                  class="ais-RecommendedForYou-item"
                >
                  <p>
                    1
                  </p>
                </li>
                <li
                  class="ais-RecommendedForYou-item"
                >
                  <p>
                    2
                  </p>
                </li>
              </ol>
            </div>
          </section>
        </div>
      `);

      search.removeWidgets([recommendedForYouWidget]);

      search.addWidgets([
        recommendedForYou({
          queryParameters: { userToken: 'user-1' },
          ...options,
          limit: 0,
        }),
      ]);

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou ais-RecommendedForYou--empty"
          >
            <p>
              No recommendations.
            </p>
          </section>
        </div>
      `);
    });

    test('renders with a custom layout using JSX', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          layout({ items }) {
            return (
              <ul>
                {items.map((item) => (
                  <li key={item.objectID}>
                    <p>{item.objectID}</p>
                  </li>
                ))}
              </ul>
            );
          },
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const widget = recommendedForYou(options);

      search.addWidgets([widget]);
      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h3
              class="ais-RecommendedForYou-title"
            >
              Recommended for you
            </h3>
            <ul>
              <li>
                <p>
                  1
                </p>
              </li>
              <li>
                <p>
                  2
                </p>
              </li>
            </ul>
          </section>
        </div>
      `);
    });

    test('renders with a carousel layout without options using JSX', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          item(hit) {
            return <p>{hit.objectID}</p>;
          },
          layout: carousel(),
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const widget = recommendedForYou(options);

      search.addWidgets([widget]);
      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h3
              class="ais-RecommendedForYou-title"
            >
              Recommended for you
            </h3>
            <div
              class="ais-Carousel"
            >
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Previous"
                class="ais-Carousel-navigation ais-Carousel-navigation--previous"
                hidden=""
                title="Previous"
              >
                <svg
                  fill="none"
                  height="16"
                  viewBox="0 0 8 16"
                  width="8"
                >
                  <path
                    clipRule="evenodd"
                    d="M7.13809 0.744078C7.39844 1.06951 7.39844 1.59715 7.13809 1.92259L2.27616 8L7.13809 14.0774C7.39844 14.4028 7.39844 14.9305 7.13809 15.2559C6.87774 15.5814 6.45563 15.5814 6.19528 15.2559L0.861949 8.58926C0.6016 8.26382 0.6016 7.73618 0.861949 7.41074L6.19528 0.744078C6.45563 0.418641 6.87774 0.418641 7.13809 0.744078Z"
                    fill="currentColor"
                    fillRule="evenodd"
                  />
                </svg>
              </button>
              <ol
                aria-label="Items"
                aria-live="polite"
                aria-roledescription="carousel"
                class="ais-Carousel-list ais-RecommendedForYou-list"
                id="ais-Carousel-0"
                tabindex="0"
              >
                <li
                  aria-label="1 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ais-RecommendedForYou-item"
                >
                  <p>
                    1
                  </p>
                </li>
                <li
                  aria-label="2 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ais-RecommendedForYou-item"
                >
                  <p>
                    2
                  </p>
                </li>
              </ol>
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Next"
                class="ais-Carousel-navigation ais-Carousel-navigation--next"
                title="Next"
              >
                <svg
                  fill="none"
                  height="16"
                  viewBox="0 0 8 16"
                  width="8"
                >
                  <path
                    clipRule="evenodd"
                    d="M0.861908 15.2559C0.601559 14.9305 0.601559 14.4028 0.861908 14.0774L5.72384 8L0.861908 1.92259C0.601559 1.59715 0.601559 1.06952 0.861908 0.744079C1.12226 0.418642 1.54437 0.418642 1.80472 0.744079L7.13805 7.41074C7.3984 7.73618 7.3984 8.26382 7.13805 8.58926L1.80472 15.2559C1.54437 15.5814 1.12226 15.5814 0.861908 15.2559Z"
                    fill="currentColor"
                    fillRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </section>
        </div>
      `);
    });

    test('renders with a carousel layout with options using JSX', async () => {
      const container = document.createElement('div');
      const searchClient = createRecommendSearchClient();
      const options: Parameters<typeof recommendedForYou>[0] = {
        container,
        queryParameters: { userToken: 'user-1' },
        templates: {
          item(hit) {
            return <p>{hit.objectID}</p>;
          },
          layout: carousel({
            cssClasses: {
              root: 'ROOT',
              list: 'LIST',
              item: 'ITEM',
              navigation: 'NAVIGATION',
              navigationNext: 'NAVIGATION_NEXT',
              navigationPrevious: 'NAVIGATION_PREVIOUS',
            },
            templates: {
              previous() {
                return <p>Previous</p>;
              },
              next() {
                return <p>Next</p>;
              },
            },
          }),
        },
      };

      const search = instantsearch({ indexName: 'indexName', searchClient });
      const widget = recommendedForYou(options);

      search.addWidgets([widget]);
      search.start();

      await wait(0);

      expect(container).toMatchInlineSnapshot(`
        <div>
          <section
            class="ais-RecommendedForYou"
          >
            <h3
              class="ais-RecommendedForYou-title"
            >
              Recommended for you
            </h3>
            <div
              class="ais-Carousel ROOT"
            >
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Previous"
                class="ais-Carousel-navigation NAVIGATION ais-Carousel-navigation--previous NAVIGATION_PREVIOUS"
                hidden=""
                title="Previous"
              >
                <p>
                  Previous
                </p>
              </button>
              <ol
                aria-label="Items"
                aria-live="polite"
                aria-roledescription="carousel"
                class="ais-Carousel-list LIST ais-RecommendedForYou-list"
                id="ais-Carousel-0"
                tabindex="0"
              >
                <li
                  aria-label="1 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ITEM ais-RecommendedForYou-item"
                >
                  <p>
                    1
                  </p>
                </li>
                <li
                  aria-label="2 of 2"
                  aria-roledescription="slide"
                  class="ais-Carousel-item ITEM ais-RecommendedForYou-item"
                >
                  <p>
                    2
                  </p>
                </li>
              </ol>
              <button
                aria-controls="ais-Carousel-0"
                aria-label="Next"
                class="ais-Carousel-navigation NAVIGATION ais-Carousel-navigation--next NAVIGATION_NEXT"
                title="Next"
              >
                <p>
                  Next
                </p>
              </button>
            </div>
          </section>
        </div>
      `);
    });
  });
});
