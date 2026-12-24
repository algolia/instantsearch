/** @jsx createElement */
import { createChatLayoutRenderer } from './createChatLayout';

import type { ChatLayoutOwnProps } from './types';
import type { Renderer } from '../../types';

export function createChatInlineLayoutComponent({ createElement }: Renderer) {
  const renderChatLayout = createChatLayoutRenderer({ createElement });

  return function ChatInlineLayout(userProps: ChatLayoutOwnProps) {
    return renderChatLayout(userProps, 'ais-ChatInlineLayout', false);
  };
}
