import { liteClient as algoliasearch } from 'algoliasearch/lite';
import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  Chat,
  Configure,
  Hits,
  InstantSearch,
  SearchBox,
  useChatTrigger,
  useInstantSearch,
} from 'react-instantsearch';

import 'instantsearch.css/themes/satellite.css';
import './App.css';

import type { Hit } from 'instantsearch.js';

const searchClient = algoliasearch(
  'latency',
  '6be0576ff61c053d5f9a3225e2a90f76'
);
const indexName = 'instant_search';
const articleText = `Noise cancellation reduces the steady hum of a train, while
  transparency mode lets you hear announcements. Over-ear headphones
  spread pressure over a larger area, but earbuds take up less room in
  a bag. For long journeys, check battery life with noise cancellation
  turned on.`;

function PromptShortcuts() {
  const { openChat } = useChatTrigger();
  const { results } = useInstantSearch();

  return (
    <main className="container prompt-shortcuts">
      <p>
        To get answers, enable the four Chat actions in Agent Studio and set
        your app ID, search-only API key, index, agent ID and trigger IDs in{' '}
        <code>src/prompt-shortcuts.tsx</code>.
      </p>
      <article>
        <h2>Choosing headphones for your commute</h2>
        <p>{articleText}</p>
        <button
          type="button"
          className="ais-Button ais-Button--md ais-Button--outline"
          onClick={() =>
            openChat({
              shortcut: { id: 'summarize_this_article' },
              turnContext: { article: articleText },
            })
          }
        >
          Summarize this article
        </button>
      </article>
      <h2>Search products</h2>
      <SearchBox className="searchbox" />
      <button
        type="button"
        className="ais-Button ais-Button--md ais-Button--outline"
        disabled={!results.hits.length}
        onClick={() =>
          openChat({
            shortcut: { id: 'explain_these_results' },
            turnContext: {
              query: results.query,
              hits: JSON.stringify(results.hits),
            },
          })
        }
      >
        Summarize these results
      </button>
      <Hits hitComponent={Product} />
    </main>
  );
}

type ProductHit = Hit<{ name: string; description: string; price: number }>;

function Product({ hit }: { hit: ProductHit }) {
  const { openChat } = useChatTrigger();
  const { objectID, name, description, price } = hit;
  const product = { objectID, name, description, price };

  return (
    <article>
      <h3>{name}</h3>
      <p>{description}</p>
      <div className="shortcut-actions">
        <button
          type="button"
          className="ais-Button ais-Button--md ais-Button--primary"
          onClick={() =>
            openChat({
              shortcut: { id: 'explain_this_product' },
              turnContext: { product: JSON.stringify(product) },
            })
          }
        >
          Explain this product
        </button>
        <button
          type="button"
          className="ais-Button ais-Button--md ais-Button--outline"
          onClick={() =>
            openChat({
              shortcut: { id: 'show_more_like_this' },
              turnContext: { product: JSON.stringify(product) },
            })
          }
        >
          Show more like this
        </button>
      </div>
    </article>
  );
}

type ChatProductHit = Hit<{
  name?: string;
  title?: string;
  asin?: string;
  image?: string;
  brand?: string;
}>;

function ChatProduct({ item }: { item: ChatProductHit }) {
  const title = item.name || item.title || item.asin || item.objectID;
  return (
    <article className="ais-Carousel-hit shortcut-product">
      {item.image && (
        <div className="ais-Carousel-hit-image">
          <img src={item.image} alt="" />
        </div>
      )}
      <strong className="ais-Carousel-hit-title">{title}</strong>
      {item.brand && <small>{item.brand}</small>}
    </article>
  );
}

createRoot(document.getElementById('root')!).render(
  <InstantSearch
    searchClient={searchClient}
    indexName={indexName}
    initialUiState={{ [indexName]: { query: 'headphones' } }}
  >
    <header className="header">
      <h1 className="header-title">
        <a href="./">Getting started</a>
      </h1>
      <p className="header-subtitle">Chat prompt shortcuts</p>
    </header>
    <Configure
      hitsPerPage={3}
      attributesToRetrieve={['name', 'description', 'price']}
      attributesToHighlight={[]}
    />
    <PromptShortcuts />
    <Chat
      agentId="eedef238-5468-470d-bc37-f99fa741bd25"
      itemComponent={ChatProduct}
    />
  </InstantSearch>
);
