import { connectTask } from 'instantsearch-core';

import { useConnector } from '../hooks/useConnector';

import type { AdditionalWidgetProperties } from '../hooks/useConnector';
import type {
  TaskConnectorParams,
  TaskWidgetDescription,
} from 'instantsearch-core';

export type UseTaskProps = TaskConnectorParams;

export function useTask<TOutput = unknown>(
  props: UseTaskProps,
  additionalWidgetProperties?: AdditionalWidgetProperties
) {
  return useConnector<TaskConnectorParams, TaskWidgetDescription<TOutput>>(
    connectTask,
    props,
    additionalWidgetProperties
  );
}
