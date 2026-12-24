/** @jsx createElement */
import { createChatLayoutRenderer } from './createChatLayout';

import type { ChatLayoutOwnProps } from './types';
import type { Renderer } from '../../types';

export function createChatOverlayLayoutComponent({ createElement }: Renderer) {
  const renderChatLayout = createChatLayoutRenderer({ createElement });

  return function ChatOverlayLayout(userProps: ChatLayoutOwnProps) {
    return renderChatLayout(userProps, 'ais-ChatOverlayLayout', true);
  };
}
