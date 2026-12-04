/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx createElement */
import { fireEvent, render } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { Fragment, createElement } from 'preact';

import { createChatPromptComponent } from '../ChatPrompt';

const ChatPrompt = createChatPromptComponent({
  createElement,
  Fragment,
});

describe('ChatPrompt', () => {
  test('renders with default props', () => {
    const { container } = render(<ChatPrompt />);
    expect(container).toMatchInlineSnapshot(`
      <div>
        <form
          class="ais-ChatPrompt"
        >
          <div
            class="ais-ChatPrompt-body"
          >
            <textarea
              aria-label="Type your message..."
              autofocus="true"
              class="ais-ChatPrompt-textarea ais-Scrollbar"
              data-max-rows="5"
              placeholder="Type your message..."
              style="height: auto; overflow-y: hidden;"
            />
            <div
              class="ais-ChatPrompt-actions"
            >
              <button
                aria-label="Message is empty"
                class="ais-Button ais-Button--primary ais-Button--sm ais-Button--icon-only ais-ChatPrompt-submit"
                data-status="ready"
                disabled=""
                type="submit"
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
                    d="m5 12 7-7 7 7"
                  />
                  <path
                    d="M12 19V5"
                  />
                </svg>
              </button>
            </div>
          </div>
          <div
            class="ais-ChatPrompt-footer"
          >
            <div
              class="ais-ChatPrompt-disclaimer"
            >
              AI can make mistakes. Verify responses.
            </div>
          </div>
        </form>
      </div>
    `);
  });

  test('renders with header and footer components with classNames', () => {
    const Header = () => <header>Header</header>;
    const Footer = () => <footer>Footer</footer>;
    const { container } = render(
      <ChatPrompt
        classNames={{
          root: 'root',
          header: 'header',
          body: 'body',
          textarea: 'textarea',
          actions: 'actions',
          submit: 'submit',
          footer: 'footer',
        }}
        headerComponent={Header}
        footerComponent={Footer}
      />
    );
    expect(container).toMatchInlineSnapshot(`
      <div>
        <form
          class="ais-ChatPrompt root"
        >
          <div
            class="ais-ChatPrompt-header header"
          >
            <header>
              Header
            </header>
          </div>
          <div
            class="ais-ChatPrompt-body body"
          >
            <textarea
              aria-label="Type your message..."
              autofocus="true"
              class="ais-ChatPrompt-textarea ais-Scrollbar textarea"
              data-max-rows="5"
              placeholder="Type your message..."
              style="height: auto; overflow-y: hidden;"
            />
            <div
              class="ais-ChatPrompt-actions actions"
            >
              <button
                aria-label="Message is empty"
                class="ais-Button ais-Button--primary ais-Button--sm ais-Button--icon-only ais-ChatPrompt-submit submit"
                data-status="ready"
                disabled=""
                type="submit"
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
                    d="m5 12 7-7 7 7"
                  />
                  <path
                    d="M12 19V5"
                  />
                </svg>
              </button>
            </div>
          </div>
          <div
            class="ais-ChatPrompt-footer footer"
          >
            <footer>
              Footer
            </footer>
          </div>
        </form>
      </div>
    `);
  });

  test('renders with user handlers and value props', () => {
    const onInput = jest.fn();
    const onSubmit = jest.fn();
    const onStop = jest.fn();
    const { container } = render(
      <ChatPrompt
        value="Hello"
        placeholder="Test placeholder"
        onInput={onInput}
        onSubmit={onSubmit}
        onStop={onStop}
      />
    );

    const textarea = container.querySelector('textarea')!;
    const button = container.querySelector('button')!;
    expect(textarea).toHaveValue('Hello');
    expect(textarea).toHaveAttribute('placeholder', 'Test placeholder');
    expect(button).not.toBeDisabled();

    userEvent.type(textarea, ' World');
    expect(onInput).toHaveBeenCalledTimes(6);
    expect(textarea).toHaveValue('Hello World');

    userEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(0);
  });

  describe('keyboard', () => {
    test('submits on Enter', () => {
      const onSubmit = jest.fn();
      const { container } = render(
        <ChatPrompt value="Hello" onSubmit={onSubmit} />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });

      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    test('does not submit on Enter when `onKeyDown` prevented it', () => {
      const onSubmit = jest.fn();
      const { container } = render(
        <ChatPrompt
          value="Hello"
          onSubmit={onSubmit}
          onKeyDown={(event) => event.preventDefault()}
        />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });

      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('does not submit on Enter while an IME composition is active', () => {
      const onSubmit = jest.fn();
      const { container } = render(
        <ChatPrompt value="Hello" onSubmit={onSubmit} />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, {
        key: 'Enter',
        isComposing: true,
      });

      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('does not submit on Enter that confirms a composition (keyCode 229)', () => {
      const onSubmit = jest.fn();
      const { container } = render(
        <ChatPrompt value="Hello" onSubmit={onSubmit} />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, {
        key: 'Enter',
        keyCode: 229,
      });

      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('does not submit or stop on Enter while composing during a reply', () => {
      const onSubmit = jest.fn();
      const onStop = jest.fn();
      const { container } = render(
        <ChatPrompt
          status="streaming"
          value="Next question"
          onSubmit={onSubmit}
          onStop={onStop}
        />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, {
        key: 'Enter',
        isComposing: true,
      });

      expect(onSubmit).not.toHaveBeenCalled();
      expect(onStop).not.toHaveBeenCalled();
    });

    test('does not submit or stop on Enter during a reply when `onKeyDown` prevented it', () => {
      const onSubmit = jest.fn();
      const onStop = jest.fn();
      const { container } = render(
        <ChatPrompt
          status="streaming"
          value="Next question"
          onSubmit={onSubmit}
          onStop={onStop}
          onKeyDown={(event) => event.preventDefault()}
        />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });

      expect(onSubmit).not.toHaveBeenCalled();
      expect(onStop).not.toHaveBeenCalled();
    });

    test.each(['submitted', 'streaming'] as const)(
      'submits on Enter while the chat is %s, without stopping the reply',
      (status) => {
        const onSubmit = jest.fn();
        const onStop = jest.fn();
        const { container } = render(
          <ChatPrompt
            status={status}
            value="Next question"
            onSubmit={onSubmit}
            onStop={onStop}
          />
        );

        fireEvent.keyDown(container.querySelector('textarea')!, {
          key: 'Enter',
        });

        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(onStop).not.toHaveBeenCalled();
      }
    );

    test('does nothing on Enter while a reply runs and nothing is typed', () => {
      const onSubmit = jest.fn();
      const onStop = jest.fn();
      const { container } = render(
        <ChatPrompt status="streaming" onSubmit={onSubmit} onStop={onStop} />
      );

      fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });

      expect(onStop).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('stops a running reply from the button with the keyboard when nothing is typed', () => {
      const onSubmit = jest.fn();
      const onStop = jest.fn();
      const { container } = render(
        <ChatPrompt status="streaming" onSubmit={onSubmit} onStop={onStop} />
      );
      const button = container.querySelector<HTMLButtonElement>(
        '.ais-ChatPrompt-submit'
      )!;

      expect(button).toHaveAttribute('aria-label', 'Stop response');
      expect(button).not.toBeDisabled();
      expect(button.tabIndex).toBe(0);

      button.focus();
      userEvent.keyboard('{enter}');

      expect(onStop).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('blurs on Escape', () => {
      const { container } = render(<ChatPrompt />);
      const textarea = container.querySelector('textarea')!;
      textarea.focus();

      fireEvent.keyDown(textarea, { key: 'Escape' });

      expect(textarea).not.toHaveFocus();
    });

    test('keeps the focus on Escape when `onKeyDown` prevented it', () => {
      const { container } = render(
        <ChatPrompt onKeyDown={(event) => event.preventDefault()} />
      );
      const textarea = container.querySelector('textarea')!;
      textarea.focus();

      fireEvent.keyDown(textarea, { key: 'Escape' });

      expect(textarea).toHaveFocus();
    });
  });

  describe('button while a reply runs', () => {
    const getButton = (container: Element) =>
      container.querySelector<HTMLButtonElement>('.ais-ChatPrompt-submit')!;
    const stopIconSelector = 'rect';
    const sendIconSelector = 'path[d="M12 19V5"]';

    test.each(['submitted', 'streaming'] as const)(
      'sends the typed text and keeps the reply running while the chat is %s',
      (status) => {
        const onSubmit = jest.fn();
        const onStop = jest.fn();
        const { container } = render(
          <ChatPrompt
            status={status}
            value="Next question"
            onSubmit={onSubmit}
            onStop={onStop}
          />
        );
        const button = getButton(container);

        expect(button).toHaveAttribute('aria-label', 'Send message');
        expect(button).not.toBeDisabled();
        expect(button.querySelector(sendIconSelector)).not.toBeNull();
        expect(button.querySelector(stopIconSelector)).toBeNull();

        userEvent.click(button);

        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(onStop).not.toHaveBeenCalled();
      }
    );

    test.each(['submitted', 'streaming'] as const)(
      'stops the reply when nothing is typed while the chat is %s',
      (status) => {
        const onSubmit = jest.fn();
        const onStop = jest.fn();
        const { container } = render(
          <ChatPrompt status={status} onSubmit={onSubmit} onStop={onStop} />
        );
        const button = getButton(container);

        expect(button).toHaveAttribute('aria-label', 'Stop response');
        expect(button).not.toBeDisabled();
        expect(button.querySelector(stopIconSelector)).not.toBeNull();
        expect(button.querySelector(sendIconSelector)).toBeNull();

        userEvent.click(button);

        expect(onStop).toHaveBeenCalledTimes(1);
        expect(onSubmit).not.toHaveBeenCalled();
      }
    );

    test('stops the reply when only spaces are typed', () => {
      const onSubmit = jest.fn();
      const onStop = jest.fn();
      const { container } = render(
        <ChatPrompt
          status="streaming"
          value="   "
          onSubmit={onSubmit}
          onStop={onStop}
        />
      );
      const button = getButton(container);

      expect(button).toHaveAttribute('aria-label', 'Stop response');

      userEvent.click(button);

      expect(onStop).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('follows the input: Stop, then Send once text is typed, then Stop again', () => {
      const { container, rerender } = render(<ChatPrompt status="streaming" />);

      expect(getButton(container)).toHaveAttribute(
        'aria-label',
        'Stop response'
      );

      rerender(<ChatPrompt status="streaming" value="Next question" />);

      expect(getButton(container)).toHaveAttribute(
        'aria-label',
        'Send message'
      );

      rerender(<ChatPrompt status="streaming" value="" />);

      expect(getButton(container)).toHaveAttribute(
        'aria-label',
        'Stop response'
      );
    });

    test('uses the custom send and stop labels', () => {
      const translations = {
        sendMessageTooltip: 'Custom send',
        stopResponseTooltip: 'Custom stop',
      };
      const { container, rerender } = render(
        <ChatPrompt
          status="streaming"
          value="Next question"
          translations={translations}
        />
      );

      expect(getButton(container)).toHaveAttribute('aria-label', 'Custom send');

      rerender(<ChatPrompt status="streaming" translations={translations} />);

      expect(getButton(container)).toHaveAttribute('aria-label', 'Custom stop');
    });
  });
});
