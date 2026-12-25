/** @jsx createElement */
import { cx } from '../../lib';

import type { ChatLayoutOwnProps } from './types';
import type { ComponentProps, Renderer } from '../../types';

export function createChatLayoutRenderer({
  createElement,
}: Pick<Renderer, 'createElement'>) {
  return function renderChatLayout(
    userProps: ChatLayoutOwnProps & { parentElement?: string },
    layoutClassName: string,
    withState: boolean
  ) {
    const {
      open,
      maximized,
      headerComponent,
      messagesComponent,
      promptComponent,
      classNames = {},
      className,
      parentElement: _parentElement,
      messages: _messages,
      status: _status,
      isClearing: _isClearing,
      clearMessages: _clearMessages,
      onClearTransitionEnd: _onClearTransitionEnd,
      suggestions: _suggestions,
      tools: _tools,
      sendMessage: _sendMessage,
      regenerate: _regenerate,
      stop: _stop,
      error: _error,
      ...rest
    } = userProps;

    // React versions before 19 preserve unknown boolean attributes as numbers.
    const inert = open ? undefined : (1 as unknown as boolean);

    return (
      <div
        {...(rest as ComponentProps<'div'>)}
        className={cx(
          'ais-Chat',
          layoutClassName,
          withState && maximized && `${layoutClassName}--maximized`,
          classNames.root,
          className
        )}
      >
        <div
          {...(withState ? { inert } : {})}
          className={cx(
            'ais-Chat-container',
            withState && open && 'ais-Chat-container--open',
            withState && maximized && 'ais-Chat-container--maximized',
            classNames.container
          )}
        >
          {headerComponent}
          {messagesComponent}
          {promptComponent}
        </div>
      </div>
    );
  };
}
