import { fakeAct } from '../../common';

import { createOptionsTests } from './options';

import type { TestOptions, TestSetup } from '../../common';
import type { TaskConnectorParams } from 'instantsearch.js/src/connectors/task/connectTask';

/**
 * Each flavor renders the render state into `Task-output`, `Task-isLoading`
 * and `Task-error` (JSON of `name`, `message`, `status`, `body`), and wires a
 * `Task-submit` button that submits `submitInput` and a `Task-abort` button.
 */
export type TaskConnectorSetup = TestSetup<{
  widgetParams: TaskConnectorParams & {
    submitInput?: Record<string, unknown>;
  };
}>;

export function createTaskConnectorTests(
  setup: TaskConnectorSetup,
  { act = fakeAct, skippedTests = {}, flavor = 'javascript' }: TestOptions = {}
) {
  beforeAll(() => {
    document.body.innerHTML = '';
  });

  describe('Task connector common tests', () => {
    createOptionsTests(setup, { act, skippedTests, flavor });
  });
}
