import instantsearch from 'instantsearch.js';
import { connectHits } from 'instantsearch.js/es/connectors';

export const search = instantsearch({ indexName: 'instant_search' });
