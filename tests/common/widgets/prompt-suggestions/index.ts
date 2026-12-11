import { fakeAct, skippableDescribe } from '../../common';

import { createOptionsTests } from './options';
import { createQueueTests } from './queue';
import { createTemplatesTests } from './templates';

import type { TestOptions, TestSetup } from '../../common';
import type { Chat } from 'instantsearch-core/internal';
import type { PromptSuggestionsConnectorParams } from 'instantsearch.js';
import type { PromptSuggestionsWidget } from 'instantsearch.js';
import type { PromptSuggestionsProps } from 'react-instantsearch';

type JSBaseWidgetParams = Parameters<PromptSuggestionsWidget>[0];
/**
 * Whether the setup also mounts a `chat` widget on the index. `true` by
 * default: with no chat and no `onSuggestionClick` override the widget errors,
 * since a clicked suggestion has nowhere to go. Set it to `false` for a test
 * that passes its own `onSuggestionClick`, or one that asserts the error.
 *
 * `chat` passes a chat instance to the mounted `chat` widget instead of an
 * `agentId`, so a test can drive its state (e.g. hold a reply open).
 */
type ChatPresenceParams = { renderChat?: boolean; chat?: Chat<any> };

export type JSPromptSuggestionsWidgetParams = Omit<
  JSBaseWidgetParams,
  'container'
> &
  PromptSuggestionsConnectorParams &
  ChatPresenceParams;
export type ReactPromptSuggestionsWidgetParams = PromptSuggestionsProps &
  ChatPresenceParams;

/**
 * Scoped slots for the Vue widget: `layout` owns the full markup, `header`
 * replaces the default header.
 */
type PromptSuggestionsScopedSlots = {
  layout?: (props: { suggestions: string[] }) => unknown;
  header?: (props: unknown) => unknown;
};

type PromptSuggestionsWidgetParams = {
  javascript: JSPromptSuggestionsWidgetParams;
  react: ReactPromptSuggestionsWidgetParams;
  /**
   * The Vue widget takes the same props as the React one (`agentId`,
   * `transport`, `onSuggestionClick`, …), plus `scopedSlots` for custom
   * rendering.
   */
  vue?: ReactPromptSuggestionsWidgetParams & {
    scopedSlots?: PromptSuggestionsScopedSlots;
  };
};

declare module '../../common' {
  interface FlavoredWidgetParams {
    createPromptSuggestionsWidgetTests: PromptSuggestionsWidgetParams;
  }
}

export type PromptSuggestionsWidgetSetup = TestSetup<{
  widgetParams: PromptSuggestionsWidgetParams;
}>;

export function createPromptSuggestionsWidgetTests(
  setup: PromptSuggestionsWidgetSetup,
  { act = fakeAct, skippedTests = {}, flavor = 'javascript' }: TestOptions = {}
) {
  beforeEach(() => {
    document.body.innerHTML = '';
    // The setup mounts a `chat` alongside the widget, and a chat restores its
    // conversation from `sessionStorage`: without this it inherits whatever the
    // chat suites left behind in the same file.
    sessionStorage.clear();
  });

  skippableDescribe(
    'PromptSuggestions widget common tests',
    skippedTests,
    () => {
      createOptionsTests(setup, { act, skippedTests, flavor });
      createQueueTests(setup, { act, skippedTests, flavor });
      createTemplatesTests(setup, { act, skippedTests, flavor });
    }
  );
}
createPromptSuggestionsWidgetTests.flavored = true;
