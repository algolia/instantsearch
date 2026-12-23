import instantsearch from 'instantsearch.js/es/lib/main';
import { connectHits } from 'instantsearch.js/es/connectors';

export const search = instantsearch({ indexName: 'products' });
export const connector = connectHits;
