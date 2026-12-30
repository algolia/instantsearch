import { Hit as Results } from 'instantsearch.js';

type Local<Results> = { value: Results };

const items: Results[] = [];

export { items };
export type { Local };
