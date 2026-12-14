import { liteClient as algoliasearch } from 'algoliasearch/lite';
import { configure, hits, instantsearch, searchBox } from 'instantsearch.js';

import {  } from '../src';

const search = instantsearch({
  indexName: 'instant_search',
  searchClient: algoliasearch('latency', '6be0576ff61c053d5f9a3225e2a90f76'),
});

search.addWidgets([
  ({ container: '#example' }),

  searchBox({ container: '#search-box' }),
  configure({
    attributesToSnippet: ['description:10'],
    snippetEllipsisText: '[…]',
  }),
  hits({
    container: '#hits',
    templates: {
      item: (hit, { html, components }) => html`
      <p>
        ${components.Highlight({ hit, attribute: 'name' })}
      </p>
      <small>
        ${components.Snippet({ hit, attribute: 'description' })}
      </small>
    `,
    },
  }),
]);

search.start();
