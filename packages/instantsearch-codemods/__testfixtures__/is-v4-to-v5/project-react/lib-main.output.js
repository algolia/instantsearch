import { instantsearch, connectHits } from 'instantsearch.js';

export const search = instantsearch({ indexName: 'products' });
export const connector = connectHits;
