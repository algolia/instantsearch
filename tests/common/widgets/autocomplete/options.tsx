import {
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import { screen, waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { Chat } from 'instantsearch-core/internal';
import React from 'react';

import { skippableTest } from '../../common';

import { getVueH } from './vue';

import type { AutocompleteWidgetSetup } from '.';
import type { TestOptions } from '../../common';
import type { UIMessageChunk } from 'instantsearch.js';

function createMockedSearchClient(
  response: ReturnType<typeof createMultiSearchResponse>
) {
  return createSearchClient({
    // @ts-expect-error - doesn't properly handle multi index, expects all responses to be of the same type
    search: jest.fn(() => Promise.resolve(response)),
  });
}

/**
 * A chat whose replies stay open until the test ends, so the send it accepts
 * leaves it busy for the rest of the test.
 */
function createChatWithOpenReply() {
  const sendMessages = jest.fn(() =>
    Promise.resolve(
      new ReadableStream<UIMessageChunk>({
        start(controller) {
          controller.enqueue({ type: 'start', messageId: 'assistant-1' });
        },
      })
    )
  );
  const chat = new Chat({
    persistence: false,
    transport: {
      sendMessages,
      reconnectToStream: jest.fn(() => Promise.resolve(null)),
    },
  });

  return { chat, sendMessages };
}

type SearchRequest = {
  indexName: string;
  params?: { query?: string };
};

function getRequests(searchClient: { search: unknown }) {
  return (searchClient.search as jest.Mock).mock.calls.flatMap(
    ([requests]: [SearchRequest[]]) => requests
  );
}

export function createOptionsTests(
  setup: AutocompleteWidgetSetup,
  { act, skippedTests }: Required<TestOptions>
) {
  describe('options', () => {
    test('renders with default options', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [{ objectID: '1', name: 'Item 1' }],
          }),
          // @ts-expect-error - ignore second response type
          createSingleSearchResponse({
            index: 'indexName2',
            hits: [{ objectID: '2', query: 'hello' }],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
              {
                indexName: 'indexName2',
                templates: {
                  item: (props) => props.item.query,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
              {
                indexName: 'indexName2',
                itemComponent: (props) => props.item.query,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }, { indexName: 'indexName2' }],
            slots: {
              item: ({ item, indexName }) =>
                indexName === 'indexName' ? item.name : item.query,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      expect(document.querySelector('.ais-Autocomplete')).toBeInTheDocument();
      expect(screen.getByRole('search')).toBeInTheDocument();
      expect(
        document.querySelector('.ais-AutocompletePanel')
      ).toBeInTheDocument();
      expect(document.querySelectorAll('.ais-AutocompleteIndex')).toHaveLength(
        2
      );

      await act(async () => {
        await wait(0);
      });

      const indicesItems = document.querySelectorAll(
        '.ais-AutocompleteIndexItem'
      );
      expect(indicesItems).toHaveLength(2);
      expect(indicesItems[0]).toHaveTextContent('Item 1');
      expect(indicesItems[1]).toHaveTextContent('hello');
    });

    test('triggers the main search by default', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {},
          react: {},
          vue: {},
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledTimes(1);
    });

    test('does not trigger the main search when requiresSearch is false', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            requiresSearch: false,
          },
          react: {
            requiresSearch: false,
          },
          vue: {
            requiresSearch: false,
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).not.toHaveBeenCalled();
    });

    test('does not trigger the main search after activation when requiresSearch is false', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'main',
          searchClient,
        },
        widgetParams: {
          javascript: {
            requiresSearch: false,
            indices: [
              {
                indexName: 'suggestions',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            requiresSearch: false,
            indices: [
              {
                indexName: 'suggestions',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            requiresSearch: false,
            indices: [{ indexName: 'suggestions' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        userEvent.type(input, 'hello');
        await wait(0);
      });

      await act(async () => {
        userEvent.click(screen.getByRole('button', { name: /clear/i }));
        await wait(0);
      });

      const requests = (searchClient.search as jest.Mock).mock.calls.flatMap(
        ([request]) => request
      );
      expect(requests).not.toContainEqual(
        expect.objectContaining({ indexName: 'main' })
      );
      expect(requests).toContainEqual(
        expect.objectContaining({ indexName: 'suggestions' })
      );
    });

    test('renders suggestions', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'query_suggestions',
            hits: [
              { objectID: '1', query: 'hello' },
              { objectID: '2', query: 'hi' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'query_suggestions',
          searchClient,
        },
        widgetParams: {
          javascript: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
          react: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
          vue: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      // 1 initial call for the root index, 1 call when focusing the input
      // (the autocomplete's own search; the parent search is cancelled).
      expect(searchClient.search).toHaveBeenCalledTimes(2);
      expect(searchClient.search).toHaveBeenNthCalledWith(1, [
        {
          indexName: 'query_suggestions',
          params: expect.objectContaining({
            query: '',
          }),
        },
      ]);
      (searchClient.search as jest.Mock).mockClear();

      expect(screen.getAllByRole('row', { hidden: true }).length).toBe(2);
      expect(
        screen.getByRole('row', { name: 'hello', hidden: true })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('row', { name: 'hi', hidden: true })
      ).toBeInTheDocument();

      // click the hello combo box suggestion
      await act(async () => {
        screen.getByText('hello').click();
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledTimes(2);
      expect(searchClient.search).toHaveBeenLastCalledWith([
        {
          indexName: 'query_suggestions',
          params: expect.objectContaining({
            query: 'hello',
          }),
        },
      ]);
    });

    test('renders recent searches', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'query_suggestions',
            hits: [
              { objectID: '1', query: 'hello' },
              { objectID: '2', query: 'hi' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'query_suggestions',
          searchClient,
        },
        widgetParams: {
          javascript: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
            showRecent: true,
          },
          react: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
            showRecent: true,
          },
          vue: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
            showRecent: true,
          },
        },
      });

      await act(async () => {
        await wait(0);

        const input = screen.getByRole('combobox', {
          name: /submit/i,
        });
        userEvent.click(input);
        userEvent.type(input, 'a');
        userEvent.clear(input);

        await wait(0);
      });

      // click the hello combo box suggestion
      await act(async () => {
        screen.getByText('hello').click();
        await wait(0);
      });

      const recentSearches = document.querySelectorAll(
        '.ais-AutocompleteRecentSearchesItem'
      );
      expect(recentSearches).toHaveLength(1);
      expect(recentSearches[0]).toHaveTextContent('hello');

      // It should not be duplicated in suggestions
      expect(screen.getAllByText('hello').length).toBe(1);

      await act(async () => {
        screen
          .getByRole('button', {
            name: /apply hi as search/i,
            hidden: true,
          })
          .click();
        await wait(0);
      });

      expect(screen.getByRole('combobox', { name: /submit/i })).toHaveValue(
        'hi'
      );

      await act(async () => {
        userEvent.clear(screen.getByRole('combobox', { name: /submit/i }));
        await wait(0);
      });

      await act(async () => {
        screen
          .getByRole('button', {
            name: /remove hello from recent searches/i,
            hidden: true,
          })
          .click();
        await wait(0);
      });

      const newRecentSearches = document.querySelectorAll(
        '.ais-AutocompleteRecentSearchesItem'
      );
      expect(newRecentSearches).toHaveLength(0);
    });

    test('does not render recent searches header when there are no recent searches', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'query_suggestions',
            hits: [
              { objectID: '1', query: 'hello' },
              { objectID: '2', query: 'hi' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'query_suggestions',
          searchClient,
        },
        widgetParams: {
          javascript: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
            showRecent: {
              templates: {
                header: () => 'Recent Searches',
              },
            },
          },
          react: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
            showRecent: {
              headerComponent: () => (
                <React.Fragment>Recent Searches</React.Fragment>
              ),
            },
          },
          vue: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
            showRecent: {},
            slots: {
              recentHeader: () => 'Recent Searches',
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      // No recent searches yet, so the header should not be rendered
      expect(
        document.querySelector('.ais-AutocompleteRecentSearchesHeader')
      ).not.toBeInTheDocument();

      // Click on a suggestion to add it to recent searches
      await act(async () => {
        screen.getByText('hello').click();
        await wait(0);
      });

      // Now the header should be visible
      expect(
        document.querySelector('.ais-AutocompleteRecentSearchesHeader')
      ).toHaveTextContent('Recent Searches');
    });

    test('forwards search params to each index', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [],
          }),
          createSingleSearchResponse({
            index: 'indexName2',
            hits: [],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
                searchParameters: {
                  hitsPerPage: 10,
                },
              },
              {
                indexName: 'indexName2',
                templates: {
                  item: (props) => props.item.query,
                },
                searchParameters: {
                  hitsPerPage: 20,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
                searchParameters: {
                  hitsPerPage: 10,
                },
              },
              {
                indexName: 'indexName2',
                itemComponent: (props) => props.item.query,
                searchParameters: {
                  hitsPerPage: 20,
                },
              },
            ],
          },
          vue: {
            indices: [
              { indexName: 'indexName', searchParameters: { hitsPerPage: 10 } },
              {
                indexName: 'indexName2',
                searchParameters: { hitsPerPage: 20 },
              },
            ],
            slots: {
              item: ({ item, indexName }) =>
                indexName === 'indexName' ? item.name : item.query,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledWith([
        {
          indexName: 'indexName',
          params: expect.objectContaining({
            hitsPerPage: 10,
          }),
        },
        {
          indexName: 'indexName2',
          params: expect.objectContaining({
            hitsPerPage: 20,
          }),
        },
      ]);
    });

    test('forwards base search params to all indices', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [],
          }),
          createSingleSearchResponse({
            index: 'indexName2',
            hits: [],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
                searchParameters: {
                  hitsPerPage: 20,
                },
              },
              {
                indexName: 'indexName2',
                templates: {
                  item: (props) => props.item.query,
                },
              },
            ],
            searchParameters: {
              userToken: 'user-123',
              enableRules: false,
              hitsPerPage: 10,
            },
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
                searchParameters: {
                  hitsPerPage: 20,
                },
              },
              {
                indexName: 'indexName2',
                itemComponent: (props) => props.item.query,
              },
            ],
            searchParameters: {
              userToken: 'user-123',
              enableRules: false,
              hitsPerPage: 10,
            },
          },
          vue: {
            indices: [
              { indexName: 'indexName', searchParameters: { hitsPerPage: 20 } },
              { indexName: 'indexName2' },
            ],
            searchParameters: {
              userToken: 'user-123',
              enableRules: false,
              hitsPerPage: 10,
            },
            slots: {
              item: ({ item, indexName }) =>
                indexName === 'indexName' ? item.name : item.query,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledWith([
        {
          indexName: 'indexName',
          params: expect.objectContaining({
            userToken: 'user-123',
            enableRules: false,
            hitsPerPage: 20,
          }),
        },
        {
          indexName: 'indexName2',
          params: expect.objectContaining({
            userToken: 'user-123',
            enableRules: false,
            hitsPerPage: 10,
          }),
        },
      ]);
    });

    test('supports keyboard navigation', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          }),
          // @ts-expect-error - ignore second response type
          createSingleSearchResponse({
            index: 'indexName2',
            hits: [
              { objectID: '1', query: 'hello' },
              { objectID: '2', query: 'world' },
            ],
          })
        )
      );
      const mockOnSelect = jest.fn();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
              {
                indexName: 'indexName2',
                templates: {
                  item: (props) => props.item.query,
                },
                onSelect: mockOnSelect,
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
              {
                indexName: 'indexName2',
                itemComponent: (props) => props.item.query,
                onSelect: mockOnSelect,
              },
            ],
          },
          vue: {
            indices: [
              { indexName: 'indexName' },
              { indexName: 'indexName2', onSelect: mockOnSelect },
            ],
            slots: {
              item: ({ item, indexName }) =>
                indexName === 'indexName' ? item.name : item.query,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(
        0
      );

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.keyboard('{ArrowDown}');
        await wait(0);
      });

      let selectedItem = document.querySelector(
        '.ais-AutocompleteIndexItem[aria-selected="true"]'
      );
      expect(selectedItem).not.toBeNull();
      expect(selectedItem!.textContent).toBe('Item 1');

      expect(input.getAttribute('aria-activedescendant')).toBe(
        selectedItem!.id
      );

      // ArrowRight should not navigate items
      await act(async () => {
        userEvent.keyboard('{ArrowRight}');
        await wait(0);
      });

      expect(selectedItem!.textContent).toBe('Item 1');

      // ArrowLeft should not navigate items
      await act(async () => {
        userEvent.keyboard('{ArrowLeft}');
        await wait(0);
      });

      expect(selectedItem!.textContent).toBe('Item 1');

      await act(async () => {
        userEvent.keyboard('{ArrowUp}');
        await wait(0);
        userEvent.keyboard('{ArrowUp}');
        await wait(0);
      });

      selectedItem = document.querySelector(
        '.ais-AutocompleteIndexItem[aria-selected="true"]'
      );
      expect(selectedItem).not.toBeNull();
      expect(selectedItem!.textContent).toBe('hello');

      expect(input.getAttribute('aria-activedescendant')).toBe(
        selectedItem!.id
      );

      await act(async () => {
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      expect(mockOnSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          item: expect.objectContaining({ objectID: '1', query: 'hello' }),
        })
      );
    });

    test('refines with input value when no item is selected', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        await userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        await userEvent.paste(input, 'Item 3');
        await wait(0);
      });

      expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(
        0
      );
      expect(searchClient.search).toHaveBeenLastCalledWith([
        {
          indexName: 'indexName',
          params: expect.objectContaining({
            query: 'Item 3',
          }),
        },
      ]);
    });

    test('only triggers one search when typing, not a duplicate on the parent', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const focusInput = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(focusInput);
        await wait(0);
      });

      (searchClient.search as jest.Mock).mockClear();

      const input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        await userEvent.paste(input, 'hello');
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledTimes(1);
      expect(searchClient.search).toHaveBeenLastCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            params: expect.objectContaining({
              query: 'hello',
            }),
          }),
        ])
      );
    });

    test('triggers a search on the parent index when submitting', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        await userEvent.click(input);
        await userEvent.paste(input, 'hello');
        await wait(0);
      });

      (searchClient.search as jest.Mock).mockClear();

      await act(async () => {
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      expect(
        (searchClient.search as jest.Mock).mock.calls.length
      ).toBeGreaterThanOrEqual(2);
    });

    test('closes the panel then blurs the input when pressing enter', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.keyboard('{ArrowDown}');
        await wait(0);
      });

      expect(
        document.querySelector('[aria-selected="true"]')
      ).toHaveTextContent('Item 1');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveFocus();

      // Closes panel on first Enter
      await act(async () => {
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveFocus();

      // Blurs input on second Enter
      await act(async () => {
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      expect(input).not.toHaveFocus();
    });

    test('closes the panel then clears the input when pressing escape', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.keyboard('{ArrowDown}');
        await wait(0);
      });

      expect(
        document.querySelector('[aria-selected="true"]')
      ).toHaveTextContent('Item 1');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveFocus();

      // Closes panel on first Escape
      await act(async () => {
        userEvent.keyboard('{Escape}');
        await wait(0);
      });

      expect(
        document.querySelector('[aria-selected="true"]')
      ).toHaveTextContent('Item 1');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveFocus();

      // Clears selection on second Escape
      await act(async () => {
        userEvent.keyboard('{Escape}');
        await wait(0);
      });

      expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(
        0
      );
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveFocus();
    });

    test('clearing the query also clears internal autocomplete query', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.type(input, 'Item 3');
        userEvent.keyboard('{Enter}');
        await wait(0);
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      expect(input).not.toHaveFocus();
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('button', { name: /clear/i })).toBeVisible();

      await act(async () => {
        userEvent.click(screen.getByRole('button', { name: /clear/i }));
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenLastCalledWith([
        {
          indexName: 'indexName',
          params: expect.objectContaining({
            query: '',
          }),
        },
      ]);
    });

    test('does not show the submitted query after clearing the input', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      // Type and submit a query
      await act(async () => {
        userEvent.type(input, 'hello');
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      // Clear the input by typing
      await act(async () => {
        userEvent.click(input);
        userEvent.clear(input);
        await wait(0);
      });

      expect(input).toHaveValue('');
    });

    test('refocuses the input after clearing the query', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [
              { objectID: '1', name: 'Item 1' },
              { objectID: '2', name: 'Item 2' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.type(input, 'Item 3');
        userEvent.keyboard('{Enter}');
        await wait(0);
        userEvent.keyboard('{Enter}');
        await wait(0);
      });

      expect(input).not.toHaveFocus();
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('button', { name: /clear/i })).toBeVisible();

      await act(async () => {
        userEvent.click(screen.getByRole('button', { name: /clear/i }));
        await wait(0);
      });

      expect(input).toHaveFocus();
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(
        screen.queryByRole('button', { name: /clear/i })
      ).not.toBeInTheDocument();
    });

    test('scrolls active descendant into view', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: Array.from({ length: 100 }, (_, i) => ({
              objectID: String(i + 1),
              name: `Item ${i + 1}`,
            })),
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: { item: (props) => props.item.name },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });

      const mockScrollIntoView = jest.fn();
      const originalGetElementById = document.getElementById.bind(document);
      jest
        .spyOn(document, 'getElementById')
        // @ts-ignore
        .mockImplementation(() => ({ scrollIntoView: mockScrollIntoView }));

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      await act(async () => {
        userEvent.keyboard('{ArrowUp}');
        await wait(0);
      });

      const selectedItem = document.querySelector(
        '.ais-AutocompleteIndexItem[aria-selected="true"]'
      )!;
      expect(selectedItem).not.toBeNull();
      expect(selectedItem.textContent).toBe('Item 100');
      expect(mockScrollIntoView).toHaveBeenNthCalledWith(1, false);

      document.getElementById = originalGetElementById;
    });

    test('has reversed highlighting by default', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'query_suggestions',
            hits: [
              {
                objectID: '1',
                query: 'hello',
                _highlightResult: {
                  query: {
                    value: '__ais-highlight__hell__/ais-highlight__o',
                    matchLevel: 'partial',
                    matchedWords: ['hell'],
                  },
                },
              },
              {
                objectID: '2',
                query: 'hi',
                _highlightResult: {
                  query: {
                    value: 'hi',
                    matchLevel: 'none',
                    matchedWords: [],
                  },
                },
              },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'query_suggestions',
          searchClient,
        },
        widgetParams: {
          javascript: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
          react: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
          vue: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      expect(
        document.querySelector('.ais-ReverseHighlight-nonHighlighted')
      ).toHaveTextContent('hell');
      expect(
        document.querySelector('.ais-ReverseHighlight-highlighted')
      ).toHaveTextContent('o');

      // this should not render any highlighted or nonHighlighted spans
      const hiItem = screen.getByText('hi');
      expect(hiItem).not.toHaveClass('ais-ReverseHighlight-highlighted');
      expect(hiItem).not.toHaveClass('ais-ReverseHighlight-nonHighlighted');
    });

    test('keeps input focused when clicking inside the panel', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [{ objectID: '1', name: 'Item 1' }],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      let input = screen.getByRole('combobox', { name: /submit/i });

      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      input = screen.getByRole('combobox', { name: /submit/i });

      expect(input).toHaveFocus();

      const panel = document.querySelector('.ais-AutocompletePanel')!;

      await act(async () => {
        userEvent.click(panel);
        await wait(0);
      });

      expect(input).toHaveFocus();
    });

    test('focuses the input and opens the panel when autofocus is set', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'indexName',
            hits: [{ objectID: '1', name: 'Item 1' }],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            autofocus: true,
            indices: [
              {
                indexName: 'indexName',
                templates: {
                  item: (props) => props.item.name,
                },
              },
            ],
          },
          react: {
            autoFocus: true,
            indices: [
              {
                indexName: 'indexName',
                itemComponent: (props) => props.item.name,
              },
            ],
          },
          vue: {
            autofocus: true,
            indices: [{ indexName: 'indexName' }],
            slots: {
              item: ({ item }) => item.name,
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });

      try {
        // For IS.js, jsdom does not implement autofocus so we test the attribute
        expect(input).toHaveAttribute('autofocus');
      } catch {
        // For React, it doesn't set the `autofocus` attribute but polyfills it
        // eslint-disable-next-line jest/no-conditional-expect
        expect(input).toHaveFocus();
      }

      // Panel should be open initially
      const panel = document.querySelector('.ais-AutocompletePanel');
      expect(panel).not.toHaveAttribute('hidden');
    });

    test('applies query suggestions when clicking on the fill action button', async () => {
      const searchClient = createMockedSearchClient(
        createMultiSearchResponse(
          createSingleSearchResponse({
            index: 'query_suggestions',
            hits: [
              { objectID: '1', query: 'hello' },
              { objectID: '2', query: 'hi' },
            ],
          })
        )
      );

      await setup({
        instantSearchOptions: {
          indexName: 'query_suggestions',
          searchClient,
        },
        widgetParams: {
          javascript: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
          react: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
          vue: {
            showQuerySuggestions: {
              indexName: 'query_suggestions',
            },
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      const input = screen.getByRole('combobox', { name: /submit/i });
      await act(async () => {
        userEvent.click(input);
        await wait(0);
      });

      const applyButton = screen.getByRole('button', {
        name: /apply hello as search/i,
        hidden: true,
      });
      expect(applyButton).toBeInTheDocument();

      await act(async () => {
        userEvent.click(applyButton);
        await wait(0);
      });

      expect(
        screen.getByRole('combobox', {
          name: /submit/i,
        })
      ).toHaveValue('hello');

      // 1 initial call for the root index, 1 call when focusing the input
      // (only the suggestions; the parent search is cancelled), then 1 for
      // the suggestions index after clicking apply
      expect(searchClient.search).toHaveBeenCalledTimes(3);
      expect(searchClient.search).toHaveBeenLastCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            params: expect.objectContaining({
              query: 'hello',
            }),
          }),
        ])
      );
    });

    describe('submitTarget: page', () => {
      const storageKey = 'autocomplete-typed-query-test';
      let originalURL: string;

      beforeEach(() => {
        originalURL = window.location.href;
      });

      afterEach(() => {
        window.history.replaceState(window.history.state, '', originalURL);
        localStorage.removeItem(storageKey);
      });

      async function setupHomepage(
        hits: Array<{ objectID: string; query: string }>
      ) {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({ index: 'query_suggestions', hits })
          )
        );
        const getSearchPageURL = jest.fn(() => '#typed-query');
        const options = {
          showRecent: { storageKey },
          showQuerySuggestions: { indexName: 'query_suggestions' },
        };
        await setup({
          instantSearchOptions: { indexName: 'products', searchClient },
          widgetParams: {
            javascript: { ...options, getSearchPageURL },
            react: { ...options, getSearchPageURL },
            vue: { ...options, getSearchPageUrl: getSearchPageURL },
          },
        });
        await act(async () => {
          userEvent.click(screen.getByRole('combobox'));
          await wait(0);
        });
        await act(async () => {
          await userEvent.paste(screen.getByRole('combobox'), 'headphones');
          await wait(0);
        });
        (searchClient.search as jest.Mock).mockClear();
        return { searchClient, getSearchPageURL };
      }

      test('navigates on Enter when there are no suggestions', async () => {
        const { searchClient, getSearchPageURL } = await setupHomepage([]);
        await act(async () => {
          userEvent.keyboard('{Enter}');
          await wait(0);
        });

        expect(getSearchPageURL).toHaveBeenCalledTimes(1);
        expect(getSearchPageURL).toHaveBeenCalledWith(
          expect.objectContaining({ query: 'headphones' })
        );
        expect(window.location.hash).toBe('#typed-query');
        expect(getRequests(searchClient)).not.toContainEqual(
          expect.objectContaining({ indexName: 'products' })
        );
        expect(
          document.querySelector('.ais-AutocompleteRecentSearchesItem')
        ).toHaveTextContent('headphones');
      });

      test('submits the input text when clicking Submit with a suggestion highlighted', async () => {
        const { getSearchPageURL, searchClient } = await setupHomepage([
          { objectID: '1', query: 'wireless headphones' },
        ]);
        await act(async () => {
          userEvent.keyboard('{ArrowDown}');
          await wait(0);
        });
        expect(screen.getByRole('row', { selected: true })).toHaveTextContent(
          'wireless headphones'
        );
        await act(async () => {
          userEvent.click(screen.getByRole('button', { name: 'Submit' }));
          await wait(0);
        });

        expect(getSearchPageURL).toHaveBeenCalledTimes(1);
        expect(getSearchPageURL).toHaveBeenCalledWith(
          expect.objectContaining({ query: 'headphones' })
        );
        expect(window.location.hash).toBe('#typed-query');
        expect(getRequests(searchClient)).not.toContainEqual(
          expect.objectContaining({ indexName: 'products' })
        );
      });

      test('submits the visible query before the input is focused', async () => {
        const showRecent = { storageKey };
        const getSearchPageURL = jest.fn(() => '#initial-query');
        await setup({
          instantSearchOptions: {
            indexName: 'products',
            searchClient: createMockedSearchClient(
              createMultiSearchResponse(
                createSingleSearchResponse({ hits: [] })
              )
            ),
            initialUiState: { products: { query: 'headphones' } },
          },
          widgetParams: {
            javascript: { getSearchPageURL, showRecent },
            react: { getSearchPageURL, showRecent },
            vue: { getSearchPageUrl: getSearchPageURL, showRecent },
          },
        });
        await act(async () => {
          await wait(0);
        });
        expect(screen.getByRole('combobox')).toHaveValue('headphones');
        await act(async () => {
          userEvent.click(screen.getByRole('button', { name: 'Submit' }));
          await wait(0);
        });
        expect(getSearchPageURL).toHaveBeenCalledWith(
          expect.objectContaining({ query: 'headphones' })
        );
        expect(window.location.hash).toBe('#initial-query');
        await act(async () => {
          userEvent.click(screen.getByRole('combobox'));
          await wait(0);
        });
        expect(
          document.querySelector('.ais-AutocompleteRecentSearchesItem')
        ).toHaveTextContent('headphones');
      });

      test('refines the results page in place when a search-page URL is configured', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(createSingleSearchResponse({ hits: [] }))
        );
        const getSearchPageURL = jest.fn(() => '#unexpected');
        await setup({
          instantSearchOptions: { indexName: 'products', searchClient },
          widgetParams: {
            javascript: { renderHits: true, getSearchPageURL },
            react: { renderHits: true, getSearchPageURL },
            vue: { renderHits: true, getSearchPageUrl: getSearchPageURL },
          },
        });
        await act(async () => {
          userEvent.click(screen.getByRole('combobox'));
          await wait(0);
        });
        await act(async () => {
          await userEvent.paste(screen.getByRole('combobox'), 'headphones');
          await wait(0);
        });
        (searchClient.search as jest.Mock).mockClear();
        await act(async () => {
          userEvent.keyboard('{Enter}');
          await wait(0);
        });

        expect(getSearchPageURL).not.toHaveBeenCalled();
        expect(getRequests(searchClient)).toContainEqual(
          expect.objectContaining({
            indexName: 'products',
            params: expect.objectContaining({ query: 'headphones' }),
          })
        );
      });
    });

    describe('submitTarget: panel', () => {
      test('only refines the autocomplete and keeps the panel open when selecting an item', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'query_suggestions',
              hits: [
                { objectID: '1', query: 'hello' },
                { objectID: '2', query: 'hi' },
              ],
            })
          )
        );
        const getSearchPageURL = jest.fn(() => '#');

        await setup({
          instantSearchOptions: {
            indexName: 'products',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showQuerySuggestions: { indexName: 'query_suggestions' },
              getSearchPageURL,
              submitTarget: 'panel',
            },
            react: {
              showQuerySuggestions: { indexName: 'query_suggestions' },
              getSearchPageURL,
              submitTarget: 'panel',
            },
            vue: {
              showQuerySuggestions: { indexName: 'query_suggestions' },
              getSearchPageUrl: getSearchPageURL,
              submitTarget: 'panel',
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        await act(async () => {
          userEvent.click(screen.getByRole('combobox', { name: /submit/i }));
          await wait(0);
        });

        (searchClient.search as jest.Mock).mockClear();

        await act(async () => {
          screen.getByText('hello').click();
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        expect(input).toHaveValue('hello');
        expect(input).toHaveAttribute('aria-expanded', 'true');
        expect(getSearchPageURL).not.toHaveBeenCalled();
        expect(getRequests(searchClient)).toContainEqual(
          expect.objectContaining({
            indexName: 'query_suggestions',
            params: expect.objectContaining({ query: 'hello' }),
          })
        );
        expect(
          getRequests(searchClient).filter(
            ({ indexName }) => indexName === 'products'
          )
        ).toEqual([]);
      });

      test('only refines the autocomplete and keeps the panel open when pressing enter', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'query_suggestions',
              hits: [{ objectID: '1', query: 'hello' }],
            })
          )
        );

        const getSearchPageURL = jest.fn(() => '#unexpected');
        await setup({
          instantSearchOptions: {
            indexName: 'products',
            searchClient,
          },
          widgetParams: {
            javascript: {
              getSearchPageURL,
              showQuerySuggestions: { indexName: 'query_suggestions' },
              submitTarget: 'panel',
            },
            react: {
              getSearchPageURL,
              showQuerySuggestions: { indexName: 'query_suggestions' },
              submitTarget: 'panel',
            },
            vue: {
              getSearchPageUrl: getSearchPageURL,
              showQuerySuggestions: { indexName: 'query_suggestions' },
              submitTarget: 'panel',
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        await act(async () => {
          userEvent.click(screen.getByRole('combobox', { name: /submit/i }));
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });

        await act(async () => {
          await userEvent.paste(input, 'hel');
          await wait(0);
        });

        (searchClient.search as jest.Mock).mockClear();

        await act(async () => {
          userEvent.keyboard('{Enter}');
          await wait(0);
        });

        expect(input).toHaveAttribute('aria-expanded', 'true');
        expect(input).toHaveFocus();
        expect(getSearchPageURL).not.toHaveBeenCalled();
        expect(
          getRequests(searchClient).filter(
            ({ indexName }) => indexName === 'products'
          )
        ).toEqual([]);
      });

      test('closes the panel when a prompt suggestion opens the chat', async () => {
        // Keeps the chat's agent request pending.
        global.fetch = jest.fn(
          () => new Promise<Response>(() => {})
        ) as unknown as typeof fetch;
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [{ objectID: '1', prompt: 'What is the best product?' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'products',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showPromptSuggestions: { indexName: 'prompt_suggestions' },
              submitTarget: 'panel',
              renderChat: true,
            },
            react: {
              showPromptSuggestions: { indexName: 'prompt_suggestions' },
              submitTarget: 'panel',
              renderChat: true,
            },
            vue: {
              showPromptSuggestions: { indexName: 'prompt_suggestions' },
              submitTarget: 'panel',
              renderChat: true,
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        await act(async () => {
          userEvent.click(screen.getByRole('combobox', { name: /submit/i }));
          await wait(0);
        });

        await act(async () => {
          screen.getByText('What is the best product?').click();
          await wait(0);
        });

        expect(
          document.querySelector('.ais-Chat-container--open')
        ).toBeInTheDocument();
        expect(
          screen.getByRole('combobox', { name: /submit/i })
        ).toHaveAttribute('aria-expanded', 'false');
      });
    });

    describe('detached mode', () => {
      const detachedMediaQuery = '(max-width: 680px)';
      const detachedModalMediaQuery = '(min-width: 680px)';

      function mockMatchMedia(matches: boolean) {
        Object.defineProperty(window, 'matchMedia', {
          writable: true,
          value: jest.fn().mockImplementation((query: string) => ({
            matches,
            media: query,
            onchange: null,
            addListener: jest.fn(),
            removeListener: jest.fn(),
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
            dispatchEvent: jest.fn(),
          })),
        });
      }

      function createDynamicMatchMedia(
        initialMatches: Record<string, boolean>
      ): {
        matchMedia: typeof window.matchMedia;
        setMatches: (query: string, matches: boolean) => void;
      } {
        const listeners = new Map<string, Set<EventListener>>();
        const mqlMap = new Map<string, MediaQueryList>();

        const getMql = (query: string) => {
          if (!mqlMap.has(query)) {
            const listenerSet = new Set<EventListener>();
            listeners.set(query, listenerSet);

            const mql: MediaQueryList = {
              matches: Boolean(initialMatches[query]),
              media: query,
              onchange: null,
              addListener: jest.fn(),
              removeListener: jest.fn(),
              addEventListener: jest.fn(
                (eventName: string, cb: EventListener) => {
                  if (eventName === 'change') {
                    listenerSet.add(cb);
                  }
                }
              ),
              removeEventListener: jest.fn(
                (eventName: string, cb: EventListener) => {
                  if (eventName === 'change') {
                    listenerSet.delete(cb);
                  }
                }
              ),
              dispatchEvent: jest.fn(),
            };

            mqlMap.set(query, mql);
          }

          return mqlMap.get(query)!;
        };

        return {
          matchMedia: jest.fn().mockImplementation(getMql),
          setMatches: (query: string, matches: boolean) => {
            const mql = getMql(query);
            Object.defineProperty(mql, 'matches', {
              configurable: true,
              value: matches,
            });

            const event = new Event('change');
            Object.defineProperty(event, 'matches', {
              configurable: true,
              value: matches,
            });
            Object.defineProperty(event, 'media', {
              configurable: true,
              value: query,
            });

            listeners.get(query)?.forEach((listener) => listener(event));
          },
        };
      }

      afterEach(() => {
        mockMatchMedia(false);
        document.body.classList.remove('ais-Autocomplete--detached');
      });

      // React doesn't render the clear button before activation.
      skippableTest(
        'keeps a query cleared before the first opening when submitting to the panel',
        skippedTests,
        async () => {
          mockMatchMedia(true);

          const searchClient = createMockedSearchClient(
            createMultiSearchResponse(
              createSingleSearchResponse({
                index: 'query_suggestions',
                hits: [{ objectID: '1', query: 'hello' }],
              })
            )
          );

          await setup({
            instantSearchOptions: {
              indexName: 'products',
              searchClient,
              initialUiState: { products: { query: 'shoes' } },
            },
            widgetParams: {
              javascript: {
                detachedMediaQuery,
                showQuerySuggestions: { indexName: 'query_suggestions' },
                submitTarget: 'panel',
              },
              react: {
                detachedMediaQuery,
                showQuerySuggestions: { indexName: 'query_suggestions' },
                submitTarget: 'panel',
              },
              vue: {
                detachedMediaQuery,
                showQuerySuggestions: { indexName: 'query_suggestions' },
                submitTarget: 'panel',
              },
            },
          });

          // Effects run after paint, so wait for them before interacting.
          await act(async () => {
            await wait(150);
          });

          await act(async () => {
            userEvent.click(screen.getByRole('button', { name: /clear/i }));
            await wait(0);
          });

          (searchClient.search as jest.Mock).mockClear();

          await act(async () => {
            userEvent.click(
              document.querySelector('.ais-AutocompleteDetachedSearchButton')!
            );
            await wait(150);
          });

          expect(getRequests(searchClient)).not.toEqual([]);
          expect(screen.getByRole('combobox', { name: /submit/i })).toHaveValue(
            ''
          );
          expect(getRequests(searchClient)).not.toContainEqual(
            expect.objectContaining({
              indexName: 'query_suggestions',
              params: expect.objectContaining({ query: 'shoes' }),
            })
          );
        }
      );

      test('closes the modal when a prompt suggestion opens the chat with `submitTarget: panel`', async () => {
        mockMatchMedia(true);
        // Keeps the chat's agent request pending.
        global.fetch = jest.fn(
          () => new Promise<Response>(() => {})
        ) as unknown as typeof fetch;
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [{ objectID: '1', prompt: 'What is the best product?' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'products',
            searchClient,
          },
          widgetParams: {
            javascript: {
              detachedMediaQuery,
              showPromptSuggestions: { indexName: 'prompt_suggestions' },
              submitTarget: 'panel',
              renderChat: true,
            },
            react: {
              detachedMediaQuery,
              showPromptSuggestions: { indexName: 'prompt_suggestions' },
              submitTarget: 'panel',
              renderChat: true,
            },
            vue: {
              detachedMediaQuery,
              showPromptSuggestions: { indexName: 'prompt_suggestions' },
              submitTarget: 'panel',
              renderChat: true,
            },
          },
        });

        await act(async () => {
          await wait(150);
        });

        // For lazy-activation flavors (React), the detached UI only renders
        // after the input is focused.
        const preActivationInput = screen.queryByRole('combobox', {
          name: /submit/i,
        });
        if (preActivationInput) {
          await act(async () => {
            userEvent.click(preActivationInput);
            await wait(0);
          });
        }

        await act(async () => {
          userEvent.click(
            document.querySelector('.ais-AutocompleteDetachedSearchButton')!
          );
          await wait(150);
        });

        await act(async () => {
          screen.getByText('What is the best product?').click();
          await wait(0);
        });

        expect(
          document.querySelector('.ais-Chat-container--open')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-AutocompleteDetachedOverlay')
        ).toBeNull();
      });

      test('renders detached search button and toggles overlay', async () => {
        mockMatchMedia(true);

        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              detachedMediaQuery,
              indices: [
                {
                  indexName: 'indexName',
                  templates: { item: (props) => props.item.name },
                },
              ],
            },
            react: {
              detachedMediaQuery,
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              detachedMediaQuery,
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        // For lazy-activation flavors (React), the detached UI only renders
        // after the input is focused.
        const preActivationInput = screen.queryByRole('combobox', {
          name: /submit/i,
        });
        if (preActivationInput) {
          await act(async () => {
            userEvent.click(preActivationInput);
            await wait(0);
          });
        }

        expect(
          document.querySelector('.ais-AutocompleteDetachedSearchButton')
        ).toBeInTheDocument();
        expect(document.querySelector('.ais-AutocompleteForm')).toBeNull();

        await act(async () => {
          userEvent.click(
            document.querySelector('.ais-AutocompleteDetachedSearchButton')!
          );
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompleteDetachedOverlay')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-AutocompleteDetachedContainer')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-AutocompleteForm')
        ).toBeInTheDocument();

        await act(async () => {
          userEvent.click(
            document.querySelector('.ais-AutocompleteDetachedOverlay')!
          );
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompleteDetachedOverlay')
        ).toBeNull();
        expect(
          document.querySelector('.ais-AutocompleteDetachedContainer')
        ).toBeNull();
      });

      test('renders regular mode when detached media query does not match', async () => {
        mockMatchMedia(false);

        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              detachedMediaQuery,
              indices: [
                {
                  indexName: 'indexName',
                  templates: { item: (props) => props.item.name },
                },
              ],
            },
            react: {
              detachedMediaQuery,
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              detachedMediaQuery,
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompleteForm')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-AutocompleteDetachedSearchButton')
        ).toBeNull();
      });

      test('supports custom detached mode translations', async () => {
        mockMatchMedia(true);

        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              detachedMediaQuery,
              translations: {
                detachedCancelButtonText: 'Annuler',
                detachedSearchButtonTitle: 'Rechercher',
              },
              indices: [
                {
                  indexName: 'indexName',
                  templates: { item: (props) => props.item.name },
                },
              ],
            },
            react: {
              detachedMediaQuery,
              translations: {
                detachedCancelButtonText: 'Annuler',
                detachedSearchButtonTitle: 'Rechercher',
              },
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              detachedMediaQuery,
              translations: {
                detachedCancelButtonText: 'Annuler',
                detachedSearchButtonTitle: 'Rechercher',
              },
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        // For lazy-activation flavors (React), the detached UI only renders
        // after the input is focused.
        const preActivationInput = screen.queryByRole('combobox', {
          name: /submit/i,
        });
        if (preActivationInput) {
          await act(async () => {
            userEvent.click(preActivationInput);
            await wait(0);
          });
        }

        expect(
          document.querySelector('.ais-AutocompleteDetachedSearchButton')
        ).toHaveAttribute('title', 'Rechercher');

        await act(async () => {
          userEvent.click(
            document.querySelector('.ais-AutocompleteDetachedSearchButton')!
          );
          await wait(0);
        });

        // Cancel is now a dedicated back button inside the search input
        expect(
          document.querySelector('.ais-AutocompleteBackButton')
        ).toHaveAttribute('title', 'Annuler');
        // Submit button is separate and remains a submit button
        expect(
          document.querySelector('.ais-AutocompleteSubmitButton')
        ).toHaveAttribute('type', 'submit');
        expect(
          document.querySelector('.ais-AutocompleteDetachedCancelButton')
        ).toBeNull();
      });

      test('disables detached mode when detachedMediaQuery is empty', async () => {
        mockMatchMedia(true);

        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              detachedMediaQuery: '',
              indices: [
                {
                  indexName: 'indexName',
                  templates: { item: (props) => props.item.name },
                },
              ],
            },
            react: {
              detachedMediaQuery: '',
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              detachedMediaQuery: '',
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompleteForm')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-AutocompleteDetachedSearchButton')
        ).toBeNull();
      });

      test('keeps detached modal open when switching from non-detached mode', async () => {
        const { matchMedia, setMatches } = createDynamicMatchMedia({
          [detachedMediaQuery]: false,
          [detachedModalMediaQuery]: true,
        });

        Object.defineProperty(window, 'matchMedia', {
          writable: true,
          value: matchMedia,
        });

        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              detachedMediaQuery,
              indices: [
                {
                  indexName: 'indexName',
                  templates: { item: (props) => props.item.name },
                },
              ],
            },
            react: {
              detachedMediaQuery,
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              detachedMediaQuery,
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });

        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompletePanel--open')
        ).toBeInTheDocument();

        await act(async () => {
          setMatches(detachedMediaQuery, true);
          await wait(0);
          await wait(0);
        });

        await waitFor(() => {
          expect(
            document.querySelector('.ais-AutocompleteDetachedOverlay')
          ).toBeInTheDocument();
        });
        await waitFor(() => {
          expect(
            document.querySelector('.ais-AutocompleteDetachedContainer')
          ).toBeInTheDocument();
          expect(
            document.querySelector('.ais-AutocompleteDetachedContainer')
          ).toHaveClass('ais-AutocompleteDetachedContainer--modal');
        });
      });
    });

    describe('transformItems', () => {
      test('applies to a single index correctly', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [
                { objectID: '1', name: 'Item 1' },
                { objectID: '2', name: 'Item 2' },
              ],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
              transformItems: (indices) =>
                indices.map((index) => ({
                  ...index,
                  hits: index.hits.map((item) => ({
                    ...item,
                    name: item.name.toUpperCase(),
                  })),
                })),
            },
            react: {
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
              transformItems: (indices) =>
                indices.map((index) => ({
                  ...index,
                  hits: index.hits.map((item) => ({
                    ...item,
                    name: item.name.toUpperCase(),
                  })),
                })),
            },
            vue: {
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
              transformItems: (indices) =>
                indices.map((index) => ({
                  ...index,
                  hits: index.hits.map((item) => ({
                    ...item,
                    name: item.name.toUpperCase(),
                  })),
                })),
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        const indicesItems = document.querySelectorAll(
          '.ais-AutocompleteIndexItem'
        );
        expect(indicesItems).toHaveLength(2);
        expect(indicesItems[0]).toHaveTextContent('ITEM 1');
        expect(indicesItems[1]).toHaveTextContent('ITEM 2');
      });

      test('applies to query suggestions and a single index correctly', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'query_suggestions',
              hits: [
                { objectID: '1', query: 'hello' },
                { objectID: '2', query: 'hi' },
              ],
            }),
            // @ts-expect-error - ignore second response type
            createSingleSearchResponse({
              index: 'indexName',
              hits: [
                { objectID: '1', name: 'Item 1' },
                { objectID: '2', name: 'Item 2' },
              ],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
              // reverse the order of appearance of suggestions and indices
              transformItems: (indices) => {
                const querySuggestions = indices.find(
                  (index) => index.indexName === 'query_suggestions'
                );
                const otherIndices = indices.filter(
                  (index) => index.indexName !== 'query_suggestions'
                );

                return [
                  ...otherIndices,
                  ...(querySuggestions ? [querySuggestions] : []),
                ];
              },
            },
            react: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
              transformItems: (indices) => {
                const querySuggestions = indices.find(
                  (index) => index.indexName === 'query_suggestions'
                );
                const otherIndices = indices.filter(
                  (index) => index.indexName !== 'query_suggestions'
                );

                return [
                  ...otherIndices,
                  ...(querySuggestions ? [querySuggestions] : []),
                ];
              },
            },
            vue: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
              // reverse the order of appearance of suggestions and indices
              transformItems: (indices) => {
                const querySuggestions = indices.find(
                  (index) => index.indexName === 'query_suggestions'
                );
                const otherIndices = indices.filter(
                  (index) => index.indexName !== 'query_suggestions'
                );

                return [
                  ...otherIndices,
                  ...(querySuggestions ? [querySuggestions] : []),
                ];
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        const indicesItems = document.querySelectorAll(
          '.ais-AutocompleteIndexItem'
        );
        expect(indicesItems).toHaveLength(4);
        expect(indicesItems[0]).toHaveTextContent('Item 1');
        expect(indicesItems[1]).toHaveTextContent('Item 2');
        expect(indicesItems[2]).toHaveTextContent('hello');
        expect(indicesItems[3]).toHaveTextContent('hi');
      });

      test('reorders indices with correct keyboard navigation', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName1',
              hits: [{ objectID: '1', name: 'Item 1' }],
            }),
            createSingleSearchResponse({
              index: 'indexName2',
              hits: [{ objectID: '1', name: 'Item 2' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName1',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName1',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
                {
                  indexName: 'indexName2',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
              transformItems: (indices) => indices.slice().reverse(),
            },
            react: {
              indices: [
                {
                  indexName: 'indexName1',
                  itemComponent: (props) => props.item.name,
                },
                {
                  indexName: 'indexName2',
                  itemComponent: (props) => props.item.name,
                },
              ],
              transformItems: (indices) => indices.slice().reverse(),
            },
            vue: {
              indices: [
                { indexName: 'indexName1' },
                { indexName: 'indexName2' },
              ],
              slots: {
                item: ({ item }) => item.name,
              },
              transformItems: (indices) => indices.slice().reverse(),
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });

        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        await act(async () => {
          userEvent.keyboard('{ArrowDown}');
          await wait(0);
        });

        const selectedItem = document.querySelector(
          '.ais-AutocompleteIndexItem[aria-selected="true"]'
        );
        expect(selectedItem).not.toBeNull();
        expect(selectedItem!.textContent).toBe('Item 2');
      });

      test('reorders and deletes hits with correct keyboard navigation', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName1',
              hits: [
                { objectID: '1', name: 'Item 1' },
                { objectID: '2', name: 'Item 2' },
              ],
            }),
            createSingleSearchResponse({
              index: 'indexName2',
              hits: [
                { objectID: '1', name: 'Item 3' },
                { objectID: '2', name: 'Item 4' },
              ],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName1',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName1',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
                {
                  indexName: 'indexName2',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
              transformItems: (indices) => {
                const reversed = indices.slice().reverse();
                return reversed.map((index) => ({
                  ...index,
                  hits: index.hits.filter((_, idx) => idx % 2 === 0),
                }));
              },
            },
            react: {
              indices: [
                {
                  indexName: 'indexName1',
                  itemComponent: (props) => props.item.name,
                },
                {
                  indexName: 'indexName2',
                  itemComponent: (props) => props.item.name,
                },
              ],
              transformItems: (indices) => {
                const reversed = indices.slice().reverse();
                return reversed.map((index) => ({
                  ...index,
                  hits: index.hits.filter((_, idx) => idx % 2 === 0),
                }));
              },
            },
            vue: {
              indices: [
                { indexName: 'indexName1' },
                { indexName: 'indexName2' },
              ],
              slots: {
                item: ({ item }) => item.name,
              },
              transformItems: (indices) => {
                const reversed = indices.slice().reverse();
                return reversed.map((index) => ({
                  ...index,
                  hits: index.hits.filter((_, idx) => idx % 2 === 0),
                }));
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });

        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        await act(async () => {
          userEvent.keyboard('{ArrowDown}');
          await wait(0);
        });

        let selectedItem = document.querySelector(
          '.ais-AutocompleteIndexItem[aria-selected="true"]'
        );
        expect(selectedItem).not.toBeNull();
        expect(selectedItem!.textContent).toBe('Item 3');

        await act(async () => {
          userEvent.keyboard('{ArrowDown}');
          await wait(0);
        });

        selectedItem = document.querySelector(
          '.ais-AutocompleteIndexItem[aria-selected="true"]'
        );
        expect(selectedItem).not.toBeNull();
        expect(selectedItem!.textContent).toBe('Item 1');
      });
    });

    describe('prompt suggestions', () => {
      test('renders prompt suggestions', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [
                { objectID: '1', prompt: 'What is the best product?' },
                { objectID: '2', prompt: 'How do I get started?' },
              ],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
            },
            react: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
            },
            vue: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompletePromptSuggestions')
        ).toBeInTheDocument();

        const promptItems = document.querySelectorAll(
          '.ais-AutocompletePromptSuggestionsItem'
        );
        expect(promptItems).toHaveLength(2);
        expect(promptItems[0]).toHaveTextContent('What is the best product?');
        expect(promptItems[1]).toHaveTextContent('How do I get started?');
      });

      test('renders prompt suggestions with custom search parameters', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [{ objectID: '1', prompt: 'What is the best product?' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
                searchParameters: {
                  hitsPerPage: 5,
                },
              },
            },
            react: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
                searchParameters: {
                  hitsPerPage: 5,
                },
              },
            },
            vue: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
                searchParameters: {
                  hitsPerPage: 5,
                },
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              indexName: 'prompt_suggestions',
              params: expect.objectContaining({
                hitsPerPage: 5,
              }),
            }),
          ])
        );
      });

      test('renders prompt suggestions alongside query suggestions', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'query_suggestions',
              hits: [
                { objectID: '1', query: 'laptop' },
                { objectID: '2', query: 'phone' },
              ],
            }),
            // @ts-expect-error - ignore second response type
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [
                { objectID: '1', prompt: 'What is the best laptop?' },
                { objectID: '2', prompt: 'Compare phones' },
              ],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
            },
            react: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
            },
            vue: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        // Query suggestions should be rendered
        const querySuggestionItems = document.querySelectorAll(
          '.ais-AutocompleteSuggestionsItem'
        );
        expect(querySuggestionItems).toHaveLength(2);

        // Prompt suggestions should be rendered
        const promptSuggestionItems = document.querySelectorAll(
          '.ais-AutocompletePromptSuggestionsItem'
        );
        expect(promptSuggestionItems).toHaveLength(2);
      });

      test('renders prompt suggestions with custom CSS classes', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [{ objectID: '1', prompt: 'What is the best product?' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
                cssClasses: {
                  root: 'custom-root',
                  list: 'custom-list',
                  item: 'custom-item',
                },
              },
            },
            react: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
                classNames: {
                  root: 'custom-root',
                  list: 'custom-list',
                  item: 'custom-item',
                },
              },
            },
            vue: {
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
                classNames: {
                  root: 'custom-root',
                  list: 'custom-list',
                  item: 'custom-item',
                },
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(
          document.querySelector(
            '.ais-AutocompletePromptSuggestions.custom-root'
          )
        ).toBeInTheDocument();
        expect(
          document.querySelector(
            '.ais-AutocompletePromptSuggestionsList.custom-list'
          )
        ).toBeInTheDocument();
        expect(
          document.querySelector(
            '.ais-AutocompletePromptSuggestionsItem.custom-item'
          )
        ).toBeInTheDocument();
      });

      test('exposes prompt suggestions in custom panel', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'query_suggestions',
              hits: [{ objectID: '1', query: 'laptop' }],
            }),
            // @ts-expect-error - ignore second response type
            createSingleSearchResponse({
              index: 'prompt_suggestions',
              hits: [{ objectID: '1', prompt: 'What is the best laptop?' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
              templates: {
                panel: ({ elements }, { html }) => html`
                  <div>
                    <div class="left">${elements.suggestions}</div>
                    <div class="right">${elements.promptSuggestions}</div>
                  </div>
                `,
              },
            },
            react: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
              panelComponent: ({ elements }) => (
                <div>
                  <div className="left">{elements.suggestions}</div>
                  <div className="right">{elements.promptSuggestions}</div>
                </div>
              ),
            },
            vue: {
              showQuerySuggestions: {
                indexName: 'query_suggestions',
              },
              showPromptSuggestions: {
                indexName: 'prompt_suggestions',
              },
              slots: {
                panel: ({ elements }) => {
                  const h = getVueH(elements);
                  return h('div', {}, [
                    h('div', { class: 'left' }, [elements.suggestions]),
                    h('div', { class: 'right' }, [elements.promptSuggestions]),
                  ]);
                },
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        // Verify that prompt suggestions are in the "right" section
        const rightSection = document.querySelector('.right');
        expect(rightSection).toBeInTheDocument();
        expect(
          rightSection!.querySelector('.ais-AutocompletePromptSuggestions')
        ).toBeInTheDocument();
        expect(
          rightSection!.querySelector('.ais-AutocompletePromptSuggestionsItem')
        ).toHaveTextContent('What is the best laptop?');

        // Verify that query suggestions are in the "left" section
        const leftSection = document.querySelector('.left');
        expect(leftSection).toBeInTheDocument();
        expect(
          leftSection!.querySelector('.ais-AutocompleteSuggestions')
        ).toBeInTheDocument();
      });
    });

    describe('aiMode', () => {
      test('closes the panel when clicking the AI mode button', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              aiMode: true,
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
            },
            react: {
              aiMode: true,
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              aiMode: true,
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });

        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompletePanel--open')
        ).toBeInTheDocument();

        const aiModeButton =
          document.querySelector<HTMLButtonElement>('.ais-AiModeButton');
        expect(aiModeButton).toBeInTheDocument();

        await act(async () => {
          userEvent.click(aiModeButton!);
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompletePanel--open')
        ).not.toBeInTheDocument();
      });

      test('leaves the button enabled while the chat is busy, and queues the query instead of refusing it', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );
        const { chat, sendMessages } = createChatWithOpenReply();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            initialUiState: { indexName: { query: 'laptop' } },
          },
          widgetParams: {
            javascript: {
              aiMode: true,
              renderChat: true,
              chat,
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
            },
            react: {
              aiMode: true,
              renderChat: true,
              chat,
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              aiMode: true,
              renderChat: true,
              chat,
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        // Put the chat mid-reply before interacting, so the AI mode click is
        // the one that has to queue.
        await act(async () => {
          chat.sendMessage({ text: 'warm up' });
          await wait(0);
          await wait(0);
        });

        expect(sendMessages).toHaveBeenCalledTimes(1);
        expect(chat.status).not.toBe('ready');

        const input = screen.getByRole('combobox', { name: /submit/i });
        const getAiModeButton = () =>
          document.querySelector<HTMLButtonElement>('.ais-AiModeButton')!;
        const getQueuedTexts = () =>
          Array.from(document.querySelectorAll('.ais-ChatMessage--queued')).map(
            (bubble) => bubble.textContent
          );

        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(getAiModeButton()).toBeEnabled();

        await act(async () => {
          userEvent.click(getAiModeButton());
          await wait(0);
          await wait(0);
        });

        // The query was queued rather than sent: the chat was mid-reply.
        await waitFor(() => expect(getQueuedTexts()).toHaveLength(1));
        expect(sendMessages).toHaveBeenCalledTimes(1);
        expect(getQueuedTexts()).toEqual([expect.stringContaining('laptop')]);
      });
    });

    describe('noResults', () => {
      test('renders noResults template when index returns empty hits', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                    noResults: () => 'No results found',
                  },
                },
              ],
            },
            react: {
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                  noResultsComponent: () => <>No results found</>,
                },
              ],
            },
            vue: {
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
                noResults: () => 'No results found',
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompleteIndexNoResults')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-AutocompleteIndexNoResults')
        ).toHaveTextContent('No results found');
        expect(
          document.querySelectorAll('.ais-AutocompleteIndexItem')
        ).toHaveLength(0);
      });

      test('does not render noResults when index has hits', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [{ objectID: '1', name: 'Item 1' }],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                    noResults: () => 'No results found',
                  },
                },
              ],
            },
            react: {
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                  noResultsComponent: () => <>No results found</>,
                },
              ],
            },
            vue: {
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
                noResults: () => 'No results found',
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        expect(
          document.querySelector('.ais-AutocompleteIndexNoResults')
        ).not.toBeInTheDocument();
        expect(
          document.querySelectorAll('.ais-AutocompleteIndexItem')
        ).toHaveLength(1);
      });

      test('hides panel when all indices are empty and no noResults template exists', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                  },
                },
              ],
            },
            react: {
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                },
              ],
            },
            vue: {
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        // Focus the input to open the panel
        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        const panel = document.querySelector('.ais-AutocompletePanel');
        expect(panel).toBeInTheDocument();
        expect(panel).toHaveAttribute('aria-hidden', 'true');
      });

      test('keeps panel visible when all indices are empty but noResults template exists', async () => {
        const searchClient = createMockedSearchClient(
          createMultiSearchResponse(
            createSingleSearchResponse({
              index: 'indexName',
              hits: [],
            })
          )
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              indices: [
                {
                  indexName: 'indexName',
                  templates: {
                    item: (props) => props.item.name,
                    noResults: () => 'No results found',
                  },
                },
              ],
            },
            react: {
              indices: [
                {
                  indexName: 'indexName',
                  itemComponent: (props) => props.item.name,
                  noResultsComponent: () => <>No results found</>,
                },
              ],
            },
            vue: {
              indices: [{ indexName: 'indexName' }],
              slots: {
                item: ({ item }) => item.name,
                noResults: () => 'No results found',
              },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        // Focus the input to open the panel
        const input = screen.getByRole('combobox', { name: /submit/i });
        await act(async () => {
          userEvent.click(input);
          await wait(0);
        });

        const panel = document.querySelector('.ais-AutocompletePanel');
        expect(panel).toBeInTheDocument();
        expect(panel).not.toHaveAttribute('aria-hidden', 'true');
      });
    });
  });
}
