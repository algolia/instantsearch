/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
import { runTestSuites } from '@instantsearch/tests';
import * as suites from '@instantsearch/tests/connectors';

import {
  connectBreadcrumb,
  connectCurrentRefinements,
  connectHierarchicalMenu,
  connectHitsPerPage,
  connectMenu,
  connectNumericMenu,
  connectPagination,
  connectRatingMenu,
  connectRefinementList,
  connectToggleRefinement,
  connectRelatedProducts,
  connectFrequentlyBoughtTogether,
  connectTrendingItems,
  connectRecommendedForYou,
  connectTrendingFacets,
  connectLookingSimilar,
  connectChat,
  connectFilterSuggestions,
  connectCompare,
  connectTask,
} from '../connectors';
import instantsearch from '../index.es';
import { noop } from '../lib/utils';
import { chat, refinementList } from '../widgets';

import type { InstantSearch, Widget } from '../index.es';
import type { TestOptionsMap, TestSetupsMap } from '@instantsearch/tests';

type TestSuites = typeof suites;
const testSuites: TestSuites = suites;

const testSetups: TestSetupsMap<TestSuites, 'javascript'> = {
  createHierarchicalMenuConnectorTests({ instantSearchOptions, widgetParams }) {
    const customHierarchicalMenu = connectHierarchicalMenu<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="HierarchicalMenu-link"
          href="${renderOptions.createURL('value')}"
        >
          LINK
        </a>
        <form data-testid="HierarchicalMenu-refine-form">
          <input type="text" data-testid="HierarchicalMenu-refine-input" />
        </form>
      `;

      renderOptions.widgetParams.container
        .querySelector('[data-testid="HierarchicalMenu-refine-form"]')!
        .addEventListener('submit', (event) => {
          renderOptions.refine(
            (
              (event.currentTarget as HTMLFormElement).elements.item(
                0
              ) as HTMLInputElement
            ).value
          );
        });
    });

    instantsearch(instantSearchOptions)
      .addWidgets([
        customHierarchicalMenu({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      })
      .start();
  },
  createBreadcrumbConnectorTests({ instantSearchOptions, widgetParams }) {
    const customBreadcrumb = connectBreadcrumb<{ container: HTMLElement }>(
      (renderOptions) => {
        renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="Breadcrumb-link"
          href="${renderOptions.createURL('Apple > iPhone')}"
        >
          LINK
        </a>
        <button data-testid="Breadcrumb-refine">
          refine
        </button>
      `;

        renderOptions.widgetParams.container
          .querySelector('[data-testid="Breadcrumb-refine"]')!
          .addEventListener('click', () => {
            renderOptions.refine('Apple');
          });
      }
    );

    instantsearch(instantSearchOptions)
      .addWidgets([
        customBreadcrumb({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createRefinementListConnectorTests({ instantSearchOptions, widgetParams }) {
    const customRefinementList = connectRefinementList<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="RefinementList-link"
          href="${renderOptions.createURL('value')}"
        >
          LINK
        </a>
        <form data-testid="RefinementList-refine-form">
          <input type="text" data-testid="RefinementList-refine-input" />
        </form>
      `;

      renderOptions.widgetParams.container
        .querySelector('[data-testid="RefinementList-refine-form"]')!
        .addEventListener('submit', (event) => {
          renderOptions.refine(
            (
              (event.currentTarget as HTMLFormElement).elements.item(
                0
              ) as HTMLInputElement
            ).value
          );
        });
    });

    instantsearch(instantSearchOptions)
      .addWidgets([
        customRefinementList({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createMenuConnectorTests({ instantSearchOptions, widgetParams }) {
    const customMenu = connectMenu<{ container: HTMLElement }>(
      (renderOptions) => {
        renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="Menu-link"
          href="${renderOptions.createURL('value')}"
        >
          LINK
        </a>
        <form data-testid="Menu-refine-form">
          <input type="text" data-testid="Menu-refine-input" />
        </form>
      `;

        renderOptions.widgetParams.container
          .querySelector('[data-testid="Menu-refine-form"]')!
          .addEventListener('submit', (event) => {
            renderOptions.refine(
              (
                (event.currentTarget as HTMLFormElement).elements.item(
                  0
                ) as HTMLInputElement
              ).value
            );
          });
      }
    );

    instantsearch(instantSearchOptions)
      .addWidgets([
        customMenu({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createPaginationConnectorTests({ instantSearchOptions, widgetParams }) {
    const customPagination = connectPagination<{ container: HTMLElement }>(
      (renderOptions) => {
        renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="Pagination-link"
          href="${renderOptions.createURL(10)}"
        >
          LINK
        </a>
        <button data-testid="Pagination-refine">
          refine
        </button>
      `;

        renderOptions.widgetParams.container
          .querySelector('[data-testid="Pagination-refine"]')!
          .addEventListener('click', () => {
            renderOptions.refine(10);
          });
      }
    );

    instantsearch(instantSearchOptions)
      .addWidgets([
        customPagination({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createCurrentRefinementsConnectorTests({
    instantSearchOptions,
    widgetParams,
  }) {
    const customCurrentRefinements = connectCurrentRefinements<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="CurrentRefinements-link"
          href="${renderOptions.createURL({
            attribute: 'brand',
            type: 'disjunctive',
            value: 'Apple',
            label: 'Apple',
          })}"
        >
          LINK
        </a>
        <button data-testid="CurrentRefinements-refine">
          refine
        </button>
      `;

      renderOptions.widgetParams.container
        .querySelector('[data-testid="CurrentRefinements-refine"]')!
        .addEventListener('click', () => {
          renderOptions.refine({
            attribute: 'brand',
            type: 'disjunctive',
            value: 'Apple',
            label: 'Apple',
          });
        });
    });

    instantsearch(instantSearchOptions)
      .addWidgets([
        customCurrentRefinements({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
        refinementList({
          attribute: 'brand',
          container: document.body.appendChild(document.createElement('div')),
        }),
      ])
      .start();
  },
  createHitsPerPageConnectorTests({ instantSearchOptions, widgetParams }) {
    const customHitsPerPage = connectHitsPerPage<{ container: HTMLElement }>(
      (renderOptions) => {
        renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="HitsPerPage-link"
          href="${renderOptions.createURL(12)}"
        >
          LINK
        </a>
        <button data-testid="HitsPerPage-refine">
          refine
        </button>
      `;

        renderOptions.widgetParams.container
          .querySelector('[data-testid="HitsPerPage-refine"]')!
          .addEventListener('click', () => {
            renderOptions.refine(12);
          });
      }
    );

    instantsearch(instantSearchOptions)
      .addWidgets([
        customHitsPerPage({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createNumericMenuConnectorTests({ instantSearchOptions, widgetParams }) {
    const customNumericMenu = connectNumericMenu<{ container: HTMLElement }>(
      (renderOptions) => {
        renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="NumericMenu-link"
          href="${renderOptions.createURL(encodeURI('{ "start": 500 }'))}"
        >
          LINK
        </a>
        <button data-testid="NumericMenu-refine">
          refine
        </button>
      `;

        renderOptions.widgetParams.container
          .querySelector('[data-testid="NumericMenu-refine"]')!
          .addEventListener('click', () => {
            renderOptions.refine('500');
          });
      }
    );

    instantsearch(instantSearchOptions)
      .addWidgets([
        customNumericMenu({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createRatingMenuConnectorTests({ instantSearchOptions, widgetParams }) {
    const customRatingMenu = connectRatingMenu<{ container: HTMLElement }>(
      (renderOptions) => {
        renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="RatingMenu-link"
          href="${renderOptions.createURL('5')}"
        >
          LINK
        </a>
        <button data-testid="RatingMenu-refine">
          refine
        </button>
      `;

        renderOptions.widgetParams.container
          .querySelector('[data-testid="RatingMenu-refine"]')!
          .addEventListener('click', () => {
            renderOptions.refine('5');
          });
      }
    );

    instantsearch(instantSearchOptions)
      .addWidgets([
        customRatingMenu({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .start();
  },
  createToggleRefinementConnectorTests({ instantSearchOptions, widgetParams }) {
    const customToggleRefinement = connectToggleRefinement<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <a
          data-testid="ToggleRefinement-link"
          href="${renderOptions.createURL()}"
        >
          LINK
        </a>
        <button data-testid="ToggleRefinement-refine">
          refine
        </button>
      `;

      renderOptions.widgetParams.container
        .querySelector('[data-testid="ToggleRefinement-refine"]')!
        .addEventListener('click', () => {
          renderOptions.refine(renderOptions.value);
        });
    });

    instantsearch(instantSearchOptions)
      .addWidgets([
        customToggleRefinement({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
      ])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      })
      .start();
  },
  createRelatedProductsConnectorTests({ instantSearchOptions, widgetParams }) {
    const customRelatedProducts = connectRelatedProducts<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <ul>${renderOptions.items
          .map((item) => `<li>${item.objectID}</li>`)
          .join('')}</ul>`;
    });

    const widget = customRelatedProducts({
      container: document.body.appendChild(document.createElement('div')),
      ...widgetParams,
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([widget])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    addWidgetToggleUi(search, widget);

    search.start();
  },
  createFrequentlyBoughtTogetherConnectorTests({
    instantSearchOptions,
    widgetParams,
  }) {
    const customFrequentlyBoughtTogether = connectFrequentlyBoughtTogether<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <ul>${renderOptions.items
          .map((item) => `<li>${item.objectID}</li>`)
          .join('')}</ul>
      `;
    });

    const widget = customFrequentlyBoughtTogether({
      container: document.body.appendChild(document.createElement('div')),
      ...widgetParams,
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([widget])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    addWidgetToggleUi(search, widget);

    search.start();
  },
  createTrendingItemsConnectorTests({ instantSearchOptions, widgetParams }) {
    const customTrendingItems = connectTrendingItems<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <ul>${renderOptions.items
          .map((item) => `<li>${item.objectID}</li>`)
          .join('')}</ul>
      `;
    });

    const widget = customTrendingItems({
      container: document.body.appendChild(document.createElement('div')),
      ...widgetParams,
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([widget])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    addWidgetToggleUi(search, widget);

    search.start();
  },
  createRecommendedForYouConnectorTests({
    instantSearchOptions,
    widgetParams,
  }) {
    const customRecommendedForYou = connectRecommendedForYou<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <ul>${renderOptions.items
          .map((item) => `<li>${item.objectID}</li>`)
          .join('')}</ul>
      `;
    });

    const widget = customRecommendedForYou({
      container: document.body.appendChild(document.createElement('div')),
      ...widgetParams,
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([widget])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    addWidgetToggleUi(search, widget);

    search.start();
  },
  createTrendingFacetsConnectorTests({ instantSearchOptions, widgetParams }) {
    const customTrendingFacets = connectTrendingFacets<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <ul>${renderOptions.items
          .map((item) => `<li>${item.facetValue}</li>`)
          .join('')}</ul>
      `;
    });

    const widget = customTrendingFacets({
      container: document.body.appendChild(document.createElement('div')),
      ...widgetParams,
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([widget])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    addWidgetToggleUi(search, widget);

    search.start();
  },
  createLookingSimilarConnectorTests({ instantSearchOptions, widgetParams }) {
    const customLookingSimilar = connectLookingSimilar<{
      container: HTMLElement;
    }>((renderOptions) => {
      renderOptions.widgetParams.container.innerHTML = `
        <ul>${renderOptions.items
          .map((item) => `<li>${item.objectID}</li>`)
          .join('')}</ul>
      `;
    });

    const widget = customLookingSimilar({
      container: document.body.appendChild(document.createElement('div')),
      ...widgetParams,
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([widget])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    addWidgetToggleUi(search, widget);

    search.start();
  },
  createChatConnectorTests({ instantSearchOptions, widgetParams }) {
    const customChat = connectChat<{
      container: HTMLElement;
    }>((renderOptions) => {
      const {
        input,
        setInput,
        open,
        setOpen,
        sendChatMessageFeedback,
        feedbackState,
      } = renderOptions;
      renderOptions.widgetParams.container.innerHTML = `
        <div data-testid="Chat-root" style="display: ${
          open ? 'block' : 'none'
        }">
          <input data-testid="Chat-input" type="text" value="${input}" />
          <button data-testid="Chat-updateInput">update input</button>
        </div>
        <button data-testid="Chat-toggleButton">
          toggle chat
        </button>
        <span data-testid="Chat-hasFeedback">${
          sendChatMessageFeedback ? 'true' : 'false'
        }</span>
        <span data-testid="Chat-feedbackState">${JSON.stringify(
          feedbackState
        )}</span>
      `;

      renderOptions.widgetParams.container
        .querySelector('[data-testid="Chat-toggleButton"]')!
        .addEventListener('click', () => {
          setOpen(!open);
        });

      renderOptions.widgetParams.container
        .querySelector('[data-testid="Chat-updateInput"]')!
        .addEventListener('click', () => {
          setInput('hello world');
        });
    });

    instantsearch(instantSearchOptions)
      .addWidgets([
        customChat({
          container: document.body.appendChild(document.createElement('div')),
          disableTriggerValidation: true,
          ...widgetParams,
        }),
      ])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      })
      .start();
  },
  createFilterSuggestionsConnectorTests({
    instantSearchOptions,
    widgetParams,
  }) {
    const customFilterSuggestions = connectFilterSuggestions<{
      container: HTMLElement;
    }>((renderOptions) => {
      const { suggestions, refine, isLoading } = renderOptions;
      renderOptions.widgetParams.container.innerHTML = `
        <div data-testid="FilterSuggestions-root">
          ${
            isLoading
              ? '<div data-testid="FilterSuggestions-loading">Loading...</div>'
              : ''
          }
          <ul data-testid="FilterSuggestions-list">
            ${suggestions
              .map(
                (suggestion) =>
                  `<li data-testid="FilterSuggestions-item">
                    <button data-testid="FilterSuggestions-refine" data-attribute="${suggestion.attribute}" data-value="${suggestion.value}">
                      ${suggestion.label} (${suggestion.count})
                    </button>
                  </li>`
              )
              .join('')}
          </ul>
        </div>
      `;

      renderOptions.widgetParams.container
        .querySelectorAll('[data-testid="FilterSuggestions-refine"]')
        .forEach((button) => {
          button.addEventListener('click', () => {
            const attribute = (button as HTMLElement).dataset.attribute!;
            const value = (button as HTMLElement).dataset.value!;
            refine(attribute, value);
          });
        });
    });

    const search = instantsearch(instantSearchOptions)
      .addWidgets([
        customFilterSuggestions({
          container: document.body.appendChild(document.createElement('div')),
          ...widgetParams,
        }),
        connectRefinementList(noop)({ attribute: 'brand' }),
      ])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      });

    search.start();
  },
  createCompareConnectorTests({ instantSearchOptions, widgetParams }) {
    const {
      products = [],
      renderChat = true,
      ...connectorParams
    } = widgetParams;

    const result = document.body.appendChild(document.createElement('output'));
    result.setAttribute('data-testid', 'Compare-result');

    function createTestElement(
      tagName: string,
      testId: string,
      { text = '', onClick }: { text?: string; onClick?: () => void } = {}
    ) {
      const element = document.createElement(tagName);
      element.setAttribute('data-testid', testId);
      element.textContent = text;
      if (onClick) {
        element.addEventListener('click', onClick);
      }
      return element;
    }

    const customCompare = connectCompare<{
      container: HTMLElement;
    }>((renderOptions) => {
      const {
        items,
        isSelected,
        addItem,
        removeItem,
        toggleItem,
        clearItems,
        canAddItems,
        canCompare,
        minItems,
        maxItems,
        compare,
        widgetParams: { container },
      } = renderOptions;

      const list = document.createElement('ul');
      items.forEach((item) => {
        const listItem = createTestElement('li', 'Compare-item', {
          text: item.objectID,
        });
        listItem.setAttribute('data-object-id', item.objectID);
        list.appendChild(listItem);
      });

      container.textContent = '';
      container.append(
        list,
        createTestElement('span', 'Compare-minItems', { text: `${minItems}` }),
        createTestElement('span', 'Compare-maxItems', { text: `${maxItems}` }),
        createTestElement('span', 'Compare-canAddItems', {
          text: `${canAddItems}`,
        }),
        createTestElement('span', 'Compare-canCompare', {
          text: `${canCompare}`,
        }),
        ...products.flatMap((product) => {
          const toggle = createTestElement(
            'button',
            `Compare-toggle-${product.objectID}`,
            { onClick: () => toggleItem(product) }
          );
          toggle.setAttribute(
            'aria-pressed',
            String(isSelected(product.objectID))
          );

          return [
            createTestElement('button', `Compare-add-${product.objectID}`, {
              onClick: () => addItem(product),
            }),
            createTestElement('button', `Compare-remove-${product.objectID}`, {
              onClick: () => removeItem(product.objectID),
            }),
            toggle,
          ];
        }),
        createTestElement('button', 'Compare-clear', { onClick: clearItems }),
        createTestElement('button', 'Compare-compare', {
          onClick: () => {
            result.textContent = String(compare());
          },
        })
      );
    });

    instantsearch(instantSearchOptions)
      .addWidgets([
        customCompare({
          container: document.body.appendChild(document.createElement('div')),
          ...connectorParams,
        }),
        ...(renderChat
          ? [
              chat({
                container: document.body.appendChild(
                  document.createElement('div')
                ),
                // A dedicated id: the `agentId` the chat suites use keys
                // persisted messages in `sessionStorage` that leak across tests
                // in this file.
                agentId: 'compareChatAgentId',
              }),
            ]
          : []),
      ])
      .on('error', () => {
        /*
         * prevent rethrowing InstantSearch errors, so tests can be asserted.
         * IRL this isn't needed, as the error doesn't stop execution.
         */
      })
      .start();
  },
  createTaskConnectorTests({ instantSearchOptions, widgetParams }) {
    const { submitInput = {}, ...connectorParams } = widgetParams;
    const container = document.body.appendChild(document.createElement('div'));

    const customTask = connectTask((renderOptions) => {
      const { output, isLoading, error, submit, abort } = renderOptions;
      container.innerHTML = `
        <output data-testid="Task-output">${
          output === undefined ? '' : JSON.stringify(output)
        }</output>
        <span data-testid="Task-isLoading">${isLoading}</span>
        <span data-testid="Task-error">${
          error
            ? JSON.stringify({
                name: error.name,
                message: error.message,
                status: 'status' in error ? error.status : undefined,
                body: 'body' in error ? error.body : undefined,
              })
            : ''
        }</span>
        <button data-testid="Task-submit">submit</button>
        <button data-testid="Task-abort">abort</button>
      `;

      container
        .querySelector('[data-testid="Task-submit"]')!
        .addEventListener('click', () => {
          submit(submitInput);
        });
      container
        .querySelector('[data-testid="Task-abort"]')!
        .addEventListener('click', () => {
          abort();
        });
    });

    instantsearch(instantSearchOptions)
      .addWidgets([customTask(connectorParams)])
      .start();
  },
};

function addWidgetToggleUi(search: InstantSearch, widget: Widget) {
  const button = document.createElement('button');
  button.addEventListener('click', () => {
    const hasWidget = search.mainIndex.getWidgets().includes(widget);
    if (hasWidget) {
      search.removeWidgets([widget]);
    } else {
      search.addWidgets([widget]);
    }
  });

  document.body.appendChild(button);
}

const testOptions: TestOptionsMap<TestSuites> = {
  createHierarchicalMenuConnectorTests: undefined,
  createBreadcrumbConnectorTests: undefined,
  createRefinementListConnectorTests: undefined,
  createMenuConnectorTests: undefined,
  createPaginationConnectorTests: undefined,
  createCurrentRefinementsConnectorTests: undefined,
  createHitsPerPageConnectorTests: undefined,
  createNumericMenuConnectorTests: undefined,
  createRatingMenuConnectorTests: undefined,
  createToggleRefinementConnectorTests: undefined,
  createRelatedProductsConnectorTests: undefined,
  createFrequentlyBoughtTogetherConnectorTests: undefined,
  createTrendingItemsConnectorTests: undefined,
  createTrendingFacetsConnectorTests: undefined,
  createLookingSimilarConnectorTests: undefined,
  createRecommendedForYouConnectorTests: undefined,
  createChatConnectorTests: undefined,
  createFilterSuggestionsConnectorTests: undefined,
  createCompareConnectorTests: undefined,
  createTaskConnectorTests: undefined,
};

describe('Common connector tests (InstantSearch.js)', () => {
  runTestSuites({
    flavor: 'javascript',
    testSuites,
    testSetups,
    testOptions,
  });
});
