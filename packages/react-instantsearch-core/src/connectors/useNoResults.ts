import connectNoResults from 'instantsearch.js/es/connectors/no-results/connectNoResults';

import { useConnector } from '../hooks/useConnector';

import type { AdditionalWidgetProperties } from '../hooks/useConnector';
import type {
  NoResultsConnectorParams,
  NoResultsWidgetDescription,
} from 'instantsearch.js/es/connectors/no-results/connectNoResults';

export type UseNoResultsProps = NoResultsConnectorParams;

// POC C
export function useNoResults(
  props?: UseNoResultsProps,
  additionalWidgetProperties?: AdditionalWidgetProperties
) {
  return useConnector<NoResultsConnectorParams, NoResultsWidgetDescription>(
    connectNoResults,
    props,
    additionalWidgetProperties
  );
}
