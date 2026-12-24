/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx createElement */
import { act, render, screen, waitFor } from '@testing-library/preact';
import { getTextContent } from 'instantsearch-core/internal';
import * as chatUtils from 'instantsearch-core/internal';
import { Fragment, createElement } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';

import { createChatMessageErrorComponent } from '../ChatMessageError';
import { createChatMessagesComponent } from '../ChatMessages';

import type {
  ChatMessageReasoningComponentProps,
  ChatMessageTextComponentProps,
} from '../ChatMessage';
import type { ChatMessageErrorProps } from '../ChatMessageError';
import type { ChatComponentPropsWithContext } from 'instantsearch-core';
import type { ChatMessageBase } from 'instantsearch-core/internal';

jest.mock('instantsearch-core/internal', () => {
  const actual = jest.requireActual('instantsearch-core/internal');
  return {
    ...actual,
    isReasoningPartActive: jest.fn(actual.isReasoningPartActive),
  };
});

const ChatMessages = createChatMessagesComponent({
  createElement,
  Fragment,
  useMemo: (factory) => factory(),
  useState,
  useEffect,
});
const MemoizedChatMessages = createChatMessagesComponent({
  createElement,
  Fragment,
  useMemo,
  useState,
  useEffect,
});
const ChatMessageError = createChatMessageErrorComponent({ createElement });

