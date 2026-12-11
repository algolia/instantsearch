import { fakeAct, skippableDescribe } from '../../common';

import { createLinksTests } from './links';
import { createOptionsTests } from './options';

import type { TestOptions, TestSetup } from '../../common';
import type { RecommendedForYouWidget } from 'instantsearch.js/es/widgets/recommended-for-you/recommended-for-you';

type WidgetParams = Parameters<RecommendedForYouWidget>[0];
export type RecommendedForYouWidgetSetup = TestSetup<{
  widgetParams: Omit<WidgetParams, 'container'>;
}>;

export function createRecommendedForYouWidgetTests(
  setup: RecommendedForYouWidgetSetup,
  { act = fakeAct, skippedTests = {}, flavor = 'javascript' }: TestOptions = {}
) {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  skippableDescribe(
    'RecommendedForYou widget common tests',
    skippedTests,
    () => {
      createOptionsTests(setup, { act, skippedTests, flavor });
      createLinksTests(setup, { act, skippedTests, flavor });
    }
  );
}
