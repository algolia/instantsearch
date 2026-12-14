/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { createRecommendSearchClient } from '@instantsearch/mocks/fixtures';
import { InstantSearchTestWrapper } from '@instantsearch/testutils';
import { render, waitFor } from '@testing-library/react';
import { cx } from 'instantsearch-ui-components';
import React from 'react';

import { Carousel } from '../../components/Carousel';
import { RecommendedForYou } from '../RecommendedForYou';

import type { Hit } from 'instantsearch-core';

describe('RecommendedForYou', () => {
  test('renders with translations', async () => {
    const client = createRecommendSearchClient({
      minimal: true,
    });
    const { container } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          translations={{ title: 'My recommendations' }}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(container.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
        <section
          class="ais-RecommendedForYou"
        >
          <h3
            class="ais-RecommendedForYou-title"
          >
            My recommendations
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
      `);
    });
  });

  test('passes the item type to `transformItems`', async () => {
    type Product = { objectID: string; name: string };
    const client = createRecommendSearchClient({
      minimal: true,
    });
    const transformItems = (items: Array<Hit<Product>>) =>
      items.map((item) => ({ ...item, name: `Product ${item.objectID}` }));
    const { container } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou<Product>
          queryParameters={{ userToken: 'user-1' }}
          transformItems={transformItems}
          itemComponent={({ item }) => <span>{item.name}</span>}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(
        Array.from(
          container.querySelectorAll('.ais-RecommendedForYou-item'),
          (item) => item.textContent
        )
      ).toEqual(['Product 1', 'Product 2']);
    });
  });

  test('renders the empty component and sends no request without a user token', async () => {
    const client = createRecommendSearchClient({ minimal: true });
    const { container } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          emptyComponent={() => <p>Sign in to see recommendations</p>}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(container.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
        <section
          class="ais-RecommendedForYou ais-RecommendedForYou--empty"
        >
          <p>
            Sign in to see recommendations
          </p>
        </section>
      `);
    });
    expect(client.getRecommendations).not.toHaveBeenCalled();
  });

  test('forwards custom class names and `div` props to the root element', () => {
    const { container } = render(
      <InstantSearchTestWrapper>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          className="MyRecommendedForYou"
          classNames={{ root: 'ROOT' }}
          aria-hidden={true}
        />
      </InstantSearchTestWrapper>
    );

    const root = container.firstChild;
    expect(root).toHaveClass('MyRecommendedForYou', 'ROOT');
    expect(root).toHaveAttribute('aria-hidden', 'true');
  });

  test('renders custom layout component', async () => {
    const client = createRecommendSearchClient({
      minimal: true,
    });
    const { container } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          layoutComponent={({ items }) => (
            <ul>
              {items.map((item) => (
                <li key={item.objectID}>
                  <p>{item.objectID}</p>
                </li>
              ))}
            </ul>
          )}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(container.querySelector('.ais-RecommendedForYou'))
        .toMatchInlineSnapshot(`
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
        `);
    });
  });

  test('keeps a custom layout mounted across renders', async () => {
    const client = createRecommendSearchClient({
      minimal: true,
    });
    const itemComponent = ({ item }: { item: { objectID: string } }) => (
      <p>{item.objectID}</p>
    );
    const { container, rerender } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          itemComponent={itemComponent}
          layoutComponent={Carousel}
          translations={{ title: 'First' }}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(container.querySelector('.ais-Carousel')).not.toBeNull();
    });
    const carousel = container.querySelector('.ais-Carousel');

    rerender(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          itemComponent={itemComponent}
          layoutComponent={Carousel}
          translations={{ title: 'Second' }}
        />
      </InstantSearchTestWrapper>
    );

    expect(
      container.querySelector('.ais-RecommendedForYou-title')
    ).toHaveTextContent('Second');
    expect(container.querySelector('.ais-Carousel')).toBe(carousel);
  });

  test('renders Carousel as a layout component', async () => {
    const client = createRecommendSearchClient({
      minimal: true,
    });
    const { container } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          itemComponent={({ item }) => <p>{item.objectID}</p>}
          layoutComponent={Carousel}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(container.querySelector('.ais-RecommendedForYou'))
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
                  clip-rule="evenodd"
                  d="M7.13809 0.744078C7.39844 1.06951 7.39844 1.59715 7.13809 1.92259L2.27616 8L7.13809 14.0774C7.39844 14.4028 7.39844 14.9305 7.13809 15.2559C6.87774 15.5814 6.45563 15.5814 6.19528 15.2559L0.861949 8.58926C0.6016 8.26382 0.6016 7.73618 0.861949 7.41074L6.19528 0.744078C6.45563 0.418641 6.87774 0.418641 7.13809 0.744078Z"
                  fill="currentColor"
                  fill-rule="evenodd"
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
                  clip-rule="evenodd"
                  d="M0.861908 15.2559C0.601559 14.9305 0.601559 14.4028 0.861908 14.0774L5.72384 8L0.861908 1.92259C0.601559 1.59715 0.601559 1.06952 0.861908 0.744079C1.12226 0.418642 1.54437 0.418642 1.80472 0.744079L7.13805 7.41074C7.3984 7.73618 7.3984 8.26382 7.13805 8.58926L1.80472 15.2559C1.54437 15.5814 1.12226 15.5814 0.861908 15.2559Z"
                  fill="currentColor"
                  fill-rule="evenodd"
                />
              </svg>
            </button>
          </div>
        </section>
        `);
    });
  });

  test('renders Carousel with custom props as a layout component', async () => {
    const client = createRecommendSearchClient({
      minimal: true,
    });
    const { container } = render(
      <InstantSearchTestWrapper searchClient={client}>
        <RecommendedForYou
          queryParameters={{ userToken: 'user-1' }}
          itemComponent={({ item }) => <p>{item.objectID}</p>}
          layoutComponent={(props) => (
            <Carousel
              {...props}
              previousIconComponent={() => <p>Previous</p>}
              nextIconComponent={() => <p>Next</p>}
              classNames={{
                root: 'ROOT',
                list: cx('LIST', props.classNames.list),
                item: cx('ITEM', props.classNames.item),
                navigation: 'NAVIGATION',
                navigationNext: 'NAVIGATION_NEXT',
                navigationPrevious: 'NAVIGATION_PREVIOUS',
              }}
              translations={{
                nextButtonLabel: 'NEXT_BUTTON_LABEL',
                nextButtonTitle: 'NEXT_BUTTON_TITLE',
                previousButtonLabel: 'PREVIOUS_BUTTON_LABEL',
                previousButtonTitle: 'PREVIOUS_BUTTON_TITLE',
                listLabel: 'LIST_LABEL',
              }}
            />
          )}
        />
      </InstantSearchTestWrapper>
    );

    await waitFor(() => {
      expect(client.getRecommendations).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(container.querySelector('.ais-RecommendedForYou'))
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
            class="ais-Carousel ROOT"
          >
            <button
              aria-controls="ais-Carousel-0"
              aria-label="PREVIOUS_BUTTON_LABEL"
              class="ais-Carousel-navigation NAVIGATION ais-Carousel-navigation--previous NAVIGATION_PREVIOUS"
              hidden=""
              title="PREVIOUS_BUTTON_TITLE"
            >
              <p>
                Previous
              </p>
            </button>
            <ol
              aria-label="LIST_LABEL"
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
              aria-label="NEXT_BUTTON_LABEL"
              class="ais-Carousel-navigation NAVIGATION ais-Carousel-navigation--next NAVIGATION_NEXT"
              title="NEXT_BUTTON_TITLE"
            >
              <p>
                Next
              </p>
            </button>
          </div>
        </section>
        `);
    });
  });
});
