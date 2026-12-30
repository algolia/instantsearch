import type { Hit } from 'instantsearch.js';

type Row = {
  Hits: string;
};

const items: Hit[] = [];
const row: Row = { Hits: 'value' };

export { items, row };
