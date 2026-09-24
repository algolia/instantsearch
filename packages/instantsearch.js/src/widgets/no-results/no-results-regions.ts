import connectNoResults from '../../connectors/no-results/connectNoResults';
import {
  createDocumentationMessageGenerator,
  getContainerNode,
  warning,
} from '../../lib/utils';

import type { NoResultsConnectorParams } from '../../connectors/no-results/connectNoResults';

const withUsage = createDocumentationMessageGenerator({ name: 'no-results' });

export type NoResultsRegionsWidgetParams = NoResultsConnectorParams & {
  /**
   * The results column, authored by the user. Hidden on no results.
   */
  content?: string | HTMLElement;
  /**
   * What to show instead, authored by the user. Shown only on no results.
   */
  fallback?: string | HTMLElement;
};

// Widgets that must stay reachable on no results: hiding them strands the
// user. Matched by class, so only built-in widgets are detected.
const RECOVERY_WIDGETS = [
  '.ais-SearchBox',
  '.ais-RefinementList',
  '.ais-CurrentRefinements',
  '.ais-ClearRefinements',
];

// POC F: the user owns the markup; the widget only toggles two regions. The
// widgets inside them are ordinary widgets added by the user, so there is no
// composite widget and no nested add/remove.
export default function noResultsRegions(
  widgetParams: NoResultsRegionsWidgetParams
) {
  const { content, fallback, ...connectorParams } = widgetParams || {};

  if (!content && !fallback) {
    throw new Error(
      withUsage('The `content` or `fallback` option is required.')
    );
  }

  const contentNode = content ? getContainerNode(content) : null;
  const fallbackNode = fallback ? getContainerNode(fallback) : null;
  // Regions are the user's elements: restore their own inline `display`
  // rather than assuming one.
  const originalDisplay = {
    content: contentNode?.style.display ?? '',
    fallback: fallbackNode?.style.display ?? '',
  };
  // Hidden until we know there are no results, so it doesn't flash.
  if (fallbackNode) fallbackNode.style.display = 'none';

  let hasWarned = false;

  const makeWidget = connectNoResults(
    ({ hasNoResults }) => {
      if (contentNode) {
        // Inline style, not `hidden`: any author `display` rule beats the
        // `[hidden]` UA rule.
        contentNode.style.display = hasNoResults
          ? 'none'
          : originalDisplay.content;
      }
      if (fallbackNode) {
        fallbackNode.style.display = hasNoResults
          ? originalDisplay.fallback
          : 'none';
      }

      if (__DEV__ && contentNode && !hasWarned) {
        const stranded = RECOVERY_WIDGETS.filter((selector) =>
          contentNode.querySelector(selector)
        );
        if (stranded.length > 0) {
          hasWarned = true;
          warning(
            false,
            `The \`content\` of \`noResults\` contains ${stranded.join(
              ', '
            )}. It is hidden when there are no results, so users can't change their search. Move it outside of \`content\`.`
          );
        }
      }
    },
    () => {
      if (contentNode) contentNode.style.display = originalDisplay.content;
      // Nothing to fall back from once the widget is gone.
      if (fallbackNode) fallbackNode.style.display = 'none';
    }
  );

  return {
    ...makeWidget(connectorParams as NoResultsConnectorParams),
    $$widgetType: 'ais.noResults' as const,
  };
}
