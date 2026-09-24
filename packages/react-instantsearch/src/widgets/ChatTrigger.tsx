import { createChatToggleButtonComponent } from 'instantsearch-ui-components';
import React, { createElement, Fragment } from 'react';
import { useChatTrigger } from 'react-instantsearch-core';

import type { ChatTriggerOpenChatOptions } from 'instantsearch.js/es/connectors/chat/connectChatTrigger';
import type {
  ChatToggleButtonClassNames,
  ChatToggleButtonProps as ChatToggleButtonUiProps,
  Pragma,
} from 'instantsearch-ui-components';

const ChatToggleButton = createChatToggleButtonComponent({
  createElement: createElement as Pragma,
  Fragment,
});

export type ChatTriggerProps = Omit<
  ChatToggleButtonUiProps,
  'open' | 'onClick'
> & {
  /**
   * CSS classes to add to the widget elements.
   */
  classNames?: Partial<ChatToggleButtonClassNames>;

  /**
   * Custom icon component to replace the default sparkles/chevron icons.
   */
  toggleIconComponent?: ChatToggleButtonUiProps['toggleIconComponent'];

  /**
   * Callback when the trigger is clicked.
   */
  onClick?: () => void;

  /**
   * Whether the button is positioned as a floating action button at the
   * bottom-right of the viewport. Set to `false` to render an inline button
   * that flows with surrounding content.
   * @default true
   */
  floating?: boolean;

  /**
   * POC B: message to send when the trigger opens the chat, or a function
   * picking it from the search state, e.g. `({ query }) => query`. Without
   * it, the trigger only toggles the chat.
   */
  message?: ChatTriggerOpenChatOptions['message'];
};

export function ChatTrigger({
  classNames,
  toggleIconComponent,
  onClick,
  floating = true,
  message,
  ...props
}: ChatTriggerProps) {
  const { open, toggleOpen, openChat } = useChatTrigger(
    {},
    { $$widgetType: 'ais.chatTrigger' }
  );

  const handleClick = () => {
    // A trigger carrying a message is an "ask" action, not a toggle: when the
    // chat is already open (e.g. restored from persistence) it must still send.
    if (message === undefined) {
      toggleOpen();
    } else {
      openChat({ message, referer: 'chat-trigger' });
    }
    onClick?.();
  };

  const rootClassName = [
    floating && 'ais-ChatToggleButton--floating',
    classNames?.root,
  ]
    .filter(Boolean)
    .flat() as string[];

  return (
    <ChatToggleButton
      open={open}
      onClick={handleClick}
      classNames={{ ...classNames, root: rootClassName }}
      toggleIconComponent={toggleIconComponent}
      {...props}
    />
  );
}
