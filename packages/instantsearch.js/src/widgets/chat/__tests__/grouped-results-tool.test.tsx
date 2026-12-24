/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx h */
import { fireEvent, screen, within } from '@testing-library/dom';
import { collectChatRecords } from 'instantsearch-core/internal';
import { h, render } from 'preact';

import { createGroupedResultsTool } from '../grouped-results-tool';

import type {
  ChatComponentContext,
  ClientSideToolComponentProps,
} from 'instantsearch-core';
import type { ComponentType } from 'preact';

const createToolProps = (
  intro: string,
  objectIDs = ['1']
): ClientSideToolComponentProps => {
  const message = {
    type: 'tool-algolia_grouped_results',
    toolCallId: 'display',
    state: 'input-streaming',
    input: {
      intro,
      groups: [
        {
          title: 'Products',
          results: objectIDs.map((objectID) => ({ objectID })),
        },
      ],
    },
  } as ClientSideToolComponentProps['context']['message'];

  const messages = [
    {
      id: 'assistant-message-id',
      role: 'assistant',
      parts: [
        {
          type: 'tool-algolia_search_index',
          toolCallId: 'search',
          state: 'output-available',
          input: { query: 'products' },
          output: {
            hits: objectIDs.map((objectID) => ({
              objectID,
              name: `Product ${objectID}`,
            })),
          },
        },
        message,
      ],
    },
  ] as ChatComponentContext['messages'];

  return {
    context: {
      messages,
      status: 'ready',
      turnPhase: 'idle',
      hasActiveReasoning: false,
      isBusy: false,
      showLoader: false,
      lastMessage: messages[messages.length - 1],
      isClearing: false,
      open: true,
      maximized: false,
      tools: {},
      regenerate: jest.fn(),
      stop: jest.fn(),
      onReload: jest.fn(),
      onClose: jest.fn(),
      message,
      parentMessage: messages[messages.length - 1],
      records: collectChatRecords(messages),
      indexUiState: {},
      setIndexUiState: jest.fn(),
      addToolResult: jest.fn(),
      applyFilters: jest.fn(),
      sendEvent: jest.fn(),
    },
  };
};

describe('createGroupedResultsTool', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  test('keeps item state while tool input streams', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const tool = createGroupedResultsTool({
      item: (_item, { html }) =>
        html`<input
          aria-label="Display result item"
          value="Original item value"
        />`,
    });
    const LayoutComponent = tool.templates
      .layout as unknown as ComponentType<ClientSideToolComponentProps>;

    render(
      <LayoutComponent {...createToolProps('Original intro')} />,
      container
    );

    const inputBefore = screen.getByLabelText<HTMLInputElement>(
      'Display result item'
    );

    fireEvent.input(inputBefore, {
      target: { value: 'Edited during stream' },
    });
    inputBefore.focus();

    render(
      <LayoutComponent {...createToolProps('Updated intro')} />,
      container
    );

    const inputAfter = screen.getByLabelText<HTMLInputElement>(
      'Display result item'
    );

    expect(screen.getByText('Updated intro')).toBeInTheDocument();
    expect(inputAfter).toBe(inputBefore);
    expect(inputAfter).toHaveValue('Edited during stream');
    expect(document.activeElement).toBe(inputAfter);
  });

  test('keeps carousel controls focused while tool input streams', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const tool = createGroupedResultsTool({
      item: (item, { html }) => html`<span>${item.objectID}</span>`,
    });
    const LayoutComponent = tool.templates
      .layout as unknown as ComponentType<ClientSideToolComponentProps>;

    render(
      <LayoutComponent {...createToolProps('Original intro')} />,
      container
    );

    const list = container.querySelector('.ais-Carousel-list')!;
    Object.defineProperties(list, {
      clientWidth: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 200 },
    });
    const nextButtonBefore = within(container).getAllByRole('button')[1];
    nextButtonBefore.focus();

    render(
      <LayoutComponent {...createToolProps('Updated intro', ['1', '2'])} />,
      container
    );

    const nextButtonAfter = within(container).getAllByRole('button')[1];

    expect(screen.getByText('2 results')).toBeInTheDocument();
    expect(nextButtonAfter).toBe(nextButtonBefore);
    expect(document.activeElement).toBe(nextButtonAfter);
  });

  test('names the carousel scroll controls', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const tool = createGroupedResultsTool({
      item: (item, { html }) => html`<span>${item.objectID}</span>`,
    });
    const LayoutComponent = tool.templates
      .layout as unknown as ComponentType<ClientSideToolComponentProps>;

    render(<LayoutComponent {...createToolProps('Curating')} />, container);

    // Icon-only controls carry no text, so the name has to come from the label.
    expect(
      within(container).getByRole('button', { name: 'Previous' })
    ).toHaveClass('ais-ChatToolGroupedResultsCarouselHeaderScrollButton');
    expect(within(container).getByRole('button', { name: 'Next' })).toHaveClass(
      'ais-ChatToolGroupedResultsCarouselHeaderScrollButton'
    );
  });
});
