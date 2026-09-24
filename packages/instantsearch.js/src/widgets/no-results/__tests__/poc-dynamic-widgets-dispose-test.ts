/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

// Found while building POC D: does `dynamicWidgets` lose its children's
// cleanup when it is removed (nested `removeWidgets` inside `dispose`)?

import {
  createMultiSearchResponse,
  createSearchClient,
  createSingleSearchResponse,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils/wait';

import instantsearch from '../../../index.es';
import dynamicWidgets from '../../dynamic-widgets/dynamic-widgets';
import refinementList from '../../refinement-list/refinement-list';

// Pre-existing bug: `index.removeWidgets` snapshots `helper.state` before calling
// each `dispose`, so the nested removal's cleanup is overwritten.
test('BUG: removing dynamicWidgets leaves its children facets in the state', async () => {
  const searchClient = createSearchClient({
    search: jest.fn((requests) =>
      Promise.resolve(
        createMultiSearchResponse(
          ...requests.map(() =>
            createSingleSearchResponse({
              renderingContent: {
                facetOrdering: { facets: { order: ['brand'] } },
              },
            })
          )
        )
      )
    ),
  });
  const search = instantsearch({ indexName: 'indexName', searchClient });
  const container = document.createElement('div');
  const dynamic = dynamicWidgets({
    container,
    widgets: [(c) => refinementList({ container: c, attribute: 'brand' })],
  });
  search.addWidgets([dynamic]);
  search.start();
  await wait(0);
  await wait(10);

  expect(search.mainIndex.getHelper()!.state.disjunctiveFacets).toContain(
    'brand'
  );

  search.removeWidgets([dynamic]);
  await wait(0);

  expect(search.mainIndex.getWidgets()).toHaveLength(0);
  // Should be `not.toContain`: asserts the current, buggy behavior.
  expect(search.mainIndex.getHelper()!.state.disjunctiveFacets).toContain(
    'brand'
  );
});
