/** @jsx h */

import { cx } from 'instantsearch-ui-components';
import { h, render } from 'preact';

import TemplateComponent from '../../components/Template/Template';
import connectNoResults from '../../connectors/no-results/connectNoResults';
import { component } from '../../lib/suit';
import { prepareTemplateProps } from '../../lib/templating';
import {
  getContainerNode,
  createDocumentationMessageGenerator,
} from '../../lib/utils';

import type {
  NoResultsConnectorParams,
  NoResultsRenderState,
} from '../../connectors/no-results/connectNoResults';
import type { RendererOptions, Template } from '../../types';

const withUsage = createDocumentationMessageGenerator({ name: 'no-results' });
const suit = component('NoResults');

export type NoResultsTemplates = Partial<{
  /**
   * Replaces the whole empty state. Receives `askChat` & co. to wire a CTA.
   */
  default: Template<NoResultsRenderState>;
}>;

export type NoResultsWidgetParams = NoResultsConnectorParams & {
  container: string | HTMLElement;
  templates?: NoResultsTemplates;
  cssClasses?: Partial<{
    root: string | string[];
    text: string | string[];
    askChatButton: string | string[];
  }>;
};

// POC C: minimal markup. A real widget would get its layout from
// `instantsearch-ui-components` so React/Vue share it.
export default function noResults(widgetParams: NoResultsWidgetParams) {
  const {
    container,
    templates = {},
    cssClasses = {},
    ...connectorParams
  } = widgetParams || {};

  if (!container) {
    throw new Error(withUsage('The `container` option is required.'));
  }

  const containerNode = getContainerNode(container);

  const renderNoResults = (
    renderState: NoResultsRenderState &
      RendererOptions<NoResultsConnectorParams>
  ) => {
    const { hasNoResults, query, canAskChat, isChatBusy, askChat } =
      renderState;

    if (!hasNoResults) {
      render(null, containerNode);
      return;
    }

    if (templates.default) {
      const templateProps = prepareTemplateProps({
        defaultTemplates: {} as NoResultsTemplates,
        templatesConfig: renderState.instantSearchInstance.templatesConfig,
        templates,
      });
      render(
        <TemplateComponent
          {...templateProps}
          templateKey="default"
          rootProps={{ className: cx(suit(), cssClasses.root) }}
          data={renderState}
        />,
        containerNode
      );
      return;
    }

    render(
      <div className={cx(suit(), cssClasses.root)}>
        <p className={cx(suit({ descendantName: 'text' }), cssClasses.text)}>
          No results for “{query}”.
        </p>
        {canAskChat && (
          <button
            type="button"
            className={cx(
              suit({ descendantName: 'askChatButton' }),
              cssClasses.askChatButton
            )}
            disabled={isChatBusy}
            onClick={() => askChat()}
          >
            Ask AI about “{query}”
          </button>
        )}
      </div>,
      containerNode
    );
  };

  const makeWidget = connectNoResults(renderNoResults, () =>
    render(null, containerNode)
  );

  return {
    ...makeWidget(connectorParams),
    $$widgetType: 'ais.noResults' as const,
  };
}
