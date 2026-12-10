import { fakeAct, skippableDescribe } from '../../common';

import { createInsightsTests } from './insights';
import { createOptionsTests } from './options';
import { createTemplatesTests } from './templates';

import type { TestOptions, TestSetup } from '../../common';
import type { Chat } from 'instantsearch-core/internal';
import type {
  AutocompleteConnectorParams,
  TransformItemsIndicesConfig,
} from 'instantsearch.js';
import type { AutocompleteWidget } from 'instantsearch.js';
import type { AutocompleteProps } from 'react-instantsearch';

type JSBaseWidgetParams = Parameters<AutocompleteWidget>[0];
type SetupParams = {
  /**
   * Whether the setup also mounts a `chat` widget on the index, for prompt
   * suggestions and AI mode to open. `false` by default.
   */
  renderChat?: boolean;
  /**
   * Passes a chat instance to the mounted `chat` widget instead of an
   * `agentId`, so a test can drive its state (e.g. hold a reply open).
   */
  chat?: Chat<any>;
  /**
   * Whether the setup also mounts a `hits` widget on the parent index so
   * Autocomplete treats it as a results page. `false` by default.
   */
  renderHits?: boolean;
};

export type JSAutocompleteWidgetParams = Omit<JSBaseWidgetParams, 'container'> &
  AutocompleteConnectorParams &
  SetupParams;
export type ReactAutocompleteWidgetParams = AutocompleteProps<any> &
  SetupParams;

type AutocompleteWidgetParams = {
  javascript: JSAutocompleteWidgetParams;
  react: ReactAutocompleteWidgetParams;
  vue: SetupParams & {
    requiresSearch?: boolean;
    indices?: Array<Record<string, unknown>>;
    feeds?: Array<Record<string, unknown>>;
    showQuerySuggestions?: Record<string, unknown>;
    showPromptSuggestions?: Record<string, unknown>;
    showRecent?: boolean | Record<string, unknown>;
    searchParameters?: Record<string, unknown>;
    getSearchPageUrl?: (uiState: any) => string;
    onSelect?: (params: any) => void;
    transformItems?: (
      indices: TransformItemsIndicesConfig[]
    ) => TransformItemsIndicesConfig[];
    placeholder?: string;
    autofocus?: boolean;
    detachedMediaQuery?: string;
    translations?: Record<string, string>;
    aiMode?: boolean;
    submitTarget?: 'page' | 'panel';
    /**
     * Scoped slots (`item`, `header`, `noResults`, `querySuggestionItem`,
     * `promptSuggestionItem`, `recentItem`, `panel`, ...).
     */
    slots?: Record<string, (scope: any) => any>;
  };
};

declare module '../../common' {
  interface FlavoredWidgetParams {
    createAutocompleteWidgetTests: AutocompleteWidgetParams;
  }
}

export type AutocompleteWidgetSetup = TestSetup<{
  widgetParams: AutocompleteWidgetParams;
}>;

export function createAutocompleteWidgetTests(
  setup: AutocompleteWidgetSetup,
  { act = fakeAct, skippedTests = {}, flavor = 'javascript' }: TestOptions = {}
) {
  beforeEach(() => {
    document.body.innerHTML = '';

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });

    Object.defineProperty(window, 'scrollTo', {
      writable: true,
      value: jest.fn(),
    });
  });

  skippableDescribe('Autocomplete widget common tests', skippedTests, () => {
    createOptionsTests(setup, { act, skippedTests, flavor });
    createTemplatesTests(setup, { act, skippedTests, flavor });
    createInsightsTests(setup, { act, skippedTests, flavor });
  });
}
createAutocompleteWidgetTests.flavored = true;
