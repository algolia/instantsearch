/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { InstantSearchTestWrapper, wait } from '@instantsearch/testutils';
import { act, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chat as ChatInstance } from 'instantsearch-core/internal';
import React from 'react';

import { Chat } from '../Chat';
import { SearchBox } from '../SearchBox';

import type { UIMessage, UIMessageChunk, UiState } from 'instantsearch-core';

/**
 * A chat whose replies stay open until the test ends, so the send it accepts
 * leaves it busy for the rest of the test.
 */
function createChatWithOpenReply() {
  const sendMessages = jest.fn(() =>
    Promise.resolve(
      new ReadableStream<UIMessageChunk>({
        start(controller) {
          controller.enqueue({ type: 'start', messageId: 'assistant-1' });
        },
      })
    )
  );
  const chat = new ChatInstance<UIMessage>({
    persistence: false,
    transport: {
      sendMessages,
      reconnectToStream: jest.fn(() => Promise.resolve(null)),
    },
  });

  return { chat, sendMessages };
}

describe('SearchBox', () => {
  test('forwards custom class names and `div` props to the root element', () => {
    const { container } = render(
      <InstantSearchTestWrapper>
        <SearchBox
          className="MySearchBox"
          classNames={{ root: 'ROOT' }}
          title="Some custom title"
        />
      </InstantSearchTestWrapper>
    );

    const root = container.firstChild;
    expect(root).toHaveClass('MySearchBox', 'ROOT');
    expect(root).toHaveAttribute('title', 'Some custom title');
  });

  test('refines on submit when searchAsYouType is false, even if custom onSubmit is provided', () => {
    const onSubmit = jest.fn();
    let lastUiState: UiState = {};

    const { container } = render(
      <InstantSearchTestWrapper
        onStateChange={({ uiState }) => {
          lastUiState = uiState;
        }}
      >
        <SearchBox searchAsYouType={false} onSubmit={onSubmit} />
      </InstantSearchTestWrapper>
    );

    const input = container.querySelector<HTMLInputElement>(
      '.ais-SearchBox-input'
    )!;
    input.focus();

    userEvent.type(input, 'iPhone{Enter}');

    expect(lastUiState.indexName.query).toBe('iPhone');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('refines on reset when searchAsYouType is set', () => {
    let lastUiState: UiState = {};

    const { container } = render(
      <InstantSearchTestWrapper
        onStateChange={({ uiState }) => {
          lastUiState = uiState;
        }}
      >
        <SearchBox searchAsYouType={false} />
      </InstantSearchTestWrapper>
    );

    const input = container.querySelector<HTMLInputElement>(
      '.ais-SearchBox-input'
    )!;
    input.focus();
    userEvent.type(input, 'iPhone{Enter}');
    expect(lastUiState.indexName.query).toBe('iPhone');

    const resetButton = container.querySelector<HTMLButtonElement>(
      '.ais-SearchBox-reset'
    )!;
    userEvent.click(resetButton);
    expect(lastUiState.indexName.query).toBe(undefined);
  });

  test('renders with translations', () => {
    const { getByRole } = render(
      <InstantSearchTestWrapper>
        <SearchBox
          translations={{
            resetButtonTitle: 'Reset',
            submitButtonTitle: 'Submit',
          }}
        />
      </InstantSearchTestWrapper>
    );

    expect(getByRole('button', { name: 'Submit' })).toBeInTheDocument();

    userEvent.type(getByRole('searchbox'), 'nothing');

    expect(getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });

  test('keeps the AI mode button enabled while the chat is busy, queues the query, and clears the input', async () => {
    const { chat, sendMessages } = createChatWithOpenReply();

    const { container } = render(
      <InstantSearchTestWrapper>
        <SearchBox aiMode />
        <Chat chat={chat} />
      </InstantSearchTestWrapper>
    );

    await act(async () => {
      await wait(0);
    });

    // Hold a reply open, so the chat is busy for the rest of the test.
    await act(async () => {
      chat.sendMessage({ text: 'warm up' });
      await wait(0);
      await wait(0);
    });

    expect(sendMessages).toHaveBeenCalledTimes(1);
    expect(chat.status).not.toBe('ready');

    const input = container.querySelector<HTMLInputElement>(
      '.ais-SearchBox-input'
    )!;
    const getAiModeButton = () =>
      container.querySelector<HTMLButtonElement>('.ais-AiModeButton')!;

    expect(getAiModeButton()).toBeEnabled();

    input.focus();
    await act(async () => {
      userEvent.type(input, 'laptop');
      await wait(0);
    });

    expect(getAiModeButton()).toBeEnabled();

    await act(async () => {
      userEvent.click(getAiModeButton());
      await wait(0);
      await wait(0);
    });

    // The query was queued rather than sent: the chat was mid-reply.
    expect(sendMessages).toHaveBeenCalledTimes(1);
    expect(getAiModeButton()).toBeEnabled();
    expect(input).toHaveValue('');
    await waitFor(() =>
      expect(
        document.querySelectorAll('.ais-ChatMessage--queued')
      ).toHaveLength(1)
    );
    expect(
      document.querySelector('.ais-ChatMessage--queued')!.textContent
    ).toContain('laptop');
  });
});
