import { liteClient as algoliasearch } from 'algoliasearch/lite';
import instantsearch from 'instantsearch.js';
import { connectChatTrigger } from 'instantsearch.js/es/connectors';
import { chat, configure, hits, searchBox } from 'instantsearch.js/es/widgets';

import 'instantsearch.css/themes/satellite.css';

const indexName = 'instant_search';
const search = instantsearch({
  searchClient: algoliasearch('latency', '6be0576ff61c053d5f9a3225e2a90f76'),
  indexName,
  initialUiState: { [indexName]: { query: 'headphones' } },
});

const summarizeResults = document.querySelector('#summarize-results');
let openChat;

const shortcuts = connectChatTrigger((state, isFirstRender) => {
  const results = search.mainIndex.getResults();
  summarizeResults.disabled = !results?.hits.length;

  if (!isFirstRender) {
    return;
  }

  openChat = state.openChat;
  document.querySelector('#summarize-article').addEventListener('click', () => {
    openChat({
      shortcut: { id: 'summarize_this_article' },
      turnContext: {
        article: document.querySelector('#article-text').textContent.trim(),
      },
    });
  });

  summarizeResults.addEventListener('click', () => {
    const { query, hits } = search.mainIndex.getResults();
    openChat({
      shortcut: { id: 'explain_these_results' },
      turnContext: { query, hits: JSON.stringify(hits) },
    });
  });
});

search.addWidgets([
  chat({
    container: '#chat',
    templates: {
      item(item, { html }) {
        const title = item.name || item.title || item.asin || item.objectID;
        return html`
          <article class="ais-Carousel-hit shortcut-product">
            ${item.image &&
            html`<div class="ais-Carousel-hit-image">
              <img src=${item.image} alt="" />
            </div>`}
            <strong class="ais-Carousel-hit-title">${title}</strong>
            ${item.brand && html`<small>${item.brand}</small>`}
          </article>
        `;
      },
    },
    agentId: 'eedef238-5468-470d-bc37-f99fa741bd25',
  }),
  shortcuts(),
  searchBox({ container: '#searchbox' }),
  configure({
    hitsPerPage: 3,
    attributesToRetrieve: ['name', 'description', 'price'],
    attributesToHighlight: [],
  }),
  hits({
    container: '#hits',
    templates: {
      item({ objectID, name, description, price }, { html }) {
        const product = { objectID, name, description, price };
        return html`
          <article>
            <h3>${name}</h3>
            <p>${description}</p>
            <div class="shortcut-actions">
              <button
                type="button"
                class="ais-Button ais-Button--md ais-Button--primary"
                onClick=${() =>
                  openChat({
                    shortcut: { id: 'explain_this_product' },
                    turnContext: { product: JSON.stringify(product) },
                  })}
              >
                Explain this product
              </button>
              <button
                type="button"
                class="ais-Button ais-Button--md ais-Button--outline"
                onClick=${() =>
                  openChat({
                    shortcut: { id: 'show_more_like_this' },
                    turnContext: { product: JSON.stringify(product) },
                  })}
              >
                Show more like this
              </button>
            </div>
          </article>
        `;
      },
    },
  }),
]);

search.start();
