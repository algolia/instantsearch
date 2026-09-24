import {
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';

import type { SearchClient } from '../../src/types';

// POC helper: a search client where `emptyQuery` returns no hits.
export function createNoResultsSearchClient(emptyQuery = 'zzz') {
  return createSearchClient({
    search: jest.fn((requests) =>
      Promise.resolve(
        createMultiSearchResponse(
          ...requests.map(({ params }) =>
            params?.query === emptyQuery
              ? createSingleSearchResponse({ query: emptyQuery, hits: [] })
              : createSingleSearchResponse({
                  query: params?.query ?? '',
                  hits: [{ objectID: '1' }],
                })
          )
        )
      )
    ) as SearchClient['search'],
  });
}