describe('ChatMessages', () => {
  test('renders with default props', () => {
    const { container } = render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <div
          aria-live="off"
          class="ais-ChatMessages"
          role="log"
        >
          <div
            aria-atomic="true"
            aria-live="polite"
            class="ais-ChatMessages-status"
            role="status"
          >
            
          </div>
          <div
            aria-atomic="true"
            aria-live="polite"
            class="ais-ChatMessages-status"
            role="status"
          />
          <div
            aria-label="Conversation"
            class="ais-ChatMessages-scroll ais-Scrollbar"
            role="region"
            tabindex="0"
          >
            <div
              class="ais-ChatMessages-content"
            />
          </div>
          <button
            aria-label="Scroll to bottom"
            class="ais-Button ais-Button--outline ais-Button--sm ais-Button--icon-only ais-ChatMessages-scrollToBottom"
            tabindex="0"
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="m6 9 6 6 6-6"
              />
            </svg>
          </button>
        </div>
      </div>
    `);
  });

  test('renders with messages', () => {
    const Messages = jest.fn(() => <span>Messages</span>);

    const { container } = render(
      <ChatMessages
        messages={[
          {
            role: 'user',
            content: 'Hello',
            id: '1',
            parts: [{ type: 'text', text: 'Test text' }],
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        messageComponent={Messages}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(Messages).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          role: 'user',
          content: 'Hello',
          id: '1',
          parts: [{ type: 'text', text: 'Test text' }],
        }),
      }),
      {}
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <div
          aria-live="off"
          class="ais-ChatMessages"
          role="log"
        >
          <div
            aria-atomic="true"
            aria-live="polite"
            class="ais-ChatMessages-status"
            role="status"
          >
            
          </div>
          <div
            aria-atomic="true"
            aria-live="polite"
            class="ais-ChatMessages-status"
            role="status"
          />
          <div
            aria-label="Conversation"
            class="ais-ChatMessages-scroll ais-Scrollbar"
            role="region"
            tabindex="0"
          >
            <div
              class="ais-ChatMessages-content"
            >
              <span>
                Messages
              </span>
            </div>
          </div>
          <button
            aria-label="Scroll to bottom"
            class="ais-Button ais-Button--outline ais-Button--sm ais-Button--icon-only ais-ChatMessages-scrollToBottom"
            tabindex="0"
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="m6 9 6 6 6-6"
              />
            </svg>
          </button>
        </div>
      </div>
    `);
  });

  test('renders no bubble for a silent user message, only the answer', () => {
    const SENTINEL = '__ALGOLIA_COMPARISON_algolia_comparison_abc__';
    const { container, rerender } = render(
      <ChatMessages
        messages={[
          {
            id: 'user-1',
            role: 'user',
            // Sent by the compare widget: shown nowhere until the server
            // says what the transcript displays for it.
            parts: [{ type: 'text', text: SENTINEL }],
            metadata: { promptShortcut: { sentinel: SENTINEL } },
          },
        ]}
        status="submitted"
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(container.querySelector('[data-role="user"]')).toBeNull();
    expect(container.textContent).not.toContain(SENTINEL);
    // The pending answer still gets its loader.
    expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();

    rerender(
      <ChatMessages
        messages={[
          {
            id: 'user-1',
            role: 'user',
            // The silent shortcut resolved to no display text.
            parts: [{ type: 'text', text: '' }],
            metadata: { promptShortcut: { sentinel: SENTINEL } },
          },
          {
            id: 'assistant-1',
            role: 'assistant',
            parts: [{ type: 'text', text: 'The Trail Jacket is lighter.' }],
          },
        ]}
        status="ready"
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(container.querySelector('[data-role="user"]')).toBeNull();
    expect(container.querySelector('[data-role="assistant"]')).not.toBeNull();
    expect(container.textContent).toContain('The Trail Jacket is lighter.');
  });

  test('shows the user message once the shortcut resolves to display text', () => {
    const SENTINEL = '__ALGOLIA_COMPARISON_algolia_comparison_abc__';
    const { container } = render(
      <ChatMessages
        messages={[
          {
            id: 'user-1',
            role: 'user',
            parts: [{ type: 'text', text: 'Compare these products: A, B' }],
            metadata: { promptShortcut: { sentinel: SENTINEL } },
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      container.querySelector('[data-role="user"]')?.textContent
    ).toContain('Compare these products: A, B');
  });

  test('shows the loader while streaming reasoning is suppressed', () => {
    const { container } = render(
      <ChatMessages
        messages={[
          {
            role: 'assistant',
            id: '1',
            parts: [
              {
                type: 'reasoning',
                text: 'Checking the catalog.',
                state: 'streaming',
              },
            ],
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        status="streaming"
        assistantMessageProps={{ showReasoning: false }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      screen.queryByRole('group', { name: 'Reasoning' })
    ).not.toBeInTheDocument();
    expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();
  });

  test('does not show the loader below visible streaming reasoning', () => {
    const { container } = render(
      <ChatMessages
        messages={[
          {
            role: 'assistant',
            id: '1',
            parts: [
              {
                type: 'reasoning',
                text: 'Checking the catalog.',
                state: 'streaming',
              },
            ],
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        status="streaming"
        assistantMessageProps={{ showReasoning: true }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      screen.getByRole('group', { name: 'Reasoning' })
    ).toBeInTheDocument();
    expect(container.querySelector('.ais-ChatMessageLoader')).toBeNull();
  });

  test('shows the loader after empty reasoning finishes while the response continues', () => {
    const { container } = render(
      <ChatMessages
        messages={[
          {
            role: 'assistant',
            id: '1',
            parts: [
              {
                type: 'reasoning',
                text: '',
                state: 'done',
              },
            ],
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        status="streaming"
        assistantMessageProps={{ showReasoning: true }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      screen.queryByRole('group', { name: 'Reasoning' })
    ).not.toBeInTheDocument();
    expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();
  });

  test('shows the loader after visible reasoning finishes while the response continues', () => {
    const { container } = render(
      <ChatMessages
        messages={[
          {
            role: 'assistant',
            id: '1',
            parts: [
              {
                type: 'reasoning',
                text: 'Checking the catalog.',
                state: 'done',
              },
            ],
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        status="streaming"
        assistantMessageProps={{ showReasoning: true }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      screen.getByRole('group', { name: 'Reasoning' })
    ).toBeInTheDocument();
    expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();
  });

  test('does not show the loader while an earlier reasoning part is still active', () => {
    const { container } = render(
      <ChatMessages
        messages={[
          {
            role: 'assistant',
            id: '1',
            parts: [
              {
                type: 'reasoning',
                text: 'Checking the catalog.',
                state: 'streaming',
              },
              {
                type: 'reasoning',
                text: 'Comparing the results.',
                state: 'done',
              },
            ],
          },
        ]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        status="streaming"
        assistantMessageProps={{ showReasoning: true }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      screen.getAllByRole('group', { name: 'Reasoning' })[0]
    ).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.ais-ChatMessageLoader')).toBeNull();
  });

  test('updates nested reasoning labels for every completed message', () => {
    const firstMessage = {
      role: 'assistant' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    const secondMessage = {
      role: 'assistant' as const,
      id: '2',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Comparing the results.',
          state: 'done' as const,
        },
      ],
    };
    const { rerender } = render(
      <MemoizedChatMessages
        messages={[firstMessage, secondMessage]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        assistantMessageProps={{
          showReasoning: true,
          translations: { reasoningLabel: 'Reasoning' },
        }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(screen.getAllByRole('group', { name: 'Reasoning' })).toHaveLength(2);

    rerender(
      <MemoizedChatMessages
        messages={[firstMessage, { ...secondMessage }]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        assistantMessageProps={{
          showReasoning: true,
          translations: { reasoningLabel: 'Raisonnement' },
        }}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      screen.queryByRole('group', { name: 'Reasoning' })
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('group', { name: 'Raisonnement' })).toHaveLength(
      2
    );
  });

  test.each(['messageClassNames', 'assistantMessageProps'] as const)(
    'updates reasoning classes for every completed message through %s',
    (classNameSource) => {
      const firstMessage = {
        role: 'assistant' as const,
        id: '1',
        parts: [
          {
            type: 'reasoning' as const,
            text: 'Checking the catalog.',
            state: 'done' as const,
          },
        ],
      };
      const secondMessage = {
        role: 'assistant' as const,
        id: '2',
        parts: [
          {
            type: 'reasoning' as const,
            text: 'Comparing the results.',
            state: 'done' as const,
          },
        ],
      };
      const createReasoningClassNames = (suffix: string) => ({
        reasoning: `reasoning-${suffix}`,
        reasoningHeader: `reasoning-header-${suffix}`,
        reasoningIcon: `reasoning-icon-${suffix}`,
        reasoningLabel: `reasoning-label-${suffix}`,
        reasoningChevron: `reasoning-chevron-${suffix}`,
        reasoningBody: `reasoning-body-${suffix}`,
        reasoningText: `reasoning-text-${suffix}`,
      });
      const createClassNameProps = (suffix: string) =>
        classNameSource === 'messageClassNames'
          ? {
              messageClassNames: createReasoningClassNames(suffix),
              assistantMessageProps: { showReasoning: true },
            }
          : {
              assistantMessageProps: {
                showReasoning: true,
                classNames: createReasoningClassNames(suffix),
              },
            };
      const { container, rerender } = render(
        <MemoizedChatMessages
          messages={[firstMessage, secondMessage]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          {...createClassNameProps('old')}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
        />
      );
      const firstDisclosure = container.querySelector('details');
      firstDisclosure!.open = true;
      Object.values(createReasoningClassNames('old')).forEach((className) => {
        expect(container.querySelectorAll(`.${className}`)).toHaveLength(2);
      });

      rerender(
        <MemoizedChatMessages
          messages={[firstMessage, { ...secondMessage }]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          {...createClassNameProps('new')}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
        />
      );

      Object.values(createReasoningClassNames('old')).forEach((className) => {
        expect(container.querySelectorAll(`.${className}`)).toHaveLength(0);
      });
      Object.values(createReasoningClassNames('new')).forEach((className) => {
        expect(container.querySelectorAll(`.${className}`)).toHaveLength(2);
      });
      expect(container.querySelector('details')).toBe(firstDisclosure);
      expect(firstDisclosure).toHaveProperty('open', true);
      expect(firstDisclosure).toHaveAttribute('aria-label', 'Reasoning');
      expect(firstDisclosure).toHaveAttribute('aria-busy', 'false');
    }
  );

  // The test above moves all seven keys at once, so six could stop being
  // dependencies unnoticed. One key at a time makes each individually load-bearing.
  const reasoningClassCases: Array<
    [string, 'messageClassNames' | 'assistantMessageProps']
  > = [
    'reasoning',
    'reasoningHeader',
    'reasoningIcon',
    'reasoningLabel',
    'reasoningChevron',
    'reasoningBody',
    'reasoningText',
  ].flatMap((key) => [
    [key, 'messageClassNames'],
    [key, 'assistantMessageProps'],
  ]);

  test.each(reasoningClassCases)(
    'updates the %s class on its own for completed messages through %s',
    (key, classNameSource) => {
      const message = {
        role: 'assistant' as const,
        id: '1',
        parts: [
          {
            type: 'reasoning' as const,
            text: 'Checking the catalog.',
            state: 'done' as const,
          },
        ],
      };
      const createProps = (suffix: string) => {
        const reasoningClassNames = { [key]: `${key}-${suffix}` };
        return {
          // Same `message` reference in both renders, so the class name is the
          // only input the comparator can react to.
          messages: [message],
          indexUiState: {},
          setIndexUiState: jest.fn(),
          tools: {},
          onReload: jest.fn(),
          onClose: jest.fn(),
          ...(classNameSource === 'messageClassNames'
            ? {
                messageClassNames: reasoningClassNames,
                assistantMessageProps: { showReasoning: true },
              }
            : {
                assistantMessageProps: {
                  showReasoning: true,
                  classNames: reasoningClassNames,
                },
              }),
        };
      };

      const { container, rerender } = render(
        <MemoizedChatMessages {...createProps('old')} />
      );
      const disclosure = container.querySelector('details')!;
      disclosure.open = true;
      expect(container.querySelectorAll(`.${key}-old`)).toHaveLength(1);

      rerender(<MemoizedChatMessages {...createProps('new')} />);

      expect(container.querySelectorAll(`.${key}-old`)).toHaveLength(0);
      expect(container.querySelectorAll(`.${key}-new`)).toHaveLength(1);
      // Updated in place rather than remounted, so reader state survives.
      expect(container.querySelector('details')).toBe(disclosure);
      expect(disclosure).toHaveProperty('open', true);
    }
  );

  test('falls back to the default label when a nested override is removed', () => {
    const message = {
      role: 'assistant' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    const createProps = (
      translations: Record<string, string>
    ): React.ComponentProps<typeof MemoizedChatMessages> => ({
      messages: [message],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      messageTranslations: { reasoningLabel: 'Nested' },
      assistantMessageProps: { showReasoning: true, translations },
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    });

    const { container, rerender } = render(
      <MemoizedChatMessages {...createProps({ reasoningLabel: 'Nested' })} />
    );
    expect(container.querySelector('details')).toHaveAttribute(
      'aria-label',
      'Nested'
    );

    // The nested object replaces `messageTranslations` wholesale, so dropping its
    // label falls back to the built-in default, not to the outer value.
    rerender(
      <MemoizedChatMessages {...createProps({ messageLabel: 'Unrelated' })} />
    );

    expect(container.querySelector('details')).toHaveAttribute(
      'aria-label',
      'Reasoning'
    );
  });

  test('falls back to the default label when a nested override becomes undefined', () => {
    const message = {
      role: 'assistant' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    const createProps = (
      translations: Record<string, string> | undefined
    ): React.ComponentProps<typeof MemoizedChatMessages> => ({
      messages: [message],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      messageTranslations: { reasoningLabel: 'Nested' },
      assistantMessageProps: { showReasoning: true, translations },
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    });

    const { container, rerender } = render(
      <MemoizedChatMessages {...createProps({ reasoningLabel: 'Nested' })} />
    );
    expect(container.querySelector('details')).toHaveAttribute(
      'aria-label',
      'Nested'
    );

    // The key is present holding `undefined`, which still replaces
    // `messageTranslations`. The comparator has to read presence, not nullishness.
    rerender(<MemoizedChatMessages {...createProps(undefined)} />);

    expect(container.querySelector('details')).toHaveAttribute(
      'aria-label',
      'Reasoning'
    );
  });

  test('drops a nested class override when it becomes undefined', () => {
    const message = {
      role: 'assistant' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    const createProps = (
      classNames: Record<string, string> | undefined
    ): React.ComponentProps<typeof MemoizedChatMessages> => ({
      messages: [message],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      messageClassNames: { reasoning: 'shared-reasoning' },
      assistantMessageProps: { showReasoning: true, classNames },
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    });

    const { container, rerender } = render(
      <MemoizedChatMessages
        {...createProps({ reasoning: 'shared-reasoning' })}
      />
    );
    expect(container.querySelectorAll('.shared-reasoning')).toHaveLength(1);

    // Both surfaces hold the same value here, so a nullish fallback would compute
    // an unchanged dependency and strand the class on a row that dropped it.
    rerender(<MemoizedChatMessages {...createProps(undefined)} />);

    expect(container.querySelectorAll('.shared-reasoning')).toHaveLength(0);
  });

  test('leaves completed user rows alone when assistant reasoning changes', () => {
    const userMessage = {
      role: 'user' as const,
      id: '1',
      parts: [{ type: 'text' as const, text: 'Show me sneakers.' }],
    };
    const assistantMessage = {
      role: 'assistant' as const,
      id: '2',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    let userRenders = 0;
    const createProps = (reasoningLabel: string) => ({
      messages: [userMessage, assistantMessage],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      userMessageProps: {
        footerComponent: () => {
          userRenders++;
          return <span />;
        },
      },
      assistantMessageProps: {
        showReasoning: true,
        translations: { reasoningLabel },
      },
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    });

    const { rerender } = render(
      <MemoizedChatMessages {...createProps('Reasoning')} />
    );
    const baseline = userRenders;
    expect(baseline).toBeGreaterThan(0);

    rerender(<MemoizedChatMessages {...createProps('Raisonnement')} />);

    // A user row renders with `userMessageProps`, so an assistant-only change must
    // not invalidate it and recompile its markdown to the same output.
    expect(userRenders).toBe(baseline);
    expect(screen.getAllByRole('group', { name: 'Raisonnement' })).toHaveLength(
      1
    );
  });

  test('updates completed user rows when their own reasoning changes', () => {
    const message = {
      role: 'user' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    const createProps = (reasoningLabel: string) => ({
      messages: [message],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      userMessageProps: {
        showReasoning: true,
        translations: { reasoningLabel },
      },
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    });

    const { container, rerender } = render(
      <MemoizedChatMessages {...createProps('Reasoning')} />
    );
    expect(container.querySelector('details')).toHaveAttribute(
      'aria-label',
      'Reasoning'
    );

    // Reading `assistantMessageProps` for every role would strand this change.
    rerender(<MemoizedChatMessages {...createProps('Raisonnement')} />);

    expect(container.querySelector('details')).toHaveAttribute(
      'aria-label',
      'Raisonnement'
    );
  });

  test('does not scan for active reasoning once the disclosure is off', () => {
    const isReasoningPartActive = chatUtils.isReasoningPartActive as jest.Mock;
    isReasoningPartActive.mockClear();
    const message = {
      role: 'assistant' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'One.',
          state: 'streaming' as const,
        },
        {
          type: 'reasoning' as const,
          text: 'Two.',
          state: 'streaming' as const,
        },
      ],
    };
    const props = {
      messages: [message],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      status: 'streaming' as const,
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    };

    const { unmount } = render(
      <ChatMessages
        {...props}
        assistantMessageProps={{ showReasoning: false }}
      />
    );

    // The scan slices the remaining parts per candidate, so it must not run once
    // reasoning is suppressed.
    expect(isReasoningPartActive).not.toHaveBeenCalled();

    unmount();
    render(<ChatMessages {...props} />);

    expect(isReasoningPartActive).toHaveBeenCalled();
  });

  test('toggles the disclosure on completed messages when the option changes', () => {
    const message = {
      role: 'assistant' as const,
      id: '1',
      parts: [
        {
          type: 'reasoning' as const,
          text: 'Checking the catalog.',
          state: 'done' as const,
        },
      ],
    };
    const createProps = (showReasoning: boolean) => ({
      messages: [message],
      indexUiState: {},
      setIndexUiState: jest.fn(),
      assistantMessageProps: { showReasoning },
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    });

    const { container, rerender } = render(
      <MemoizedChatMessages {...createProps(false)} />
    );
    expect(container.querySelector('details')).toBeNull();

    // A host app can flip the option after the answer settled, so completed rows
    // have to react to the option itself, not only to labels and classes.
    rerender(<MemoizedChatMessages {...createProps(true)} />);

    expect(container.querySelector('details')).not.toBeNull();
  });

  describe('textComponent', () => {
    test('routes the ordered conversation through both message prop paths', () => {
      const messages = [
        {
          role: 'user' as const,
          id: 'user-1',
          parts: [{ type: 'text' as const, text: 'Question' }],
        },
        {
          role: 'assistant' as const,
          id: 'assistant-1',
          parts: [{ type: 'text' as const, text: 'Answer' }],
        },
      ];
      const userTextComponent = jest.fn(
        ({ part }: ChatMessageTextComponentProps) => (
          <span data-testid="user-text">{part.text}</span>
        )
      );
      const assistantTextComponent = jest.fn(
        ({ part }: ChatMessageTextComponentProps) => (
          <span data-testid="assistant-text">{part.text}</span>
        )
      );

      render(
        <ChatMessages
          messages={messages}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          status="ready"
          userMessageProps={{ textComponent: userTextComponent }}
          assistantMessageProps={{ textComponent: assistantTextComponent }}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
        />
      );

      expect(userTextComponent.mock.calls[0][0]).toEqual(
        expect.objectContaining({
          part: messages[0].parts[0],
          message: messages[0],
          messages,
          status: 'ready',
          partIndex: 0,
        })
      );
      expect(assistantTextComponent.mock.calls[0][0]).toEqual(
        expect.objectContaining({
          part: messages[1].parts[0],
          message: messages[1],
          messages,
          status: 'ready',
          partIndex: 0,
        })
      );
      expect(screen.getByTestId('user-text')).toHaveTextContent('Question');
      expect(screen.getByTestId('assistant-text')).toHaveTextContent('Answer');
    });

    test('updates completed messages when the text component changes', () => {
      const message = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [{ type: 'text' as const, text: 'Answer' }],
      };
      const messages = [message];
      const FirstTextComponent = ({ part }: ChatMessageTextComponentProps) => (
        <span data-testid="first-text">{part.text}</span>
      );
      const SecondTextComponent = ({ part }: ChatMessageTextComponentProps) => (
        <span data-testid="second-text">{part.text}</span>
      );
      const createProps = (
        textComponent: (props: ChatMessageTextComponentProps) => JSX.Element
      ) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        assistantMessageProps: { textComponent },
        tools: {},
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps(FirstTextComponent)} />
      );
      expect(screen.getByTestId('first-text')).toHaveTextContent('Answer');

      rerender(<MemoizedChatMessages {...createProps(SecondTextComponent)} />);

      expect(screen.queryByTestId('first-text')).not.toBeInTheDocument();
      expect(screen.getByTestId('second-text')).toHaveTextContent('Answer');
    });

    test('updates completed messages when the reasoning component changes', () => {
      const message = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [
          {
            type: 'reasoning' as const,
            text: 'Thought',
            state: 'done' as const,
          },
        ],
      };
      const messages = [message];
      const FirstReasoningComponent = ({
        part,
      }: ChatMessageReasoningComponentProps) => (
        <span data-testid="first-reasoning">{part.text}</span>
      );
      const SecondReasoningComponent = ({
        part,
      }: ChatMessageReasoningComponentProps) => (
        <span data-testid="second-reasoning">{part.text}</span>
      );
      const createProps = (
        reasoningComponent: (
          props: ChatMessageReasoningComponentProps
        ) => JSX.Element
      ) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        assistantMessageProps: {
          showReasoning: true,
          reasoningComponent,
        },
        tools: {},
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps(FirstReasoningComponent)} />
      );
      expect(screen.getByTestId('first-reasoning')).toHaveTextContent(
        'Thought'
      );

      rerender(
        <MemoizedChatMessages {...createProps(SecondReasoningComponent)} />
      );

      expect(screen.queryByTestId('first-reasoning')).not.toBeInTheDocument();
      expect(screen.getByTestId('second-reasoning')).toHaveTextContent(
        'Thought'
      );
    });

    test('does not rerender completed custom reasoning for scroll or callback-only changes', () => {
      const message = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [
          {
            type: 'reasoning' as const,
            text: 'Thought',
            state: 'done' as const,
          },
        ],
      };
      const messages = [message];
      const tools = {};
      const ReasoningComponent = jest.fn(
        ({ part }: ChatMessageReasoningComponentProps) => (
          <span data-testid="reasoning-render">{part.text}</span>
        )
      );
      const firstCallbacks = {
        onReload: jest.fn(),
        onClose: jest.fn(),
      };
      const secondCallbacks = {
        onReload: jest.fn(),
        onClose: jest.fn(),
      };
      const createProps = (
        isScrollAtBottom: boolean,
        callbacks: typeof firstCallbacks
      ) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        assistantMessageProps: {
          showReasoning: true,
          reasoningComponent: ReasoningComponent,
        },
        tools,
        isScrollAtBottom,
        ...callbacks,
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps(false, firstCallbacks)} />
      );
      expect(ReasoningComponent).toHaveBeenCalledTimes(1);

      rerender(<MemoizedChatMessages {...createProps(true, firstCallbacks)} />);
      expect(ReasoningComponent).toHaveBeenCalledTimes(1);

      rerender(
        <MemoizedChatMessages {...createProps(true, secondCallbacks)} />
      );
      expect(ReasoningComponent).toHaveBeenCalledTimes(1);
    });

    test('keeps the full reasoning component context current for completed messages', () => {
      const message = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [
          {
            type: 'reasoning' as const,
            text: 'Thought',
            state: 'done' as const,
          },
        ],
      };
      const messages = [message];
      const ReasoningComponent = ({
        context,
      }: ChatMessageReasoningComponentProps) => (
        <span data-testid="reasoning-state">
          {context.isClearing ? 'clearing' : 'idle'}:
          {context.open ? 'open' : 'closed'}
        </span>
      );
      const createProps = (isClearing: boolean) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        assistantMessageProps: {
          showReasoning: true,
          reasoningComponent: ReasoningComponent,
        },
        tools: {},
        isClearing,
        open: true,
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps(false)} />
      );
      expect(screen.getByTestId('reasoning-state')).toHaveTextContent(
        'idle:open'
      );

      rerender(<MemoizedChatMessages {...createProps(true)} />);

      expect(screen.getByTestId('reasoning-state')).toHaveTextContent(
        'clearing:open'
      );
    });

    test('updates completed tool rows when the panel is maximized', () => {
      // A completed (non-current) tool row: the memo must still track
      // `context.maximized` so tool components see the panel state change.
      const toolMessage = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [
          {
            type: 'tool-test_tool' as const,
            toolCallId: '123',
            input: {},
            state: 'output-available' as const,
            output: {},
          },
        ],
      };
      const trailingMessage = {
        role: 'assistant' as const,
        id: 'assistant-2',
        parts: [{ type: 'text' as const, text: 'Answer' }],
      };
      const messages = [toolMessage, trailingMessage];
      const tools = {
        test_tool: {
          layoutComponent: ({
            context,
          }: {
            context: { maximized?: boolean };
          }) => (
            <span data-testid="tool-maximized">
              {String(context.maximized)}
            </span>
          ),
          addToolResult: jest.fn(),
          onToolCall: jest.fn(),
          applyFilters: jest.fn(),
        },
      };
      const createProps = (maximized: boolean) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        tools,
        maximized,
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps(false)} />
      );
      expect(screen.getByTestId('tool-maximized')).toHaveTextContent('false');

      rerender(<MemoizedChatMessages {...createProps(true)} />);

      expect(screen.getByTestId('tool-maximized')).toHaveTextContent('true');
    });

    test('keeps the ordered conversation current for completed messages', () => {
      const firstMessage = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [{ type: 'text' as const, text: 'First answer' }],
      };
      const secondMessage = {
        role: 'assistant' as const,
        id: 'assistant-2',
        parts: [{ type: 'text' as const, text: 'Second answer' }],
      };
      const thirdMessage = {
        role: 'assistant' as const,
        id: 'assistant-3',
        parts: [{ type: 'text' as const, text: 'Third answer' }],
      };
      const textComponent = ({
        message,
        messages,
      }: ChatMessageTextComponentProps) => (
        <span data-testid={`conversation-length-${message.id}`}>
          {messages?.length}
        </span>
      );
      const createProps = (
        messages: Array<typeof firstMessage | typeof secondMessage>
      ) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        assistantMessageProps: { textComponent },
        tools: {},
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps([firstMessage, secondMessage])} />
      );
      expect(
        screen.getByTestId('conversation-length-assistant-1')
      ).toHaveTextContent('2');

      rerender(
        <MemoizedChatMessages
          {...createProps([firstMessage, secondMessage, thirdMessage])}
        />
      );

      expect(
        screen.getByTestId('conversation-length-assistant-1')
      ).toHaveTextContent('3');
      expect(
        screen.getByTestId('conversation-length-assistant-2')
      ).toHaveTextContent('3');
      expect(
        screen.getByTestId('conversation-length-assistant-3')
      ).toHaveTextContent('3');
    });

    test('keeps the conversation owned by ChatMessages', () => {
      const message = {
        role: 'assistant' as const,
        id: 'assistant-1',
        parts: [{ type: 'text' as const, text: 'Answer' }],
      };
      const messages = [message];
      const textComponent = ({
        messages: currentMessages,
      }: ChatMessageTextComponentProps) => (
        <span data-testid="conversation-id">{currentMessages?.[0].id}</span>
      );
      const createProps = (conversationId: string) => ({
        messages,
        indexUiState: {},
        setIndexUiState: jest.fn(),
        assistantMessageProps: {
          textComponent,
          messages: [
            {
              ...message,
              id: conversationId,
            },
          ],
        },
        tools: {},
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { rerender } = render(
        <MemoizedChatMessages {...createProps('override-a')} />
      );
      expect(screen.getByTestId('conversation-id')).toHaveTextContent(
        'assistant-1'
      );

      rerender(<MemoizedChatMessages {...createProps('override-b')} />);

      expect(screen.getByTestId('conversation-id')).toHaveTextContent(
        'assistant-1'
      );
    });
  });

  describe('parseMarkdown', () => {
    test('parses user message text as markdown by default', () => {
      const { container } = render(
        <ChatMessages
          messages={[
            {
              role: 'user',
              id: '1',
              parts: [{ type: 'text', text: 'a *b* c' }],
            },
          ]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
        />
      );

      expect(container.querySelector('em')).not.toBeNull();
      expect(container.querySelector('.ais-ChatMessage-text')).toBeNull();
    });

    test('switches completed messages between markdown and plain text', () => {
      const message = {
        role: 'user' as const,
        id: '1',
        parts: [{ type: 'text' as const, text: 'a *b* c' }],
      };
      const createProps = (parseMarkdown: boolean) => ({
        messages: [message],
        indexUiState: {},
        setIndexUiState: jest.fn(),
        userMessageProps: { parseMarkdown },
        tools: {},
        onReload: jest.fn(),
        onClose: jest.fn(),
      });

      const { container, rerender } = render(
        <MemoizedChatMessages {...createProps(true)} />
      );
      expect(container.querySelector('em')).not.toBeNull();

      rerender(<MemoizedChatMessages {...createProps(false)} />);

      expect(container.querySelector('em')).toBeNull();
      expect(container.querySelector('.ais-ChatMessage-text')).not.toBeNull();
    });

    test('renders user message text as plain text via userMessageProps', () => {
      const { container } = render(
        <ChatMessages
          messages={[
            {
              role: 'user',
              id: '1',
              parts: [{ type: 'text', text: 'a *b* c\nsecond line' }],
            },
          ]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          userMessageProps={{ parseMarkdown: false }}
        />
      );

      const text = container.querySelector('.ais-ChatMessage-text');
      expect(text).not.toBeNull();
      // No markdown transformation, and the newline is preserved.
      expect(text!.textContent).toBe('a *b* c\nsecond line');
      expect(container.querySelector('em')).toBeNull();
    });

    test('only affects the targeted role', () => {
      const { container } = render(
        <ChatMessages
          messages={[
            {
              role: 'user',
              id: '1',
              parts: [{ type: 'text', text: 'user *text*' }],
            },
            {
              role: 'assistant',
              id: '2',
              parts: [{ type: 'text', text: 'assistant *text*' }],
            },
          ]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          userMessageProps={{ parseMarkdown: false }}
        />
      );

      const messages = container.querySelectorAll('.ais-ChatMessage-message');
      // User message: plain text, no emphasis.
      expect(messages[0].querySelector('.ais-ChatMessage-text')).not.toBeNull();
      expect(messages[0].querySelector('em')).toBeNull();
      // Assistant message: still parsed as markdown.
      expect(messages[1].querySelector('em')).not.toBeNull();
      expect(messages[1].querySelector('.ais-ChatMessage-text')).toBeNull();
    });
  });

  describe('feedback', () => {
    const assistantMessage = {
      role: 'assistant' as const,
      id: 'msg-1',
      parts: [{ type: 'text' as const, text: 'Hello!' }],
    };

    test('renders thumbs up/down when onFeedback is provided', () => {
      const { container } = render(
        <ChatMessages
          messages={[assistantMessage]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          onFeedback={jest.fn()}
          feedbackState={{}}
        />
      );

      expect(
        container.querySelectorAll(
          '[aria-label="Like"], [aria-label="Dislike"]'
        )
      ).toHaveLength(2);
    });

    test('does not render thumbs when onFeedback is not provided', () => {
      const { container } = render(
        <ChatMessages
          messages={[assistantMessage]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          feedbackState={{}}
        />
      );

      expect(
        container.querySelectorAll(
          '[aria-label="Like"], [aria-label="Dislike"]'
        )
      ).toHaveLength(0);
    });

    test('renders spinner when feedbackState is sending', () => {
      const { container } = render(
        <ChatMessages
          messages={[assistantMessage]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          onFeedback={jest.fn()}
          feedbackState={{ 'msg-1': 'sending' }}
        />
      );

      expect(
        container.querySelector('.ais-ChatMessage-feedbackSpinner')
      ).not.toBeNull();
      expect(
        container.querySelectorAll(
          '[aria-label="Like"], [aria-label="Dislike"]'
        )
      ).toHaveLength(0);
    });

    test('renders check icon and thank you text when voted', () => {
      const { container } = render(
        <ChatMessages
          messages={[assistantMessage]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          onFeedback={jest.fn()}
          feedbackState={{ 'msg-1': 1 }}
        />
      );

      expect(
        container.querySelector('.ais-ChatMessage-feedbackCheck')
      ).not.toBeNull();
      expect(
        container.querySelector('.ais-ChatMessage-feedbackText')
      ).not.toBeNull();
      expect(
        container.querySelector('.ais-ChatMessage-feedbackText')!.textContent
      ).toBe('Thanks for your feedback!');
    });

    test('does not render thumbs on user messages', () => {
      const userMessage = {
        role: 'user' as const,
        id: 'msg-2',
        parts: [{ type: 'text' as const, text: 'Hi' }],
      };

      const { container } = render(
        <ChatMessages
          messages={[userMessage]}
          indexUiState={{}}
          setIndexUiState={jest.fn()}
          tools={{}}
          onReload={jest.fn()}
          onClose={jest.fn()}
          onFeedback={jest.fn()}
          feedbackState={{}}
        />
      );

      expect(
        container.querySelectorAll(
          '[aria-label="Like"], [aria-label="Dislike"]'
        )
      ).toHaveLength(0);
    });
  });

  test('does not expose raw API error message by default', () => {
    render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        status="error"
        error={new Error('Request blocked for this domain')}
      />
    );

    expect(
      screen.getByText(
        'Sorry, we are not able to generate a response at the moment. Please contact support.'
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Request blocked for this domain')
    ).not.toBeInTheDocument();
  });

  test.each(['prompt_shortcut_unavailable', 'prompt_shortcut_missing_value'])(
    'renders its own text when the agent declines a prompt shortcut (%s)',
    (declineCode) => {
      const props = {
        messages: [],
        indexUiState: {},
        setIndexUiState: jest.fn(),
        tools: {},
        onReload: jest.fn(),
        onClose: jest.fn(),
        status: 'error' as const,
        error: new Error(declineCode),
      };

      const { rerender } = render(<ChatMessages {...props} />);

      expect(
        screen.getByText('Sorry, this action is not available right now.')
      ).toBeInTheDocument();
      expect(screen.queryByText(declineCode)).not.toBeInTheDocument();

      rerender(
        <ChatMessages
          {...props}
          translations={{ promptShortcutUnavailableText: 'Not available.' }}
        />
      );

      expect(screen.getByText('Not available.')).toBeInTheDocument();
    }
  );

  test('renders the raw error message verbatim for guardrail violations', () => {
    const fallbackResponse =
      "I'm sorry I couldn't respond to that, please try again with another message.";
    const guardrailError = new Error(fallbackResponse);
    guardrailError.name = 'GuardrailViolationError';

    render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        status="error"
        error={guardrailError}
      />
    );

    expect(screen.getByText(fallbackResponse)).toBeInTheDocument();
    // Friendly default should NOT be shown — guardrail messages are
    // service-authored copy meant for end users, so we trust them.
    expect(
      screen.queryByText(
        'Sorry, we are not able to generate a response at the moment. Please contact support.'
      )
    ).not.toBeInTheDocument();
  });

  test('does not render an action button by default in error state', () => {
    const { container } = render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        status="error"
        error={new Error('Request blocked for this domain')}
      />
    );

    expect(
      container.querySelector('.ais-ChatMessageError .ais-ChatMessage-actions')
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Start a new conversation' })
    ).toBeNull();
  });

  test('renders a "Start a new conversation" button when onNewConversation is provided', () => {
    const onNewConversation = jest.fn();

    render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        onNewConversation={onNewConversation}
        status="error"
        error={new Error('Request blocked for this domain')}
      />
    );

    const button = screen.getByRole('button', {
      name: 'Start a new conversation',
    });
    expect(button).toBeInTheDocument();

    button.click();
    expect(onNewConversation).toHaveBeenCalledTimes(1);
  });

  test('passes raw error message to custom error component', () => {
    const ErrorComponent = jest.fn(() => <span>Custom error</span>);

    render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        status="error"
        error={new Error('Request blocked for this domain')}
        errorComponent={ErrorComponent}
      />
    );

    expect(ErrorComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        errorMessage: 'Request blocked for this domain',
      }),
      {}
    );
  });

  test('allows error translation to use raw error message', () => {
    const CustomError = (
      props: ChatComponentPropsWithContext<ChatMessageErrorProps>
    ) => (
      <ChatMessageError
        {...props}
        translations={{
          errorMessage: ({ errorMessage }) =>
            errorMessage ? `Friendly: ${errorMessage}` : 'Friendly fallback',
        }}
      />
    );

    render(
      <ChatMessages
        messages={[]}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        status="error"
        error={new Error('Request blocked for this domain')}
        errorComponent={CustomError}
      />
    );

    expect(
      screen.getByText('Friendly: Request blocked for this domain')
    ).toBeInTheDocument();
  });

  test('renders with custom class names', () => {
    const { container } = render(
      <ChatMessages
        messages={[]}
        classNames={{
          root: 'root',
          scroll: 'scroll',
          content: 'content',
          scrollToBottom: 'scrollToBottom',
        }}
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <div
          aria-live="off"
          class="ais-ChatMessages root"
          role="log"
        >
          <div
            aria-atomic="true"
            aria-live="polite"
            class="ais-ChatMessages-status"
            role="status"
          >
            
          </div>
          <div
            aria-atomic="true"
            aria-live="polite"
            class="ais-ChatMessages-status"
            role="status"
          />
          <div
            aria-label="Conversation"
            class="ais-ChatMessages-scroll ais-Scrollbar scroll"
            role="region"
            tabindex="0"
          >
            <div
              class="ais-ChatMessages-content content"
            />
          </div>
          <button
            aria-label="Scroll to bottom"
            class="ais-Button ais-Button--outline ais-Button--sm ais-Button--icon-only ais-ChatMessages-scrollToBottom scrollToBottom"
            tabindex="0"
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="m6 9 6 6 6-6"
              />
            </svg>
          </button>
        </div>
      </div>
    `);
  });

  describe('loader visibility', () => {
    const baseProps = {
      indexUiState: {},
      setIndexUiState: jest.fn(),
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    };

    const pendingTool = {
      type: 'tool-some_tool' as const,
      toolCallId: '1',
      input: undefined,
      state: 'input-streaming' as const,
    };

    const assistant = (parts: any[]) => [
      { role: 'assistant' as const, id: '1', parts },
    ];

    const loader = (container: Element) =>
      container.querySelector('.ais-ChatMessageLoader');

    test('ignores a trailing data part after the answer', () => {
      // Renders nothing, so it must not bring the loader back.
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={assistant([
            { type: 'text', text: 'Here you go.', state: 'done' },
            { type: 'data-suggestions', data: { suggestions: ['More?'] } },
          ])}
        />
      );

      expect(loader(container)).toBeNull();
    });

    test('keeps the loader while a text part has no content yet', () => {
      // `text-start` creates the part before the first delta.
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={assistant([
            {
              type: 'tool-some_tool',
              toolCallId: '1',
              input: {},
              state: 'output-available',
              output: {},
            },
            { type: 'text', text: '', state: 'streaming' },
          ])}
        />
      );

      expect(loader(container)).not.toBeNull();
    });

    test('silences the log in favor of a single status region', () => {
      const { container } = render(
        <ChatMessages {...baseProps} status="ready" messages={[]} />
      );

      expect(container.querySelector('[role="log"]')).toHaveAttribute(
        'aria-live',
        'off'
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveAttribute('aria-live', 'polite');
    });

    test('makes the history a focusable, named region', () => {
      render(<ChatMessages {...baseProps} status="ready" messages={[]} />);

      const region = screen.getByRole('region', { name: 'Conversation' });
      expect(region).toHaveAttribute('tabindex', '0');
      expect(region).toHaveClass('ais-ChatMessages-scroll');
    });

    test('announces once when a reply starts and once with the full reply', () => {
      const user = {
        id: 'u',
        role: 'user' as const,
        parts: [{ type: 'text' as const, text: 'Hi' }],
      };
      const assistant = (text: string) => ({
        id: 'a',
        role: 'assistant' as const,
        parts: [{ type: 'text' as const, text }],
      });
      const { rerender } = render(
        <ChatMessages {...baseProps} status="ready" messages={[]} />
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('');

      rerender(
        <ChatMessages {...baseProps} status="submitted" messages={[user]} />
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Responding…');

      rerender(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={[user, assistant('Hel')]}
        />
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Responding…');

      rerender(
        <ChatMessages
          {...baseProps}
          status="ready"
          messages={[user, assistant('**Hello** there')]}
        />
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Reply received.');
    });

    test('keeps the status region out of the busy subtree', () => {
      const { container } = render(
        <ChatMessages {...baseProps} status="submitted" messages={[]} />
      );

      expect(container.querySelector('[role="log"]')).not.toHaveAttribute(
        'aria-busy'
      );
      expect(
        container
          .querySelector('.ais-ChatMessages-status')
          ?.closest('[aria-busy]')
      ).toBeNull();
    });

    test('does not announce the previous reply when a request is stopped', () => {
      const messages = [
        {
          id: 'u1',
          role: 'user' as const,
          parts: [{ type: 'text' as const, text: 'Hi' }],
        },
        {
          id: 'a1',
          role: 'assistant' as const,
          parts: [{ type: 'text' as const, text: 'Old answer' }],
        },
        {
          id: 'u2',
          role: 'user' as const,
          parts: [{ type: 'text' as const, text: 'More' }],
        },
      ];
      const { rerender } = render(
        <ChatMessages {...baseProps} status="submitted" messages={messages} />
      );
      rerender(
        <ChatMessages {...baseProps} status="ready" messages={messages} />
      );

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('');
    });

    test('lets the reply announcement be customized from the message', () => {
      const messages = [
        {
          id: 'a',
          role: 'assistant' as const,
          parts: [{ type: 'text' as const, text: 'C# **rocks**' }],
        },
      ];
      const props = {
        ...baseProps,
        messages,
        translations: {
          responseCompleteStatusText: ({
            message,
          }: {
            message: ChatMessageBase;
          }) => `Said: ${getTextContent(message)}`,
        },
      };
      const { rerender } = render(
        <ChatMessages {...props} status="streaming" />
      );
      rerender(<ChatMessages {...props} status="ready" />);

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Said: C# **rocks**');
    });

    test('announces a request already in flight on mount', () => {
      const { rerender } = render(
        <ChatMessages {...baseProps} status="submitted" messages={[]} />
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Responding…');

      rerender(
        <ChatMessages {...baseProps} status="streaming" messages={[]} />
      );
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Responding…');
    });

    test('stays silent when a request ends without a reply', () => {
      // A resume with no stream to reconnect to goes `submitted` → `ready`
      // and leaves the restored history untouched.
      const messages = [
        {
          id: 'a',
          role: 'assistant' as const,
          parts: [{ type: 'text' as const, text: 'Old answer' }],
        },
      ];
      const { rerender } = render(
        <ChatMessages {...baseProps} status="submitted" messages={messages} />
      );
      rerender(
        <ChatMessages {...baseProps} status="ready" messages={messages} />
      );

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('');
    });

    test('announces a reply that a resumed request continues', () => {
      const message = {
        id: 'a',
        role: 'assistant' as const,
        parts: [{ type: 'text' as const, text: 'Partial' }],
      };
      const { rerender } = render(
        <ChatMessages {...baseProps} status="submitted" messages={[message]} />
      );
      const continued = [
        { ...message, parts: [{ type: 'text' as const, text: 'Full' }] },
      ];
      rerender(
        <ChatMessages {...baseProps} status="streaming" messages={continued} />
      );
      rerender(
        <ChatMessages {...baseProps} status="ready" messages={continued} />
      );

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Reply received.');
    });

    test('stays silent for an error that predates the mount', () => {
      render(
        <ChatMessages
          {...baseProps}
          status="error"
          error={new Error('nope')}
          messages={[]}
        />
      );

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('');
    });

    test('clears the reply announcement when the history is cleared', () => {
      const messages = [
        {
          id: 'a',
          role: 'assistant' as const,
          parts: [{ type: 'text' as const, text: 'Secret' }],
        },
      ];
      const props = {
        ...baseProps,
        translations: {
          responseCompleteStatusText: ({
            message,
          }: {
            message: ChatMessageBase;
          }) => `Said: ${getTextContent(message)}`,
        },
      };
      const { rerender } = render(
        <ChatMessages {...props} status="streaming" messages={messages} />
      );
      rerender(<ChatMessages {...props} status="ready" messages={messages} />);
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Said: Secret');

      rerender(<ChatMessages {...props} status="ready" messages={[]} />);
      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('');
    });

    test('announces errors', () => {
      const { rerender } = render(
        <ChatMessages {...baseProps} status="submitted" messages={[]} />
      );
      rerender(
        <ChatMessages
          {...baseProps}
          status="error"
          error={new Error('nope')}
          messages={[]}
        />
      );

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Sorry, something went wrong. Please try again.');
    });

    test('uses custom announcement translations', () => {
      const { rerender } = render(
        <ChatMessages
          {...baseProps}
          status="ready"
          messages={[]}
          translations={{
            respondingStatusText: 'Un moment…',
            conversationLabel: 'Gesprek',
          }}
        />
      );
      rerender(
        <ChatMessages
          {...baseProps}
          status="submitted"
          messages={[]}
          translations={{
            respondingStatusText: 'Un moment…',
            conversationLabel: 'Gesprek',
          }}
        />
      );

      expect(
        document.querySelector('.ais-ChatMessages-status')
      ).toHaveTextContent('Un moment…');
      expect(screen.getByRole('region', { name: 'Gesprek' })).toBeTruthy();
    });

    test('sets aria-busy while loading', () => {
      const { container } = render(
        <ChatMessages {...baseProps} status="submitted" messages={[]} />
      );

      expect(
        container.querySelector('.ais-ChatMessages-scroll')
      ).toHaveAttribute('aria-busy', 'true');
    });

    test('keeps aria-busy set while a suppressed loader hides progress', () => {
      // The history keeps updating even when the loader is overridden away, so the
      // busy state follows the turn rather than the loader.
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={assistant([pendingTool])}
          shouldShowLoader={() => false}
        />
      );

      expect(loader(container)).toBeNull();
      expect(
        container.querySelector('.ais-ChatMessages-scroll')
      ).toHaveAttribute('aria-busy', 'true');
    });

    describe('with timers', () => {
      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      // Arms the delay; the turn's first loader is always immediate.
      function renderAfterFirstCycle() {
        const utils = render(
          <ChatMessages {...baseProps} status="streaming" messages={[]} />
        );

        expect(loader(utils.container)).not.toBeNull();

        utils.rerender(
          <ChatMessages
            {...baseProps}
            status="streaming"
            messages={assistant([
              { type: 'text', text: 'Working on it.', state: 'done' },
            ])}
          />
        );
        act(() => {
          jest.advanceTimersByTime(200);
        });

        expect(loader(utils.container)).toBeNull();

        return utils;
      }

      test('keeps the loader up after streaming starts before the assistant message exists', () => {
        // `processStream` sets `streaming` before the `start` chunk pushes the
        // assistant. The last message is still the user's, and its text must
        // not be read as the answer.
        const user = {
          role: 'user' as const,
          id: '1',
          parts: [{ type: 'text' as const, text: 'hello' }],
        };

        const { container, rerender } = render(
          <ChatMessages {...baseProps} status="submitted" messages={[user]} />
        );

        expect(loader(container)).not.toBeNull();

        rerender(
          <ChatMessages {...baseProps} status="streaming" messages={[user]} />
        );

        act(() => {
          jest.advanceTimersByTime(200);
        });

        expect(loader(container)).not.toBeNull();
      });

      test('holds the loader briefly so it cannot flash', () => {
        const { container, rerender } = render(
          <ChatMessages {...baseProps} status="submitted" messages={[]} />
        );

        expect(loader(container)).not.toBeNull();

        // Without the hold this is a one-frame flash.
        rerender(
          <ChatMessages
            {...baseProps}
            status="streaming"
            messages={assistant([
              { type: 'text', text: 'H', state: 'streaming' },
            ])}
          />
        );

        expect(loader(container)).not.toBeNull();

        act(() => {
          jest.advanceTimersByTime(200);
        });

        expect(loader(container)).toBeNull();
      });

      test('does not bring the loader back for a gap between steps', () => {
        const { container, rerender } = renderAfterFirstCycle();

        // All within the delay, so the loader never returns.
        rerender(
          <ChatMessages
            {...baseProps}
            status="streaming"
            messages={assistant([
              { type: 'text', text: 'Working on it.', state: 'done' },
              { type: 'step-start' },
              pendingTool,
            ])}
          />
        );

        expect(loader(container)).toBeNull();

        act(() => {
          jest.advanceTimersByTime(100);
        });
        rerender(
          <ChatMessages
            {...baseProps}
            status="streaming"
            messages={assistant([
              { type: 'text', text: 'Working on it.', state: 'done' },
              { type: 'step-start' },
              { ...pendingTool, state: 'output-available', output: {} },
              { type: 'text', text: 'Found it.', state: 'streaming' },
            ])}
          />
        );
        act(() => {
          jest.advanceTimersByTime(1000);
        });

        expect(loader(container)).toBeNull();
      });

      test('brings the loader back for a wait that lasts', () => {
        const { container, rerender } = renderAfterFirstCycle();

        rerender(
          <ChatMessages
            {...baseProps}
            status="streaming"
            messages={assistant([
              { type: 'text', text: 'Working on it.', state: 'done' },
              pendingTool,
            ])}
          />
        );

        expect(loader(container)).toBeNull();

        act(() => {
          jest.advanceTimersByTime(250);
        });

        expect(loader(container)).not.toBeNull();
      });

      test("starts the next turn's loader immediately", () => {
        const answer = {
          role: 'assistant' as const,
          id: '1',
          parts: [
            { type: 'text' as const, text: 'Done.', state: 'done' as const },
          ],
        };

        // The loader is still up when the turn ends, so the turn's end is what
        // hides it. That hide must not arm the delay for the next turn.
        const { container, rerender } = render(
          <ChatMessages {...baseProps} status="submitted" messages={[]} />
        );

        expect(loader(container)).not.toBeNull();

        rerender(
          <ChatMessages {...baseProps} status="ready" messages={[answer]} />
        );

        expect(loader(container)).toBeNull();

        rerender(
          <ChatMessages
            {...baseProps}
            status="submitted"
            messages={[
              answer,
              {
                role: 'user' as const,
                id: '2',
                parts: [{ type: 'text' as const, text: 'More?' }],
              },
            ]}
          />
        );

        expect(loader(container)).not.toBeNull();
      });

      test('hides the loader as soon as the turn ends', () => {
        const { container, rerender } = render(
          <ChatMessages {...baseProps} status="submitted" messages={[]} />
        );

        expect(loader(container)).not.toBeNull();

        rerender(
          <ChatMessages
            {...baseProps}
            status="ready"
            messages={assistant([{ type: 'text', text: 'Done.' }])}
          />
        );

        expect(loader(container)).toBeNull();
      });
    });
  });

  describe('loader customization', () => {
    const baseProps = {
      indexUiState: {},
      setIndexUiState: jest.fn(),
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    };

    const searchingMessages = [
      {
        role: 'assistant' as const,
        id: '1',
        parts: [
          {
            type: 'tool-some_tool' as const,
            toolCallId: '1',
            input: undefined,
            state: 'input-streaming' as const,
          },
        ],
      },
    ];

    test('leaves the loader message unset while the turn has none', () => {
      const LoaderComponent = jest.fn(() => <span>Loading</span>);

      // `submitted` still shows the user's own message, which the loader does
      // not belong to.
      render(
        <ChatMessages
          {...baseProps}
          status="submitted"
          messages={[
            {
              role: 'user' as const,
              id: '1',
              parts: [{ type: 'text' as const, text: 'Hi' }],
            },
          ]}
          loaderComponent={LoaderComponent}
        />
      );

      expect(LoaderComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          context: expect.objectContaining({
            phase: 'submitted',
            message: undefined,
          }),
        }),
        {}
      );
    });

    test('passes the turn context to a custom loader', () => {
      const LoaderComponent = jest.fn(() => <span>Loading</span>);

      render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={searchingMessages}
          loaderComponent={LoaderComponent}
        />
      );

      expect(LoaderComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          context: expect.objectContaining({
            status: 'streaming',
            phase: 'tool',
            message: searchingMessages[0],
            messages: searchingMessages,
          }),
        }),
        {}
      );
    });

    test('resolves loaderText against the turn context', () => {
      render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={searchingMessages}
          translations={{
            loaderText: ({ phase }) =>
              phase === 'tool' ? 'Searching…' : 'Thinking…',
          }}
        />
      );

      expect(screen.getByText('Searching…')).toBeInTheDocument();
    });

    test('lets shouldShowLoader narrow the built-in decision', () => {
      const shouldShowLoader = jest.fn(({ defaultValue, phase }) => {
        return defaultValue && phase !== 'tool';
      });

      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={searchingMessages}
          shouldShowLoader={shouldShowLoader}
        />
      );

      expect(shouldShowLoader).toHaveBeenCalledWith(
        expect.objectContaining({ defaultValue: true, phase: 'tool' })
      );
      expect(container.querySelector('.ais-ChatMessageLoader')).toBeNull();
    });

    test('renders the loader inside the streaming message when inline', () => {
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={searchingMessages}
          loaderPosition="message-inline"
        />
      );

      const message = container.querySelector('.ais-ChatMessage-message')!;

      expect(
        message.querySelector('.ais-ChatMessageLoader--inline')
      ).not.toBeNull();
      expect(container.querySelectorAll('.ais-ChatMessageLoader')).toHaveLength(
        1
      );
    });

    test('falls back to its own row when there is no message to host it', () => {
      // Right after submitting there is no assistant message to host it.
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="submitted"
          messages={[{ role: 'user', id: '1', parts: [] }]}
          loaderPosition="message-inline"
        />
      );

      expect(
        container.querySelector('.ais-ChatMessageLoader--inline')
      ).toBeNull();
      expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();
    });

    test('does not render an empty assistant placeholder next to the loader', () => {
      // AbstractChat pushes `{ role: 'assistant', parts: [] }` on the stream
      // `start` chunk, before any part exists. That row must not sit above
      // the messages-end loader — it is an empty article plus a flex gap.
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={[
            {
              role: 'user',
              id: '1',
              parts: [{ type: 'text', text: 'hello' }],
            },
            { role: 'assistant', id: '2', parts: [] },
          ]}
        />
      );

      expect(
        container.querySelector('article[data-role="assistant"]')
      ).toBeNull();
      expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();
    });

    test('does not render an assistant row for an unwritten text part next to the loader', () => {
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={[
            {
              role: 'user',
              id: '1',
              parts: [{ type: 'text', text: 'hello' }],
            },
            {
              role: 'assistant',
              id: '2',
              parts: [{ type: 'text', text: '', state: 'streaming' }],
            },
          ]}
        />
      );

      expect(
        container.querySelector('article[data-role="assistant"]')
      ).toBeNull();
      expect(container.querySelector('.ais-ChatMessageLoader')).not.toBeNull();
    });

    test('does not render an assistant row for a turn that ended without content', () => {
      // The widget passes a suggestions element for every settled turn, and the
      // default actions come with every assistant row — neither is a reason to
      // keep an empty article (and its avatar) on screen for good.
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="ready"
          messages={[
            {
              role: 'user',
              id: '1',
              parts: [{ type: 'text', text: 'hello' }],
            },
            { role: 'assistant', id: '2', parts: [{ type: 'step-start' }] },
          ]}
          suggestionsElement={<span className="suggestions" />}
        />
      );

      expect(
        container.querySelector('article[data-role="assistant"]')
      ).toBeNull();
      expect(container.querySelector('.ais-ChatMessage-action')).toBeNull();
      expect(container.querySelector('.suggestions')).not.toBeNull();
    });
  });

  describe('suggestions visibility', () => {
    const baseProps = {
      indexUiState: {},
      setIndexUiState: jest.fn(),
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    };

    const answered = [
      {
        role: 'assistant' as const,
        id: '1',
        parts: [
          {
            type: 'text' as const,
            text: 'Here you go.',
            state: 'done' as const,
          },
        ],
      },
    ];

    test('waits for the turn to settle before mounting suggestions', () => {
      const { container, rerender } = render(
        <ChatMessages
          {...baseProps}
          status="streaming"
          messages={answered}
          suggestionsElement={<span className="suggestions" />}
        />
      );

      expect(container.querySelector('.suggestions')).toBeNull();

      rerender(
        <ChatMessages
          {...baseProps}
          status="ready"
          messages={answered}
          suggestionsElement={<span className="suggestions" />}
        />
      );

      expect(container.querySelector('.suggestions')).not.toBeNull();
    });
  });

  test('forwards context to overridable components', () => {
    const Loader = jest.fn(() => <span>Loader</span>);
    const setIndexUiState = jest.fn();
    const onClose = jest.fn();
    const sendMessage = jest.fn();
    const setInput = jest.fn();
    const messages = [
      {
        role: 'assistant' as const,
        id: '1',
        parts: [{ type: 'text' as const, text: 'Working on it' }],
      },
    ];

    render(
      <ChatMessages
        messages={messages}
        status="submitted"
        indexUiState={{ query: 'shoes' }}
        setIndexUiState={setIndexUiState}
        tools={{}}
        onReload={jest.fn()}
        onClose={onClose}
        sendMessage={sendMessage}
        setInput={setInput}
        loaderComponent={Loader}
      />
    );

    expect(Loader).toHaveBeenCalledWith(
      expect.objectContaining({
        context: expect.objectContaining({
          messages,
          status: 'submitted',
          error: undefined,
          isClearing: false,
          activePart: { type: 'text', text: 'Working on it' },
          tools: {},
          sendMessage,
          setInput,
          onClose,
        }),
      }),
      {}
    );
  });

  test('clears activePart once the response settles', () => {
    const Message = jest.fn(() => <span>Message</span>);
    const messages = [
      {
        role: 'assistant' as const,
        id: '1',
        parts: [{ type: 'text' as const, text: 'Done' }],
      },
    ];

    render(
      <ChatMessages
        messages={messages}
        status="ready"
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        messageComponent={Message}
      />
    );

    expect(Message).toHaveBeenCalledWith(
      expect.objectContaining({
        context: expect.objectContaining({
          status: 'ready',
          activePart: undefined,
        }),
      }),
      {}
    );
  });

  test('leaves activePart unset until the assistant produces a part', () => {
    const Message = jest.fn(() => <span>Message</span>);
    const messages = [
      {
        role: 'user' as const,
        id: '1',
        parts: [{ type: 'text' as const, text: 'Find me shoes' }],
      },
    ];

    render(
      <ChatMessages
        messages={messages}
        status="submitted"
        indexUiState={{}}
        setIndexUiState={jest.fn()}
        tools={{}}
        onReload={jest.fn()}
        onClose={jest.fn()}
        messageComponent={Message}
      />
    );

    expect(Message).toHaveBeenCalledWith(
      expect.objectContaining({
        context: expect.objectContaining({
          status: 'submitted',
          activePart: undefined,
        }),
      }),
      {}
    );
  });
  describe('queued messages', () => {
    const messages: ChatMessageBase[] = [
      { id: '1', role: 'user', parts: [{ type: 'text', text: 'first' }] },
      {
        id: '2',
        role: 'assistant',
        parts: [{ type: 'text', text: 'Answering…' }],
      },
    ];
    const baseProps = {
      messages,
      status: 'streaming' as const,
      indexUiState: {},
      setIndexUiState: jest.fn(),
      tools: {},
      onReload: jest.fn(),
      onClose: jest.fn(),
    };

    // Removes the message from the list, like the chat does.
    function QueueHarness({ initialQueue }: { initialQueue: string[] }) {
      const [queue, setQueue] = useState(initialQueue);

      return (
        <div className="ais-Chat">
          <ChatMessages
            {...baseProps}
            queuedMessages={queue.map((text) => ({ id: text, text }))}
            onRemoveQueuedMessage={(id) =>
              setQueue((current) => current.filter((text) => text !== id))
            }
          />
          <textarea className="ais-ChatPrompt-textarea" />
        </div>
      );
    }

    const getRemoveButton = (text: string) =>
      screen.getByRole('button', { name: `Remove queued message: ${text}` });

    test('renders each queued message as a greyed user bubble at the end of the log', () => {
      const { container } = render(
        <ChatMessages
          {...baseProps}
          status="error"
          error={new Error('failed')}
          queuedMessages={[
            { id: 'q1', text: 'second' },
            { id: 'q2', text: 'third' },
          ]}
          onRemoveQueuedMessage={jest.fn()}
        />
      );

      const content = container.querySelector(
        '[role="log"] .ais-ChatMessages-content'
      )!;
      const queued = Array.from(
        container.querySelectorAll('.ais-ChatMessage--queued')
      );

      expect(Array.from(content.children).slice(-2)).toEqual(queued);
      expect(
        queued.map((bubble) => [
          bubble.className,
          bubble.getAttribute('data-role'),
          bubble.querySelector('.ais-ChatMessage-message')!.textContent,
        ])
      ).toEqual([
        [
          'ais-ChatMessage ais-ChatMessage--right ais-ChatMessage--neutral ais-ChatMessage--queued',
          'user',
          'second',
        ],
        [
          'ais-ChatMessage ais-ChatMessage--right ais-ChatMessage--neutral ais-ChatMessage--queued',
          'user',
          'third',
        ],
      ]);
    });

    test('says in text that a message is queued', () => {
      const { container, rerender } = render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
        />
      );

      const bubble = container.querySelector('.ais-ChatMessage--queued')!;
      expect(
        bubble.querySelector('.ais-ChatMessage-leading')
      ).toHaveTextContent('Queued');
      // The state comes before the message it describes.
      expect(bubble.textContent).toBe('Queuedsecond');

      rerender(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          translations={{ queuedMessageStatusText: 'En attente' }}
        />
      );

      expect(
        container.querySelector(
          '.ais-ChatMessage--queued .ais-ChatMessage-leading'
        )
      ).toHaveTextContent('En attente');
    });

    test('names the message in the remove button and removes it by id', () => {
      const onRemoveQueuedMessage = jest.fn();
      const { container } = render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[
            { id: 'q1', text: 'second' },
            { id: 'q2', text: 'third' },
          ]}
          onRemoveQueuedMessage={onRemoveQueuedMessage}
        />
      );

      expect(
        Array.from(
          container.querySelectorAll('.ais-ChatMessage-removeQueued')
        ).map((button) => button.getAttribute('aria-label'))
      ).toEqual([
        'Remove queued message: second',
        'Remove queued message: third',
      ]);

      getRemoveButton('third').click();

      expect(onRemoveQueuedMessage).toHaveBeenCalledTimes(1);
      expect(onRemoveQueuedMessage).toHaveBeenCalledWith('q2');
    });

    test('takes the remove label from the translations', () => {
      const { container, rerender } = render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          translations={{ removeQueuedMessageLabel: 'Discard' }}
        />
      );

      expect(
        container.querySelector('.ais-ChatMessage-removeQueued')
      ).toHaveAttribute('aria-label', 'Discard');

      rerender(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          translations={{
            removeQueuedMessageLabel: ({ text }) => `Discard "${text}"`,
          }}
        />
      );

      expect(
        container.querySelector('.ais-ChatMessage-removeQueued')
      ).toHaveAttribute('aria-label', 'Discard "second"');
    });

    test('names the message in the send now button and sends it by id', async () => {
      const onSendQueuedMessageNow = jest.fn();
      const { container } = render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[
            { id: 'q1', text: 'second' },
            { id: 'q2', text: 'third' },
          ]}
          onSendQueuedMessageNow={onSendQueuedMessageNow}
        />
      );

      expect(
        Array.from(
          container.querySelectorAll('.ais-ChatMessage-sendQueuedNow')
        ).map((button) => button.getAttribute('aria-label'))
      ).toEqual([
        'Send queued message now: second',
        'Send queued message now: third',
      ]);

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: third' })
          .click();
      });

      expect(onSendQueuedMessageNow).toHaveBeenCalledTimes(1);
      expect(onSendQueuedMessageNow).toHaveBeenCalledWith('q2');

      await waitFor(() =>
        expect(screen.getByText('Queued message sent.')).toBeInTheDocument()
      );
      expect(
        screen.getByText('Queued message sent.').closest('[role="status"]')
      ).toHaveAttribute('aria-live', 'polite');
    });

    test('takes the send now label and notice from the translations', async () => {
      render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          onSendQueuedMessageNow={jest.fn()}
          translations={{
            sendQueuedMessageNowLabel: ({ text }) => `Envoyer "${text}"`,
            queuedMessageSentText: 'Message envoyé.',
          }}
        />
      );

      act(() => {
        screen.getByRole('button', { name: 'Envoyer "second"' }).click();
      });

      await waitFor(() =>
        expect(screen.getByText('Message envoyé.')).toBeInTheDocument()
      );
    });

    test('shows only the remove control when send now is not wired', () => {
      render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          onRemoveQueuedMessage={jest.fn()}
        />
      );

      expect(
        screen.queryByRole('button', { name: /Send queued message now/ })
      ).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Remove queued message: second' })
      ).toBeInTheDocument();
    });

    test('renders the send now control before the remove control', () => {
      const { container } = render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          onSendQueuedMessageNow={jest.fn()}
          onRemoveQueuedMessage={jest.fn()}
        />
      );

      const bubble = container.querySelector('.ais-ChatMessage--queued')!;
      const buttons = Array.from(bubble.querySelectorAll('button'));
      expect(buttons).toHaveLength(2);
      expect(buttons[0]).toHaveClass('ais-ChatMessage-sendQueuedNow');
      expect(buttons[1]).toHaveClass('ais-ChatMessage-removeQueued');
    });

    test('keeps the queued status region mounted while its text changes', async () => {
      const { container } = render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          onSendQueuedMessageNow={jest.fn()}
        />
      );
      const getStatusRegions = () =>
        Array.from(container.querySelectorAll('.ais-ChatMessages-status'));
      expect(getStatusRegions()).toHaveLength(2);
      const queuedStatus = getStatusRegions()[1];
      expect(queuedStatus).toHaveAttribute('role', 'status');
      expect(queuedStatus).toHaveTextContent('');

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: second' })
          .click();
      });

      await waitFor(() =>
        expect(queuedStatus).toHaveTextContent('Queued message sent.')
      );
      expect(getStatusRegions()[1]).toBe(queuedStatus);
    });

    test('moves focus to the next send now button after sending one', () => {
      function SendNowHarness() {
        const [queue, setQueue] = useState(['second', 'third']);

        return (
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={queue.map((text) => ({ id: text, text }))}
              onSendQueuedMessageNow={(id) =>
                setQueue((current) => current.filter((text) => text !== id))
              }
            />
            <textarea className="ais-ChatPrompt-textarea" />
          </div>
        );
      }

      render(<SendNowHarness />);

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: second' })
          .click();
      });

      expect(screen.queryByText('second')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Send queued message now: third' })
      ).toHaveFocus();
    });

    test('moves focus to the previous send now button when the last one is sent', () => {
      function SendNowHarness() {
        const [queue, setQueue] = useState(['second', 'third']);

        return (
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={queue.map((text) => ({ id: text, text }))}
              onSendQueuedMessageNow={(id) =>
                setQueue((current) => current.filter((text) => text !== id))
              }
            />
            <textarea className="ais-ChatPrompt-textarea" />
          </div>
        );
      }

      render(<SendNowHarness />);

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: third' })
          .click();
      });

      expect(
        screen.getByRole('button', { name: 'Send queued message now: second' })
      ).toHaveFocus();
    });

    test('ignores the second click of a double click on Send now', () => {
      jest.useFakeTimers();
      try {
        const onSendQueuedMessageNow = jest.fn();
        const { container } = render(
          <ChatMessages
            {...baseProps}
            queuedMessages={[
              { id: 'q1', text: 'second' },
              { id: 'q2', text: 'third' },
            ]}
            onSendQueuedMessageNow={onSendQueuedMessageNow}
          />
        );
        const removeSecond = getRemoveButton('second');
        removeSecond.focus();
        const sendNowSecond = screen.getByRole('button', {
          name: 'Send queued message now: second',
        });

        act(() => {
          sendNowSecond.dispatchEvent(
            new MouseEvent('click', {
              bubbles: true,
              cancelable: true,
              detail: 2,
            })
          );
        });
        act(() => {
          jest.advanceTimersByTime(1000);
        });

        expect(onSendQueuedMessageNow).not.toHaveBeenCalled();
        expect(removeSecond).toHaveFocus();
        const queuedStatus = container.querySelectorAll(
          '.ais-ChatMessages-status'
        )[1];
        expect(queuedStatus).toHaveTextContent('');
        expect(screen.queryByText('Queued message sent.')).toBeNull();
      } finally {
        jest.useRealTimers();
      }
    });

    test('ignores a held Enter on Send now while a single Enter still activates it', () => {
      const onSendQueuedMessageNow = jest.fn();
      render(
        <ChatMessages
          {...baseProps}
          queuedMessages={[{ id: 'q1', text: 'second' }]}
          onSendQueuedMessageNow={onSendQueuedMessageNow}
        />
      );
      const sendNowSecond = screen.getByRole('button', {
        name: 'Send queued message now: second',
      });

      const repeated = new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        sendNowSecond.dispatchEvent(repeated);
      });

      expect(repeated.defaultPrevented).toBe(true);
      expect(onSendQueuedMessageNow).not.toHaveBeenCalled();

      const single = new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: false,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        sendNowSecond.dispatchEvent(single);
      });
      expect(single.defaultPrevented).toBe(false);

      act(() => {
        sendNowSecond.click();
      });
      expect(onSendQueuedMessageNow).toHaveBeenCalledTimes(1);
      expect(onSendQueuedMessageNow).toHaveBeenCalledWith('q1');
    });

    test('ignores a held Enter on the composer after Send now moves focus there', () => {
      const onSubmit = jest.fn();

      function SingleQueueHarness() {
        const [queue, setQueue] = useState(['second']);

        return (
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={queue.map((text) => ({ id: text, text }))}
              onSendQueuedMessageNow={(id) =>
                setQueue((current) => current.filter((text) => text !== id))
              }
            />
            <textarea
              className="ais-ChatPrompt-textarea"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  onSubmit(event);
                }
              }}
            />
          </div>
        );
      }

      render(<SingleQueueHarness />);
      const sendNowSecond = screen.getByRole('button', {
        name: 'Send queued message now: second',
      });
      sendNowSecond.focus();
      act(() => {
        sendNowSecond.click();
      });
      const textarea = document.querySelector(
        '.ais-ChatPrompt-textarea'
      ) as HTMLTextAreaElement;
      expect(textarea).toHaveFocus();

      const repeated = new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        textarea.dispatchEvent(repeated);
      });

      expect(repeated.defaultPrevented).toBe(true);
      expect(onSubmit).not.toHaveBeenCalled();

      act(() => {
        textarea.dispatchEvent(
          new KeyboardEvent('keyup', {
            key: 'Enter',
            bubbles: true,
            cancelable: true,
          })
        );
      });
      const repeatedAfterRelease = new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        textarea.dispatchEvent(repeatedAfterRelease);
      });
      expect(repeatedAfterRelease.defaultPrevented).toBe(false);
      expect(onSubmit).toHaveBeenCalledTimes(1);

      const single = new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: false,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        textarea.dispatchEvent(single);
      });

      expect(single.defaultPrevented).toBe(false);
      expect(onSubmit).toHaveBeenCalledTimes(2);
    });

    test('moves focus to the composer when a drain removes the focused queued control', async () => {
      const onSendQueuedMessageNow = jest.fn();
      const { rerender } = render(
        <div className="ais-Chat">
          <ChatMessages
            {...baseProps}
            queuedMessages={[
              { id: 'q1', text: 'second' },
              { id: 'q2', text: 'third' },
            ]}
            onSendQueuedMessageNow={onSendQueuedMessageNow}
          />
          <textarea className="ais-ChatPrompt-textarea" />
        </div>
      );

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: second' })
          .click();
      });
      const third = screen.getByRole('button', {
        name: 'Send queued message now: third',
      });
      expect(third).toHaveFocus();
      await act(async () => {
        await Promise.resolve();
      });

      rerender(
        <div className="ais-Chat">
          <ChatMessages
            {...baseProps}
            queuedMessages={[{ id: 'q1', text: 'second' }]}
            onSendQueuedMessageNow={onSendQueuedMessageNow}
          />
          <textarea className="ais-ChatPrompt-textarea" />
        </div>
      );

      expect(third.isConnected).toBe(false);
      expect(document.querySelector('.ais-ChatPrompt-textarea')).toHaveFocus();
    });

    test('ignores a held Enter on the composer after a drain removes the focused queued control', () => {
      const onSubmit = jest.fn();
      const renderView = (
        queuedMessages: Array<{ id: string; text: string }>
      ) => (
        <div className="ais-Chat">
          <ChatMessages
            {...baseProps}
            queuedMessages={queuedMessages}
            onSendQueuedMessageNow={jest.fn()}
          />
          <textarea
            className="ais-ChatPrompt-textarea"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                onSubmit(event);
              }
            }}
          />
        </div>
      );

      const { rerender } = render(
        renderView([
          { id: 'q1', text: 'second' },
          { id: 'q2', text: 'third' },
        ])
      );
      const third = screen.getByRole('button', {
        name: 'Send queued message now: third',
      });
      third.focus();

      rerender(renderView([{ id: 'q1', text: 'second' }]));

      expect(third.isConnected).toBe(false);
      const textarea = document.querySelector(
        '.ais-ChatPrompt-textarea'
      ) as HTMLTextAreaElement;
      expect(textarea).toHaveFocus();

      const repeated = new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        textarea.dispatchEvent(repeated);
      });

      expect(repeated.defaultPrevented).toBe(true);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('moves focus to the composer of the chat that owned a removed queued control', async () => {
      const renderTwoChats = (secondQueued: boolean) => (
        <div>
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={[{ id: 'q1', text: 'first queued' }]}
              onSendQueuedMessageNow={jest.fn()}
            />
            <textarea
              className="ais-ChatPrompt-textarea"
              data-testid="first-composer"
            />
          </div>
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={
                secondQueued ? [{ id: 'q2', text: 'second queued' }] : []
              }
              onSendQueuedMessageNow={jest.fn()}
            />
            <textarea
              className="ais-ChatPrompt-textarea"
              data-testid="second-composer"
            />
          </div>
        </div>
      );

      const { rerender } = render(renderTwoChats(true));
      const secondButton = screen.getByRole('button', {
        name: 'Send queued message now: second queued',
      });
      secondButton.focus();
      expect(secondButton).toHaveFocus();
      await act(async () => {
        await Promise.resolve();
      });

      rerender(renderTwoChats(false));

      expect(secondButton.isConnected).toBe(false);
      expect(screen.getByTestId('second-composer')).toHaveFocus();
      expect(screen.getByTestId('first-composer')).not.toHaveFocus();
    });

    test('leaves focus alone when the user moved it before a queued control is removed', async () => {
      const onSendQueuedMessageNow = jest.fn();
      const { rerender } = render(
        <div>
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={[
                { id: 'q1', text: 'second' },
                { id: 'q2', text: 'third' },
              ]}
              onSendQueuedMessageNow={onSendQueuedMessageNow}
            />
            <textarea className="ais-ChatPrompt-textarea" />
          </div>
          <input data-testid="elsewhere" />
        </div>
      );

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: second' })
          .click();
      });
      const third = screen.getByRole('button', {
        name: 'Send queued message now: third',
      });
      expect(third).toHaveFocus();
      const elsewhere = screen.getByTestId('elsewhere');
      elsewhere.focus();
      await act(async () => {
        await Promise.resolve();
      });

      rerender(
        <div>
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={[{ id: 'q1', text: 'second' }]}
              onSendQueuedMessageNow={onSendQueuedMessageNow}
            />
            <textarea className="ais-ChatPrompt-textarea" />
          </div>
          <input data-testid="elsewhere" />
        </div>
      );

      expect(third.isConnected).toBe(false);
      expect(elsewhere).toHaveFocus();
    });

    test('moves focus to the composer when the only queued message is sent', () => {
      function SingleQueueHarness() {
        const [queue, setQueue] = useState(['second']);

        return (
          <div className="ais-Chat">
            <ChatMessages
              {...baseProps}
              queuedMessages={queue.map((text) => ({ id: text, text }))}
              onSendQueuedMessageNow={(id) =>
                setQueue((current) => current.filter((text) => text !== id))
              }
            />
            <textarea className="ais-ChatPrompt-textarea" />
          </div>
        );
      }

      const { container } = render(<SingleQueueHarness />);

      act(() => {
        screen
          .getByRole('button', { name: 'Send queued message now: second' })
          .click();
      });

      expect(container.querySelector('.ais-ChatMessage--queued')).toBeNull();
      expect(container.querySelector('textarea')).toHaveFocus();
    });

    test('moves focus to the next queued message after a removal', () => {
      render(<QueueHarness initialQueue={['second', 'third', 'fourth']} />);

      act(() => {
        getRemoveButton('third').click();
      });

      expect(screen.queryByText('third')).toBeNull();
      expect(getRemoveButton('fourth')).toHaveFocus();
    });

    test('moves focus to the previous queued message when the last one is removed', () => {
      render(<QueueHarness initialQueue={['second', 'third']} />);

      act(() => {
        getRemoveButton('third').click();
      });

      expect(getRemoveButton('second')).toHaveFocus();
    });

    test('moves focus to the composer when the only queued message is removed', () => {
      const { container } = render(<QueueHarness initialQueue={['second']} />);

      act(() => {
        getRemoveButton('second').click();
      });

      expect(container.querySelector('.ais-ChatMessage--queued')).toBeNull();
      expect(container.querySelector('textarea')).toHaveFocus();
    });

    test('keeps focus on a remove button while the reply streams', () => {
      const queuedMessages = [{ id: 'q1', text: 'second' }];
      const { rerender } = render(
        <ChatMessages {...baseProps} queuedMessages={queuedMessages} />
      );
      const button = getRemoveButton('second');
      button.focus();

      rerender(
        <ChatMessages
          {...baseProps}
          messages={[
            messages[0],
            {
              id: '2',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Answering… more' }],
            },
          ]}
          queuedMessages={queuedMessages}
        />
      );

      expect(getRemoveButton('second')).toBe(button);
      expect(button).toHaveFocus();
    });

    test('shows "Message queued" for a prompt shortcut', () => {
      const { container } = render(
        <ChatMessages {...baseProps} queuedMessages={[{ id: 'q1' }]} />
      );

      expect(
        container.querySelector(
          '.ais-ChatMessage--queued .ais-ChatMessage-message'
        )
      ).toHaveTextContent('Message queued');
      expect(
        container.querySelector('.ais-ChatMessage-removeQueued')
      ).toHaveAttribute('aria-label', 'Remove queued message: Message queued');
    });

    test('renders nothing extra without queued messages', () => {
      const { container } = render(<ChatMessages {...baseProps} />);

      expect(container.querySelector('.ais-ChatMessage--queued')).toBeNull();
    });

    describe('queued message announcement timers', () => {
      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      function renderQueued() {
        return render(
          <ChatMessages
            {...baseProps}
            queuedMessages={[{ id: 'q1', text: 'second' }]}
            onSendQueuedMessageNow={jest.fn()}
          />
        );
      }

      const clickSendNow = () => {
        act(() => {
          screen
            .getByRole('button', { name: 'Send queued message now: second' })
            .click();
        });
      };

      test('clears a pending announcement on unmount', () => {
        const { unmount } = renderQueued();
        clickSendNow();
        expect(jest.getTimerCount()).toBe(1);

        unmount();

        expect(jest.getTimerCount()).toBe(0);
        act(() => {
          jest.advanceTimersByTime(1000);
        });
      });

      test('keeps the announcement when send now is clicked again before it shows', () => {
        const { container } = renderQueued();
        const status = container.querySelectorAll(
          '.ais-ChatMessages-status'
        )[1];

        act(() => {
          const button = screen.getByRole('button', {
            name: 'Send queued message now: second',
          });
          button.click();
          button.click();
        });
        expect(jest.getTimerCount()).toBe(1);

        act(() => {
          jest.advanceTimersByTime(0);
        });
        expect(status).toHaveTextContent('Queued message sent.');

        act(() => {
          jest.advanceTimersByTime(1000);
        });
        expect(status).toHaveTextContent('');
      });

      test('announces again after a click inside the notice window', () => {
        const { container } = renderQueued();
        const status = container.querySelectorAll(
          '.ais-ChatMessages-status'
        )[1];

        clickSendNow();
        act(() => {
          jest.advanceTimersByTime(0);
        });
        expect(status).toHaveTextContent('Queued message sent.');

        act(() => {
          jest.advanceTimersByTime(500);
        });
        clickSendNow();
        expect(status).toHaveTextContent('');
        act(() => {
          jest.advanceTimersByTime(0);
        });
        expect(status).toHaveTextContent('Queued message sent.');

        act(() => {
          jest.advanceTimersByTime(999);
        });
        expect(status).toHaveTextContent('Queued message sent.');
        act(() => {
          jest.advanceTimersByTime(1);
        });
        expect(status).toHaveTextContent('');
      });

      test('does not announce again when the translation changes after the notice expired', () => {
        const { container, rerender } = renderQueued();
        const status = container.querySelectorAll(
          '.ais-ChatMessages-status'
        )[1];

        clickSendNow();
        act(() => {
          jest.advanceTimersByTime(0);
        });
        expect(status).toHaveTextContent('Queued message sent.');
        act(() => {
          jest.advanceTimersByTime(1000);
        });
        expect(status).toBeEmptyDOMElement();

        rerender(
          <ChatMessages
            {...baseProps}
            queuedMessages={[{ id: 'q1', text: 'second' }]}
            onSendQueuedMessageNow={jest.fn()}
            translations={{ queuedMessageSentText: 'Message envoyé.' }}
          />
        );
        act(() => {
          jest.advanceTimersByTime(1000);
        });

        expect(status).toBeEmptyDOMElement();
      });
    });
  });
});
