import * as IS from 'instantsearch.js';
import { connectHits } from 'instantsearch.js/es/connectors';

export const searchBox = IS.searchBox;
export const connector = connectHits;
