import type { Hits } from 'instantsearch.js';

type Row = {
  Hits: string;
};

const items: Hits = [];
const row: Row = { Hits: 'value' };

export { items, row };
