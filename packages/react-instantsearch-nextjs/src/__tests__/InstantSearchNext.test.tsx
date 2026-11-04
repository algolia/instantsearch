/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import {
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import { act, render } from '@testing-library/react';
import { resetWidgetId } from 'instantsearch.js/es/lib/utils';
import React from 'react';
import { RelatedProducts, SearchBox, TrendingItems } from 'react-instantsearch';

import { InstantSearchNext } from '../InstantSearchNext';

import type { InitialResults } from 'instantsearch-core';

const InstantSearchInitialResults = Symbol.for('InstantSearchInitialResults');
declare global {
  interface Window {
    [InstantSearchInitialResults]?: InitialResults;
  }
}

const mockPathname = jest.fn();
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next/navigation'),
  usePathname() {
    return mockPathname();
  },
}));

const client = createSearchClient();

function Component() {
  return (
    <InstantSearchNext searchClient={client} indexName="indexName">
      <SearchBox />
    </InstantSearchNext>
  );
}

beforeEach(() => {
  (client.search as jest.Mock).mockClear();
  delete window[InstantSearchInitialResults];
});

describe('rerendering', () => {
  beforeEach(() => {
    // Simulate initialResults injection
    window[InstantSearchInitialResults] = {};
  });

  it('does not trigger a client-side search by default', async () => {
    const { rerender } = render(<Component />);

    await act(async () => {
      await wait(0);
    });

    rerender(<Component />);

    await act(async () => {
      await wait(0);
    });

    expect(client.search).toHaveBeenCalledTimes(0);
  });
});

describe('SPA navigation hydration', () => {
  it('fires a client-side search when no initialResults are injected', async () => {
    // App Router client-side navigation: the inline <script> that sets
    // window[InstantSearchInitialResults] is part of the SSR HTML and does
    // not run when the destination route is reached via <Link>.
    render(<Component />);

    await act(async () => {
      await wait(0);
    });

    expect(client.search).toHaveBeenCalled();
  });

  it("does not reuse a previous mount's initialResults", async () => {
    window[InstantSearchInitialResults] = {};
    const { unmount } = render(<Component />);

    await act(async () => {
      await wait(0);
    });

    expect(window[InstantSearchInitialResults]).toBeUndefined();
    unmount();

    (client.search as jest.Mock).mockClear();
    render(<Component />);

    await act(async () => {
      await wait(0);
    });

    expect(client.search).toHaveBeenCalled();
  });
});

describe('Recommend widgets', () => {
  beforeEach(() => {
    window[InstantSearchInitialResults] = {
      indexName: {
        state: { index: 'indexName' },
        results: [createSingleSearchResponse()],
        recommendResults: {
          params: [
            { $$id: 0, model: 'trending-items' },
            { $$id: 1, model: 'related-products', objectID: 'A' },
          ],
          results: {
            0: createSingleSearchResponse({
              hits: [{ objectID: 'trending-1' }],
            }),
            1: createSingleSearchResponse({
              hits: [{ objectID: 'related-1' }],
            }),
          },
        },
      },
    } as unknown as InitialResults;
    // A browser assigns Recommend widget ids from 0, like the server did.
    resetWidgetId();
  });

  function App() {
    return (
      <InstantSearchNext searchClient={client} indexName="indexName">
        <TrendingItems itemComponent={({ item }) => <>{item.objectID}</>} />
        <RelatedProducts
          objectIDs={['A']}
          itemComponent={({ item }) => <>{item.objectID}</>}
        />
      </InstantSearchNext>
    );
  }

  // The first render is what hydration compares with the server HTML:
  // InstantSearch renders the widgets again once it starts.
  test('hydrates each widget with its own server results', () => {
    const { container } = render(<App />);

    expect(
      container.querySelector('.ais-TrendingItems-list')!.textContent
    ).toBe('trending-1');
    expect(
      container.querySelector('.ais-RelatedProducts-list')!.textContent
    ).toBe('related-1');
  });

  test('hydrates each widget with its own server results in Strict Mode', () => {
    const { container } = render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );

    expect(
      container.querySelector('.ais-TrendingItems-list')!.textContent
    ).toBe('trending-1');
    expect(
      container.querySelector('.ais-RelatedProducts-list')!.textContent
    ).toBe('related-1');
  });
});

afterAll(() => {
  jest.resetAllMocks();
});
