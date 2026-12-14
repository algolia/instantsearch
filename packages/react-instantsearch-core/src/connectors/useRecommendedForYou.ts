import connectRecommendedForYou from 'instantsearch.js/es/connectors/recommended-for-you/connectRecommendedForYou';

import { useConnector } from '../hooks/useConnector';

import type { AdditionalWidgetProperties } from '../hooks/useConnector';
import type { BaseHit } from 'instantsearch.js';
import type {
  RecommendedForYouConnector,
  RecommendedForYouConnectorParams,
  RecommendedForYouWidgetDescription,
} from 'instantsearch.js/es/connectors/recommended-for-you/connectRecommendedForYou';

export type UseRecommendedForYouProps<THit extends BaseHit = BaseHit> =
  RecommendedForYouConnectorParams<THit>;

export function useRecommendedForYou<THit extends BaseHit = BaseHit>(
  props?: UseRecommendedForYouProps<THit>,
  additionalWidgetProperties?: AdditionalWidgetProperties
) {
  return useConnector<
    RecommendedForYouConnectorParams<THit>,
    RecommendedForYouWidgetDescription<THit>
  >(
    connectRecommendedForYou as RecommendedForYouConnector<THit>,
    props,
    additionalWidgetProperties
  );
}
