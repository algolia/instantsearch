import { fakeAct } from '../../common';

import { createOptionsTests } from './options';

import type { TestOptions, TestSetup } from '../../common';
import type { TasksConnectorParams } from 'instantsearch.js/src/connectors/tasks/connectTasks';

/**
 * Each flavor renders the render state into `Tasks-output`, `Tasks-isLoading`
 * and `Tasks-error` (JSON of `name`, `message`, `status`, `body`), and wires a
 * `Tasks-submit` button that submits `submitInput` and a `Tasks-abort` button.
 */
export type TasksConnectorSetup = TestSetup<{
  widgetParams: TasksConnectorParams & {
    submitInput?: Record<string, unknown>;
  };
}>;

export function createTasksConnectorTests(
  setup: TasksConnectorSetup,
  { act = fakeAct, skippedTests = {}, flavor = 'javascript' }: TestOptions = {}
) {
  beforeAll(() => {
    document.body.innerHTML = '';
  });

  describe('Tasks connector common tests', () => {
    createOptionsTests(setup, { act, skippedTests, flavor });
  });
}
