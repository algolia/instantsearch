import {
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';

import type { SearchClient } from '../../src/types';

// POC helper: a search client where `emptyQuery`, or any request matching
// `isEmpty`, returns no hits. Other requests return 40 hits (2 pages of 20).
export function createNoResultsSearchClient(
  emptyQuery = 'zzz',
  isEmpty: (params: Record<string, any>) => boolean = () => false
) {
  return createSearchClient({
    search: jest.fn((requests) =>
      Promise.resolve(
        createMultiSearchResponse(
          ...requests.map(({ params = {} }: { params?: any }) =>
            params.query === emptyQuery || isEmpty(params)
              ? createSingleSearchResponse({
                  query: params.query ?? '',
                  hits: [],
                })
              : createSingleSearchResponse({
                  query: params.query ?? '',
                  // Past the last page: `nbHits` > 0 but an empty page.
                  hits: (params.page ?? 0) >= 2 ? [] : [{ objectID: '1' }],
                  nbHits: 40,
                  hitsPerPage: 20,
                  page: params.page ?? 0,
                  facets: { brand: { Apple: 20, Nope: 20 } },
                })
          )
        )
      )
    ) as SearchClient['search'],
  });
}
