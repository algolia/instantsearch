import { fakeAct } from '../../common';

import { createOptionsTests } from './options';
import { createStateTests } from './state';

import type { TestOptions, TestSetup } from '../../common';
import type { RecommendedForYouConnectorParams } from 'instantsearch.js/src/connectors/recommended-for-you/connectRecommendedForYou';

export type RecommendedForYouConnectorSetup = TestSetup<{
  widgetParams: RecommendedForYouConnectorParams;
}>;

export function createRecommendedForYouConnectorTests(
  setup: RecommendedForYouConnectorSetup,
  { act = fakeAct, skippedTests = {}, flavor = 'javascript' }: TestOptions = {}
) {
  beforeAll(() => {
    document.body.innerHTML = '';
  });

  describe('RecommendedForYou connector common tests', () => {
    createOptionsTests(setup, { act, skippedTests, flavor });
    createStateTests(setup, { act, skippedTests, flavor });
  });
}
