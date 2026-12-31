import { history } from 'instantsearch.js/es/lib/routers';
import { connectHits } from 'instantsearch.js/es/connectors';
import { createInsightsMiddleware } from 'instantsearch.js';

export const routing = { router: history({ cleanUrlOnDispose: false }) };
