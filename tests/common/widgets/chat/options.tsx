/** @jsx React.createElement */
import {
  createControlledSearchClient,
  createSearchClient,
} from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { Chat } from 'instantsearch-core/internal';
import {
  chatInlineLayout,
  chatSidePanelLayout,
  GroupedResultsToolType,
  SearchIndexToolType,
} from 'instantsearch.js';
import { createElement as createPreactElement } from 'preact';
import React from 'react';
import { ChatInlineLayout, ChatSidePanelLayout } from 'react-instantsearch';

import { createDefaultWidgetParams, createVueElement, openChat } from './utils';

import type { ChatWidgetSetup } from '.';
import type { TestOptions } from '../../common';
import type { ClientSideToolShouldRenderContext } from 'instantsearch.js';

export function createOptionsTests(
  setup: ChatWidgetSetup,
  { act }: Required<TestOptions>
) {
  describe('options', () => {
    test('renders with default options', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(),
          react: createDefaultWidgetParams(),
          vue: createDefaultWidgetParams(),
        },
      });

      await openChat(act);

      expect(document.querySelector('.ais-Chat')).toBeInTheDocument();
      expect(document.querySelector('.ais-Chat-container')).toBeInTheDocument();
      expect(document.querySelector('.ais-ChatHeader')).toBeInTheDocument();
      expect(document.querySelector('.ais-ChatMessages')).toBeInTheDocument();
      expect(document.querySelector('.ais-ChatPrompt')).toBeInTheDocument();
    });

    test('triggers the main search by default', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(),
          react: createDefaultWidgetParams(),
          vue: createDefaultWidgetParams(),
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledTimes(1);
    });

    test('does not trigger the main search when requiresSearch is false', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(),
            requiresSearch: false,
          },
          react: {
            ...createDefaultWidgetParams(),
            requiresSearch: false,
          },
          vue: {
            ...createDefaultWidgetParams(),
            requiresSearch: false,
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).not.toHaveBeenCalled();
    });

    test('does not trigger the main search with only a chat trigger', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(),
            renderChat: false,
          },
          react: {
            ...createDefaultWidgetParams(),
            renderChat: false,
          },
          vue: {
            ...createDefaultWidgetParams(),
            renderChat: false,
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).not.toHaveBeenCalled();
    });

    test('triggers the main search when another widget requires it', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(),
            renderRefinements: true,
            requiresSearch: false,
          },
          react: {
            ...createDefaultWidgetParams(),
            renderRefinements: true,
            requiresSearch: false,
          },
          vue: {
            ...createDefaultWidgetParams(),
            renderRefinements: true,
            requiresSearch: false,
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(searchClient.search).toHaveBeenCalledTimes(1);
    });

    test('sends initialUserMessage on init', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            initialUserMessage: 'Hello, AI!',
          },
          react: {
            ...createDefaultWidgetParams(chat),
            initialUserMessage: 'Hello, AI!',
          },
          vue: {
            ...createDefaultWidgetParams(chat),
            initialUserMessage: 'Hello, AI!',
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(sendMessageSpy).toHaveBeenCalledWith({ text: 'Hello, AI!' });
    });

    test('does not send initialUserMessage when messages already exist', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({
        messages: [
          {
            id: '1',
            role: 'user',
            parts: [{ type: 'text', text: 'Previous message' }],
          },
        ],
      });
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            initialUserMessage: 'Hello, AI!',
          },
          react: {
            ...createDefaultWidgetParams(chat),
            initialUserMessage: 'Hello, AI!',
          },
          vue: {
            ...createDefaultWidgetParams(chat),
            initialUserMessage: 'Hello, AI!',
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(sendMessageSpy).not.toHaveBeenCalled();
    });

    test('sets initialMessages on init', async () => {
      sessionStorage.clear();
      const searchClient = createSearchClient();

      const chat = new Chat({});

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            initialMessages: [
              {
                id: '1',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
              },
            ],
          },
          react: {
            ...createDefaultWidgetParams(chat),
            initialMessages: [
              {
                id: '1',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
              },
            ],
          },
          vue: {
            ...createDefaultWidgetParams(chat),
            initialMessages: [
              {
                id: '1',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
              },
            ],
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(chat.messages).toHaveLength(1);
      expect(chat.messages[0]).toEqual(
        expect.objectContaining({
          role: 'assistant',
          parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
        })
      );
    });

    test('does not set initialMessages when messages already exist', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({
        messages: [
          {
            id: '1',
            role: 'user',
            parts: [{ type: 'text', text: 'Previous message' }],
          },
        ],
      });

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            initialMessages: [
              {
                id: '2',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
              },
            ],
          },
          react: {
            ...createDefaultWidgetParams(chat),
            initialMessages: [
              {
                id: '2',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
              },
            ],
          },
          vue: {
            ...createDefaultWidgetParams(chat),
            initialMessages: [
              {
                id: '2',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Welcome! How can I help?' }],
              },
            ],
          },
        },
      });

      await act(async () => {
        await wait(0);
      });

      expect(chat.messages).toHaveLength(1);
      expect(chat.messages[0]).toEqual(
        expect.objectContaining({
          role: 'user',
          parts: [{ type: 'text', text: 'Previous message' }],
        })
      );
    });

    test('sends messages when prompt is submitted', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(chat),
          react: createDefaultWidgetParams(chat),
          vue: createDefaultWidgetParams(chat),
        },
      });

      await openChat(act);

      userEvent.type(
        document.querySelector('.ais-ChatPrompt-textarea')!,
        'Hello, world!'
      );

      await act(async () => {
        await wait(0);
      });

      userEvent.click(document.querySelector('.ais-ChatPrompt-submit')!);

      await act(async () => {
        await wait(0);
      });

      expect(sendMessageSpy).toHaveBeenCalledWith({ text: 'Hello, world!' });
    });

    test('sends messages when Enter is pressed in the prompt', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(chat),
          react: createDefaultWidgetParams(chat),
          vue: createDefaultWidgetParams(chat),
        },
      });

      await openChat(act);

      const textarea = document.querySelector('.ais-ChatPrompt-textarea')!;
      userEvent.type(textarea, 'Hello, world!');

      await act(async () => {
        await wait(0);
      });

      userEvent.type(textarea, '{enter}');

      await act(async () => {
        await wait(0);
      });

      expect(sendMessageSpy).toHaveBeenCalledWith({ text: 'Hello, world!' });
    });

    test('does not send on Enter when the page already handled the key', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(chat),
          react: createDefaultWidgetParams(chat),
          vue: createDefaultWidgetParams(chat),
        },
      });

      await openChat(act);

      const textarea = document.querySelector('.ais-ChatPrompt-textarea')!;
      userEvent.type(textarea, 'Hello, world!');

      await act(async () => {
        await wait(0);
      });

      const preventEnter = (event: KeyboardEvent) => {
        if (event.key === 'Enter') {
          event.preventDefault();
        }
      };
      document.addEventListener('keydown', preventEnter, true);

      userEvent.type(textarea, '{enter}');

      await act(async () => {
        await wait(0);
      });

      document.removeEventListener('keydown', preventEnter, true);

      expect(sendMessageSpy).not.toHaveBeenCalled();
    });

    test('does not send on Enter that confirms an accent or IME composition', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(chat),
          react: createDefaultWidgetParams(chat),
          vue: createDefaultWidgetParams(chat),
        },
      });

      await openChat(act);

      const textarea = document.querySelector('.ais-ChatPrompt-textarea')!;
      userEvent.type(textarea, 'Hello, world!');

      await act(async () => {
        await wait(0);
      });

      const composingEnter = new KeyboardEvent('keydown', {
        key: 'Enter',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      });
      const confirmingEnter = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(confirmingEnter, 'keyCode', { value: 229 });

      await act(async () => {
        textarea.dispatchEvent(composingEnter);
        textarea.dispatchEvent(confirmingEnter);
        await wait(0);
      });

      expect(sendMessageSpy).not.toHaveBeenCalled();

      await act(async () => {
        textarea.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Enter',
            bubbles: true,
            cancelable: true,
          })
        );
        await wait(0);
      });

      expect(sendMessageSpy).toHaveBeenCalledTimes(1);
    });

    test('sends messages with context attached as metadata.turnContext', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      const contextValue = { currentPage: '/products', locale: 'en-US' };

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            context: contextValue,
          },
          react: { ...createDefaultWidgetParams(chat), context: contextValue },
          vue: { ...createDefaultWidgetParams(chat), context: contextValue },
        },
      });

      await openChat(act);

      userEvent.type(
        document.querySelector('.ais-ChatPrompt-textarea')!,
        'Hello, world!'
      );

      await act(async () => {
        await wait(0);
      });

      userEvent.click(document.querySelector('.ais-ChatPrompt-submit')!);

      await act(async () => {
        await wait(0);
      });

      expect(sendMessageSpy).toHaveBeenCalledTimes(1);
      const call = sendMessageSpy.mock.calls[0][0] as any;
      expect(call.text).toBe('Hello, world!');
      expect(call.metadata).toEqual({
        turnContext: { currentPage: '/products', locale: 'en-US' },
      });
      expect(call.parts).toBeUndefined();
    });

    test('sends messages with dynamic context resolved from a function', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      const sendMessageSpy = jest
        .spyOn(chat, 'sendMessage')
        .mockResolvedValue(undefined);

      const contextFn = () => ({ currentPage: '/dynamic-page' });

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            context: contextFn,
          },
          react: { ...createDefaultWidgetParams(chat), context: contextFn },
          vue: { ...createDefaultWidgetParams(chat), context: contextFn },
        },
      });

      await openChat(act);

      userEvent.type(
        document.querySelector('.ais-ChatPrompt-textarea')!,
        'Hello!'
      );

      await act(async () => {
        await wait(0);
      });

      userEvent.click(document.querySelector('.ais-ChatPrompt-submit')!);

      await act(async () => {
        await wait(0);
      });

      expect(sendMessageSpy).toHaveBeenCalledTimes(1);
      const call = sendMessageSpy.mock.calls[0][0] as any;
      expect(call.text).toBe('Hello!');
      expect(call.metadata).toEqual({
        turnContext: { currentPage: '/dynamic-page' },
      });
      expect(call.parts).toBeUndefined();
    });

    test('does not render context as a visible message part', async () => {
      const searchClient = createSearchClient();

      const chat = new Chat({});
      type MockSendMessageInput =
        | {
            text?: string;
            parts?: Array<{ type: string } & Record<string, unknown>>;
            metadata?: unknown;
          }
        | undefined;

      jest
        .spyOn(chat, 'sendMessage')
        .mockImplementation(async (message: MockSendMessageInput) => {
          const text = message && 'text' in message ? message.text : undefined;
          const parts =
            message && 'parts' in message ? (message.parts ?? []) : [];
          const metadata =
            message && 'metadata' in message ? message.metadata : undefined;
          chat.messages = [
            {
              id: '1',
              role: 'user',
              parts: text ? [{ type: 'text', text }] : parts,
              metadata,
            },
          ] as any;
        });

      const contextValue = { currentPage: '/products' };

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: {
            ...createDefaultWidgetParams(chat),
            context: contextValue,
          },
          react: { ...createDefaultWidgetParams(chat), context: contextValue },
          vue: { ...createDefaultWidgetParams(chat), context: contextValue },
        },
      });

      await openChat(act);

      userEvent.type(
        document.querySelector('.ais-ChatPrompt-textarea')!,
        'Hello!'
      );

      await act(async () => {
        await wait(0);
      });

      userEvent.click(document.querySelector('.ais-ChatPrompt-submit')!);

      await act(async () => {
        await wait(0);
      });

      const messagesContainer = document.querySelector('.ais-ChatMessages');
      expect(messagesContainer).toBeInTheDocument();
      expect(messagesContainer!.textContent).not.toContain('<context>');
      expect(messagesContainer!.textContent).not.toContain('turnContext');
      expect(messagesContainer!.textContent).not.toContain('/products');
    });

    test('closes chat when close button is clicked', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(),
          react: createDefaultWidgetParams(),
          vue: createDefaultWidgetParams(),
        },
      });

      await openChat(act);

      userEvent.click(document.querySelector('.ais-ChatHeader-close')!);

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelector('.ais-Chat-container')).not.toHaveClass(
        'ais-Chat-container--open'
      );
    });

    test('maximizes and minimizes chat when button is clicked', async () => {
      const searchClient = createSearchClient();

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(),
          react: createDefaultWidgetParams(),
          vue: createDefaultWidgetParams(),
        },
      });

      await openChat(act);

      userEvent.click(document.querySelector('.ais-ChatHeader-maximize')!);

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelector('.ais-Chat')).toHaveClass(
        'ais-ChatOverlayLayout--maximized'
      );
      expect(document.querySelector('.ais-Chat-container')).toHaveClass(
        'ais-Chat-container--maximized'
      );

      userEvent.click(document.querySelector('.ais-ChatHeader-maximize')!);

      await act(async () => {
        await wait(0);
      });

      expect(document.querySelector('.ais-Chat')).not.toHaveClass(
        'ais-ChatOverlayLayout--maximized'
      );
      expect(document.querySelector('.ais-Chat-container')).not.toHaveClass(
        'ais-Chat-container--maximized'
      );
    });

    test('stops streaming and clears when clear is clicked during streaming', async () => {
      const searchClient = createSearchClient();
      const chat = new Chat({});

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient,
        },
        widgetParams: {
          javascript: createDefaultWidgetParams(chat),
          react: createDefaultWidgetParams(chat),
          vue: createDefaultWidgetParams(chat),
        },
      });

      await openChat(act);

      await act(async () => {
        chat._state.messages = [
          {
            id: '1',
            role: 'user' as const,
            parts: [{ type: 'text' as const, text: 'hello' }],
          },
        ];
        await wait(0);
      });

      const clearButton = document.querySelector(
        '.ais-ChatHeader-clear'
      ) as HTMLButtonElement;
      expect(clearButton).not.toBeDisabled();

      // Clear button remains enabled during submitted status
      await act(async () => {
        chat._state.status = 'submitted';
        await wait(0);
      });

      expect(clearButton).not.toBeDisabled();

      // Clear button remains enabled during streaming status
      await act(async () => {
        chat._state.status = 'streaming';
        await wait(0);
      });

      expect(clearButton).not.toBeDisabled();

      // Clicking clear during streaming stops the stream and begins clearing
      await act(async () => {
        clearButton.click();
        await wait(0);
      });

      expect(chat._state.status).toBe('ready');
      expect(clearButton).toBeDisabled();
    });

    describe('cssClasses', () => {
      test('adds custom CSS classes', async () => {
        const searchClient = createSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(),
              cssClasses: {
                root: 'ROOT',
                container: 'CONTAINER',
              },
            },
            react: {
              ...createDefaultWidgetParams(),
              classNames: {
                root: 'ROOT',
                container: 'CONTAINER',
              },
            },
            vue: {
              ...createDefaultWidgetParams(),
              classNames: {
                root: 'ROOT',
                container: 'CONTAINER',
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('.ais-Chat')).toHaveClass('ROOT');
        expect(document.querySelector('.ais-Chat-container')).toHaveClass(
          'CONTAINER'
        );
      });

      test('adds custom CSS classes for message component', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'user',
              parts: [
                {
                  type: 'text',
                  text: 'Hello, world!',
                },
              ],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [
                {
                  type: 'text',
                  text: 'Hi there!',
                },
              ],
            },
          ],
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              cssClasses: {
                message: {
                  root: 'MESSAGE-ROOT',
                  container: 'MESSAGE-CONTAINER',
                  content: 'MESSAGE-CONTENT',
                  message: 'MESSAGE-MESSAGE',
                  actions: 'MESSAGE-ACTIONS',
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              classNames: {
                message: {
                  root: 'MESSAGE-ROOT',
                  container: 'MESSAGE-CONTAINER',
                  content: 'MESSAGE-CONTENT',
                  message: 'MESSAGE-MESSAGE',
                  actions: 'MESSAGE-ACTIONS',
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              classNames: {
                message: {
                  root: 'MESSAGE-ROOT',
                  container: 'MESSAGE-CONTAINER',
                  content: 'MESSAGE-CONTENT',
                  message: 'MESSAGE-MESSAGE',
                  actions: 'MESSAGE-ACTIONS',
                },
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelectorAll('.ais-ChatMessage')[0]).toHaveClass(
          'MESSAGE-ROOT'
        );
        expect(
          document.querySelectorAll('.ais-ChatMessage-container')[0]
        ).toHaveClass('MESSAGE-CONTAINER');
        expect(
          document.querySelectorAll('.ais-ChatMessage-content')[0]
        ).toHaveClass('MESSAGE-CONTENT');
        expect(
          document.querySelectorAll('.ais-ChatMessage-message')[0]
        ).toHaveClass('MESSAGE-MESSAGE');

        expect(document.querySelectorAll('.ais-ChatMessage')[1]).toHaveClass(
          'MESSAGE-ROOT'
        );
        expect(
          document.querySelectorAll('.ais-ChatMessage-container')[1]
        ).toHaveClass('MESSAGE-CONTAINER');
        expect(
          document.querySelectorAll('.ais-ChatMessage-content')[1]
        ).toHaveClass('MESSAGE-CONTENT');
        expect(
          document.querySelectorAll('.ais-ChatMessage-message')[1]
        ).toHaveClass('MESSAGE-MESSAGE');

        expect(document.querySelector('.ais-ChatMessage-actions')).toHaveClass(
          'MESSAGE-ACTIONS'
        );
      });
    });

    describe('loader', () => {
      test('shows loader when status is submitted', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.status = 'submitted';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('shows loader during streaming with no parts yet', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('shows loader during streaming when last part is not text', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              // message has text content but ends with a step-start,
              // so the loader should still show (last part is not text)
              parts: [
                { type: 'text', text: 'Searching...' },
                { type: 'step-start' },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('shows loader during streaming when last part is a tool with streaming input', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [
                {
                  type: 'tool-some_tool',
                  toolCallId: '1',
                  state: 'input-streaming',
                  input: undefined,
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('shows loader during streaming when last part is a tool with input available', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  state: 'input-available',
                  input: { query: 'shoes' },
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('shows loader during streaming when last part is a tool with output (between tool calls or before text)', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              // Status is still streaming so more events are coming after this
              // tool resolves (another tool call or text); the loader must
              // bridge the gap between this finish-step and the next start-step.
              parts: [
                { type: 'text', text: 'Let me search for that.' },
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  state: 'output-available',
                  input: {},
                  output: { hits: [] },
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('does not show loader during streaming when last part is a tool with streaming input and streamInput is true', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  streamInput: true,
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">streaming...</div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  streamInput: true,
                  layoutComponent: () => (
                    <div id="tool-content">streaming...</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  streamInput: true,
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'streaming...'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  state: 'input-streaming',
                  input: undefined,
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).not.toBeInTheDocument();
      });

      test('keeps the loader visible when the last tool part opts out of rendering', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});
        // Renders only for the turn the agent kept on the search tool, which
        // this message is not.
        const shouldRender = jest.fn(
          (context: ClientSideToolShouldRenderContext) =>
            (
              context.parentMessage.metadata as
                | { displayResultsEnabled?: boolean }
                | undefined
            )?.displayResultsEnabled !== true
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  streamInput: true,
                  shouldRender,
                  templates: {
                    layout: '<div id="tool-content">streaming...</div>',
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  streamInput: true,
                  shouldRender,
                  layoutComponent: () => (
                    <div id="tool-content">streaming...</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  streamInput: true,
                  shouldRender,
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'streaming...'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              metadata: { displayResultsEnabled: true },
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  state: 'input-streaming',
                  input: undefined,
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(document.querySelector('#tool-content')).not.toBeInTheDocument();
        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
        const { calls } = shouldRender.mock;
        expect(calls[calls.length - 1][0]).toEqual(
          expect.objectContaining({
            status: 'streaming',
            parentMessage: expect.objectContaining({ id: '2' }),
            message: expect.objectContaining({ toolCallId: '1' }),
          })
        );
      });

      test('does not show loader during streaming when last part is text', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Hello back!' }],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).not.toBeInTheDocument();
      });

      test('does not show loader when status is ready', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Hello!' }],
            },
          ],
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).not.toBeInTheDocument();
      });

      test('does not show loader when a data part trails the answer', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              // Renders nothing, so it must not bring the loader back.
              parts: [
                { type: 'text', text: 'Here you go.' },
                {
                  type: 'data-suggestions',
                  data: { suggestions: ['Cheaper options?'] },
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).not.toBeInTheDocument();
      });

      test('renders the loader inside the message with loaderPosition', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              loaderPosition: 'message-inline',
            },
            react: {
              ...createDefaultWidgetParams(chat),
              loaderPosition: 'message-inline',
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              loaderPosition: 'message-inline',
            },
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [{ type: 'step-start' }],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        const message = document.querySelector(
          '.ais-ChatMessage[data-role="assistant"] .ais-ChatMessage-message'
        );

        expect(
          message?.querySelector('.ais-ChatMessageLoader--inline')
        ).toBeInTheDocument();
      });

      test('lets shouldShowLoader override the loader', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});
        const shouldShowLoader = jest.fn(() => false);

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              shouldShowLoader,
            },
            react: {
              ...createDefaultWidgetParams(chat),
              shouldShowLoader,
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              shouldShowLoader,
            },
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.status = 'submitted';
          await wait(0);
        });

        expect(shouldShowLoader).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'submitted', defaultValue: true })
        );
        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).not.toBeInTheDocument();
      });
    });

    describe('suggestions', () => {
      test('shows suggestions after the turn settles', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            { id: '1', role: 'user', parts: [{ type: 'text', text: 'Hi' }] },
            {
              id: '2',
              role: 'assistant',
              // An earlier turn's suggestions are what make this one expect them.
              parts: [
                { type: 'text', text: 'Hello!' },
                {
                  type: 'data-suggestions',
                  data: { suggestions: ['Cheaper options?'] },
                },
              ],
            },
            { id: '3', role: 'user', parts: [{ type: 'text', text: 'More' }] },
            {
              id: '4',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Sure, here you go.' }],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatPromptSuggestions')
        ).not.toBeInTheDocument();

        await act(async () => {
          chat._state.messages = [
            ...chat._state.messages.slice(0, 3),
            {
              id: '4',
              role: 'assistant',
              parts: [
                { type: 'text', text: 'Sure, here you go.' },
                {
                  type: 'data-suggestions',
                  data: { suggestions: ['Anything cheaper?'] },
                },
              ],
            },
          ] as any;
          chat._state.status = 'ready';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatPromptSuggestions-suggestion')
        ).toHaveTextContent('Anything cheaper?');
      });
    });

    describe('tools', () => {
      test('renders with default tools', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: { text: 'test' },
                  state: 'output-available',
                  output: { hits: [{ objectID: '123' }] },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        expect(document.querySelector('.ais-Carousel')).toBeInTheDocument();
      });

      test('renders with client side tools', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: 'tool-hello',
                  toolCallId: '1',
                  input: { text: 'hello' },
                  state: 'output-available',
                  output: 'hello',
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">
                        The message said hello!
                      </div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  layoutComponent: () => (
                    <div id="tool-content">The message said hello!</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'The message said hello!'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('#tool-content')!.textContent).toBe(
          'The message said hello!'
        );
      });

      test('skips a tool part its own `shouldRender` opts out of', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              metadata: { hideHello: true },
              parts: [
                {
                  type: 'tool-hello',
                  toolCallId: '1',
                  input: { text: 'hello' },
                  state: 'output-available',
                  output: 'hello',
                },
              ],
            },
          ] as any,
          id: 'chat-id',
        });

        const shouldRender = jest.fn(
          ({ parentMessage }: any) => parentMessage.metadata?.hideHello !== true
        );

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  shouldRender,
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">
                        The message said hello!
                      </div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  shouldRender,
                  layoutComponent: () => (
                    <div id="tool-content">The message said hello!</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  shouldRender,
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'The message said hello!'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('#tool-content')).not.toBeInTheDocument();
        // The predicate reads from the same shared `context` every other
        // overridable chat component receives, plus the tool part and the
        // message it belongs to.
        expect(shouldRender).toHaveBeenCalledWith(
          expect.objectContaining({
            messages: expect.any(Array),
            status: expect.any(String),
            tools: expect.any(Object),
            message: expect.objectContaining({ type: 'tool-hello' }),
            parentMessage: expect.objectContaining({
              metadata: { hideHello: true },
            }),
          })
        );
      });

      test('renders a tool part under a name the tool claims with `matchesToolName`', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: 'tool-hello_products',
                  toolCallId: '1',
                  input: { text: 'hello' },
                  state: 'output-available',
                  output: 'hello',
                },
                {
                  type: 'tool-goodbye_products',
                  toolCallId: '2',
                  input: {},
                  state: 'output-available',
                  output: 'goodbye',
                },
              ],
            },
          ] as any,
          id: 'chat-id',
        });

        // `goodbye_products` stays unresolved: `goodbye` is a prefix of it
        // but claims nothing.
        const matchesToolName = (toolName: string) =>
          toolName.startsWith('hello_');

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  matchesToolName,
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">Hello!</div>`,
                  },
                },
                goodbye: {
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="other-tool-content">Goodbye!</div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  matchesToolName,
                  layoutComponent: () => <div id="tool-content">Hello!</div>,
                },
                goodbye: {
                  layoutComponent: () => (
                    <div id="other-tool-content">Goodbye!</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  matchesToolName,
                  layoutComponent: () =>
                    createVueElement('div', { id: 'tool-content' }, 'Hello!'),
                },
                goodbye: {
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'other-tool-content' },
                      'Goodbye!'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('#tool-content')).toBeInTheDocument();
        expect(
          document.querySelector('#other-tool-content')
        ).not.toBeInTheDocument();
      });

      test('re-evaluates `shouldRender` of an older message when the chat changes', async () => {
        const searchClient = createSearchClient();

        const helloMessage = {
          id: '1',
          role: 'assistant',
          parts: [
            {
              type: 'tool-hello',
              toolCallId: '1',
              input: { text: 'hello' },
              state: 'output-available',
              output: 'hello',
            },
          ],
        };

        const followUp = {
          id: '2',
          role: 'user',
          parts: [{ type: 'text', text: 'Hi' }],
        };

        const chat = new Chat({
          messages: [helloMessage, followUp] as any,
          id: 'chat-id',
        });

        // Reads the conversation rather than its own message, so the verdict
        // flips while the message — and its position in the list — stay put.
        const shouldRender = ({ messages }: any) => messages.length < 3;

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  shouldRender,
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">
                        The message said hello!
                      </div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  shouldRender,
                  layoutComponent: () => (
                    <div id="tool-content">The message said hello!</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  shouldRender,
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'The message said hello!'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('#tool-content')).toBeInTheDocument();

        // The same message objects, so only the conversation around them changed —
        // a row memoized on its own message alone would stay visible.
        await act(async () => {
          chat._state.messages = [
            helloMessage,
            followUp,
            {
              id: '3',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Hi there' }],
            },
          ] as any;
          await wait(0);
        });

        expect(document.querySelector('#tool-content')).not.toBeInTheDocument();
      });

      test('shows loader during streaming when the last part is a tool that does not render', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        // `streamInput` alone would hide the loader, but the part renders
        // nothing, so the turn must still read as in progress.
        const tool = { shouldRender: () => false, streamInput: true };

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  ...tool,
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">streaming...</div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  ...tool,
                  layoutComponent: () => (
                    <div id="tool-content">streaming...</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  ...tool,
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'streaming...'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'user',
              parts: [{ type: 'text', text: 'Hello' }],
            },
            {
              id: '2',
              role: 'assistant',
              parts: [
                {
                  type: 'tool-hello',
                  toolCallId: '1',
                  state: 'input-streaming',
                  input: undefined,
                },
              ],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(document.querySelector('#tool-content')).not.toBeInTheDocument();
        expect(
          document.querySelector('.ais-ChatMessageLoader')
        ).toBeInTheDocument();
      });

      test('renders with custom algolia search tool', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: { text: 'hello' },
                  state: 'output-available',
                  output: 'hello',
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  templates: {
                    layout: (_, { html }) =>
                      html`<div id="tool-content">
                        The message said hello!
                      </div>`,
                  },
                },
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  layoutComponent: () => (
                    <div id="tool-content">The message said hello!</div>
                  ),
                },
              },
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                [SearchIndexToolType]: {
                  layoutComponent: () =>
                    createVueElement(
                      'div',
                      { id: 'tool-content' },
                      'The message said hello!'
                    ),
                },
              },
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('#tool-content')!.textContent).toBe(
          'The message said hello!'
        );
      });

      test('applies filters from the algolia search tool view all button', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_filters: [['brand:Apple'], ['category:Laptops']],
                  },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                      },
                    ],
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            initialUiState: {
              indexName: {
                refinementList: {
                  brand: ['Samsung', 'Apple'],
                  category: ['Laptops'],
                },
              },
            },
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            react: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
          },
        });

        await openChat(act);

        userEvent.click(
          document.querySelector(
            '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
          )!
        );

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [['brand:Apple'], ['category:Laptops']],
              }),
            }),
          ])
        );
      });

      test('applies filters from the MCP search tool `facet_<name>` view all button', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_brand: ['Apple'],
                    facet_category: ['Laptops', 'Tablets'],
                    facet_color: [],
                  },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                      },
                    ],
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            initialUiState: {
              indexName: {
                refinementList: {
                  brand: ['Samsung', 'Apple'],
                  category: ['Laptops'],
                },
              },
            },
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            react: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
          },
        });

        await openChat(act);

        userEvent.click(
          document.querySelector(
            '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
          )!
        );

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [
                  ['brand:Apple'],
                  ['category:Laptops', 'category:Tablets'],
                ],
              }),
            }),
          ])
        );
      });

      test('applies numeric filters from the MCP search tool resolved search params on view all', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_brand: ['Apple'],
                    // Cannot be expressed as a facet refinement; only the
                    // resolved params below can apply it.
                    facet_price: ['<=1500'],
                  },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                      },
                    ],
                  },
                },
                // Agent Studio forwards the MCP result `_meta` as this part.
                {
                  type: 'data-tool-output-metadata',
                  data: {
                    toolCallId: '1',
                    metadata: {
                      'com.algolia/resolved-search-params': {
                        query: 'test',
                        facetFilters: [['brand:Apple']],
                        numericFilters: ['price <= 1500'],
                      },
                    },
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            react: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
          },
        });

        await openChat(act);

        userEvent.click(
          document.querySelector(
            '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
          )!
        );

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [['brand:Apple']],
                numericFilters: ['price<=1500'],
              }),
            }),
          ])
        );
      });

      test('falls back to the raw facet keys on view all when the resolved search params are not a single bag', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_brand: ['Apple'],
                    facet_price: ['<=1500'],
                  },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                      },
                    ],
                  },
                },
                {
                  type: 'data-tool-output-metadata',
                  data: {
                    toolCallId: '1',
                    metadata: {
                      // A bulk search resolves one bag per variation, so this
                      // value is an array. Nothing can be read out of it, and
                      // an empty bag would drop every refinement.
                      'com.algolia/resolved-search-params': [
                        {
                          query: 'test',
                          facetFilters: [['brand:Apple']],
                          numericFilters: ['price <= 1500'],
                        },
                      ],
                    },
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            react: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              renderRefinements: true,
            },
          },
        });

        await openChat(act);

        userEvent.click(
          document.querySelector(
            '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
          )!
        );

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [['brand:Apple']],
              }),
            }),
          ])
        );
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.not.objectContaining({
                numericFilters: expect.anything(),
              }),
            }),
          ])
        );
      });

      test('applies filters for custom tools', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: 'tool-hello',
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_filters: [['brand:Apple'], ['category:Laptops']],
                  },
                  state: 'output-available',
                  output: 'hello',
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            initialUiState: {
              indexName: {
                refinementList: {
                  brand: ['Samsung', 'Apple'],
                  category: ['Laptops'],
                },
              },
            },
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  templates: {
                    layout: ({ context: { applyFilters } }, { html }) =>
                      html`<button
                        class="ais-ChatToolHelloViewAll"
                        onclick="${() => {
                          applyFilters({
                            query: 'test',
                            facetFilters: [
                              ['brand:Apple'],
                              ['category:Laptops'],
                            ],
                          });
                        }}"
                      >
                        View All
                      </button>`,
                  },
                },
              },
              renderRefinements: true,
            },
            react: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  layoutComponent: ({ context: { applyFilters } }) => {
                    return (
                      <button
                        className="ais-ChatToolHelloViewAll"
                        onClick={() => {
                          applyFilters({
                            query: 'test',
                            facetFilters: [
                              ['brand:Apple'],
                              ['category:Laptops'],
                            ],
                          });
                        }}
                      >
                        View All
                      </button>
                    );
                  },
                },
              },
              renderRefinements: true,
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              tools: {
                hello: {
                  layoutComponent: ({
                    context: { applyFilters },
                  }: {
                    context: {
                      applyFilters: (params: {
                        query: string;
                        facetFilters: string[][];
                      }) => void;
                    };
                  }) =>
                    createVueElement(
                      'button',
                      {
                        class: 'ais-ChatToolHelloViewAll',
                        on: {
                          click: () => {
                            applyFilters({
                              query: 'test',
                              facetFilters: [
                                ['brand:Apple'],
                                ['category:Laptops'],
                              ],
                            });
                          },
                        },
                      },
                      'View All'
                    ),
                },
              },
              renderRefinements: true,
            },
          },
        });

        await openChat(act);

        userEvent.click(document.querySelector('.ais-ChatToolHelloViewAll')!);

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [['brand:Apple'], ['category:Laptops']],
              }),
            }),
          ])
        );
      });

      test('handles missing filters and attributes when applying filters', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_filters: [['brand:Apple']],
                  },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                      },
                    ],
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            initialUiState: {
              indexName: {
                refinementList: {
                  category: ['Laptops'],
                },
              },
            },
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        userEvent.click(
          document.querySelector(
            '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
          )!
        );

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [['brand:Apple']],
              }),
            }),
          ])
        );
      });

      test('shows actions for assistant messages when status is ready', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Hello!' }],
            },
          ],
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        expect(
          document.querySelector('.ais-ChatMessage-actions')
        ).toBeInTheDocument();
      });

      test('does not show actions when status is not ready', async () => {
        const searchClient = createSearchClient();
        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        await act(async () => {
          chat._state.messages = [
            {
              id: '1',
              role: 'assistant',
              parts: [{ type: 'text', text: 'Hello!' }],
            },
          ] as any;
          chat._state.status = 'streaming';
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatMessage-actions')
        ).not.toBeInTheDocument();
      });

      test('handles hierarchical facets when applying filters', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: {
                    query: 'test',
                    facet_filters: [
                      [
                        'hierarchicalCategories.lvl1:Computers & Tablets > Laptops',
                      ],
                    ],
                  },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                      },
                    ],
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            initialUiState: {
              indexName: {
                hierarchicalMenu: {
                  category: [
                    'hierarchicalCategories.lvl0',
                    'hierarchicalCategories.lvl1',
                  ],
                },
              },
            },
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        userEvent.click(
          document.querySelector(
            '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
          )!
        );

        await act(async () => {
          await wait(0);
        });

        expect(searchClient.search).toHaveBeenCalledTimes(2);
        expect(searchClient.search).toHaveBeenLastCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              params: expect.objectContaining({
                query: 'test',
                facetFilters: [
                  ['hierarchicalCategories.lvl1:Computers & Tablets > Laptops'],
                ],
              }),
            }),
          ])
        );
      });

      describe('Grouped Results tool', () => {
        const toolType = GroupedResultsToolType;
        const groupedResultsMetadata = { groupedResultsEnabled: true };

        const groupedResultsMessage = (
          input: unknown,
          {
            state = 'output-available',
            output = { status: 'success' },
            hits = ['1', '2', '3', '4', '5'].map((objectID) => ({
              objectID,
            })),
          }: {
            state?: 'input-streaming' | 'input-available' | 'output-available';
            output?: unknown;
            hits?: Array<Record<string, unknown> & { objectID: string }>;
          } = {}
        ) =>
          ({
            id: '1',
            role: 'assistant',
            parts: [
              {
                type: `tool-${SearchIndexToolType}`,
                toolCallId: 'search',
                input: { query: 'test' },
                state: 'output-available',
                output: {
                  hits,
                },
              },
              {
                type: `tool-${toolType}`,
                toolCallId: 'display',
                input,
                state,
                output,
              },
            ],
          }) as any;

        test('renders the default layout', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              groupedResultsMessage({
                intro: 'Curated for you',
                groups: [
                  {
                    title: 'Runners',
                    why: 'matches your stride',
                    results: [{ objectID: '1' }, { objectID: '2' }],
                  },
                  {
                    title: 'Casual',
                    results: [
                      { objectID: '3' },
                      { objectID: '4' },
                      { objectID: '5' },
                    ],
                  },
                ],
              }),
            ],
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-intro')!
              .textContent
          ).toBe('Curated for you');

          const titles = document.querySelectorAll(
            '.ais-ChatToolGroupedResults-groupTitle'
          );
          expect(titles).toHaveLength(2);
          expect(titles[0].textContent).toBe('Runners');
          expect(titles[1].textContent).toBe('Casual');

          const whys = document.querySelectorAll(
            '.ais-ChatToolGroupedResults-groupWhy'
          );
          expect(whys).toHaveLength(1);
          expect(whys[0].textContent).toBe('matches your stride');

          expect(
            document.querySelectorAll(
              '.ais-ChatToolGroupedResults .ais-Carousel'
            )
          ).toHaveLength(2);
          expect(
            document.querySelectorAll(
              '.ais-ChatToolGroupedResults .ais-Carousel-item'
            )
          ).toHaveLength(5);

          const counts = document.querySelectorAll(
            '.ais-ChatToolGroupedResultsCarouselHeaderCount'
          );
          expect(counts).toHaveLength(2);
          expect(counts[0].textContent).toBe('2 results');
          expect(counts[1].textContent).toBe('3 results');

          const scrollButtonGroups = document.querySelectorAll(
            '.ais-ChatToolGroupedResultsCarouselHeaderScrollButtons'
          );
          expect(scrollButtonGroups).toHaveLength(2);
          scrollButtonGroups.forEach((group) => {
            expect(
              group.querySelectorAll(
                '.ais-ChatToolGroupedResultsCarouselHeaderScrollButton'
              )
            ).toHaveLength(2);
          });
        });

        test('renders a non-default image attribute in Grouped Results', async () => {
          const searchClient = createSearchClient();
          const thumbnailUrl = 'https://example.com/shoe.jpg';

          const chat = new Chat({
            messages: [
              groupedResultsMessage(
                {
                  groups: [{ results: [{ objectID: '1' }] }],
                },
                {
                  hits: [{ objectID: '1', thumbnail_url: thumbnailUrl }],
                }
              ),
            ],
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: {
                ...createDefaultWidgetParams(chat),
                templates: {
                  item: (hit) =>
                    createPreactElement('img', {
                      src: (hit as unknown as { thumbnail_url: string })
                        .thumbnail_url,
                      alt: '',
                    }),
                },
              },
              react: {
                ...createDefaultWidgetParams(chat),
                itemComponent: ({ item }) => (
                  <img
                    src={
                      (item as unknown as { thumbnail_url: string })
                        .thumbnail_url
                    }
                    alt=""
                  />
                ),
              },
              vue: {
                ...createDefaultWidgetParams(chat),
                itemComponent: ({
                  item,
                }: {
                  item: { thumbnail_url: string };
                }) =>
                  createVueElement('img', { src: item.thumbnail_url, alt: '' }),
              },
            },
          });

          await openChat(act);

          expect(
            document.querySelector(
              '.ais-ChatToolGroupedResults .ais-Carousel-item img'
            )
          ).toHaveAttribute('src', thumbnailUrl);
        });

        test('shows the streaming caption only for the active response', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              groupedResultsMessage(
                {
                  intro: 'Curating',
                  groups: [{ title: 'Runners', results: [{ objectID: '1' }] }],
                },
                { state: 'input-streaming', output: undefined }
              ),
            ],
            agentId: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).not.toBeInTheDocument();

          await act(async () => {
            chat._state.status = 'streaming';
            await wait(0);
          });

          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).toBeInTheDocument();

          await act(async () => {
            await chat.stop();
            await wait(0);
          });

          expect(chat.status).toBe('ready');
          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).not.toBeInTheDocument();

          const restoredChat = new Chat({ agentId: 'chat-id' });
          expect(restoredChat.messages[0].parts[1]).toEqual(
            expect.objectContaining({ state: 'input-streaming' })
          );

          await act(async () => {
            chat._state.status = 'streaming';
            await wait(0);
          });

          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).toBeInTheDocument();

          await act(async () => {
            chat._state.messages = [
              ...chat.messages,
              {
                id: '2',
                role: 'assistant',
                parts: [{ type: 'text', text: 'Next answer' }],
              },
            ];
            await wait(0);
          });

          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).not.toBeInTheDocument();
        });

        test('renders nothing when input has no intro and no groups', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [groupedResultsMessage({ groups: [] })],
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).not.toBeInTheDocument();
        });

        test('skips the search index tool when the Grouped Results tool needs to be rendered', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              {
                id: '1',
                role: 'assistant',
                metadata: groupedResultsMetadata,
                parts: [
                  {
                    type: `tool-${SearchIndexToolType}`,
                    toolCallId: '1',
                    input: { query: 'test' },
                    state: 'output-available',
                    output: { hits: [{ objectID: '1' }] },
                  },
                  {
                    type: `tool-${toolType}`,
                    toolCallId: '2',
                    input: {
                      groups: [
                        { title: 'Picks', results: [{ objectID: '1' }] },
                      ],
                    },
                    state: 'output-available',
                    output: { status: 'success' },
                  },
                ],
              },
            ] as any,
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector(
              '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
            )
          ).not.toBeInTheDocument();
        });

        test('keeps skipping an overridden search index tool when the Grouped Results tool needs to be rendered', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              {
                id: '1',
                role: 'assistant',
                metadata: groupedResultsMetadata,
                parts: [
                  {
                    type: `tool-${SearchIndexToolType}`,
                    toolCallId: '1',
                    input: { query: 'test' },
                    state: 'output-available',
                    output: { hits: [{ objectID: '1' }] },
                  },
                  {
                    type: `tool-${toolType}`,
                    toolCallId: '2',
                    input: {
                      groups: [
                        { title: 'Picks', results: [{ objectID: '1' }] },
                      ],
                    },
                    state: 'output-available',
                    output: { status: 'success' },
                  },
                ],
              },
            ] as any,
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [SearchIndexToolType]: {
                    templates: {
                      layout: (_, { html }) =>
                        html`<div id="tool-content">custom search</div>`,
                    },
                  },
                },
              },
              react: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [SearchIndexToolType]: {
                    layoutComponent: () => (
                      <div id="tool-content">custom search</div>
                    ),
                  },
                },
              },
              vue: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [SearchIndexToolType]: {
                    layoutComponent: () =>
                      createVueElement(
                        'div',
                        { id: 'tool-content' },
                        'custom search'
                      ),
                  },
                },
              },
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector('#tool-content')
          ).not.toBeInTheDocument();
        });

        test('skips the MCP-shimmed search index tool when the Grouped Results tool needs to be rendered', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              {
                id: '1',
                role: 'assistant',
                metadata: groupedResultsMetadata,
                parts: [
                  {
                    type: `tool-${SearchIndexToolType}_test`,
                    toolCallId: '1',
                    input: { query: 'test' },
                    state: 'output-available',
                    output: { hits: [{ objectID: '1' }] },
                  },
                  {
                    type: `tool-${toolType}`,
                    toolCallId: '2',
                    input: {
                      groups: [
                        { title: 'Picks', results: [{ objectID: '1' }] },
                      ],
                    },
                    state: 'output-available',
                    output: { status: 'success' },
                  },
                ],
              },
            ] as any,
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector(
              '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
            )
          ).not.toBeInTheDocument();
        });

        test('streams input with a layout-only Grouped Results override', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              groupedResultsMessage(
                {
                  groups: [{ title: 'Runners', results: [{ objectID: '1' }] }],
                },
                { state: 'input-streaming', output: undefined }
              ),
            ],
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    templates: {
                      layout: (_, { html }) =>
                        html`<div id="custom-display">custom display</div>`,
                    },
                  },
                },
              },
              react: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    layoutComponent: () => (
                      <div id="custom-display">custom display</div>
                    ),
                  },
                },
              },
              vue: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    layoutComponent: () =>
                      createVueElement(
                        'div',
                        { id: 'custom-display' },
                        'custom display'
                      ),
                  },
                },
              },
            },
          });

          await openChat(act);

          expect(document.querySelector('#custom-display')!.textContent).toBe(
            'custom display'
          );
          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).not.toBeInTheDocument();
        });

        test('hides the loader while the default tool streams its input', async () => {
          const searchClient = createSearchClient();
          const chat = new Chat({});

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          await act(async () => {
            chat._state.messages = [
              groupedResultsMessage(
                {
                  intro: 'Curating',
                  groups: [{ title: 'Runners', results: [{ objectID: '1' }] }],
                },
                { state: 'input-streaming', output: undefined }
              ),
            ];
            chat._state.status = 'streaming';
            await wait(0);
          });

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-groupTitle')
              ?.textContent
          ).toBe('Runners');
          expect(
            document.querySelectorAll(
              '.ais-ChatToolGroupedResults .ais-Carousel-item'
            )
          ).toHaveLength(1);
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatMessageLoader')
          ).not.toBeInTheDocument();
        });

        test('shows the loader for a callback-only Grouped Results override', async () => {
          const searchClient = createSearchClient();
          const chat = new Chat({});

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    templates: {},
                    onToolCall: jest.fn(),
                  },
                },
              },
              react: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    onToolCall: jest.fn(),
                  },
                },
              },
              vue: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    onToolCall: jest.fn(),
                  },
                },
              },
            },
          });

          await openChat(act);

          await act(async () => {
            chat._state.messages = [
              groupedResultsMessage(
                {
                  groups: [{ title: 'Runners', results: [{ objectID: '1' }] }],
                },
                { state: 'input-streaming', output: undefined }
              ),
            ];
            chat._state.status = 'streaming';
            await wait(0);
          });

          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).not.toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatMessageLoader')
          ).toBeInTheDocument();
        });

        test('allows a Grouped Results override to disable input streaming', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              groupedResultsMessage(
                {
                  groups: [{ title: 'Runners', results: [{ objectID: '1' }] }],
                },
                { state: 'input-streaming', output: undefined }
              ),
            ],
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
            },
            widgetParams: {
              javascript: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    streamInput: false,
                    templates: {
                      layout: (_, { html }) =>
                        html`<div id="custom-display">custom display</div>`,
                    },
                  },
                },
              },
              react: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    streamInput: false,
                    layoutComponent: () => (
                      <div id="custom-display">custom display</div>
                    ),
                  },
                },
              },
              vue: {
                ...createDefaultWidgetParams(chat),
                tools: {
                  [toolType]: {
                    streamInput: false,
                    layoutComponent: () =>
                      createVueElement(
                        'div',
                        { id: 'custom-display' },
                        'custom display'
                      ),
                  },
                },
              },
            },
          });

          await openChat(act);

          await act(async () => {
            chat._state.status = 'streaming';
            await wait(0);
          });

          expect(document.querySelector('.ais-Chat')).toBeInTheDocument();
          expect(
            document.querySelector('#custom-display')
          ).not.toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatToolGroupedResults')
          ).not.toBeInTheDocument();
          expect(
            document.querySelector('.ais-ChatMessageLoader')
          ).toBeInTheDocument();
        });
      });

      // Temp compat: drop this block with the compat layer once every agent is
      // migrated. The canonical `algolia_grouped_results` name and its
      // `groupedResultsEnabled` flag are what the suite above asserts; these
      // two tests only pin that an agent configured before the rename — legacy
      // tool name, legacy flag — still resolves to the same tool.
      describe('legacy algolia_display_results tool name', () => {
        const legacyToolType = 'algolia_display_results';
        const legacyMetadata = { displayResultsEnabled: true };

        test('renders Grouped Results and skips the search index tool', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              {
                id: '1',
                role: 'assistant',
                metadata: legacyMetadata,
                parts: [
                  {
                    type: `tool-${SearchIndexToolType}`,
                    toolCallId: '1',
                    input: { query: 'test' },
                    state: 'output-available',
                    output: { hits: [{ objectID: '1' }] },
                  },
                  {
                    type: `tool-${legacyToolType}`,
                    toolCallId: '2',
                    input: {
                      groups: [
                        { title: 'Picks', results: [{ objectID: '1' }] },
                      ],
                    },
                    state: 'output-available',
                    output: { status: 'success' },
                  },
                ],
              },
            ] as any,
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: { indexName: 'indexName', searchClient },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          expect(
            document.querySelector('.ais-ChatToolGroupedResults-groupTitle')
          ).toHaveTextContent('Picks');
          expect(
            document.querySelector(
              '.ais-ChatToolSearchIndexCarouselHeaderViewAll'
            )
          ).not.toBeInTheDocument();
        });

        test('streams its input', async () => {
          const searchClient = createSearchClient();

          const chat = new Chat({
            messages: [
              {
                id: '1',
                role: 'assistant',
                metadata: legacyMetadata,
                parts: [
                  {
                    type: `tool-${SearchIndexToolType}`,
                    toolCallId: '1',
                    input: { query: 'test' },
                    state: 'output-available',
                    output: { hits: [{ objectID: '1' }] },
                  },
                  {
                    type: `tool-${legacyToolType}`,
                    toolCallId: '2',
                    input: {
                      groups: [
                        { title: 'Picks', results: [{ objectID: '1' }] },
                      ],
                    },
                    state: 'input-streaming',
                  },
                ],
              },
            ] as any,
            id: 'chat-id',
          });

          await setup({
            instantSearchOptions: { indexName: 'indexName', searchClient },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          await openChat(act);

          await act(async () => {
            chat._state.status = 'streaming';
            await wait(0);
          });

          // `streamInput` comes from the tool definition, so this is what would
          // break if the two names stopped sharing one registration.
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-groupTitle')
          ).toHaveTextContent('Picks');
          expect(
            document.querySelector('.ais-ChatToolGroupedResults-streaming')
          ).toBeInTheDocument();
        });
      });
    });

    describe('sendEvent', () => {
      const createSearchResultMessage = ({
        id = 'assistant-message-id',
        groupedResults = false,
        searchToolCallId = 'search-call-id',
        groupedToolCallId = 'grouped-call-id',
      } = {}) => ({
        id,
        role: 'assistant' as const,
        ...(groupedResults
          ? { metadata: { groupedResultsEnabled: true } }
          : {}),
        parts: [
          {
            type: `tool-${SearchIndexToolType}` as const,
            toolCallId: searchToolCallId,
            input: { query: 'test', number_of_results: 1 },
            state: 'output-available' as const,
            output: {
              hits: [
                {
                  objectID: '123',
                  name: 'Product 123',
                  __position: 1,
                  __queryID: 'search-query-id',
                },
              ],
              nbHits: 1,
            },
          },
          ...(groupedResults
            ? [
                {
                  type: `tool-${GroupedResultsToolType}` as const,
                  toolCallId: groupedToolCallId,
                  input: {},
                  state: 'output-available' as const,
                  output: {
                    groups: [{ results: [{ objectID: '123' }] }],
                  },
                },
              ]
            : []),
        ],
      });

      test('sends click event when a carousel item in the search tool is clicked', async () => {
        const searchClient = createSearchClient();

        (window as any).aa = Object.assign(jest.fn(), { version: '2.17.2' });

        const chat = new Chat({
          messages: [
            {
              id: '1',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: '1',
                  input: { query: 'test', number_of_results: 2 },
                  state: 'output-available',
                  output: {
                    hits: [
                      { objectID: '123', __position: 1 },
                      { objectID: '456', __position: 2 },
                    ],
                    nbHits: 100,
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            insights: true,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        (window as any).aa.mockClear();

        const carouselItem = document.querySelector('.ais-Carousel-item');
        expect(carouselItem).toBeInTheDocument();

        userEvent.click(carouselItem!);

        await act(async () => {
          await wait(0);
        });

        expect((window as any).aa).toHaveBeenCalledWith(
          'clickedObjectIDsAfterSearch',
          expect.objectContaining({
            eventName: 'Item Clicked',
            objectIDs: ['123'],
            positions: [1],
          }),
          expect.objectContaining({
            headers: expect.objectContaining({
              'X-Algolia-API-Key': 'apiKey',
              'X-Algolia-Application-Id': 'appId',
            }),
          })
        );
      });

      test('sends an items_shown view event when fallback search results render', async () => {
        const searchClient = createSearchClient();

        (window as any).aa = Object.assign(jest.fn(), { version: '2.17.2' });

        const chat = new Chat({
          messages: [
            {
              id: 'assistant-message-id',
              role: 'assistant',
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: 'search-call-id',
                  input: { query: 'test', number_of_results: 1 },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                        name: 'Product 123',
                        __position: 1,
                        __queryID: 'search-query-id',
                      },
                    ],
                    nbHits: 1,
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            insights: true,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        (window as any).aa.mockClear();

        await openChat(act);

        await act(async () => {
          await wait(0);
        });

        await waitFor(() => {
          expect(
            (window as any).aa.mock.calls.filter(
              ([method]: [string]) => method === 'viewedObjectIDs'
            )
          ).toHaveLength(1);
        });
        expect((window as any).aa).toHaveBeenCalledWith(
          'viewedObjectIDs',
          expect.objectContaining({
            eventName: 'items_shown',
            objectIDs: ['123'],
            queryID: 'message_assistant-message-id',
            toolCallId: 'search-call-id',
          }),
          expect.objectContaining({
            headers: expect.objectContaining({
              'X-Algolia-API-Key': 'apiKey',
              'X-Algolia-Application-Id': 'appId',
            }),
          })
        );
      });

      test.each([
        {
          resultType: 'fallback search results',
          groupedResults: false,
          toolCallId: 'retry-search-call-id',
        },
        {
          resultType: 'displayed results',
          groupedResults: true,
          toolCallId: 'retry-display-call-id',
        },
      ])(
        'sends the $resultType view event after InstantSearch becomes idle',
        async ({ groupedResults, toolCallId }) => {
          const { searchClient, searches } = createControlledSearchClient();

          (window as any).aa = Object.assign(jest.fn(), { version: '2.17.2' });

          const chat = new Chat({ id: 'chat-id' });

          await setup({
            instantSearchOptions: {
              indexName: 'indexName',
              searchClient,
              insights: true,
            },
            widgetParams: {
              javascript: createDefaultWidgetParams(chat),
              react: createDefaultWidgetParams(chat),
              vue: createDefaultWidgetParams(chat),
            },
          });

          (window as any).aa.mockClear();

          await openChat(act);

          await act(async () => {
            chat.messages = [
              createSearchResultMessage({
                groupedResults,
                ...(groupedResults
                  ? { groupedToolCallId: toolCallId }
                  : { searchToolCallId: toolCallId }),
              }),
            ];
            await wait(0);
          });

          const getViewEvents = () =>
            (window as any).aa.mock.calls.filter(
              ([method, payload]: [string, { toolCallId?: string }]) =>
                method === 'viewedObjectIDs' &&
                payload.toolCallId === toolCallId
            );

          expect(getViewEvents()).toHaveLength(0);

          await act(async () => {
            searches[0].resolver();
            await searches[0].promise;
            await wait(0);
          });

          await waitFor(() => {
            expect(getViewEvents()).toHaveLength(1);
          });
          expect((window as any).aa).toHaveBeenCalledWith(
            'viewedObjectIDs',
            expect.objectContaining({
              eventName: 'items_shown',
              objectIDs: ['123'],
              queryID: 'message_assistant-message-id',
              toolCallId,
            }),
            expect.any(Object)
          );
        }
      );

      test('attributes displayed result clicks to the assistant message by default', async () => {
        const searchClient = createSearchClient();

        (window as any).aa = Object.assign(jest.fn(), { version: '2.17.2' });

        const chat = new Chat({
          messages: [
            {
              id: 'assistant-message-id',
              role: 'assistant',
              metadata: { groupedResultsEnabled: true },
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: 'search-call-id',
                  input: { query: 'test', number_of_results: 1 },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                        name: 'Product 123',
                        __position: 1,
                        __queryID: 'search-query-id',
                      },
                    ],
                    nbHits: 1,
                  },
                },
                {
                  type: `tool-${GroupedResultsToolType}`,
                  toolCallId: 'grouped-call-id',
                  input: {},
                  state: 'output-available',
                  output: {
                    groups: [{ results: [{ objectID: '123' }] }],
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            insights: true,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        await openChat(act);

        (window as any).aa.mockClear();

        const carouselItem = document.querySelector(
          '.ais-ChatToolGroupedResults .ais-Carousel-item'
        );
        expect(carouselItem).toBeInTheDocument();

        userEvent.click(carouselItem!);

        await act(async () => {
          await wait(0);
        });

        expect((window as any).aa).toHaveBeenCalledWith(
          'clickedObjectIDsAfterSearch',
          expect.objectContaining({
            eventName: 'Item Clicked',
            objectIDs: ['123'],
            positions: [1],
            queryID: 'message_assistant-message-id',
            toolCallId: 'grouped-call-id',
          }),
          expect.objectContaining({
            headers: expect.objectContaining({
              'X-Algolia-API-Key': 'apiKey',
              'X-Algolia-Application-Id': 'appId',
            }),
          })
        );
      });

      test('sends an items_shown view event when displayed assistant results render', async () => {
        const searchClient = createSearchClient();

        (window as any).aa = Object.assign(jest.fn(), { version: '2.17.2' });

        const chat = new Chat({
          messages: [
            {
              id: 'assistant-message-id',
              role: 'assistant',
              metadata: { groupedResultsEnabled: true },
              parts: [
                {
                  type: `tool-${SearchIndexToolType}`,
                  toolCallId: 'search-call-id',
                  input: { query: 'test', number_of_results: 1 },
                  state: 'output-available',
                  output: {
                    hits: [
                      {
                        objectID: '123',
                        name: 'Product 123',
                        __position: 1,
                        __queryID: 'search-query-id',
                      },
                    ],
                    nbHits: 1,
                  },
                },
                {
                  type: `tool-${GroupedResultsToolType}`,
                  toolCallId: 'grouped-call-id',
                  input: {},
                  state: 'output-available',
                  output: {
                    groups: [{ results: [{ objectID: '123' }] }],
                  },
                },
              ],
            },
          ],
          id: 'chat-id',
        });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            insights: true,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        (window as any).aa.mockClear();

        await openChat(act);

        await act(async () => {
          await wait(0);
        });

        await waitFor(() => {
          expect(
            (window as any).aa.mock.calls.filter(
              ([method]: [string]) => method === 'viewedObjectIDs'
            )
          ).toHaveLength(1);
        });
        expect((window as any).aa).toHaveBeenCalledWith(
          'viewedObjectIDs',
          expect.objectContaining({
            eventName: 'items_shown',
            objectIDs: ['123'],
            queryID: 'message_assistant-message-id',
            toolCallId: 'grouped-call-id',
          }),
          expect.objectContaining({
            headers: expect.objectContaining({
              'X-Algolia-API-Key': 'apiKey',
              'X-Algolia-Application-Id': 'appId',
            }),
          })
        );
      });

      test('sends one displayed result view event per assistant message', async () => {
        const searchClient = createSearchClient();

        (window as any).aa = Object.assign(jest.fn(), { version: '2.17.2' });

        const chat = new Chat({ id: 'chat-id' });

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
            insights: true,
          },
          widgetParams: {
            javascript: createDefaultWidgetParams(chat),
            react: createDefaultWidgetParams(chat),
            vue: createDefaultWidgetParams(chat),
          },
        });

        (window as any).aa.mockClear();

        await openChat(act);

        await act(async () => {
          chat.messages = [
            createSearchResultMessage({
              id: 'assistant-message-id-1',
              groupedResults: true,
              searchToolCallId: 'search-call-id-assistant-message-id-1',
              groupedToolCallId: 'grouped-call-id-assistant-message-id-1',
            }),
            createSearchResultMessage({
              id: 'assistant-message-id-2',
              groupedResults: true,
              searchToolCallId: 'search-call-id-assistant-message-id-2',
              groupedToolCallId: 'grouped-call-id-assistant-message-id-2',
            }),
          ];
          await wait(0);
        });

        await waitFor(() => {
          expect(
            (window as any).aa.mock.calls.filter(
              ([method, payload]: [string, { queryID?: string }]) =>
                method === 'viewedObjectIDs' &&
                (payload.queryID === 'message_assistant-message-id-1' ||
                  payload.queryID === 'message_assistant-message-id-2')
            )
          ).toHaveLength(2);
        });
        expect((window as any).aa).toHaveBeenCalledWith(
          'viewedObjectIDs',
          expect.objectContaining({
            eventName: 'items_shown',
            objectIDs: ['123'],
            queryID: 'message_assistant-message-id-1',
            toolCallId: 'grouped-call-id-assistant-message-id-1',
          }),
          expect.any(Object)
        );
        expect((window as any).aa).toHaveBeenCalledWith(
          'viewedObjectIDs',
          expect.objectContaining({
            eventName: 'items_shown',
            objectIDs: ['123'],
            queryID: 'message_assistant-message-id-2',
            toolCallId: 'grouped-call-id-assistant-message-id-2',
          }),
          expect.any(Object)
        );
      });
    });

    describe('layoutComponent', () => {
      test('renders with custom layout component', async () => {
        const searchClient = createSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(),
              templates: {
                layout: (props, { html }: any) =>
                  html`<div class="custom-layout">
                    <span class="custom-layout-title">My Custom Chat</span>
                    ${props.templates.header()} ${props.templates.prompt()}
                  </div>`,
              },
            },
            react: {
              ...createDefaultWidgetParams(),
              layoutComponent: (props) => (
                <div className="custom-layout">
                  <span className="custom-layout-title">My Custom Chat</span>
                  {props.promptComponent}
                </div>
              ),
            },
            vue: {
              ...createDefaultWidgetParams(),
              layoutComponent: (props: { promptComponent: unknown }) =>
                createVueElement('div', { class: 'custom-layout' }, [
                  createVueElement(
                    'span',
                    { class: 'custom-layout-title' },
                    'My Custom Chat'
                  ),
                  props.promptComponent,
                ]),
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('.custom-layout')).toBeInTheDocument();
        expect(
          document.querySelector('.custom-layout-title')!.textContent
        ).toBe('My Custom Chat');
        expect(
          document.querySelector('.ais-ChatOverlayLayout')
        ).not.toBeInTheDocument();
        expect(
          document.querySelector('.ais-ChatInlineLayout')
        ).not.toBeInTheDocument();
        await waitFor(() => {
          expect(document.activeElement).toBe(
            document.querySelector('.ais-ChatPrompt-textarea')
          );
        });
      });

      test('exposes sendMessage to custom layout component', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({});
        const sendMessageSpy = jest
          .spyOn(chat, 'sendMessage')
          .mockResolvedValue(undefined);

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              templates: {
                layout: (props, { html }: any) =>
                  html`<div class="custom-layout">
                    ${props.templates.prompt()}
                    <button
                      class="custom-send"
                      onclick="${() =>
                        props.sendMessage({ text: 'hello from layout' })}"
                    >
                      Send
                    </button>
                  </div>`,
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              layoutComponent: (props) => (
                <div className="custom-layout">
                  {props.promptComponent}
                  <button
                    className="custom-send"
                    onClick={() =>
                      props.sendMessage({ text: 'hello from layout' })
                    }
                  >
                    Send
                  </button>
                </div>
              ),
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              layoutComponent: (props: {
                promptComponent: unknown;
                sendMessage: (message: { text: string }) => void;
              }) =>
                createVueElement('div', { class: 'custom-layout' }, [
                  props.promptComponent,
                  createVueElement(
                    'button',
                    {
                      class: 'custom-send',
                      on: {
                        click: () =>
                          props.sendMessage({ text: 'hello from layout' }),
                      },
                    },
                    'Send'
                  ),
                ]),
            },
          },
        });

        await openChat(act);

        userEvent.click(document.querySelector('.custom-send')!);

        await act(async () => {
          await wait(0);
        });

        expect(sendMessageSpy).toHaveBeenCalledWith({
          text: 'hello from layout',
        });
      });

      test('exposes status to custom layout component', async () => {
        const searchClient = createSearchClient();

        const chat = new Chat({});

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(chat),
              templates: {
                layout: (props, { html }: any) =>
                  html`<div class="custom-layout">
                    ${props.templates.prompt()}
                    <span class="custom-status">${props.status}</span>
                  </div>`,
              },
            },
            react: {
              ...createDefaultWidgetParams(chat),
              layoutComponent: (props) => (
                <div className="custom-layout">
                  {props.promptComponent}
                  <span className="custom-status">{props.status}</span>
                </div>
              ),
            },
            vue: {
              ...createDefaultWidgetParams(chat),
              layoutComponent: (props: {
                promptComponent: unknown;
                status: string;
              }) =>
                createVueElement('div', { class: 'custom-layout' }, [
                  props.promptComponent,
                  createVueElement(
                    'span',
                    { class: 'custom-status' },
                    props.status
                  ),
                ]),
            },
          },
        });

        await openChat(act);

        expect(document.querySelector('.custom-status')!.textContent).toBe(
          'ready'
        );

        await act(async () => {
          chat._state.status = 'submitted';
          await wait(0);
        });

        expect(document.querySelector('.custom-status')!.textContent).toBe(
          'submitted'
        );
      });

      test('renders with inline layout component', async () => {
        const searchClient = createSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(),
              templates: {
                layout: chatInlineLayout(),
              },
            },
            react: {
              ...createDefaultWidgetParams(),
              layoutComponent: ChatInlineLayout,
            },
            vue: {
              ...createDefaultWidgetParams(),
              layout: 'inline',
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(
          document.querySelector('.ais-ChatInlineLayout')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-Chat-container')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-ChatOverlayLayout')
        ).not.toBeInTheDocument();
      });

      test('renders with sidepanel layout component', async () => {
        const searchClient = createSearchClient();

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(),
              templates: {
                layout: chatSidePanelLayout(),
              },
            },
            react: {
              ...createDefaultWidgetParams(),
              layoutComponent: ChatSidePanelLayout,
            },
            vue: {
              ...createDefaultWidgetParams(),
              layout: 'sidePanel',
            },
          },
        });

        await openChat(act);

        expect(
          document.querySelector('.ais-ChatSidePanelLayout')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-Chat-container--open')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.ais-ChatOverlayLayout')
        ).not.toBeInTheDocument();
        expect(
          document.querySelector('.ais-ChatInlineLayout')
        ).not.toBeInTheDocument();
      });

      test('sidepanel layout adjusts parent margin when opened and closed', async () => {
        const searchClient = createSearchClient();
        const parentEl = document.createElement('div');
        parentEl.id = 'sidepanel-parent';
        document.body.appendChild(parentEl);

        await setup({
          instantSearchOptions: {
            indexName: 'indexName',
            searchClient,
          },
          widgetParams: {
            javascript: {
              ...createDefaultWidgetParams(),
              templates: {
                layout: chatSidePanelLayout({
                  parentElement: '#sidepanel-parent',
                }),
              },
            },
            react: {
              ...createDefaultWidgetParams(),
              layoutComponent: (props: any) => (
                <ChatSidePanelLayout
                  {...props}
                  parentElement="#sidepanel-parent"
                />
              ),
            },
            vue: {
              ...createDefaultWidgetParams(),
              layout: 'sidePanel',
              layoutProps: { parentElement: '#sidepanel-parent' },
            },
          },
        });

        await act(async () => {
          await wait(0);
        });

        expect(parentEl.style.marginRight).toBe('');

        await openChat(act);

        expect(parentEl.style.marginRight).not.toBe('');

        userEvent.click(document.querySelector('.ais-ChatHeader-close')!);

        await act(async () => {
          await wait(0);
        });

        expect(parentEl.style.marginRight).toBe('');
      });
    });
  });
}
