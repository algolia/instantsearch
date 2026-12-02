import connectTask from 'instantsearch.js/es/connectors/task/connectTask';

import { useConnector } from '../hooks/useConnector';

import type { AdditionalWidgetProperties } from '../hooks/useConnector';
import type {
  TaskConnectorParams,
  TaskWidgetDescription,
} from 'instantsearch.js/es/connectors/task/connectTask';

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
