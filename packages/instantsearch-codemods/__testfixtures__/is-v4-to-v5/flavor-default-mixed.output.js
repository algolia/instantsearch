import { connectHits } from 'react-instantsearch';

import { instantsearch } from 'instantsearch.js';

export const search = instantsearch({ indexName: 'products' });
export const connector = connectHits;
