import { connectRecommendedForYou } from 'instantsearch-core';

import { useConnector } from '../hooks/useConnector';

import type { AdditionalWidgetProperties } from '../hooks/useConnector';
import type {
  RecommendedForYouConnector,
  RecommendedForYouConnectorParams,
  RecommendedForYouWidgetDescription,
} from 'instantsearch-core';
import type { BaseHit } from 'instantsearch-core';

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
