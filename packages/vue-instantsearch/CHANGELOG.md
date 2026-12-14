# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [5.0.0-beta.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.35.0...vue-instantsearch@5.0.0-beta.2) (2026-12-14)


### Bug Fixes

* **chat:** export the tool type constants from the public entry [FX-4166] ([#7429](https://github.com/algolia/instantsearch/issues/7429)) ([5c653e1](https://github.com/algolia/instantsearch/commit/5c653e141b0336de26d06e849ef51b6e609004e8))
* **chat:** queue entry-point messages while a reply runs ([#7482](https://github.com/algolia/instantsearch/issues/7482)) ([72dedce](https://github.com/algolia/instantsearch/commit/72dedce66369b30ce84da43ca97829f0b499caa6))
* **insights:** report the flavor version in usage events ([#7358](https://github.com/algolia/instantsearch/issues/7358)) ([d7b72f6](https://github.com/algolia/instantsearch/commit/d7b72f68cb55188a4b2c5c762a26664c528d7dc5))
* **vue:** hand component objects their callbacks as props ([#7424](https://github.com/algolia/instantsearch/issues/7424)) ([bde6428](https://github.com/algolia/instantsearch/commit/bde6428c795c0b95ff52d3d20bde15090b5ebd24))


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([53f37db](https://github.com/algolia/instantsearch/commit/53f37dba5965149f76ef24b1857760d6c1c41f12))


* refactor(stats)!: render the shared Stats markup in every flavor (#7451) ([08cb7d6](https://github.com/algolia/instantsearch/commit/08cb7d6fb02bc3a8784b873f04a322aa37b35037)), closes [#7451](https://github.com/algolia/instantsearch/issues/7451)
* feat(vue)!: promote experimental autocomplete to AisAutocomplete (#7418) ([3f1e817](https://github.com/algolia/instantsearch/commit/3f1e817f94bd9cdb561d7a8902ab5cabf11f1a00)), closes [#7418](https://github.com/algolia/instantsearch/issues/7418)
* refactor(hits)!: share the default hit component across flavors (#7411) ([3a254ba](https://github.com/algolia/instantsearch/commit/3a254ba6518710bb1e4bcd7d265e6f75cee0ac91)), closes [#7411](https://github.com/algolia/instantsearch/issues/7411)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([55e383d](https://github.com/algolia/instantsearch/commit/55e383df70a2b4d408de0b03f242674055ed8e92)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* feat!: drop support for algoliasearch v3 (#7407) ([2492b8b](https://github.com/algolia/instantsearch/commit/2492b8b1240c25f2e6fa57370549fce6dee809c6)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406)
* fix(vue)!: mark the builds side-effect free and stop publishing src [FX-4142] (#7404) ([c6dce36](https://github.com/algolia/instantsearch/commit/c6dce36bbfc50e80aa413e48a3a7c5f5a7464a34)), closes [#7404](https://github.com/algolia/instantsearch/issues/7404) [#6935](https://github.com/algolia/instantsearch/issues/6935) [#6939](https://github.com/algolia/instantsearch/issues/6939) [#5385](https://github.com/algolia/instantsearch/issues/5385) [#7381](https://github.com/algolia/instantsearch/issues/7381)
* fix(instantsearch)!: remove the legacy insightsClient [FX-4099] (#7394) ([28020ee](https://github.com/algolia/instantsearch/commit/28020eedda49addb4154a380a3a548712a6ae24b)), closes [#7394](https://github.com/algolia/instantsearch/issues/7394) [#6403](https://github.com/algolia/instantsearch/issues/6403) [#6462](https://github.com/algolia/instantsearch/issues/6462)
* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([8328ec9](https://github.com/algolia/instantsearch/commit/8328ec9884e56878e91475ca9769e33253b35966)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(vue,react)!: finish ais-state-results and remove flavor-only markup [FX-4097] (#7390) ([f973bd1](https://github.com/algolia/instantsearch/commit/f973bd115a6d8b0354f8e88948bb09344c0ee54c)), closes [#7390](https://github.com/algolia/instantsearch/issues/7390) [#6481](https://github.com/algolia/instantsearch/issues/6481) [algolia/vue-instantsearch#1151](https://github.com/algolia/vue-instantsearch/issues/1151) [#6481](https://github.com/algolia/instantsearch/issues/6481)
* fix(instantsearch)!: remove templatesConfig and numberLocale ([10814ea](https://github.com/algolia/instantsearch/commit/10814eac23b6b1104ffc440fe30b23b6cfe00c77))
* fix(connectors)!: update the connector render states for v5 [FX-4096] (#7383) ([b9f0610](https://github.com/algolia/instantsearch/commit/b9f06103036cc5e5de03b04542a6d0996b851208)), closes [#7383](https://github.com/algolia/instantsearch/issues/7383)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([1560e90](https://github.com/algolia/instantsearch/commit/1560e90a5595492a3d1047beee9ba19704694981))
* fix(connectors)!: remove deprecated render state fields ([6ebed60](https://github.com/algolia/instantsearch/commit/6ebed60f0d95fa07240c53a563597dfb7df757c4))
* fix(instantsearch)!: remove deprecated instance and index APIs ([2729a03](https://github.com/algolia/instantsearch/commit/2729a0344840ac1681a4a65741027552036dd193))
* fix(widgets)!: remove filter suggestions ([4f485cb](https://github.com/algolia/instantsearch/commit/4f485cb3081ecef2f9724ee88156702e72112721))
* fix(widgets)!: remove experimental widgets ([7fd5b34](https://github.com/algolia/instantsearch/commit/7fd5b34cd8e6a632eee636deae614f8f4bb11e12))


### Features

* **chat:** adopt the shared chat components in Vue ([#7412](https://github.com/algolia/instantsearch/issues/7412)) ([47a4954](https://github.com/algolia/instantsearch/commit/47a495431d4661c9bccc0e13d950f354f191c359)), closes [#7425](https://github.com/algolia/instantsearch/issues/7425) [#7425](https://github.com/algolia/instantsearch/issues/7425)
* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([a616450](https://github.com/algolia/instantsearch/commit/a616450eccd621665b17c844c1972570e07e0d8d))
* **highlighting:** add the missing reverse-snippet and reverse-highlight widgets ([#7425](https://github.com/algolia/instantsearch/issues/7425)) ([ef1a8ca](https://github.com/algolia/instantsearch/commit/ef1a8ca5e4ba4692dbab096df467ca5f06696563))
* **ui-components:** shared factories for the classic refinement widgets ([#7413](https://github.com/algolia/instantsearch/issues/7413)) ([da4efad](https://github.com/algolia/instantsearch/commit/da4efad02c2fd3618eb9d07e96a89d49df28235e))


### BREAKING CHANGES

* (instantsearch.js) the default `stats` text formats
`processingTimeMS` with `toLocaleString()`, like React and Vue, so a time
of 1,000ms or more renders as e.g. "1,234ms" instead of "1234ms".
* (react-instantsearch) `StatsClassNames` is now the
shared type from instantsearch-ui-components: it adds `text` and
`announcement`, and accepts `string | string[]`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(stats): render the default content when a Vue slot is empty

An empty or v-if false default slot rendered an empty text instead of the default stats text as in v5.

Adds renderScopedSlot to vue-compat, which treats a slot with no content
(empty, or only a false v-if) as missing, matching what <slot> does.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* `AisExperimentalAutocomplete` (`<ais-experimental-autocomplete>`) is now `AisAutocomplete` (`<ais-autocomplete>`). The previous renderless `AisAutocomplete` (slot wrapper around `connectAutocomplete`) is removed; build it with `connectAutocomplete` and `createWidgetMixin` if needed. The `is-v4-to-v5` codemod renames the identifier and flags imports of the old component.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(codemods): avoid duplicate AisAutocomplete binding in is-v4-to-v5

When a file imports both the old `AisAutocomplete` and `AisExperimentalAutocomplete`, alias the latter's import (`AisAutocomplete as AisExperimentalAutocomplete`) instead of renaming it, so there is no duplicate binding.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* in React InstantSearch, the default placeholder of
`Hits` and `InfiniteHits` (used when no `hitComponent` is given) now
renders the full hit as JSON, like InstantSearch.js, instead of the
first 100 characters wrapped in a `word-break` div.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* refactor(hits)!: use the shared default hit in Vue InstantSearch

`AisHits` now renders through `renderReactCompat` and only passes an
`itemComponent` when the `item` slot is provided, so the shared default
hit from `instantsearch-ui-components` renders otherwise.
`AisInfiniteHits` uses the shared default hit as the `item` slot
fallback. The common tests no longer normalize a Vue-specific default.
* in Vue InstantSearch, the default placeholder of
`AisHits` and `AisInfiniteHits` (used when no `item` slot is given) now
renders the full hit as JSON, like the other flavors, instead of
`objectID: …, index: …`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* `find`, `findIndex` and `isFiniteNumber` are no longer exported from `instantsearch-core`. Use `Array.prototype.find`, `Array.prototype.findIndex` and `Number.isFinite` instead.

- algoliasearch-helper: remove the internal `find`, `findIndex` and `flat` functions in favor of `Array.prototype.find`, `findIndex` and `flat`
- instantsearch-core: remove the `find`, `findIndex` and `isFiniteNumber` utils and update all call sites across packages
- instantsearch-core: use `Object.assign` in `hydrateRecommendCache`

Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>
* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
* the raw `src` folder is no longer published, so imports from `vue-instantsearch/src/...`, such as `vue-instantsearch/src/components/SearchBox.vue`, stop working. Import the widgets by name from `vue-instantsearch` for Vue 2, or from `vue-instantsearch/vue3/es` for Vue 3.

FX-4142

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(vue): check that importing the build doesn't install the plugin

The es and cjs builds are now marked side-effect free, so importing
them must not register anything. The app installs the plugin with
Vue.use, and only the UMD build does it on load, for script tags.
test:exports now imports vue2/es and checks that no Ais* component is
registered globally. Vue 3 has no global registry to check.

FX-4142

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(vue): import the build by path in the plugin check

An exports map that lists vue2/es but not vue2/es/index.js, like the
* `withInsights`, `inferInsightsPayload`, `connectHitsWithInsights` and `connectInfiniteHitsWithInsights` are removed from `instantsearch-core` and `instantsearch.js`, and the slots of Vue's `ais-hits` and `ais-infinite-hits` no longer receive `insights`. Use the `insights` option of InstantSearch and the `sendEvent` function from the render state or the slot instead.

FX-4099

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(instantsearch)!: remove the insightsClient option

The `insightsClient` option of InstantSearch only fed the `insights()`
render state function that `withInsights` added, and it was deprecated
in favor of the `insights` option. InstantSearch no longer reads it or
exposes `search.insightsClient`, and Vue's `ais-instant-search` drops
the `insights-client` prop. The `insightsClient` of the insights
middleware, passed through the `insights` option, is unchanged. The
usage events no longer list the removed option among the ones they
leave out.
* the `insightsClient` option of InstantSearch, `search.insightsClient` and the `insights-client` prop of Vue's `ais-instant-search` are removed. Pass the client to the insights middleware instead, with `insights: { insightsClient }`.

FX-4099

Co-authored-by: Cursor <cursoragent@cursor.com>
* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* the `ais-clear-refinements` button no longer has `type="reset"`, like the JS and React widgets. Update CSS selectors or tests that target it by that attribute. Inside a form, clicking it still only clears the refinements.

FX-4097

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(vue)!: stop spreading results at the root of ais-state-results slot props

The default slot now receives only { results, state, status, error }.
* the default slot of `ais-state-results` only receives `results`, `state`, `status` and `error`, instead of also every key of the results at its root. Read those keys from `results`, for example `v-slot="{ results: { query, hits } }"` instead of `v-slot="{ query, hits }"`.

FX-4097

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(vue)!: remove the unused connectStateResults

`ais-state-results` reads the results and the search state itself since
it started listening to the instance's `render` event
* `vue-instantsearch/src/connectors/connectStateResults` is removed. Use `ais-state-results` instead.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(react)!: remove the noRefinement modifier from the CurrentRefinements list

React InstantSearch was the only flavor to add
`ais-CurrentRefinements-list--noRefinement` to the list when nothing is
refined. The InstantSearch.css specs only define the modifier on the
root, `ais-CurrentRefinements--noRefinement`, which stays. The
`noRefinementList` key of `classNames` goes with it, and the common
tests no longer strip the class from React's output.
* the `CurrentRefinements` list no longer gets `ais-CurrentRefinements-list--noRefinement` when there are no refinements, and the `classNames.noRefinementList` prop is removed. Style the root's `ais-CurrentRefinements--noRefinement`, or pass `classNames.noRefinementRoot`, instead.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* the `numberLocale` option and the `templatesConfig`
property of the InstantSearch instance are removed, and `templatesConfig`
is no longer part of widgets' init and render options.

FX-4085
* the `hasMapMoveSinceLastRefine` render-state property of
connectGeoSearch (and useGeoSearch) is renamed to `hasMapMovedSinceLastRefine`.
The old name is removed without an alias.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(widgets)!: replace remaining hasRefinements with canRefine [FX-4096]
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the following deprecated connector render state fields are removed:

- `hits` from `connectHits` and `connectInfiniteHits` (and `useHits` / `useInfiniteHits`). Use `items`.
- `hasNoResults` from `connectSortBy`, `connectRatingMenu`, `connectNumericMenu` and `connectHitsPerPage` (and the Vue `has-no-results` slot prop of `ais-sort-by` / `ais-hits-per-page`). Use `canRefine`.
- `hasRefinements` from `connectClearRefinements`. Use `canRefine`.
- `isSearchStalled` from `connectSearchBox` (and `useSearchBox`). Use `instantSearchInstance.status === 'stalled'` (`useInstantSearch().status` in React).
- the `Hits` type. Use `Hit[]`.
- the `ToggleRefinementConnector` / `ToggleRefinementWidgetDescription` re-exports from `connectors/toggle-refinement/types`. Import them from `connectToggleRefinement`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the following deprecated APIs are removed:

- `searchFunction` option (and the React/Vue `searchFunction` / `search-function` props). Use `onStateChange` instead.
- `addWidget()` / `removeWidget()`. Use `addWidgets([widget])` / `removeWidgets([widget])`.
- `EXPERIMENTAL_use()`. Use `use()`.
- `_isSearchStalled`. Use `status === 'stalled'`.
- `EXPERIMENTAL_isolated` on the `index` widget. Use `isolated`.
- `getWidgetState` (on the `index` widget and as a widget lifecycle hook). Use `getWidgetUiState`.
- `searchMetadata` in widget init/render options. Use `status`.
- the `searchParameters` option warning (the option itself was removed in v4). Use the `configure` widget.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* experimental configure related items is replaced with related products
* experimental dynamic widgets is replaced with dynamic widgets

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* browser support is now: "chrome >= 60, firefox >= 55, safari >= 12.2, not op_mini all". If you need any lower browser support, ensure you run the package through a bundler and/or transformer.

Co-authored-by: Haroen Viaene <hello@haroen.me>
Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>





# [5.0.0-beta.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.33.1...vue-instantsearch@5.0.0-beta.1) (2026-12-04)


### Bug Fixes

* **chat:** export the tool type constants from the public entry [FX-4166] ([#7429](https://github.com/algolia/instantsearch/issues/7429)) ([0212b46](https://github.com/algolia/instantsearch/commit/0212b46969341afaf7735ca09ca9475f2ff40877))
* **insights:** report the flavor version in usage events ([#7358](https://github.com/algolia/instantsearch/issues/7358)) ([43fab88](https://github.com/algolia/instantsearch/commit/43fab88fcd1c3bbcf4c40ea115fb01f732dbaa2c))
* **vue:** hand component objects their callbacks as props ([#7424](https://github.com/algolia/instantsearch/issues/7424)) ([4f3484a](https://github.com/algolia/instantsearch/commit/4f3484a5673fcd405b00d51d36f126a6f1bb4bc8))


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([980ce16](https://github.com/algolia/instantsearch/commit/980ce1658e20a75e7755d122c30a926568cab38c))


* refactor(stats)!: render the shared Stats markup in every flavor (#7451) ([9bb4668](https://github.com/algolia/instantsearch/commit/9bb4668e53e5f6f1b230d240a94564b3e0aae960)), closes [#7451](https://github.com/algolia/instantsearch/issues/7451)
* feat(vue)!: promote experimental autocomplete to AisAutocomplete (#7418) ([7490688](https://github.com/algolia/instantsearch/commit/749068880e44f434ff620e4cba663873f2e67190)), closes [#7418](https://github.com/algolia/instantsearch/issues/7418)
* refactor(hits)!: share the default hit component across flavors (#7411) ([9ad8635](https://github.com/algolia/instantsearch/commit/9ad86357ca91c1ffba1a1ab961d39e82b3090c9b)), closes [#7411](https://github.com/algolia/instantsearch/issues/7411)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([325e7eb](https://github.com/algolia/instantsearch/commit/325e7ebfc2295f3a7877919d813b993e83334044)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* feat!: drop support for algoliasearch v3 (#7407) ([e62fb2b](https://github.com/algolia/instantsearch/commit/e62fb2bad6f3b38d291c552060827e6b5b3f733c)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406) [#7385](https://github.com/algolia/instantsearch/issues/7385)
* fix(vue)!: mark the builds side-effect free and stop publishing src [FX-4142] (#7404) ([f1d4e2f](https://github.com/algolia/instantsearch/commit/f1d4e2fef39d14f8f1a042a6f2cf178903cdffc5)), closes [#7404](https://github.com/algolia/instantsearch/issues/7404) [#6935](https://github.com/algolia/instantsearch/issues/6935) [#6939](https://github.com/algolia/instantsearch/issues/6939) [#5385](https://github.com/algolia/instantsearch/issues/5385) [#7381](https://github.com/algolia/instantsearch/issues/7381)
* fix(instantsearch)!: remove the legacy insightsClient [FX-4099] (#7394) ([306b50b](https://github.com/algolia/instantsearch/commit/306b50bd2ad32245e1e643a50dfff08f738987c5)), closes [#7394](https://github.com/algolia/instantsearch/issues/7394) [#6403](https://github.com/algolia/instantsearch/issues/6403) [#6462](https://github.com/algolia/instantsearch/issues/6462)
* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([e71da78](https://github.com/algolia/instantsearch/commit/e71da78e341c3e65431e781969714773ae362f79)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(vue,react)!: finish ais-state-results and remove flavor-only markup [FX-4097] (#7390) ([504f185](https://github.com/algolia/instantsearch/commit/504f18569f5376853e375ff578c1d29452411293)), closes [#7390](https://github.com/algolia/instantsearch/issues/7390) [#6481](https://github.com/algolia/instantsearch/issues/6481) [algolia/vue-instantsearch#1151](https://github.com/algolia/vue-instantsearch/issues/1151) [#6481](https://github.com/algolia/instantsearch/issues/6481)
* fix(instantsearch)!: remove templatesConfig and numberLocale ([d140190](https://github.com/algolia/instantsearch/commit/d14019033f36756020cda93d115e54ac0091efd6))
* fix(connectors)!: update the connector render states for v5 [FX-4096] (#7383) ([8e382fe](https://github.com/algolia/instantsearch/commit/8e382fee8ae62f4bfed848a5655642053470ce05)), closes [#7383](https://github.com/algolia/instantsearch/issues/7383)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([c491c05](https://github.com/algolia/instantsearch/commit/c491c0552511bbfd9d84abffef607a84272498b0))
* fix(connectors)!: remove deprecated render state fields ([09c8ea2](https://github.com/algolia/instantsearch/commit/09c8ea2397f152dc4c5d1017203e3c67b410b2a6))
* fix(instantsearch)!: remove deprecated instance and index APIs ([4454113](https://github.com/algolia/instantsearch/commit/4454113af9e6c44f736153585d3ddfdd256a4099))
* fix(widgets)!: remove filter suggestions ([7466eab](https://github.com/algolia/instantsearch/commit/7466eabce62a5b7fd21984aeaec87e891abeb144))
* fix(widgets)!: remove experimental widgets ([79d3c7d](https://github.com/algolia/instantsearch/commit/79d3c7dea67bafc0118f9ed45d3362f792e9cd01))


### Features

* **chat:** add a shortcut option to openChat ([#7441](https://github.com/algolia/instantsearch/issues/7441)) ([4717a6e](https://github.com/algolia/instantsearch/commit/4717a6ecbffe457e8cda3ad09eba2ecf86e2757e))
* **chat:** adopt the shared chat components in Vue ([#7412](https://github.com/algolia/instantsearch/issues/7412)) ([62ff8b3](https://github.com/algolia/instantsearch/commit/62ff8b3e366a4ef4daf1788a094ee86dc8360002)), closes [#7425](https://github.com/algolia/instantsearch/issues/7425) [#7425](https://github.com/algolia/instantsearch/issues/7425)
* **chat:** forward userToken to Agent Studio requests ([#7464](https://github.com/algolia/instantsearch/issues/7464)) ([b2874a9](https://github.com/algolia/instantsearch/commit/b2874a98284318908da0416d4621328b862f98a2))
* **chat:** show queued messages and queue sends while a reply runs ([#7462](https://github.com/algolia/instantsearch/issues/7462)) ([da834a6](https://github.com/algolia/instantsearch/commit/da834a6358b0fd69493ab4289a480b08dfc5898f))
* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([090d590](https://github.com/algolia/instantsearch/commit/090d5901f9773ab7f169377710185745071092a6))
* **highlighting:** add the missing reverse-snippet and reverse-highlight widgets ([#7425](https://github.com/algolia/instantsearch/issues/7425)) ([70bc0c1](https://github.com/algolia/instantsearch/commit/70bc0c1c3937e723a067a95ee4e39197976caf17))
* **ui-components:** shared factories for the classic refinement widgets ([#7413](https://github.com/algolia/instantsearch/issues/7413)) ([8fcbf78](https://github.com/algolia/instantsearch/commit/8fcbf78ca058209c2441dfdc2d14be4aad2a2250))


### BREAKING CHANGES

* (instantsearch.js) the default `stats` text formats
`processingTimeMS` with `toLocaleString()`, like React and Vue, so a time
of 1,000ms or more renders as e.g. "1,234ms" instead of "1234ms".
* (react-instantsearch) `StatsClassNames` is now the
shared type from instantsearch-ui-components: it adds `text` and
`announcement`, and accepts `string | string[]`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(stats): render the default content when a Vue slot is empty

An empty or v-if false default slot rendered an empty text instead of the default stats text as in v5.

Adds renderScopedSlot to vue-compat, which treats a slot with no content
(empty, or only a false v-if) as missing, matching what <slot> does.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* `AisExperimentalAutocomplete` (`<ais-experimental-autocomplete>`) is now `AisAutocomplete` (`<ais-autocomplete>`). The previous renderless `AisAutocomplete` (slot wrapper around `connectAutocomplete`) is removed; build it with `connectAutocomplete` and `createWidgetMixin` if needed. The `is-v4-to-v5` codemod renames the identifier and flags imports of the old component.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(codemods): avoid duplicate AisAutocomplete binding in is-v4-to-v5

When a file imports both the old `AisAutocomplete` and `AisExperimentalAutocomplete`, alias the latter's import (`AisAutocomplete as AisExperimentalAutocomplete`) instead of renaming it, so there is no duplicate binding.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* in React InstantSearch, the default placeholder of
`Hits` and `InfiniteHits` (used when no `hitComponent` is given) now
renders the full hit as JSON, like InstantSearch.js, instead of the
first 100 characters wrapped in a `word-break` div.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* refactor(hits)!: use the shared default hit in Vue InstantSearch

`AisHits` now renders through `renderReactCompat` and only passes an
`itemComponent` when the `item` slot is provided, so the shared default
hit from `instantsearch-ui-components` renders otherwise.
`AisInfiniteHits` uses the shared default hit as the `item` slot
fallback. The common tests no longer normalize a Vue-specific default.
* in Vue InstantSearch, the default placeholder of
`AisHits` and `AisInfiniteHits` (used when no `item` slot is given) now
renders the full hit as JSON, like the other flavors, instead of
`objectID: …, index: …`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* `find`, `findIndex` and `isFiniteNumber` are no longer exported from `instantsearch-core`. Use `Array.prototype.find`, `Array.prototype.findIndex` and `Number.isFinite` instead.

- algoliasearch-helper: remove the internal `find`, `findIndex` and `flat` functions in favor of `Array.prototype.find`, `findIndex` and `flat`
- instantsearch-core: remove the `find`, `findIndex` and `isFiniteNumber` utils and update all call sites across packages
- instantsearch-core: use `Object.assign` in `hydrateRecommendCache`

Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>
* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
* the raw `src` folder is no longer published, so imports from `vue-instantsearch/src/...`, such as `vue-instantsearch/src/components/SearchBox.vue`, stop working. Import the widgets by name from `vue-instantsearch` for Vue 2, or from `vue-instantsearch/vue3/es` for Vue 3.

FX-4142

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(vue): check that importing the build doesn't install the plugin

The es and cjs builds are now marked side-effect free, so importing
them must not register anything. The app installs the plugin with
Vue.use, and only the UMD build does it on load, for script tags.
test:exports now imports vue2/es and checks that no Ais* component is
registered globally. Vue 3 has no global registry to check.

FX-4142

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(vue): import the build by path in the plugin check

An exports map that lists vue2/es but not vue2/es/index.js, like the
* `withInsights`, `inferInsightsPayload`, `connectHitsWithInsights` and `connectInfiniteHitsWithInsights` are removed from `instantsearch-core` and `instantsearch.js`, and the slots of Vue's `ais-hits` and `ais-infinite-hits` no longer receive `insights`. Use the `insights` option of InstantSearch and the `sendEvent` function from the render state or the slot instead.

FX-4099

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(instantsearch)!: remove the insightsClient option

The `insightsClient` option of InstantSearch only fed the `insights()`
render state function that `withInsights` added, and it was deprecated
in favor of the `insights` option. InstantSearch no longer reads it or
exposes `search.insightsClient`, and Vue's `ais-instant-search` drops
the `insights-client` prop. The `insightsClient` of the insights
middleware, passed through the `insights` option, is unchanged. The
usage events no longer list the removed option among the ones they
leave out.
* the `insightsClient` option of InstantSearch, `search.insightsClient` and the `insights-client` prop of Vue's `ais-instant-search` are removed. Pass the client to the insights middleware instead, with `insights: { insightsClient }`.

FX-4099

Co-authored-by: Cursor <cursoragent@cursor.com>
* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* the `ais-clear-refinements` button no longer has `type="reset"`, like the JS and React widgets. Update CSS selectors or tests that target it by that attribute. Inside a form, clicking it still only clears the refinements.

FX-4097

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(vue)!: stop spreading results at the root of ais-state-results slot props

The default slot now receives only { results, state, status, error }.
* the default slot of `ais-state-results` only receives `results`, `state`, `status` and `error`, instead of also every key of the results at its root. Read those keys from `results`, for example `v-slot="{ results: { query, hits } }"` instead of `v-slot="{ query, hits }"`.

FX-4097

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(vue)!: remove the unused connectStateResults

`ais-state-results` reads the results and the search state itself since
it started listening to the instance's `render` event
* `vue-instantsearch/src/connectors/connectStateResults` is removed. Use `ais-state-results` instead.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(react)!: remove the noRefinement modifier from the CurrentRefinements list

React InstantSearch was the only flavor to add
`ais-CurrentRefinements-list--noRefinement` to the list when nothing is
refined. The InstantSearch.css specs only define the modifier on the
root, `ais-CurrentRefinements--noRefinement`, which stays. The
`noRefinementList` key of `classNames` goes with it, and the common
tests no longer strip the class from React's output.
* the `CurrentRefinements` list no longer gets `ais-CurrentRefinements-list--noRefinement` when there are no refinements, and the `classNames.noRefinementList` prop is removed. Style the root's `ais-CurrentRefinements--noRefinement`, or pass `classNames.noRefinementRoot`, instead.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* the `numberLocale` option and the `templatesConfig`
property of the InstantSearch instance are removed, and `templatesConfig`
is no longer part of widgets' init and render options.

FX-4085
* the `hasMapMoveSinceLastRefine` render-state property of
connectGeoSearch (and useGeoSearch) is renamed to `hasMapMovedSinceLastRefine`.
The old name is removed without an alias.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(widgets)!: replace remaining hasRefinements with canRefine [FX-4096]
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the following deprecated connector render state fields are removed:

- `hits` from `connectHits` and `connectInfiniteHits` (and `useHits` / `useInfiniteHits`). Use `items`.
- `hasNoResults` from `connectSortBy`, `connectRatingMenu`, `connectNumericMenu` and `connectHitsPerPage` (and the Vue `has-no-results` slot prop of `ais-sort-by` / `ais-hits-per-page`). Use `canRefine`.
- `hasRefinements` from `connectClearRefinements`. Use `canRefine`.
- `isSearchStalled` from `connectSearchBox` (and `useSearchBox`). Use `instantSearchInstance.status === 'stalled'` (`useInstantSearch().status` in React).
- the `Hits` type. Use `Hit[]`.
- the `ToggleRefinementConnector` / `ToggleRefinementWidgetDescription` re-exports from `connectors/toggle-refinement/types`. Import them from `connectToggleRefinement`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the following deprecated APIs are removed:

- `searchFunction` option (and the React/Vue `searchFunction` / `search-function` props). Use `onStateChange` instead.
- `addWidget()` / `removeWidget()`. Use `addWidgets([widget])` / `removeWidgets([widget])`.
- `EXPERIMENTAL_use()`. Use `use()`.
- `_isSearchStalled`. Use `status === 'stalled'`.
- `EXPERIMENTAL_isolated` on the `index` widget. Use `isolated`.
- `getWidgetState` (on the `index` widget and as a widget lifecycle hook). Use `getWidgetUiState`.
- `searchMetadata` in widget init/render options. Use `status`.
- the `searchParameters` option warning (the option itself was removed in v4). Use the `configure` widget.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* experimental configure related items is replaced with related products
* experimental dynamic widgets is replaced with dynamic widgets

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* browser support is now: "chrome >= 60, firefox >= 55, safari >= 12.2, not op_mini all". If you need any lower browser support, ensure you run the package through a bundler and/or transformer.

Co-authored-by: Haroen Viaene <hello@haroen.me>
Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>





# [5.0.0-beta.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.33.1...vue-instantsearch@5.0.0-beta.0) (2026-11-19)


### Bug Fixes

* **chat:** export the tool type constants from the public entry [FX-4166] ([#7429](https://github.com/algolia/instantsearch/issues/7429)) ([a1f160f](https://github.com/algolia/instantsearch/commit/a1f160f9efac5d9e620690700d8be2504018f251))
* **insights:** report the flavor version in usage events ([#7358](https://github.com/algolia/instantsearch/issues/7358)) ([8918638](https://github.com/algolia/instantsearch/commit/89186381ded867a539d5436d4e20c2d05774626e))


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([22e480b](https://github.com/algolia/instantsearch/commit/22e480b441333d92c6c2091a42b51295c4db9e20))


* feat(vue)!: promote experimental autocomplete to AisAutocomplete (#7418) ([3a2351a](https://github.com/algolia/instantsearch/commit/3a2351a7c548e4ad3efe3a8f2e0b47ee527af9c7)), closes [#7418](https://github.com/algolia/instantsearch/issues/7418)
* refactor(hits)!: share the default hit component across flavors (#7411) ([2e651ec](https://github.com/algolia/instantsearch/commit/2e651eca4321a8af42e3c13aae677b937b471d38)), closes [#7411](https://github.com/algolia/instantsearch/issues/7411)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([3f8400c](https://github.com/algolia/instantsearch/commit/3f8400c0aecb795e387d38290d8f34113beaf2f4)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* feat!: drop support for algoliasearch v3 (#7407) ([37bfc77](https://github.com/algolia/instantsearch/commit/37bfc779b761b73fe41e90c09720d4eb26930638)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406) [#7385](https://github.com/algolia/instantsearch/issues/7385)
* fix(vue)!: mark the builds side-effect free and stop publishing src [FX-4142] (#7404) ([95248c3](https://github.com/algolia/instantsearch/commit/95248c342cdab59152bbf5d4fa511590538d8465)), closes [#7404](https://github.com/algolia/instantsearch/issues/7404) [#6935](https://github.com/algolia/instantsearch/issues/6935) [#6939](https://github.com/algolia/instantsearch/issues/6939) [#5385](https://github.com/algolia/instantsearch/issues/5385) [#7381](https://github.com/algolia/instantsearch/issues/7381)
* fix(instantsearch)!: remove the legacy insightsClient [FX-4099] (#7394) ([100f010](https://github.com/algolia/instantsearch/commit/100f010248665200d32b98f24b1c3fd8365ab907)), closes [#7394](https://github.com/algolia/instantsearch/issues/7394) [#6403](https://github.com/algolia/instantsearch/issues/6403) [#6462](https://github.com/algolia/instantsearch/issues/6462)
* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([dd48215](https://github.com/algolia/instantsearch/commit/dd4821516e48d1dac8de6c3bd19bbef406d55ef6)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(vue,react)!: finish ais-state-results and remove flavor-only markup [FX-4097] (#7390) ([064848b](https://github.com/algolia/instantsearch/commit/064848b821289e4c7caf7e8dbd0de2a8306be00d)), closes [#7390](https://github.com/algolia/instantsearch/issues/7390) [#6481](https://github.com/algolia/instantsearch/issues/6481) [algolia/vue-instantsearch#1151](https://github.com/algolia/vue-instantsearch/issues/1151) [#6481](https://github.com/algolia/instantsearch/issues/6481)
* fix(instantsearch)!: remove templatesConfig and numberLocale ([0034c08](https://github.com/algolia/instantsearch/commit/0034c08caee939f225c06cc6f7b0c0c3478898fe))
* fix(connectors)!: update the connector render states for v5 [FX-4096] (#7383) ([aa23e68](https://github.com/algolia/instantsearch/commit/aa23e6892f335a13e2af3ed319f35504edfdd197)), closes [#7383](https://github.com/algolia/instantsearch/issues/7383)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([e71bbc2](https://github.com/algolia/instantsearch/commit/e71bbc2efefb89fd515d47da5c822b497be47d08))
* fix(connectors)!: remove deprecated render state fields ([0528206](https://github.com/algolia/instantsearch/commit/052820626cb49dfcb500694292c9a340a33ff309))
* fix(instantsearch)!: remove deprecated instance and index APIs ([fe4f9fb](https://github.com/algolia/instantsearch/commit/fe4f9fb6a2a901b18f8518e560f0302a469d3759))
* fix(widgets)!: remove filter suggestions ([9100931](https://github.com/algolia/instantsearch/commit/910093119344dbda1aa599f58793e56e6fe907df))
* fix(widgets)!: remove experimental widgets ([eb36cb7](https://github.com/algolia/instantsearch/commit/eb36cb719b7338a954869abf9d378f658666836d))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([eb9972a](https://github.com/algolia/instantsearch/commit/eb9972a3666103aa1f5797fa614618a306c1f2cf))
* **highlighting:** add the missing reverse-snippet and reverse-highlight widgets ([#7425](https://github.com/algolia/instantsearch/issues/7425)) ([ab7de71](https://github.com/algolia/instantsearch/commit/ab7de719d19d5946ecdb28f95f1d74df18d8c9f2))
* **ui-components:** shared factories for the classic refinement widgets ([#7413](https://github.com/algolia/instantsearch/issues/7413)) ([b8a140a](https://github.com/algolia/instantsearch/commit/b8a140a2c6668a25c7449d4c69f75e04c3b6474f))


### BREAKING CHANGES

* `AisExperimentalAutocomplete` (`<ais-experimental-autocomplete>`) is now `AisAutocomplete` (`<ais-autocomplete>`). The previous renderless `AisAutocomplete` (slot wrapper around `connectAutocomplete`) is removed; build it with `connectAutocomplete` and `createWidgetMixin` if needed. The `is-v4-to-v5` codemod renames the identifier and flags imports of the old component.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(codemods): avoid duplicate AisAutocomplete binding in is-v4-to-v5

When a file imports both the old `AisAutocomplete` and `AisExperimentalAutocomplete`, alias the latter's import (`AisAutocomplete as AisExperimentalAutocomplete`) instead of renaming it, so there is no duplicate binding.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* in React InstantSearch, the default placeholder of
`Hits` and `InfiniteHits` (used when no `hitComponent` is given) now
renders the full hit as JSON, like InstantSearch.js, instead of the
first 100 characters wrapped in a `word-break` div.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* refactor(hits)!: use the shared default hit in Vue InstantSearch

`AisHits` now renders through `renderReactCompat` and only passes an
`itemComponent` when the `item` slot is provided, so the shared default
hit from `instantsearch-ui-components` renders otherwise.
`AisInfiniteHits` uses the shared default hit as the `item` slot
fallback. The common tests no longer normalize a Vue-specific default.
* in Vue InstantSearch, the default placeholder of
`AisHits` and `AisInfiniteHits` (used when no `item` slot is given) now
renders the full hit as JSON, like the other flavors, instead of
`objectID: …, index: …`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* `find`, `findIndex` and `isFiniteNumber` are no longer exported from `instantsearch-core`. Use `Array.prototype.find`, `Array.prototype.findIndex` and `Number.isFinite` instead.

- algoliasearch-helper: remove the internal `find`, `findIndex` and `flat` functions in favor of `Array.prototype.find`, `findIndex` and `flat`
- instantsearch-core: remove the `find`, `findIndex` and `isFiniteNumber` utils and update all call sites across packages
- instantsearch-core: use `Object.assign` in `hydrateRecommendCache`

Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>
* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
* the raw `src` folder is no longer published, so imports from `vue-instantsearch/src/...`, such as `vue-instantsearch/src/components/SearchBox.vue`, stop working. Import the widgets by name from `vue-instantsearch` for Vue 2, or from `vue-instantsearch/vue3/es` for Vue 3.

FX-4142

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(vue): check that importing the build doesn't install the plugin

The es and cjs builds are now marked side-effect free, so importing
them must not register anything. The app installs the plugin with
Vue.use, and only the UMD build does it on load, for script tags.
test:exports now imports vue2/es and checks that no Ais* component is
registered globally. Vue 3 has no global registry to check.

FX-4142

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(vue): import the build by path in the plugin check

An exports map that lists vue2/es but not vue2/es/index.js, like the
* `withInsights`, `inferInsightsPayload`, `connectHitsWithInsights` and `connectInfiniteHitsWithInsights` are removed from `instantsearch-core` and `instantsearch.js`, and the slots of Vue's `ais-hits` and `ais-infinite-hits` no longer receive `insights`. Use the `insights` option of InstantSearch and the `sendEvent` function from the render state or the slot instead.

FX-4099

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(instantsearch)!: remove the insightsClient option

The `insightsClient` option of InstantSearch only fed the `insights()`
render state function that `withInsights` added, and it was deprecated
in favor of the `insights` option. InstantSearch no longer reads it or
exposes `search.insightsClient`, and Vue's `ais-instant-search` drops
the `insights-client` prop. The `insightsClient` of the insights
middleware, passed through the `insights` option, is unchanged. The
usage events no longer list the removed option among the ones they
leave out.
* the `insightsClient` option of InstantSearch, `search.insightsClient` and the `insights-client` prop of Vue's `ais-instant-search` are removed. Pass the client to the insights middleware instead, with `insights: { insightsClient }`.

FX-4099

Co-authored-by: Cursor <cursoragent@cursor.com>
* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* the `ais-clear-refinements` button no longer has `type="reset"`, like the JS and React widgets. Update CSS selectors or tests that target it by that attribute. Inside a form, clicking it still only clears the refinements.

FX-4097

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(vue)!: stop spreading results at the root of ais-state-results slot props

The default slot now receives only { results, state, status, error }.
* the default slot of `ais-state-results` only receives `results`, `state`, `status` and `error`, instead of also every key of the results at its root. Read those keys from `results`, for example `v-slot="{ results: { query, hits } }"` instead of `v-slot="{ query, hits }"`.

FX-4097

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(vue)!: remove the unused connectStateResults

`ais-state-results` reads the results and the search state itself since
it started listening to the instance's `render` event
* `vue-instantsearch/src/connectors/connectStateResults` is removed. Use `ais-state-results` instead.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(react)!: remove the noRefinement modifier from the CurrentRefinements list

React InstantSearch was the only flavor to add
`ais-CurrentRefinements-list--noRefinement` to the list when nothing is
refined. The InstantSearch.css specs only define the modifier on the
root, `ais-CurrentRefinements--noRefinement`, which stays. The
`noRefinementList` key of `classNames` goes with it, and the common
tests no longer strip the class from React's output.
* the `CurrentRefinements` list no longer gets `ais-CurrentRefinements-list--noRefinement` when there are no refinements, and the `classNames.noRefinementList` prop is removed. Style the root's `ais-CurrentRefinements--noRefinement`, or pass `classNames.noRefinementRoot`, instead.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* the `numberLocale` option and the `templatesConfig`
property of the InstantSearch instance are removed, and `templatesConfig`
is no longer part of widgets' init and render options.

FX-4085
* the `hasMapMoveSinceLastRefine` render-state property of
connectGeoSearch (and useGeoSearch) is renamed to `hasMapMovedSinceLastRefine`.
The old name is removed without an alias.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(widgets)!: replace remaining hasRefinements with canRefine [FX-4096]
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the following deprecated connector render state fields are removed:

- `hits` from `connectHits` and `connectInfiniteHits` (and `useHits` / `useInfiniteHits`). Use `items`.
- `hasNoResults` from `connectSortBy`, `connectRatingMenu`, `connectNumericMenu` and `connectHitsPerPage` (and the Vue `has-no-results` slot prop of `ais-sort-by` / `ais-hits-per-page`). Use `canRefine`.
- `hasRefinements` from `connectClearRefinements`. Use `canRefine`.
- `isSearchStalled` from `connectSearchBox` (and `useSearchBox`). Use `instantSearchInstance.status === 'stalled'` (`useInstantSearch().status` in React).
- the `Hits` type. Use `Hit[]`.
- the `ToggleRefinementConnector` / `ToggleRefinementWidgetDescription` re-exports from `connectors/toggle-refinement/types`. Import them from `connectToggleRefinement`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the following deprecated APIs are removed:

- `searchFunction` option (and the React/Vue `searchFunction` / `search-function` props). Use `onStateChange` instead.
- `addWidget()` / `removeWidget()`. Use `addWidgets([widget])` / `removeWidgets([widget])`.
- `EXPERIMENTAL_use()`. Use `use()`.
- `_isSearchStalled`. Use `status === 'stalled'`.
- `EXPERIMENTAL_isolated` on the `index` widget. Use `isolated`.
- `getWidgetState` (on the `index` widget and as a widget lifecycle hook). Use `getWidgetUiState`.
- `searchMetadata` in widget init/render options. Use `status`.
- the `searchParameters` option warning (the option itself was removed in v4). Use the `configure` widget.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* experimental configure related items is replaced with related products
* experimental dynamic widgets is replaced with dynamic widgets

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* browser support is now: "chrome >= 60, firefox >= 55, safari >= 12.2, not op_mini all". If you need any lower browser support, ensure you run the package through a bundler and/or transformer.

Co-authored-by: Haroen Viaene <hello@haroen.me>
Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>





# [4.35.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.34.0...vue-instantsearch@4.35.0) (2026-12-14)


### Bug Fixes

* **autocomplete:** dedupe recent searches case-insensitively ([#7489](https://github.com/algolia/instantsearch/issues/7489)) ([4fa568c](https://github.com/algolia/instantsearch/commit/4fa568c8c22af15442792f22c7978285b58c00c0))


### Features

* **recommend:** add Recommended-For-You connector ([#7492](https://github.com/algolia/instantsearch/issues/7492)) ([781d33e](https://github.com/algolia/instantsearch/commit/781d33e4ff72c5f7c5c7252ba33530b72f04d36a))
* **recommend:** add Recommended-For-You JS widget ([#7493](https://github.com/algolia/instantsearch/issues/7493)) ([77421f4](https://github.com/algolia/instantsearch/commit/77421f44d4576b4cb296ef7ce0ca3d893a6e2ad1))
* **recommend:** add Recommended-For-You React and Vue widgets ([#7494](https://github.com/algolia/instantsearch/issues/7494)) ([43d8d4c](https://github.com/algolia/instantsearch/commit/43d8d4ca4fd0be5787b6f709dbc7b1613b0be37a))





# [4.34.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.33.1...vue-instantsearch@4.34.0) (2026-12-08)


### Bug Fixes

* **autocomplete:** navigate to the search page on free-text submission ([#7473](https://github.com/algolia/instantsearch/issues/7473)) ([dd6b60d](https://github.com/algolia/instantsearch/commit/dd6b60defc81db66c1c39bd083fdd02d72001fe7))


### Features

* **chat:** add a shortcut option to openChat ([#7441](https://github.com/algolia/instantsearch/issues/7441)) ([4717a6e](https://github.com/algolia/instantsearch/commit/4717a6ecbffe457e8cda3ad09eba2ecf86e2757e))
* **chat:** expose stick-to-bottom scroll options ([#7471](https://github.com/algolia/instantsearch/issues/7471)) ([65658c8](https://github.com/algolia/instantsearch/commit/65658c8e516982215c149203a76931c2146b37fc))
* **chat:** forward userToken to Agent Studio requests ([#7464](https://github.com/algolia/instantsearch/issues/7464)) ([b2874a9](https://github.com/algolia/instantsearch/commit/b2874a98284318908da0416d4621328b862f98a2))
* **chat:** show queued messages and queue sends while a reply runs ([#7462](https://github.com/algolia/instantsearch/issues/7462)) ([da834a6](https://github.com/algolia/instantsearch/commit/da834a6358b0fd69493ab4289a480b08dfc5898f))





## [4.33.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.33.0...vue-instantsearch@4.33.1) (2026-11-17)

**Note:** Version bump only for package vue-instantsearch





# [4.33.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.32.0...vue-instantsearch@4.33.0) (2026-11-10)


### Features

* **autocomplete:** add submitTarget option to keep queries in the autocomplete [FX-4090] ([#7372](https://github.com/algolia/instantsearch/issues/7372)) ([8a54a31](https://github.com/algolia/instantsearch/commit/8a54a31f58abae4e4bc835fd4e382ea01e49c6d6))





# [4.32.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.31.0...vue-instantsearch@4.32.0) (2026-11-03)


### Bug Fixes

* **chat:** keep the Vue Chat widget when the parent re-renders with inline props ([#7328](https://github.com/algolia/instantsearch/issues/7328)) ([794bad6](https://github.com/algolia/instantsearch/commit/794bad6f737f6095727faf1219c85c8cec7c197f))
* **vue:** read the latest chat input when submitting from a custom prompt ([#7344](https://github.com/algolia/instantsearch/issues/7344)) ([0e42793](https://github.com/algolia/instantsearch/commit/0e42793347c0d73f46cd966245e6c69bef0eb91d))


### Features

* **chat:** add accessible names to the launcher and carousel buttons ([#7332](https://github.com/algolia/instantsearch/issues/7332)) ([7780406](https://github.com/algolia/instantsearch/commit/7780406c56c96b1d2287a38b5e26dce9229da720))
* **vue:** add CompareBar and ResultCard, with common tests [FX-4089] ([#7340](https://github.com/algolia/instantsearch/issues/7340)) ([1598f50](https://github.com/algolia/instantsearch/commit/1598f5096266c4c8ad7e9ff92da7892ddb664f6d))





# [4.31.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.30.1...vue-instantsearch@4.31.0) (2026-10-26)


### Features

* **autocomplete:** add Autocomplete components to Vue ([#7310](https://github.com/algolia/instantsearch/issues/7310)) ([22a9a88](https://github.com/algolia/instantsearch/commit/22a9a88110d050c829f47be01cfa0e7e908e5e4b))
* **chat:** add Chat + ChatTrigger widgets to Vue (phase 1) ([#7130](https://github.com/algolia/instantsearch/issues/7130)) ([12a5b25](https://github.com/algolia/instantsearch/commit/12a5b25e6115c75e5c1be0c3e118776356c1af94))
* **frequentlyBoughtTogether:** add FrequentlyBoughtTogether to Vue ([#7128](https://github.com/algolia/instantsearch/issues/7128)) ([0cfa3e7](https://github.com/algolia/instantsearch/commit/0cfa3e75a4cce66fc4362c3d828099284d64ca63))
* **recommend:** add LookingSimilar, TrendingItems, TrendingFacets to Vue ([#7129](https://github.com/algolia/instantsearch/issues/7129)) ([db46c89](https://github.com/algolia/instantsearch/commit/db46c8905a226ebe5c81fcac25e88bb0aff3e174))
* **relatedProducts:** add RelatedProducts to Vue + hook-based UI infra ([#7127](https://github.com/algolia/instantsearch/issues/7127)) ([ca8e968](https://github.com/algolia/instantsearch/commit/ca8e968bb270630880565598b6320e8652ec4a7e)), closes [#7137](https://github.com/algolia/instantsearch/issues/7137)





## [4.30.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.30.0...vue-instantsearch@4.30.1) (2026-10-12)

**Note:** Version bump only for package vue-instantsearch





## [4.30.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.11...vue-instantsearch@4.30.0) (2026-10-01)

**Note:** Version bump only for package vue-instantsearch



## [4.29.11](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.10...vue-instantsearch@4.29.11) (2026-09-29)


### Bug Fixes

* **search:** deduplicate identical queries ([#7255](https://github.com/algolia/instantsearch/issues/7255)) ([79427b5](https://github.com/algolia/instantsearch/commit/79427b559d803364599958a8729130141ca9c65e)), closes [#6795](https://github.com/algolia/instantsearch/issues/6795)





## [4.29.10](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.9...vue-instantsearch@4.29.10) (2026-09-22)

**Note:** Version bump only for package vue-instantsearch





## [4.29.9](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.8...vue-instantsearch@4.29.9) (2026-09-15)

**Note:** Version bump only for package vue-instantsearch





## [4.29.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.7...vue-instantsearch@4.29.8) (2026-09-03)

**Note:** Version bump only for package vue-instantsearch





## [4.29.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.6...vue-instantsearch@4.29.7) (2026-09-01)

**Note:** Version bump only for package vue-instantsearch





## [4.29.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.5...vue-instantsearch@4.29.6) (2026-08-31)


### Bug Fixes

* **index:** keep widget uiState when its parameters change ([#7206](https://github.com/algolia/instantsearch/issues/7206)) ([2afe171](https://github.com/algolia/instantsearch/commit/2afe171a896adcfacdd3ba5f52dc73972cce75e5)), closes [#7201](https://github.com/algolia/instantsearch/issues/7201) [#6635](https://github.com/algolia/instantsearch/issues/6635)





## [4.29.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.4...vue-instantsearch@4.29.5) (2026-08-24)

**Note:** Version bump only for package vue-instantsearch





## [4.29.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.3...vue-instantsearch@4.29.4) (2026-08-19)

**Note:** Version bump only for package vue-instantsearch





## [4.29.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.2...vue-instantsearch@4.29.3) (2026-08-13)

**Note:** Version bump only for package vue-instantsearch





## [4.29.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.1...vue-instantsearch@4.29.2) (2026-08-12)

**Note:** Version bump only for package vue-instantsearch





## [4.29.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.29.0...vue-instantsearch@4.29.1) (2026-08-10)

**Note:** Version bump only for package vue-instantsearch





# [4.29.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.28.1...vue-instantsearch@4.29.0) (2026-08-06)


### Features

* **agent studio:** add prompt suggestions widget ([#7054](https://github.com/algolia/instantsearch/issues/7054)) ([0eb1ca7](https://github.com/algolia/instantsearch/commit/0eb1ca7eb7fd90faf428b0bbe553cbefe327ea97))





## [4.28.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.28.0...vue-instantsearch@4.28.1) (2026-07-23)

**Note:** Version bump only for package vue-instantsearch





# [4.28.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.27.1...vue-instantsearch@4.28.0) (2026-07-21)


### Features

* allow chat and autocomplete to opt out of main search ([#7111](https://github.com/algolia/instantsearch/issues/7111)) ([997a511](https://github.com/algolia/instantsearch/commit/997a511f7ca034c92fcc53bd707c6448cf1bfdcf))





## [4.27.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.27.0...vue-instantsearch@4.27.1) (2026-07-14)

**Note:** Version bump only for package vue-instantsearch





# [4.27.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.11...vue-instantsearch@4.27.0) (2026-07-07)


### Bug Fixes

* **pagination:** mark the current page with aria-current ([#7103](https://github.com/algolia/instantsearch/issues/7103)) ([f3db948](https://github.com/algolia/instantsearch/commit/f3db948b884e64c1b121fbb3801b10959ddb07ea)), closes [#7098](https://github.com/algolia/instantsearch/issues/7098)
* **refinement-list:** expose show more/less state via aria-expanded ([#7102](https://github.com/algolia/instantsearch/issues/7102)) ([7d82c2f](https://github.com/algolia/instantsearch/commit/7d82c2f101b4a69b3d613d9cfb9be44e0881a4ea)), closes [#7098](https://github.com/algolia/instantsearch/issues/7098)
* **searchbox:** give submit and reset buttons a reliable accessible name ([#7100](https://github.com/algolia/instantsearch/issues/7100)) ([59aba4f](https://github.com/algolia/instantsearch/commit/59aba4f7cf422e814ac3df35fbe8eada434ef30a)), closes [#7098](https://github.com/algolia/instantsearch/issues/7098) [#7098](https://github.com/algolia/instantsearch/issues/7098)


### Features

* **refinement-list:** allow a custom accessible name for the show more button ([#7101](https://github.com/algolia/instantsearch/issues/7101)) ([cf04cb7](https://github.com/algolia/instantsearch/commit/cf04cb758b7e2ba2c8e0c07c9ec8157491bcaee5)), closes [#7098](https://github.com/algolia/instantsearch/issues/7098)
* **stats:** announce result changes to screen readers ([#7099](https://github.com/algolia/instantsearch/issues/7099)) ([0821eb8](https://github.com/algolia/instantsearch/commit/0821eb846b9bbf6ec3740b39050798eaec133855)), closes [#7098](https://github.com/algolia/instantsearch/issues/7098)





## [4.26.11](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.9...vue-instantsearch@4.26.11) (2026-06-30)

**Note:** Version bump only for package vue-instantsearch





## [4.26.10](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.9...vue-instantsearch@4.26.10) (2026-06-25)

**Note:** Version bump only for package vue-instantsearch





## [4.26.9](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.8...vue-instantsearch@4.26.9) (2026-06-19)


### Bug Fixes

* **range-slider:** make handles keyboard-movable without snap points ([#7071](https://github.com/algolia/instantsearch/issues/7071)) ([55bd627](https://github.com/algolia/instantsearch/commit/55bd627dbacabd538b92aa1c8654ec3631e59ece))





## [4.26.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.7...vue-instantsearch@4.26.8) (2026-06-09)

**Note:** Version bump only for package vue-instantsearch





## [4.26.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.6...vue-instantsearch@4.26.7) (2026-06-03)

**Note:** Version bump only for package vue-instantsearch





## [4.26.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.5...vue-instantsearch@4.26.6) (2026-06-02)

**Note:** Version bump only for package vue-instantsearch





## [4.26.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.4...vue-instantsearch@4.26.5) (2026-05-26)

**Note:** Version bump only for package vue-instantsearch





## [4.26.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.3...vue-instantsearch@4.26.4) (2026-05-19)

**Note:** Version bump only for package vue-instantsearch





## [4.26.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.2...vue-instantsearch@4.26.3) (2026-05-12)

**Note:** Version bump only for package vue-instantsearch





## [4.26.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.26.0...vue-instantsearch@4.26.1) (2026-05-05)


### Bug Fixes

* **feeds:** rename searchScope to isolated ([#7013](https://github.com/algolia/instantsearch/issues/7013)) ([8c43f3a](https://github.com/algolia/instantsearch/commit/8c43f3a4741ebbf52a331fa3f65006d4d0695df7))





# [4.26.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.25.1...vue-instantsearch@4.26.0) (2026-05-05)


### Features

* **composition:** add Feeds widget to support multifeed ([#7004](https://github.com/algolia/instantsearch/issues/7004)) ([ecc40d9](https://github.com/algolia/instantsearch/commit/ecc40d98dd19922b510dd3d769fc490519cede64)), closes [#6954](https://github.com/algolia/instantsearch/issues/6954)





## [4.25.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.25.0...vue-instantsearch@4.25.1) (2026-04-28)

**Note:** Version bump only for package vue-instantsearch





# [4.25.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.24.4...vue-instantsearch@4.25.0) (2026-04-21)


### Features

* **recommend:** add Trending Facets widget ([#6957](https://github.com/algolia/instantsearch/issues/6957)) ([7a4b137](https://github.com/algolia/instantsearch/commit/7a4b137264b5814bc21d9011bab877e9661729c9))
* **widgets:** ensure all widgets are available from UMD ([#6960](https://github.com/algolia/instantsearch/issues/6960)) ([3c3dbad](https://github.com/algolia/instantsearch/commit/3c3dbad3c169b6330690b628e03531f0d57e60f0))





## [4.24.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.24.3...vue-instantsearch@4.24.4) (2026-03-31)

**Note:** Version bump only for package vue-instantsearch





## [4.24.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.24.2...vue-instantsearch@4.24.3) (2026-03-24)


### Bug Fixes

* **vue:** avoid side-effects ([#6935](https://github.com/algolia/instantsearch/issues/6935)) ([6bef6ec](https://github.com/algolia/instantsearch/commit/6bef6ecb23f0a62ae7ec1529e7954c5d948df55d)), closes [#6932](https://github.com/algolia/instantsearch/issues/6932)





## [4.24.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.24.1...vue-instantsearch@4.24.2) (2026-03-16)

**Note:** Version bump only for package vue-instantsearch





## [4.24.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.24.0...vue-instantsearch@4.24.1) (2026-03-10)

**Note:** Version bump only for package vue-instantsearch





# [4.24.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.23.4...vue-instantsearch@4.24.0) (2026-02-25)


### Features

* **build:** unify build system across monorepo ([#6886](https://github.com/algolia/instantsearch/issues/6886)) ([e8b2ef7](https://github.com/algolia/instantsearch/commit/e8b2ef7dc1b7d98f1ee5518fad7607b5f31bbd96))





## [4.23.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.23.3...vue-instantsearch@4.23.4) (2026-02-24)

**Note:** Version bump only for package vue-instantsearch





## [4.23.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.23.2...vue-instantsearch@4.23.3) (2026-02-17)

**Note:** Version bump only for package vue-instantsearch





## [4.23.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.23.1...vue-instantsearch@4.23.2) (2026-02-10)


### Bug Fixes

* **composition:** forwards parameters in sffv ([#6889](https://github.com/algolia/instantsearch/issues/6889)) ([f908559](https://github.com/algolia/instantsearch/commit/f9085591ebb71d8f56f580c94d6afb7ccbeb5475)), closes [/github.com/algolia/instantsearch/pull/6792/changes#diff-6af3d106c335b51f0e85d49f808b248a9704cb12dab1472606b6e9a383d981b1](https://github.com//github.com/algolia/instantsearch/pull/6792/changes/issues/diff-6af3d106c335b51f0e85d49f808b248a9704cb12dab1472606b6e9a383d981b1) [/github.com/algolia/instantsearch/blob/59f8fbf1a70262ab0927f5fdcde5c3ecbd10e3ba/packages/instantsearch.js/src/lib/InstantSearch.ts#L580-L583](https://github.com//github.com/algolia/instantsearch/blob/59f8fbf1a70262ab0927f5fdcde5c3ecbd10e3ba/packages/instantsearch.js/src/lib/InstantSearch.ts/issues/L580-L583)





## [4.23.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.23.0...vue-instantsearch@4.23.1) (2026-02-03)

**Note:** Version bump only for package vue-instantsearch





# [4.23.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.8...vue-instantsearch@4.23.0) (2026-01-27)


### Features

* add `FilterSuggestions` widget ([#6861](https://github.com/algolia/instantsearch/issues/6861)) ([3ff224f](https://github.com/algolia/instantsearch/commit/3ff224f0c0823c47ace52306ad810a98231a8f83))





## [4.22.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.7...vue-instantsearch@4.22.8) (2025-12-31)

**Note:** Version bump only for package vue-instantsearch





## [4.22.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.6...vue-instantsearch@4.22.7) (2025-12-30)

**Note:** Version bump only for package vue-instantsearch





## [4.22.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.5...vue-instantsearch@4.22.6) (2025-12-10)

**Note:** Version bump only for package vue-instantsearch





## [4.22.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.4...vue-instantsearch@4.22.5) (2025-12-09)

**Note:** Version bump only for package vue-instantsearch





## [4.22.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.3...vue-instantsearch@4.22.4) (2025-12-02)

**Note:** Version bump only for package vue-instantsearch





## [4.22.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.2...vue-instantsearch@4.22.3) (2025-11-18)

**Note:** Version bump only for package vue-instantsearch





## [4.22.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.1...vue-instantsearch@4.22.2) (2025-11-10)

**Note:** Version bump only for package vue-instantsearch





## [4.22.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.22.0...vue-instantsearch@4.22.1) (2025-11-06)

**Note:** Version bump only for package vue-instantsearch





# [4.22.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.21.3...vue-instantsearch@4.22.0) (2025-10-23)


### Features

* **instantsearch.js:** introduce chat widget ([#6705](https://github.com/algolia/instantsearch/issues/6705)) ([d7b360b](https://github.com/algolia/instantsearch/commit/d7b360b0a2d18e3eae42bf89ffae87f10142d0c1))





## [4.21.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.21.2...vue-instantsearch@4.21.3) (2025-09-09)

**Note:** Version bump only for package vue-instantsearch





## [4.21.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.21.1...vue-instantsearch@4.21.2) (2025-07-22)

**Note:** Version bump only for package vue-instantsearch





## [4.21.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.21.0...vue-instantsearch@4.21.1) (2025-07-08)

**Note:** Version bump only for package vue-instantsearch





# [4.21.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.8...vue-instantsearch@4.21.0) (2025-06-16)


### Bug Fixes

* **breadcrumb:** use hierarchical facets only ([#6645](https://github.com/algolia/instantsearch/issues/6645)) ([c9e50d9](https://github.com/algolia/instantsearch/commit/c9e50d9230426c13fd68cf08b0004fc7e19147ce))


### Features

* **refinementList:** add option to disable selecting on searchbox submit ([#6649](https://github.com/algolia/instantsearch/issues/6649)) ([8b9fae6](https://github.com/algolia/instantsearch/commit/8b9fae67738fec4aaf2a2dad93910be9d89ac69b))





## [4.20.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.7...vue-instantsearch@4.20.8) (2025-05-06)

**Note:** Version bump only for package vue-instantsearch





## [4.20.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.6...vue-instantsearch@4.20.7) (2025-04-29)

**Note:** Version bump only for package vue-instantsearch





## [4.20.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.5...vue-instantsearch@4.20.6) (2025-03-18)

**Note:** Version bump only for package vue-instantsearch





## [4.20.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.4...vue-instantsearch@4.20.5) (2025-03-04)

**Note:** Version bump only for package vue-instantsearch





## [4.20.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.3...vue-instantsearch@4.20.4) (2025-01-28)

**Note:** Version bump only for package vue-instantsearch





## [4.20.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.2...vue-instantsearch@4.20.3) (2025-01-28)

**Note:** Version bump only for package vue-instantsearch





## [4.20.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.1...vue-instantsearch@4.20.2) (2025-01-21)

**Note:** Version bump only for package vue-instantsearch





## [4.20.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.20.0...vue-instantsearch@4.20.1) (2025-01-16)

**Note:** Version bump only for package vue-instantsearch





# [4.20.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.13...vue-instantsearch@4.20.0) (2025-01-14)


### Features

* composition ([#6437](https://github.com/algolia/instantsearch/issues/6437)) ([cee83ab](https://github.com/algolia/instantsearch/commit/cee83ab4473dc738dda7c6d928ebed88e3ec4c8d))





## [4.19.13](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.12...vue-instantsearch@4.19.13) (2025-01-07)


### Bug Fixes

* **storybook:** update algoliasearch import statement in vue stories ([#6483](https://github.com/algolia/instantsearch/issues/6483)) ([3215f76](https://github.com/algolia/instantsearch/commit/3215f768489e2e9fc39eec68c3c966846a5d7521))





## [4.19.12](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.11...vue-instantsearch@4.19.12) (2024-12-09)

**Note:** Version bump only for package vue-instantsearch





## [4.19.11](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.10...vue-instantsearch@4.19.11) (2024-11-14)

**Note:** Version bump only for package vue-instantsearch





## [4.19.10](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.9...vue-instantsearch@4.19.10) (2024-11-05)

**Note:** Version bump only for package vue-instantsearch





## [4.19.9](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.8...vue-instantsearch@4.19.9) (2024-10-24)

**Note:** Version bump only for package vue-instantsearch





## [4.19.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.7...vue-instantsearch@4.19.8) (2024-10-22)

**Note:** Version bump only for package vue-instantsearch





## [4.19.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.6...vue-instantsearch@4.19.7) (2024-10-15)

**Note:** Version bump only for package vue-instantsearch





## [4.19.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.5...vue-instantsearch@4.19.6) (2024-10-08)

**Note:** Version bump only for package vue-instantsearch





## [4.19.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.4...vue-instantsearch@4.19.5) (2024-09-24)


### Bug Fixes

* **links:** ensure cmd-click always opens in new tab ([#5994](https://github.com/algolia/instantsearch/issues/5994)) ([1109091](https://github.com/algolia/instantsearch/commit/1109091cb090e25bb9871c9105cfc16cfe5501e5))





## [4.19.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.3...vue-instantsearch@4.19.4) (2024-09-10)


### Bug Fixes

* **flavors:** remove mentions of angular instantsearch ([#6341](https://github.com/algolia/instantsearch/issues/6341)) ([735e8d1](https://github.com/algolia/instantsearch/commit/735e8d1bc32e5532258a5551b11650b8362013b4))





## [4.19.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.2...vue-instantsearch@4.19.3) (2024-08-20)


### Bug Fixes

* **client:** support v5 fully ([#6270](https://github.com/algolia/instantsearch/issues/6270)) ([c3b5e80](https://github.com/algolia/instantsearch/commit/c3b5e80bbb449acb3b9719a7449c6c926d034e34)), closes [#6271](https://github.com/algolia/instantsearch/issues/6271) [#6286](https://github.com/algolia/instantsearch/issues/6286)





## [4.19.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.1...vue-instantsearch@4.19.2) (2024-08-06)

**Note:** Version bump only for package vue-instantsearch





## [4.19.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.19.0...vue-instantsearch@4.19.1) (2024-07-30)


### Bug Fixes

* **imports:** prevent circular import ([#6294](https://github.com/algolia/instantsearch/issues/6294)) ([25fc44f](https://github.com/algolia/instantsearch/commit/25fc44fe113c9bea10c57529a4fc2d16f2c4d18c)), closes [#6292](https://github.com/algolia/instantsearch/issues/6292)





# [4.19.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.18.1...vue-instantsearch@4.19.0) (2024-07-16)


### Bug Fixes

* **cache:** support multi-index and multiple queries per index ([#6275](https://github.com/algolia/instantsearch/issues/6275)) ([60c3f20](https://github.com/algolia/instantsearch/commit/60c3f2066bc24d7af7884094b3f7293bf77d5d2a))
* **vue2:** `augmentedCreateElement` should pass HTML attributes ([#6282](https://github.com/algolia/instantsearch/issues/6282)) ([e0d4c68](https://github.com/algolia/instantsearch/commit/e0d4c682bdcc485973d20363db82db2cf587e8c2))


### Features

* **infinite-hits:** add banners to vue flavor ([#6281](https://github.com/algolia/instantsearch/issues/6281)) ([6022197](https://github.com/algolia/instantsearch/commit/602219719e06360625b1caa8d1f10f3ad0595cdd))





## [4.18.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.18.0...vue-instantsearch@4.18.1) (2024-07-09)


### Bug Fixes

* **algoliasearch:** correctly retrieve headers for v5 ([#6268](https://github.com/algolia/instantsearch/issues/6268)) ([25c72cf](https://github.com/algolia/instantsearch/commit/25c72cf2f1957b72dc237b32a8a73a006753d5e1))





# [4.18.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.17.5...vue-instantsearch@4.18.0) (2024-07-02)


### Features

* **infinite-hits:** add top banner to InfiniteHits widget ([#6243](https://github.com/algolia/instantsearch/issues/6243)) ([9287532](https://github.com/algolia/instantsearch/commit/9287532ec277da963cfddcff82f46bec50ad9a14))





## [4.17.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.17.4...vue-instantsearch@4.17.5) (2024-06-20)


### Bug Fixes

* **helper:** don't send empty "tagRefinements" and "facets" parameters ([#6204](https://github.com/algolia/instantsearch/issues/6204)) ([fb7cc23](https://github.com/algolia/instantsearch/commit/fb7cc23acfaad55579032587a4222647e240838b))





## [4.17.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.17.3...vue-instantsearch@4.17.4) (2024-06-18)

**Note:** Version bump only for package vue-instantsearch





## [4.17.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.17.2...vue-instantsearch@4.17.3) (2024-06-05)

**Note:** Version bump only for package vue-instantsearch





## [4.17.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.17.1...vue-instantsearch@4.17.2) (2024-06-04)


### Bug Fixes

* **hits:** rename the exposed "hits" to "items" ([#6212](https://github.com/algolia/instantsearch/issues/6212)) ([1b99e39](https://github.com/algolia/instantsearch/commit/1b99e3951345a4054c6ff302dc09dd901bec984d))





## [4.17.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.17.0...vue-instantsearch@4.17.1) (2024-05-28)

**Note:** Version bump only for package vue-instantsearch





# [4.17.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.16.2...vue-instantsearch@4.17.0) (2024-05-21)


### Features

* **recommend:** introduce `connectLookingSimilar` connector ([#6180](https://github.com/algolia/instantsearch/issues/6180)) ([78a7723](https://github.com/algolia/instantsearch/commit/78a772329de7958fe3bfcff8014c1a9e3c5c6764))
* **recommend:** introduce `connectRelatedProducts` connector ([#6142](https://github.com/algolia/instantsearch/issues/6142)) ([89c4409](https://github.com/algolia/instantsearch/commit/89c44091ac69245ea5b2fe5b5e38efbaf10f8c69))
* **recommend:** introduce `connectTrendingItems` connector ([#6169](https://github.com/algolia/instantsearch/issues/6169)) ([fa165ab](https://github.com/algolia/instantsearch/commit/fa165abd5a3b4b23121f4d752e46ad1141960591))
* **recommend:** introduce `lookingSimilar` widget ([#6183](https://github.com/algolia/instantsearch/issues/6183)) ([6fae57c](https://github.com/algolia/instantsearch/commit/6fae57c96fdb96bf65d1ab1754ff18803f19929f))
* **recommend:** introduce `relatedProducts` widget ([#6154](https://github.com/algolia/instantsearch/issues/6154)) ([b8602af](https://github.com/algolia/instantsearch/commit/b8602afc042ec28158cdd70e12a01630adce11fa))
* **recommend:** introduce `trendingItems` widget ([#6171](https://github.com/algolia/instantsearch/issues/6171)) ([fdbd8ce](https://github.com/algolia/instantsearch/commit/fdbd8ce59bb4d319168bacf064100a59f9f029b6))





## [4.16.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.16.1...vue-instantsearch@4.16.2) (2024-05-07)

**Note:** Version bump only for package vue-instantsearch





## [4.16.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.16.0...vue-instantsearch@4.16.1) (2024-04-30)


### Bug Fixes

* **vue:** avoid passing a proxied object in Configure ([#6166](https://github.com/algolia/instantsearch/issues/6166)) ([93cfd60](https://github.com/algolia/instantsearch/commit/93cfd60f4a4e9517ec942faf8b8e349041e260cb))
* **vue:** handle multiple children arguments for createElement ([0c99ded](https://github.com/algolia/instantsearch/commit/0c99ded7c4577b8f40b38391c8c10233b42ea948))





# [4.16.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.15.0...vue-instantsearch@4.16.0) (2024-04-18)

**Note:** Version bump only for package vue-instantsearch




# [4.15.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.14.0...vue-instantsearch@4.15.0) (2024-04-02)


### Bug Fixes

* **vue-instantsearch:** only render list in `<refinement-list>` when it has items ([#6092](https://github.com/algolia/instantsearch/issues/6092)) ([9a38de0](https://github.com/algolia/instantsearch/commit/9a38de0851a1b1e245e3b5af12b96da25fb24e72))
* **vue-instantsearch:** properly add `noRefinement` class on `<ais-refinement-list>` ([#6095](https://github.com/algolia/instantsearch/issues/6095)) ([9ae7c05](https://github.com/algolia/instantsearch/commit/9ae7c05ef6d17bd1d945dc1d31c7d87a262d1e06))


### Features

* **vue-instantsearch:** render loading indicator in `<ais-refinement-list>` ([#6096](https://github.com/algolia/instantsearch/issues/6096)) ([830f39e](https://github.com/algolia/instantsearch/commit/830f39e0b9855913e726c98662a4eb3af35f9c59))





# [4.14.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.8...vue-instantsearch@4.14.0) (2024-02-27)


### Features

* **ui-components:** migrate `Hits` component ([#6042](https://github.com/algolia/instantsearch/issues/6042)) ([55d550e](https://github.com/algolia/instantsearch/commit/55d550eb1030a3b2091917b1a84d280a73a28a3a))
* use shared highlight component in vue3 ([#6051](https://github.com/algolia/instantsearch/issues/6051)) ([2974343](https://github.com/algolia/instantsearch/commit/29743437f769a000f9add89f7934fee68ae0425f))





## [4.13.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.7...vue-instantsearch@4.13.8) (2024-02-13)

**Note:** Version bump only for package vue-instantsearch





## [4.13.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.6...vue-instantsearch@4.13.7) (2024-02-06)

**Note:** Version bump only for package vue-instantsearch





## [4.13.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.5...vue-instantsearch@4.13.6) (2024-01-30)


### Bug Fixes

* **searchbox:** ignore composition events with option ([#6009](https://github.com/algolia/instantsearch/issues/6009)) ([7d82b01](https://github.com/algolia/instantsearch/commit/7d82b0198f0b22c753bff012a0edf667b7e40be7))
* **vue-compat:** Ensure getDefaultSlots works with @vue/compat & Vue 3 ([#6016](https://github.com/algolia/instantsearch/issues/6016)) ([e270069](https://github.com/algolia/instantsearch/commit/e270069c3533b56cfc3011d1aeadce89fd3654cb))





## [4.13.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.4...vue-instantsearch@4.13.5) (2024-01-23)


### Bug Fixes

* **hydration:** generate cache with search parameters from server-side request ([#5991](https://github.com/algolia/instantsearch/issues/5991)) ([968cf43](https://github.com/algolia/instantsearch/commit/968cf433511eb172acee8eaf6a7c90740f7ee0a6))





## [4.13.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.3...vue-instantsearch@4.13.4) (2024-01-16)

**Note:** Version bump only for package vue-instantsearch





## [4.13.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.2...vue-instantsearch@4.13.3) (2024-01-16)


### Bug Fixes

* **RatingMenu/RefinementList:** handle clicks in svg ([#5993](https://github.com/algolia/instantsearch/issues/5993)) ([a6698f5](https://github.com/algolia/instantsearch/commit/a6698f5db33a6e18733aa8861e38491aef793c15))





## [4.13.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.1...vue-instantsearch@4.13.2) (2023-12-19)


### Bug Fixes

* **searchbox:** only refine if composition ended when using an IME ([#5963](https://github.com/algolia/instantsearch/issues/5963)) ([0820455](https://github.com/algolia/instantsearch/commit/0820455ad291fb3e1910ebdfbcfa8d18eb811d31))





## [4.13.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.13.0...vue-instantsearch@4.13.1) (2023-12-07)

**Note:** Version bump only for package vue-instantsearch





# [4.13.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.12.1...vue-instantsearch@4.13.0) (2023-11-28)


### Bug Fixes

* **createURL:** ensure refined value gets removed ([#5912](https://github.com/algolia/instantsearch/issues/5912)) ([77919a9](https://github.com/algolia/instantsearch/commit/77919a92ede2dac7420c16f7743567e550e7cdac))


### Features

* **stats:** add common test suite ([#5931](https://github.com/algolia/instantsearch/issues/5931)) ([16e9b34](https://github.com/algolia/instantsearch/commit/16e9b3440a75d2d559fbeadfbcc4778be3212c63))





## [4.12.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.12.0...vue-instantsearch@4.12.1) (2023-10-31)

### Features

* **instantsearch:** hydrate search client ([#5854](https://github.com/algolia/instantsearch/issues/5854)) ([5b96771](https://github.com/algolia/instantsearch/commit/5b96771fd6289969065815e1804fd3eb999d012e)), closes [#5913](https://github.com/algolia/instantsearch/issues/5913)





# [4.12.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.11.0...vue-instantsearch@4.12.0) (2023-10-24)


### Bug Fixes

* **accessibility:** CR-4249 instantearch accessibility fixes ([#5884](https://github.com/algolia/instantsearch/issues/5884)) ([bed187b](https://github.com/algolia/instantsearch/commit/bed187be5ce0f9c8b4b3b41994e1226f56ba598a))


### Features

* **instantsearch:** make `insights` undefined by default ([#5889](https://github.com/algolia/instantsearch/issues/5889)) ([96a5c8b](https://github.com/algolia/instantsearch/commit/96a5c8b736d081aa11ca23ff7ad06a24d6b54960))





# [4.11.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.12...vue-instantsearch@4.11.0) (2023-10-10)


### Features

* preserve shared state on unmount with a future flag ([#5123](https://github.com/algolia/instantsearch/issues/5123)) ([2258d89](https://github.com/algolia/instantsearch/commit/2258d899fab887d495af8f31905f0974f53e8e47))





## [4.10.12](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.11...vue-instantsearch@4.10.12) (2023-09-19)


### Bug Fixes

* **prettier:** consistent version ([#5850](https://github.com/algolia/instantsearch/issues/5850)) ([ca59c6d](https://github.com/algolia/instantsearch/commit/ca59c6dbd5c9eac4e2e0179a24e39bca997ae141))





## [4.10.11](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.10...vue-instantsearch@4.10.11) (2023-09-12)


### Bug Fixes

* **vue-instantsearch:** prevent click on navigation items when pressing modifiers ([#5837](https://github.com/algolia/instantsearch/issues/5837)) ([53a2434](https://github.com/algolia/instantsearch/commit/53a24345a423142da6b70fcf0bc3cbe2bb1638d6))





## [4.10.10](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.9...vue-instantsearch@4.10.10) (2023-09-05)

**Note:** Version bump only for package vue-instantsearch

## [4.10.9](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.8...vue-instantsearch@4.10.9) (2023-08-08)

**Note:** Version bump only for package vue-instantsearch

## [4.10.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.7...vue-instantsearch@4.10.8) (2023-07-25)

**Note:** Version bump only for package vue-instantsearch

## [4.10.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.6...vue-instantsearch@4.10.7) (2023-07-19)

### Bug Fixes

- **instantsearch:** keep algoliasearch-helper as external dependency during build ([#5765](https://github.com/algolia/instantsearch/issues/5765)) ([550fefa](https://github.com/algolia/instantsearch/commit/550fefa1401773f38dedc20322513ae662faa25d))

## [4.10.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.5...vue-instantsearch@4.10.6) (2023-07-18)

**Note:** Version bump only for package vue-instantsearch

## [4.10.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.4...vue-instantsearch@4.10.5) (2023-07-10)

### Bug Fixes

- **url:** base createURL on UiState instead of SearchParameters ([#5696](https://github.com/algolia/instantsearch/issues/5696)) ([7e2c8a2](https://github.com/algolia/instantsearch/commit/7e2c8a295a6fc5ba36d9482f645ef55b422d5e75)), closes [#5694](https://github.com/algolia/instantsearch/issues/5694)

## [4.10.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.3...vue-instantsearch@4.10.4) (2023-07-04)

**Note:** Version bump only for package vue-instantsearch

## [4.10.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.2...vue-instantsearch@4.10.3) (2023-06-20)

### Bug Fixes

- **dependencies:** update helper requirement ([#5676](https://github.com/algolia/instantsearch/issues/5676)) ([c289120](https://github.com/algolia/instantsearch/commit/c2891205c1125b1203b3b3db946d57e0fc4e4687)), closes [#5658](https://github.com/algolia/instantsearch/issues/5658)

## [4.10.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.1...vue-instantsearch@4.10.2) (2023-06-13)

### Bug Fixes

- **createServerRootMixin:** forward i18n on option ([#5673](https://github.com/algolia/instantsearch/issues/5673)) ([d52b47f](https://github.com/algolia/instantsearch/commit/d52b47f58a9e723616ec59c9805c590e8079ba38))
- **breadcrumb:** align vue component with specs ([#5672](https://github.com/algolia/instantsearch/issues/5672)) ([dbfed3a](https://github.com/algolia/instantsearch/commit/dbfed3ac25910013835c9bb36255b6dbd6d264ec))

## [4.10.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.10.0...vue-instantsearch@4.10.1) (2023-05-30)

### Bug Fixes

- **insights:** send default click event when using auxiliary pointer button ([#5634](https://github.com/algolia/instantsearch/issues/5634)) ([7e4a216](https://github.com/algolia/instantsearch/commit/7e4a2162f87596a384b35c97efa51db9bb6f8973))

# [4.10.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.9.0...vue-instantsearch@4.10.0) (2023-05-16)

### Bug Fixes

- **rangeinput:** allow input of numbers with precision ([#5541](https://github.com/algolia/instantsearch/issues/5541)) ([fb48951](https://github.com/algolia/instantsearch/commit/fb489513a8550528f3e2867be30fb380229ad188))

### Features

- **instantsearch:** make root indexName optional ([#5590](https://github.com/algolia/instantsearch/issues/5590)) ([80f309e](https://github.com/algolia/instantsearch/commit/80f309ed69b61534ca118b60c9c88691e0148fca))

# [4.9.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.10...vue-instantsearch@4.9.0) (2023-04-24)

### Features

- **insights:** add insights option to InstantSearch ([#5488](https://github.com/algolia/instantsearch/issues/5488)) ([9031573](https://github.com/algolia/instantsearch/commit/9031573807fa6803dcfae9f33d61b8f111f68423)) ([#5578](https://github.com/algolia/instantsearch/issues/5578)) ([8fb517f](https://github.com/algolia/instantsearch/commit/8fb517f15381ecb32ea00cf4b01a0fd5e70e1d17)) ([#5545](https://github.com/algolia/instantsearch/issues/5545)) ([99a0972](https://github.com/algolia/instantsearch/commit/99a0972663b8f3284cac3b5621571ced7a33908f)) ([#5493](https://github.com/algolia/instantsearch/issues/5493)) ([cff723f](https://github.com/algolia/instantsearch/commit/cff723fc95a90ebb2ed14c46c51ab05764835a47))
- **insights:** always pass Algolia credentials locally ([#5554](https://github.com/algolia/instantsearch/issues/5554)) ([654ab81](https://github.com/algolia/instantsearch/commit/654ab81e1669354c249710b6756610fba35d54b4)) ([#5558](https://github.com/algolia/instantsearch/issues/5558)) ([82144c0](https://github.com/algolia/instantsearch/commit/82144c0a0b18e6b47d6f508e5c670a9de274c121)) ([#5529](https://github.com/algolia/instantsearch/issues/5529)) ([8537f8f](https://github.com/algolia/instantsearch/commit/8537f8f7a10bcaf053ff62180c082e077b1b052d))
- **insights:** annotate events with algoliaSource ([#5580](https://github.com/algolia/instantsearch/issues/5580)) ([c419307](https://github.com/algolia/instantsearch/commit/c419307a5f7fe46d5032c9437a17c8e3dad57fe5))
- **insights:** automatically load search-insights if not passed ([#5484](https://github.com/algolia/instantsearch/issues/5484)) ([a85797b](https://github.com/algolia/instantsearch/commit/a85797b503edc94e001c5bfb3b754db6cb556943))
- **insights:** enable default click events on hits and infinite hits ([#5522](https://github.com/algolia/instantsearch/issues/5522)) ([271bd12](https://github.com/algolia/instantsearch/commit/271bd12e34bc55656976bb53c90282193083eb86)) ([#5527](https://github.com/algolia/instantsearch/issues/5527)) ([0e55821](https://github.com/algolia/instantsearch/commit/0e558213c807cd17d592fadec052f3d1fc692e6c))
- **insights:** prevent potential errors ([#5487](https://github.com/algolia/instantsearch/issues/5487)) ([33fe510](https://github.com/algolia/instantsearch/commit/33fe510307e4b382a5ba1153a0eaf160420acd11)) ([#5606](https://github.com/algolia/instantsearch/issues/5606)) ([bdd9290](https://github.com/algolia/instantsearch/commit/bdd92901b59ae4e5d7311eadfbf53ed656bbaf4a)) ([#5512](https://github.com/algolia/instantsearch/issues/5512)) ([85dfbc9](https://github.com/algolia/instantsearch/commit/85dfbc9ebd722fbe6a7e1bd056950fdbcc16d8d9))
- **metadata:** register metadata around middleware ([#5492](https://github.com/algolia/instantsearch/issues/5492)) ([3e72ec8](https://github.com/algolia/instantsearch/commit/3e72ec82894a05a071328a4802d2f764233fe005))

## [4.8.10](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.9...vue-instantsearch@4.8.10) (2023-04-11)

**Note:** Version bump only for package vue-instantsearch

## [4.8.9](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.8...vue-instantsearch@4.8.9) (2023-03-28)

### Features

- **ais-instant-search**: warn when an unstable search client is detected ([#5572](https://github.com/algolia/instantsearch/issues/5572)) ([71296a4](https://github.com/algolia/instantsearch/commit/71296a4eaa6233d397d2fc3b7e635e12e521409c))

## [4.8.8](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.7...vue-instantsearch@4.8.8) (2023-03-21)

### Bug Fixes

- **searchbox:** add aria-hidden to svg icons ([#5547](https://github.com/algolia/instantsearch/issues/5547)) ([50344e3](https://github.com/algolia/instantsearch/commit/50344e3b14c22c886415c0e7d799aca778dc39ab)), closes [#5546](https://github.com/algolia/instantsearch/issues/5546)
- **svg:** don't style width/height in attributes with unit ([#5550](https://github.com/algolia/instantsearch/issues/5550)) ([31b85a6](https://github.com/algolia/instantsearch/commit/31b85a6ad56993455adb201f88ab1d1ae2d96683))

## [4.8.7](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.5...vue-instantsearch@4.8.7) (2023-03-07)

**Note:** Version bump only for package vue-instantsearch

## [4.8.6](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.5...vue-instantsearch@4.8.6) (2023-02-28)

**Note:** Version bump only for package vue-instantsearch

## [4.8.5](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.4...vue-instantsearch@4.8.5) (2023-02-21)

### Bug Fixes

- **breadcrumb:** guard against undefined facets ([#5482](https://github.com/algolia/instantsearch/issues/5482)) ([3159afe](https://github.com/algolia/instantsearch/commit/3159afe57472fe2b669dceb5f1ee638b658f7f52))

## [4.8.4](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.3...vue-instantsearch@4.8.4) (2023-02-14)

**Note:** Version bump only for package vue-instantsearch

## [4.8.3](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.2...vue-instantsearch@4.8.3) (2023-02-07)

### Bug Fixes

- **HitsPerPage:** compute selected from isRefined ([#5469](https://github.com/algolia/instantsearch/issues/5469)) ([7dc16f4](https://github.com/algolia/instantsearch/commit/7dc16f479cdc88cf771199a74e33b3b175961fe7))

## [4.8.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.1...vue-instantsearch@4.8.2) (2023-01-30)

### Bug Fixes

- **infiniteHits:** read cache correctly when search is loading ([#5461](https://github.com/algolia/instantsearch/issues/5461)) ([bfabe00](https://github.com/algolia/instantsearch/commit/bfabe002a26e15e13b33200c355379f4e3c60f21))

## [4.8.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.8.0...vue-instantsearch@4.8.1) (2023-01-26)

### Bug Fixes

- **HierarchicalMenu:** don't give --parent class if data is empty ([#5458](https://github.com/algolia/instantsearch/issues/5458)) ([1d1a209](https://github.com/algolia/instantsearch/commit/1d1a209992e86b720939607cd22e37a04e865195)), closes [/github.com/algolia/instantsearch/blob/f84c01b2f66ac279f7e33fafe5f1cd559436edef/packages/instantsearch.js/src/components/RefinementList/RefinementList.tsx#L175-L179](https://github.com//github.com/algolia/instantsearch/blob/f84c01b2f66ac279f7e33fafe5f1cd559436edef/packages/instantsearch.js/src/components/RefinementList/RefinementList.tsx/issues/L175-L179)

# [4.8.0](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.7.2...vue-instantsearch@4.8.0) (2023-01-25)

### Features

- **rendering:** always render with current state ([#5429](https://github.com/algolia/instantsearch/issues/5429)) ([920e951](https://github.com/algolia/instantsearch/commit/920e951f03aada0e6a1ce16bc389a82a2f00b202))
- **rendering:** revert search state on error ([#5438](https://github.com/algolia/instantsearch/issues/5438)) ([732fcac](https://github.com/algolia/instantsearch/commit/732fcac79ea1f51b19f62d5c4bf1fdf22619fa73))

## [4.7.2](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.7.1...vue-instantsearch@4.7.2) (2023-01-09)

### Bug Fixes

- **dependencies:** update helper requirement for minor PP vulnerability ([#5417](https://github.com/algolia/instantsearch/issues/5417)) ([254ef00](https://github.com/algolia/instantsearch/commit/254ef00439a9af48be15f22b4fd9902899610226))

## [4.7.1](https://github.com/algolia/instantsearch/compare/vue-instantsearch@4.7.0...vue-instantsearch@4.7.1) (2023-01-03)

### Bug Fixes

- **vue-instantsearch:** compute initial state from helper instead of results ([#5403](https://github.com/algolia/instantsearch/issues/5403)) ([b03e7e3](https://github.com/algolia/instantsearch/commit/b03e7e3ad49f382bb341e180b88baac66e0b0b75))

# [4.7.0](https://github.com/algolia/vue-instantsearch/compare/v4.6.0...v4.7.0) (2022-12-21)

### Bug Fixes

- **state-results:** provide rendering variables for initial render ([#1156](https://github.com/algolia/vue-instantsearch/issues/1156)) ([0d718d5](https://github.com/algolia/vue-instantsearch/commit/0d718d5e622fba69c5d8f8f389ea9fae1f8893dc)), closes [#1154](https://github.com/algolia/vue-instantsearch/issues/1154)

### Features

- update PoweredBy component logo ([#1158](https://github.com/algolia/vue-instantsearch/issues/1158)) ([751ffda](https://github.com/algolia/vue-instantsearch/commit/751ffda63ef32328429d5b73ec46dc443e771605))

# [4.6.0](https://github.com/algolia/vue-instantsearch/compare/v4.5.0...v4.6.0) (2022-10-04)

### Features

- **ais-hierarchical-menu:** add css class for link of selected menu item ([#1150](https://github.com/algolia/vue-instantsearch/issues/1150)) ([93dfdc1](https://github.com/algolia/vue-instantsearch/commit/93dfdc159d54fe8f3a5e31721e8533c7c0b6ca81))
- **InstantSearch:** support onStateChange ([#1149](https://github.com/algolia/vue-instantsearch/issues/1149)) ([badf815](https://github.com/algolia/vue-instantsearch/commit/badf8154f0869ea6449091ac97738e1eb491412b)), closes [#1148](https://github.com/algolia/vue-instantsearch/issues/1148)
- **StateResults:** give access to status and error ([#1151](https://github.com/algolia/vue-instantsearch/issues/1151)) ([03dea3a](https://github.com/algolia/vue-instantsearch/commit/03dea3a2c540ae05202e269dfa1b92cb7583af9b))

# [4.5.0](https://github.com/algolia/vue-instantsearch/compare/v4.4.2...v4.5.0) (2022-09-07)

### Bug Fixes

- **nuxt:** only write $nuxt if it's writable ([#1117](https://github.com/algolia/vue-instantsearch/issues/1117)) ([bdecca9](https://github.com/algolia/vue-instantsearch/commit/bdecca9334322e9405ca21e6c6d51735d3ec042f)), closes [/github.com/algolia/vue-instantsearch/commit/acda29326475bd1b73f12b058a0c02df00b8b239#commitcomment-67430759](https://github.com//github.com/algolia/vue-instantsearch/commit/acda29326475bd1b73f12b058a0c02df00b8b239/issues/commitcomment-67430759)

### Features

- **can-refine:** provide `canRefine` for multiple widget slots ([#1141](https://github.com/algolia/vue-instantsearch/issues/1141)) ([424316d](https://github.com/algolia/vue-instantsearch/commit/424316d8c6e23d4573c0d6a63c56ef919da864e1))

## [4.4.2](https://github.com/algolia/vue-instantsearch/compare/v4.4.1...v4.4.2) (2022-07-25)

### Bug Fixes

- **SearchBox:** forward missing prop queryHook ([#1136](https://github.com/algolia/vue-instantsearch/issues/1136)) ([7f8754d](https://github.com/algolia/vue-instantsearch/commit/7f8754dad73542c976b5218bda9a2db0c21c36a1))
- **VoiceSearch:** forward missing props language and additionalQueryParameters ([#1136](https://github.com/algolia/vue-instantsearch/issues/1136)) ([7f8754d](https://github.com/algolia/vue-instantsearch/commit/7f8754dad73542c976b5218bda9a2db0c21c36a1)), closes [#1135](https://github.com/algolia/vue-instantsearch/issues/1135)

## [4.4.1](https://github.com/algolia/vue-instantsearch/compare/v4.4.0...v4.4.1) (2022-07-19)

### Bug Fixes

- **searchbox:** prevent concurrent query updates from state while input is focused ([#1133](https://github.com/algolia/vue-instantsearch/issues/1133)) ([c468c0a](https://github.com/algolia/vue-instantsearch/commit/c468c0aee633358f3fb64e41d7aa73b14b344fd2))

# [4.4.0](https://github.com/algolia/vue-instantsearch/compare/v4.3.3...v4.4.0) (2022-06-28)

### Bug Fixes

- **ais-hierarchical-menu:** show full hierarchical parent values ([#1126](https://github.com/algolia/vue-instantsearch/issues/1126)) ([51aadf0](https://github.com/algolia/vue-instantsearch/commit/51aadf076e7116637c2046ff903279cafc5222c7))
- **pagination:** add page class for "page" item ([#1129](https://github.com/algolia/vue-instantsearch/issues/1129)) ([afacf8b](https://github.com/algolia/vue-instantsearch/commit/afacf8b3a9b8f3c99a15c9a31d2524f66142c67f))
- **ssr:** allow component without mixins to be extended ([#1127](https://github.com/algolia/vue-instantsearch/issues/1127)) ([3b8b887](https://github.com/algolia/vue-instantsearch/commit/3b8b887e918b8f59d92c73b6c57bd6836a99b771))

### Features

- **core:** update instantsearch ([69a3aa8](https://github.com/algolia/vue-instantsearch/commit/69a3aa805a3e8f309d4a058c6c2a5c4534eed7ef))
- **widgets:** pass $$widgetType ([#1121](https://github.com/algolia/vue-instantsearch/issues/1121)) ([7696acc](https://github.com/algolia/vue-instantsearch/commit/7696acc8a30c40c682f3b7df2e82803c388a377f))

## [4.3.3](https://github.com/algolia/vue-instantsearch/compare/v4.3.2...v4.3.3) (2022-02-10)

### Bug Fixes

- **esm:** mark esm exports as type: module ([#1111](https://github.com/algolia/vue-instantsearch/issues/1111)) ([71c25d4](https://github.com/algolia/vue-instantsearch/commit/71c25d460e1b077b62ca41a59a5c4df7b713ec56))
- **nuxt3:** forward `$nuxt` on the instance by default ([#1112](https://github.com/algolia/vue-instantsearch/issues/1112)) ([acda293](https://github.com/algolia/vue-instantsearch/commit/acda29326475bd1b73f12b058a0c02df00b8b239))

## [4.3.2](https://github.com/algolia/vue-instantsearch/compare/v4.3.1...v4.3.2) (2022-01-31)

### Bug Fixes

- **ssr:** extend component correctly if at root (vue2) ([#1104](https://github.com/algolia/vue-instantsearch/issues/1104)) ([08b7124](https://github.com/algolia/vue-instantsearch/commit/08b71244c3bf7cf2cbd8183a671d1a589af75798)), closes [#1054](https://github.com/algolia/vue-instantsearch/issues/1054)

## [4.3.1](https://github.com/algolia/vue-instantsearch/compare/v4.3.0...v4.3.1) (2022-01-11)

### Bug Fixes

- **dependencies:** update instantsearch.js requirement ([a36ae2b](https://github.com/algolia/vue-instantsearch/commit/a36ae2b964110f3e4bc98c39895dd31b79527701)), closes [#1096](https://github.com/algolia/vue-instantsearch/issues/1096)

# [4.3.0](https://github.com/algolia/vue-instantsearch/compare/v4.2.0...v4.3.0) (2021-12-16)

### Features

- **dynamicWidgets:** pass parameters to connector ([#1093](https://github.com/algolia/vue-instantsearch/issues/1093)) ([247ed0f](https://github.com/algolia/vue-instantsearch/commit/247ed0f101b5dabd5eebf35a7b8c3a2504eef2e2))

# [4.2.0](https://github.com/algolia/vue-instantsearch/compare/v4.1.1...v4.2.0) (2021-12-13)

### Features

- **dynamicWidgets:** release as production ([#1086](https://github.com/algolia/vue-instantsearch/issues/1086)) ([9e0902b](https://github.com/algolia/vue-instantsearch/commit/9e0902bc7a3afe3eb2211b78e681e65b3677dd78))
- **instantsearch:** update version ([dbf485f](https://github.com/algolia/vue-instantsearch/commit/dbf485f6263d9821aaf169e682ff1ab94157d15f))
- **ssr:** prevent initial network request ([#1090](https://github.com/algolia/vue-instantsearch/issues/1090)) ([d97eea2](https://github.com/algolia/vue-instantsearch/commit/d97eea21fbd059b0ca0634a6984a6a8b02acdd3d))

## [4.1.1](https://github.com/algolia/vue-instantsearch/compare/v4.1.0...v4.1.1) (2021-10-27)

### Bug Fixes

- **vue3:** disable automatic plugin registration ([#1081](https://github.com/algolia/vue-instantsearch/issues/1081)) ([6077413](https://github.com/algolia/vue-instantsearch/commit/607741312db620242b62a1fa2181563d87e69705))

# [4.1.0](https://github.com/algolia/vue-instantsearch/compare/v4.0.1...v4.1.0) (2021-10-26)

### Features

- **dependencies:** update downstream ([#1075](https://github.com/algolia/vue-instantsearch/issues/1075)) ([ede11a5](https://github.com/algolia/vue-instantsearch/commit/ede11a5aa907f33123df7f19013680633228d0cf))

## [4.0.1](https://github.com/algolia/vue-instantsearch/compare/v4.0.0...v4.0.1) (2021-09-15)

### Bug Fixes

- **dynamic-widgets:** use non-experimental connector ([5629957](https://github.com/algolia/vue-instantsearch/commit/56299575f1fdd1d8cd777358f77543d5b0211b18))
- **ssr:** pass parent index to render in \_\_forceRender ([25284aa](https://github.com/algolia/vue-instantsearch/commit/25284aafdb95f4684387744953c2a38241da7ad1))

# [4.0.0](https://github.com/algolia/vue-instantsearch/compare/v3.8.1...v4.0.0) (2021-08-23)

Vue InstantSearch now supports Vue 3 ([#990](https://github.com/algolia/vue-instantsearch/issues/990)).

It has a few breaking changes that you can easily migrate. You can read [the upgrade guide](https://www.algolia.com/doc/guides/building-search-ui/upgrade-guides/vue/#upgrade-from-v3-to-v4).

You can try these examples:

- Vue 3 + Vue CLI: [GitHub](https://github.com/algolia/doc-code-samples/tree/master/Vue%20InstantSearch/vue3-vue-cli) | [CodeSandbox](codesandbox.io/s/github/algolia/doc-code-samples/tree/master/Vue%20InstantSearch/vue3-vue-cli)
- Vue 3 + Vite: [GitHub](https://github.com/algolia/doc-code-samples/tree/master/Vue%20InstantSearch/vue3-vite)
- Vue 3 + SSR + Vue CLI: [GitHub](https://github.com/algolia/doc-code-samples/tree/master/Vue%20InstantSearch/vue3-ssr-vue-cli)
- Vue 3 + SSR + Vite: [GitHub](https://github.com/algolia/doc-code-samples/tree/master/Vue%20InstantSearch/vue3-ssr-vite)

## [3.8.1](https://github.com/algolia/vue-instantsearch/compare/v3.8.0...v3.8.1) (2021-07-12)

### Features

- **props:** remove defaults ([#1016](https://github.com/algolia/vue-instantsearch/issues/1016)) ([1029500](https://github.com/algolia/vue-instantsearch/commit/102950021792b1dda4a5109717861e409a9060ec))

# [3.8.0](https://github.com/algolia/vue-instantsearch/compare/v3.7.0...v3.8.0) (2021-07-12)

### Features

- **dynamic-widgets**: add the `ais-experimental-dynamic-widgets` ([#922](https://github.com/algolia/vue-instantsearch/issues/922))
- **facet ordering**: apply result from facet ordering in facet widgets ([#922](https://github.com/algolia/vue-instantsearch/issues/922))

# [3.7.0](https://github.com/algolia/vue-instantsearch/compare/v3.6.0...v3.7.0) (2021-04-27)

### Features

- **insights:** expose `send-event` in widgets ([#953](https://github.com/algolia/vue-instantsearch/issues/953)) ([e2e42a4](https://github.com/algolia/vue-instantsearch/commit/e2e42a4180796728cff5d7b02949b857e5918d3c))
- **middlewares:** add middlewares prop to ais-instant-search ([#939](https://github.com/algolia/vue-instantsearch/issues/939)) ([513017a](https://github.com/algolia/vue-instantsearch/commit/513017a47d38ccddd0557c01ce732e6e5e7648d6))

# [3.6.0](https://github.com/algolia/vue-instantsearch/compare/v3.5.0...v3.6.0) (2021-03-31)

### Bug Fixes

- **ssr:** correctly pass scopedResults.results ([#943](https://github.com/algolia/vue-instantsearch/issues/943)) ([118e0a3](https://github.com/algolia/vue-instantsearch/commit/118e0a39b8a047930520220da757ff0175cec12d)), closes [#940](https://github.com/algolia/vue-instantsearch/issues/940)

### Features

- **ssr:** expose clone component ([#937](https://github.com/algolia/vue-instantsearch/issues/937)) ([4741c7b](https://github.com/algolia/vue-instantsearch/commit/4741c7b64be92d70745fa36b55c2f7e8690347bd)), closes [#936](https://github.com/algolia/vue-instantsearch/issues/936)

# [3.5.0](https://github.com/algolia/vue-instantsearch/compare/v3.4.3...v3.5.0) (2021-03-03)

### Bug Fixes

- **ratingMenu:** correct URL ([3c3f7e2](https://github.com/algolia/vue-instantsearch/commit/3c3f7e21a0c19852eefc0e37f38cdad2683c900d))

### Features

- **ais-relevant-sort:** add widget ([#918](https://github.com/algolia/vue-instantsearch/issues/918)) ([4fe5745](https://github.com/algolia/vue-instantsearch/commit/4fe5745c3dc8b95a8952b272f3e139295fb42820))

## [3.4.3](https://github.com/algolia/vue-instantsearch/compare/v3.4.2...v3.4.3) (2020-12-22)

### Bug Fixes

- **ssr:** forward slots of the AisInstantSearchSsr component ([#898](https://github.com/algolia/vue-instantsearch/issues/898)) ([60b595e](https://github.com/algolia/vue-instantsearch/commit/60b595e4b806dd52c66e9f3c82772deb9c67b770))

## [3.4.2](https://github.com/algolia/vue-instantsearch/compare/v3.4.1...v3.4.2) (2020-10-05)

### Bug Fixes

- **panel:** safely access state in mapStateToCanRefine ([#876](https://github.com/algolia/vue-instantsearch/issues/876)) ([435c7d3](https://github.com/algolia/vue-instantsearch/commit/435c7d3d890a0c78d5a37670a926abf29e0f8bff)), closes [#874](https://github.com/algolia/vue-instantsearch/issues/874)

## [3.4.1](https://github.com/algolia/vue-instantsearch/compare/v3.3.0...v3.4.1) (2020-09-30)

### Bug Fixes

- **panel:** react to changes on initial render ([#871](https://github.com/algolia/vue-instantsearch/issues/871)) ([56917a0](https://github.com/algolia/vue-instantsearch/commit/56917a079a1e48d4cce1a509d1caefec60f203fe))

### Features

- **ssr:** forward propsData to recreated component ([#865](https://github.com/algolia/vue-instantsearch/issues/865)) ([6c18a10](https://github.com/algolia/vue-instantsearch/commit/6c18a100558ae48e059c660262da32d420891d0d)), closes [/github.com/vuejs/vue/blob/7912f75c5eb09e0aef3e4bfd8a3bb78cad7540d7/src/core/util/options.js#L34-L44](https://github.com//github.com/vuejs/vue/blob/7912f75c5eb09e0aef3e4bfd8a3bb78cad7540d7/src/core/util/options.js/issues/L34-L44)

# [3.3.0](https://github.com/algolia/vue-instantsearch/compare/v3.2.0...v3.3.0) (2020-09-28)

### Bug Fixes

- **RatingMenu:** use unique keys ([80ff944](https://github.com/algolia/vue-instantsearch/commit/80ff94480ff3e9759ccf4dad8b1da28821b9c254))
- **Tree Shaking:** allow modern bundlers to remove parts of Vue InstantSearch which aren't used ([(#866)](https://github.com/algolia/vue-instantsearch/pulls/866))

### Features

- **ssr:** forward router instance to findResultsState clone ([#863](https://github.com/algolia/vue-instantsearch/issues/863)) ([84f79eb](https://github.com/algolia/vue-instantsearch/commit/84f79eb54a6f32ac3981d9fbf8504ddc4a319e03))
- **ssr:** forward vuex instance to findResultsState clone ([#864](https://github.com/algolia/vue-instantsearch/issues/864)) ([986a992](https://github.com/algolia/vue-instantsearch/commit/986a992a564d409522252536fd653a3b86cda82b))

# [3.2.0](https://github.com/algolia/vue-instantsearch/compare/v3.1.0...v3.2.0) (2020-08-12)

### Bug Fixes

- **highlight:** don't remove whitespace-only nodes ([#827](https://github.com/algolia/vue-instantsearch/issues/827)) ([1358b6a](https://github.com/algolia/vue-instantsearch/commit/1358b6a0a0faa8a530afd02c0342d59f9e3078d2)), closes [#826](https://github.com/algolia/vue-instantsearch/issues/826)
- **range-input:** fix range input min and max values fallbacks ([#835](https://github.com/algolia/vue-instantsearch/issues/835)) ([0e900ef](https://github.com/algolia/vue-instantsearch/commit/0e900ef2175108ee18f0562fe0b8d1e07f8b23af)), closes [#833](https://github.com/algolia/vue-instantsearch/issues/833)
- **routing:** do not warn when `router` or `stateMapping` is missing ([#809](https://github.com/algolia/vue-instantsearch/issues/809)) ([a9335c1](https://github.com/algolia/vue-instantsearch/commit/a9335c112807046ff21ed73d24d449850691bb3b))
- **ssr:** fix missing scopedResults during render ([#830](https://github.com/algolia/vue-instantsearch/issues/830)) ([74cf685](https://github.com/algolia/vue-instantsearch/commit/74cf685d9856904d8edbc1b7de3a86ea96cc3557)), closes [#829](https://github.com/algolia/vue-instantsearch/issues/829)
- **widgetMixin:** remove when InstantSearch is not yet started ([e94af00](https://github.com/algolia/vue-instantsearch/commit/e94af00af0eb5a57feac907566333510b996313e)), closes [#502](https://github.com/algolia/vue-instantsearch/issues/502)

# [3.1.0](https://github.com/algolia/vue-instantsearch/compare/v3.0.3...v3.1.0) (2020-07-02)

### Bug Fixes

- **ssr:** allow getWidgetState to be empty for createURL ([#805](https://github.com/algolia/vue-instantsearch/issues/805)) ([0528b55](https://github.com/algolia/vue-instantsearch/commit/0528b55999099aee4981f745027f175a0df49094))

### Features

- **ais-toggle-refinement:** allow multiple values for "on" and "off" ([#780](https://github.com/algolia/vue-instantsearch/issues/780)) ([6ee1404](https://github.com/algolia/vue-instantsearch/commit/6ee140485825619f80709587fd6ce2f2f9ebb98d))
- **InfiniteHits:** support cache ([#804](https://github.com/algolia/vue-instantsearch/issues/804)) ([918c92d](https://github.com/algolia/vue-instantsearch/commit/918c92d0d73edb9790e98cfeed3b9ed58b948df7))

## [3.0.3](https://github.com/algolia/vue-instantsearch/compare/v3.0.1...v3.0.3) (2020-06-12)

### Bug Fixes

- **server:** make vue-server-renderer not a dependency unless you're using it ([#801](https://github.com/algolia/vue-instantsearch/issues/801)) ([1acc3df](https://github.com/algolia/vue-instantsearch/commit/1acc3df))

# [3.0.1](https://github.com/algolia/vue-instantsearch/compare/v3.0.0...v3.0.1) (2020-06-11)

### Bug Fixes

- make vue-server-renderer temporarily a dependency ([84fc47c](https://github.com/algolia/vue-instantsearch/commit/84fc47c))

# [3.0.0](https://github.com/algolia/vue-instantsearch/compare/v2.7.1...v3.0.0) (2020-06-11)

### Features

- **index:** add multi-index widget ([#745](https://github.com/algolia/vue-instantsearch/issues/745)) ([3c32cfe](https://github.com/algolia/vue-instantsearch/commit/3c32cfe))
- **server side rendering:** support ais-index ([#764](https://github.com/algolia/vue-instantsearch/issues/764)) ([3e74a8c](https://github.com/algolia/vue-instantsearch/commit/3e74a8c)), closes [#784](https://github.com/algolia/vue-instantsearch/issues/784)
- **widgets:** introduce `ConfigureRelatedItems` as experimental ([#751](https://github.com/algolia/vue-instantsearch/issues/751)) ([f00513e](https://github.com/algolia/vue-instantsearch/commit/f00513e))

### BREAKING CHANGES

- **index:** this introduces the dependency on InstantSearch v4, which has its own breaking changes you might see if you're using methods on helper. See more here: https://www.algolia.com/doc/guides/building-search-ui/upgrade-guides/js/#upgrade-from-v3-to-v4
- **server-side rendering:** the API has changed to avoid having to repeat information between template & fetching. See more here: https://www.algolia.com/doc/guides/building-search-ui/upgrade-guides/vue/

## [2.7.1](https://github.com/algolia/vue-instantsearch/compare/v2.7.0...v2.7.1) (2020-06-10)

### Bug Fixes

- **Highlight, Snippet:** prevent XSS via routing ([#783](https://github.com/algolia/vue-instantsearch/issues/783)) ([f35446b](https://github.com/algolia/vue-instantsearch/commit/f35446b))
- **RangeInput:** refine correctly when start is given ([#777](https://github.com/algolia/vue-instantsearch/issues/777)) ([6eb46c8](https://github.com/algolia/vue-instantsearch/commit/6eb46c8))

# [2.7.0](https://github.com/algolia/vue-instantsearch/compare/v2.6.0...v2.7.0) (2020-01-23)

### Features

- **algoliasearch:** add support for algoliasearch v4 ([#756](https://github.com/algolia/vue-instantsearch/issues/756)) ([571b1fc](https://github.com/algolia/vue-instantsearch/commit/571b1fc))
- **StateResults:** give access to search parameters ([#627](https://github.com/algolia/vue-instantsearch/issues/627)) ([9870e85](https://github.com/algolia/vue-instantsearch/commit/9870e85))

# [2.6.0](https://github.com/algolia/vue-instantsearch/compare/v2.5.0...v2.6.0) (2019-10-14)

### Bug Fixes

- **Snippet:** switch tag replacement to mark ([#729](https://github.com/algolia/vue-instantsearch/issues/729)) ([7f30331](https://github.com/algolia/vue-instantsearch/commit/7f30331)), closes [#727](https://github.com/algolia/vue-instantsearch/issues/727)

### Features

- **core:** expose source files ([#726](https://github.com/algolia/vue-instantsearch/issues/726)) ([ede5852](https://github.com/algolia/vue-instantsearch/commit/ede5852))

# [2.5.0](https://github.com/algolia/vue-instantsearch/compare/v2.4.0...v2.5.0) (2019-09-18)

### Features

- expose `createSuitMixin` to use for class names in custom widgets ([#721](https://github.com/algolia/vue-instantsearch/issues/721)) ([5063ce1](https://github.com/algolia/vue-instantsearch/commit/5063ce1))

# [2.4.0](https://github.com/algolia/vue-instantsearch/compare/v2.3.0...v2.4.0) (2019-09-03)

### Features

- **searchbox:** Adds events to hook on to focus, blur, and reset ([#711](https://github.com/algolia/vue-instantsearch/issues/711)) ([0149d2f](https://github.com/algolia/vue-instantsearch/commit/0149d2f))

# [2.3.0](https://github.com/algolia/vue-instantsearch/compare/v2.2.2...v2.3.0) (2019-07-30)

### Bug Fixes

- **core:** prevent duplicating facet values ([#705](https://github.com/algolia/vue-instantsearch/issues/705)) ([7573be1](https://github.com/algolia/vue-instantsearch/commit/7573be1)), closes [#663](https://github.com/algolia/vue-instantsearch/issues/663)
- **error:** correct suggestion ([44f2d9c](https://github.com/algolia/vue-instantsearch/commit/44f2d9c))
- **ssr:** clearer error message when using ssr without the component ([#698](https://github.com/algolia/vue-instantsearch/issues/698)) ([20c2153](https://github.com/algolia/vue-instantsearch/commit/20c2153)), closes [#697](https://github.com/algolia/vue-instantsearch/issues/697)

### Features

- **RefinementList:** forward class names to input ([#696](https://github.com/algolia/vue-instantsearch/issues/696)) ([793eaf2](https://github.com/algolia/vue-instantsearch/commit/793eaf2)), closes [#644](https://github.com/algolia/vue-instantsearch/issues/644)

## [2.2.2](https://github.com/algolia/vue-instantsearch/compare/v2.2.1...v2.2.2) (2019-07-11)

### Bug Fixes

- **highlight:** change expected tag to replace ([#679](https://github.com/algolia/vue-instantsearch/issues/679)) ([4aa06fb](https://github.com/algolia/vue-instantsearch/commit/4aa06fb))

# [2.2.1](https://github.com/algolia/vue-instantsearch/compare/v2.1.0...v2.2.1) (2019-05-21)

### Features

- **panel:** provide hasRefinement scope to slots ([#670](https://github.com/algolia/vue-instantsearch/issues/670)) ([2a21b52](https://github.com/algolia/vue-instantsearch/commit/2a21b52)), closes [#347](https://github.com/algolia/vue-instantsearch/issues/347)
- **voiceSearch:** add voice search component ([#668](https://github.com/algolia/vue-instantsearch/issues/668)) ([84efffc](https://github.com/algolia/vue-instantsearch/commit/84efffc))

# [2.1.0](https://github.com/algolia/vue-instantsearch/compare/v2.0.1...v2.1.0) (2019-04-30)

### Bug Fixes

- **stories:** update range slider component to v3 ([#648](https://github.com/algolia/vue-instantsearch/issues/648)) ([e3010f6](https://github.com/algolia/vue-instantsearch/commit/e3010f6)), closes [#647](https://github.com/algolia/vue-instantsearch/issues/647)
- **toggle-refinement:** display label ([#649](https://github.com/algolia/vue-instantsearch/issues/649)) ([84c909d](https://github.com/algolia/vue-instantsearch/commit/84c909d))
- **ua:** change the User-Agent to use the new specs lib (version) ([#650](https://github.com/algolia/vue-instantsearch/issues/650)) ([6942979](https://github.com/algolia/vue-instantsearch/commit/6942979))

### Features

- **infiniteHits:** add previous button ([#659](https://github.com/algolia/vue-instantsearch/issues/659)) ([3d2eec9](https://github.com/algolia/vue-instantsearch/commit/3d2eec9))
- **insights:** add insights support to Hits widget ([#665](https://github.com/algolia/vue-instantsearch/issues/665)) ([2efa8c0](https://github.com/algolia/vue-instantsearch/commit/2efa8c0))
- **insights:** add insights support to InfiniteHits widget ([#666](https://github.com/algolia/vue-instantsearch/issues/666)) ([b3302cf](https://github.com/algolia/vue-instantsearch/commit/b3302cf))
- **insights:** add insightsClient support on storybook ([#664](https://github.com/algolia/vue-instantsearch/issues/664)) ([5ad4d3e](https://github.com/algolia/vue-instantsearch/commit/5ad4d3e))
- **query-rules:** add new widgets ([#652](https://github.com/algolia/vue-instantsearch/issues/652)) ([cec815d](https://github.com/algolia/vue-instantsearch/commit/cec815d))

## [2.0.1](https://github.com/algolia/vue-instantsearch/compare/v2.0.0...v2.0.1) (2019-03-13)

### Bug Fixes

- **umd:** prevent inclusion of Vue in bundle ([#635](https://github.com/algolia/vue-instantsearch/issues/635)) ([a90cbce](https://github.com/algolia/vue-instantsearch/commit/a90cbce))

<a name="2.0.0"></a>

# [2.0.0](https://github.com/algolia/vue-instantsearch/compare/v2.0.0-beta.3...v2.0.0) (2019-02-18)

### Features

- **core:** update to InstantSearch.js v3 ([#612](https://github.com/algolia/vue-instantsearch/issues/612)) ([fbf818e](https://github.com/algolia/vue-instantsearch/commit/fbf818e)), closes [#619](https://github.com/algolia/vue-instantsearch/issues/619)
- **deps:** remove transitive dependencies ([6fa3169](https://github.com/algolia/vue-instantsearch/commit/6fa3169))

<a name="2.0.0-beta.3"></a>

# [2.0.0-beta.3](https://github.com/algolia/vue-instantsearch/compare/v2.0.0-beta.2...v2.0.0-beta.3) (2019-01-23)

### Bug Fixes

- **components:** remove faulty whitespace ([#606](https://github.com/algolia/vue-instantsearch/issues/606)) ([c7541b1](https://github.com/algolia/vue-instantsearch/commit/c7541b1))
- **core:** hydrated always is false on dispose ([8851dec](https://github.com/algolia/vue-instantsearch/commit/8851dec))
- **errors:** less whitespace ([1dbd177](https://github.com/algolia/vue-instantsearch/commit/1dbd177))

### Features

- server side rendering ([#596](https://github.com/algolia/vue-instantsearch/issues/596)) ([a875bd9](https://github.com/algolia/vue-instantsearch/commit/a875bd9)), closes [#603](https://github.com/algolia/vue-instantsearch/issues/603) [#605](https://github.com/algolia/vue-instantsearch/issues/605) [#607](https://github.com/algolia/vue-instantsearch/issues/607) [algolia/instantsearch#3415](https://github.com/algolia/instantsearch/issues/3415)

<a name="2.0.0-beta.2"></a>

# [2.0.0-beta.2](https://github.com/algolia/vue-instantsearch/compare/v2.0.0-beta.1...v2.0.0-beta.2) (2018-12-20)

### Bug Fixes

- **CurrentRefinements:** compute unique key ([#577](https://github.com/algolia/vue-instantsearch/issues/577)) ([4e941ca](https://github.com/algolia/vue-instantsearch/commit/4e941ca)), closes [#574](https://github.com/algolia/vue-instantsearch/issues/574)
- **PoweredBy:** new design & colors ([#578](https://github.com/algolia/vue-instantsearch/issues/578)) ([e1ea477](https://github.com/algolia/vue-instantsearch/commit/e1ea477)), closes [#571](https://github.com/algolia/vue-instantsearch/issues/571)
- **rating-menu:** remove nonfunctional min prop ([#597](https://github.com/algolia/vue-instantsearch/issues/597)) ([26891e6](https://github.com/algolia/vue-instantsearch/commit/26891e6))
- **RefinementList:** allow overriding of searchable placeholder ([#576](https://github.com/algolia/vue-instantsearch/issues/576)) ([d293b83](https://github.com/algolia/vue-instantsearch/commit/d293b83)), closes [#572](https://github.com/algolia/vue-instantsearch/issues/572)

### Features

- **MenuSelect:** use a slot for "defaultOption" ([#595](https://github.com/algolia/vue-instantsearch/issues/595)) ([2ca65f0](https://github.com/algolia/vue-instantsearch/commit/2ca65f0))

<a name="2.0.0-beta.1"></a>

# [2.0.0-beta.1](https://github.com/algolia/vue-instantsearch/compare/2.0.0-alpha.3...2.0.0-beta.1) (2018-11-06)

### Bug Fixes

- **CurrentRefinements:** use existing key ([5d0b72f](https://github.com/algolia/vue-instantsearch/commit/5d0b72f))
- **example:** add codesandbox config ([#556](https://github.com/algolia/vue-instantsearch/issues/556)) ([e7492eb](https://github.com/algolia/vue-instantsearch/commit/e7492eb))
- **Panel:** make body class name computed ([589f076](https://github.com/algolia/vue-instantsearch/commit/589f076))
- **RefinementList:** give canToggleShowMore to default slot ([08c325f](https://github.com/algolia/vue-instantsearch/commit/08c325f))
- **RefinementList:** pass createURL to item ([6834766](https://github.com/algolia/vue-instantsearch/commit/6834766))
- **SortBy:** label & value instead of label & name ([be42471](https://github.com/algolia/vue-instantsearch/commit/be42471))

### Features

- **CurrentRefinements:** consolidate API ([#550](https://github.com/algolia/vue-instantsearch/issues/550)) ([2b08b76](https://github.com/algolia/vue-instantsearch/commit/2b08b76))
- **CurrentRefinements:** expose createURL ([c0bf7e5](https://github.com/algolia/vue-instantsearch/commit/c0bf7e5))
- **CurrentRefinements:** give createURL to slot ([#557](https://github.com/algolia/vue-instantsearch/issues/557)) ([00c2865](https://github.com/algolia/vue-instantsearch/commit/00c2865))
- **InfiniteHits:** add loadMore slot ([d313acb](https://github.com/algolia/vue-instantsearch/commit/d313acb))
- **IS:** allow change of stalled search delay and search function ([1d38d5e](https://github.com/algolia/vue-instantsearch/commit/1d38d5e))
- **MenuSelect:** add createURL in slot ([d61fc82](https://github.com/algolia/vue-instantsearch/commit/d61fc82))
- **MenuSelect:** add item slot ([#555](https://github.com/algolia/vue-instantsearch/issues/555)) ([1071eea](https://github.com/algolia/vue-instantsearch/commit/1071eea))
- **RangeInput:** refine & currentRefinement sync ([#560](https://github.com/algolia/vue-instantsearch/issues/560)) ([433e88b](https://github.com/algolia/vue-instantsearch/commit/433e88b))
- **RatingMenu:** add slot for & up ([6717db6](https://github.com/algolia/vue-instantsearch/commit/6717db6))
- **RatingMenu:** createURL & stars ([038ec56](https://github.com/algolia/vue-instantsearch/commit/038ec56))
- **RefinementList:** provide SFFV query to default stot ([a32e38c](https://github.com/algolia/vue-instantsearch/commit/a32e38c))
- **router:** force object form ([#562](https://github.com/algolia/vue-instantsearch/issues/562)) ([5f1976d](https://github.com/algolia/vue-instantsearch/commit/5f1976d))
- **SearchBox:** forward class-names & slots ([#553](https://github.com/algolia/vue-instantsearch/issues/553)) ([b2122dd](https://github.com/algolia/vue-instantsearch/commit/b2122dd))

<a name="2.0.0-alpha.3"></a>

# [2.0.0-alpha.3](https://github.com/algolia/vue-instantsearch/compare/v2.0.0-alpha.2...v2.0.0-alpha.3) (2018-10-02)

### Features

- **InstantSearch:** call addAlgoliaAgent if possible ([#537](https://github.com/algolia/vue-instantsearch/issues/537)) ([0f3079b](https://github.com/algolia/vue-instantsearch/commit/0f3079b))

<a name="1.5.0"></a>

# [1.5.0](https://github.com/algolia/vue-instantsearch/compare/v1.4.0...v1.5.0) (2018-03-02)

### Bug Fixes

- **menu:** avoid error when no facet values are retrieved ([0dbb683](https://github.com/algolia/vue-instantsearch/commit/0dbb683))

### Features

- **Pagination:** pass in the page when emitting the page change event ([#394](https://github.com/algolia/vue-instantsearch/issues/394)) ([a349e19](https://github.com/algolia/vue-instantsearch/commit/a349e19))

<a name="1.4.0"></a>

# [1.4.0](https://github.com/algolia/vue-instantsearch/compare/v1.3.4...v1.4.0) (2018-02-06)

### Bug Fixes

- **Highlight:** only warn once for possibly missing highlighting ([#386](https://github.com/algolia/vue-instantsearch/issues/386)) ([92ab6c4](https://github.com/algolia/vue-instantsearch/commit/92ab6c4)), closes [#385](https://github.com/algolia/vue-instantsearch/issues/385)

### Features

- **loading-indicator:** add API ([148577f](https://github.com/algolia/vue-instantsearch/commit/148577f))
- **loading-indicator:** initial implementation ([6bdf9a7](https://github.com/algolia/vue-instantsearch/commit/6bdf9a7))

<a name="1.3.4"></a>

## [1.3.4](https://github.com/algolia/vue-instantsearch/compare/v1.3.3...v1.3.4) (2018-01-24)

### Bug Fixes

- **doc:** `queryParameters` is not a function ([#377](https://github.com/algolia/vue-instantsearch/issues/377)) ([cd87cad](https://github.com/algolia/vue-instantsearch/commit/cd87cad))

### Features

- **Results:** add `index` (position) ([#382](https://github.com/algolia/vue-instantsearch/issues/382)) ([16c2c64](https://github.com/algolia/vue-instantsearch/commit/16c2c64))

<a name="1.3.3"></a>

## [1.3.3](https://github.com/algolia/vue-instantsearch/compare/v1.3.2...v1.3.3) (2017-12-04)

### Bug Fixes

- Powered-by component is not SSR compatible [#367](https://github.com/algolia/vue-instantsearch/issues/367) ([f372bd4](https://github.com/algolia/vue-instantsearch/commit/f372bd4))

<a name="1.3.2"></a>

## [1.3.2](https://github.com/algolia/vue-instantsearch/compare/v1.3.1...v1.3.2) (2017-11-15)

### Bug Fixes

- avoid query when components are destroyed ([c41c606](https://github.com/algolia/vue-instantsearch/commit/c41c606))

<a name="1.3.1"></a>

## [1.3.1](https://github.com/algolia/vue-instantsearch/compare/v1.3.0...v1.3.1) (2017-11-02)

### Bug Fixes

- **menu:** avoid multiple Algolia calls when created ([f1ac0a7](https://github.com/algolia/vue-instantsearch/commit/f1ac0a7))

### Performance Improvements

- **menu:** use facet name as key ([b496fd8](https://github.com/algolia/vue-instantsearch/commit/b496fd8))

<a name="1.3.0"></a>

# [1.3.0](https://github.com/algolia/vue-instantsearch/compare/v1.2.2...v1.3.0) (2017-10-25)

### Bug Fixes

- **menu:** mark attribute as required ([4b08b2d](https://github.com/algolia/vue-instantsearch/commit/4b08b2d))
- **menu:** use same default sortby as specified ([81a7781](https://github.com/algolia/vue-instantsearch/commit/81a7781))
- **Menu:** apply correctly css class ([cf996ae](https://github.com/algolia/vue-instantsearch/commit/cf996ae))
- **results:** remove key from slot ([d63c70b](https://github.com/algolia/vue-instantsearch/commit/d63c70b))
- **store:** update typo in test ([1430840](https://github.com/algolia/vue-instantsearch/commit/1430840))

### Features

- **docs:** add RangeInput section ([483583a](https://github.com/algolia/vue-instantsearch/commit/483583a))
- **Menu:** set `maxValuesPerFacet` from `limit` prop ([6f9f7a7](https://github.com/algolia/vue-instantsearch/commit/6f9f7a7))
- **RangeInput:** add className on separator ([d9b9b21](https://github.com/algolia/vue-instantsearch/commit/d9b9b21))
- **RangeInput:** add className on submit ([de8702a](https://github.com/algolia/vue-instantsearch/commit/de8702a))
- **RangeInput:** add widget ([cbc1e1b](https://github.com/algolia/vue-instantsearch/commit/cbc1e1b))
- **store:** add method for retrieve facetStats ([c0c83aa](https://github.com/algolia/vue-instantsearch/commit/c0c83aa))
- **widgets:** add Menu widget ([50c4c14](https://github.com/algolia/vue-instantsearch/commit/50c4c14))

<a name="1.2.2"></a>

## [1.2.2](https://github.com/algolia/vue-instantsearch/compare/v1.2.1...v1.2.2) (2017-10-17)

### Bug Fixes

- **results:** remove key from slot ([8270847](https://github.com/algolia/vue-instantsearch/commit/8270847))

<a name="1.2.1"></a>

## [1.2.1](https://github.com/algolia/vue-instantsearch/compare/v1.2.0...v1.2.1) (2017-10-17)

### Bug Fixes

- **stats:** only use toLocaleString in display ([62699e9](https://github.com/algolia/vue-instantsearch/commit/62699e9))

<a name="1.2.0"></a>

# [1.2.0](https://github.com/algolia/vue-instantsearch/compare/v1.1.0...v1.2.0) (2017-10-13)

### Features

- **stats:** update stats component to use toLocaleString() ([3b41db3](https://github.com/algolia/vue-instantsearch/commit/3b41db3))

<a name="1.1.0"></a>

# [1.1.0](https://github.com/algolia/vue-instantsearch/compare/v1.0.1...v1.1.0) (2017-10-10)

### Bug Fixes

- **pagination:** remove class duplicates ([c56ea2b](https://github.com/algolia/vue-instantsearch/commit/c56ea2b))

### Features

- **component:** add an option to bem utility to not output element class ([6d4e690](https://github.com/algolia/vue-instantsearch/commit/6d4e690))
- **pagination:** add classes on link elements ([d39da3e](https://github.com/algolia/vue-instantsearch/commit/d39da3e))

<a name="1.0.1"></a>

## [1.0.1](https://github.com/algolia/vue-instantsearch/compare/v1.0.0...v1.0.1) (2017-09-25)

### Bug Fixes

- **instantsearch:** allow to treeshake es module ([f419329](https://github.com/algolia/vue-instantsearch/commit/f419329))

<a name="1.0.0"></a>

# [1.0.0](https://github.com/algolia/vue-instantsearch/compare/v0.7.0...v1.0.0) (2017-08-23)

### Features

- **highlight:** get attribute value by dot separated path ([6ddc7c7](https://github.com/algolia/vue-instantsearch/commit/6ddc7c7))
- **highlight:** throw error if missing config in Algolia ([09d8d3d](https://github.com/algolia/vue-instantsearch/commit/09d8d3d))
- **snippet:** throw error if missing configuration in Algolia ([6988cb2](https://github.com/algolia/vue-instantsearch/commit/6988cb2))

<a name="0.7.0"></a>

# [0.7.0](https://github.com/algolia/vue-instantsearch/compare/v0.6.0...v0.7.0) (2017-08-15)

### Bug Fixes

- **helper-serializer:** allow to serialize a helper that has no results ([cf2add9](https://github.com/algolia/vue-instantsearch/commit/cf2add9))

### Code Refactoring

- **store:** remove searchParameters getter and setter ([c146b16](https://github.com/algolia/vue-instantsearch/commit/c146b16))

### Features

- **store:** improve query parameters merge strategy ([0472627](https://github.com/algolia/vue-instantsearch/commit/0472627))

### Reverts

- **store:** have highlighting tags return the current value ([3d65391](https://github.com/algolia/vue-instantsearch/commit/3d65391))

### BREAKING CHANGES

- **store:** if you previously used the `store.searchParameters` getters and setters of the store, you should now use `store.queryParameters` instead.

<a name="0.6.0"></a>

# [0.6.0](https://github.com/algolia/vue-instantsearch/compare/v0.5.0...v0.6.0) (2017-08-08)

### Bug Fixes

- **refinement-list:** remove duplicated class ([728314c](https://github.com/algolia/vue-instantsearch/commit/728314c))
- **sort-by-selector:** make SSR ready ([e50c38a](https://github.com/algolia/vue-instantsearch/commit/e50c38a))
- **store:** avoid mutating query parameters ([cb8cfb7](https://github.com/algolia/vue-instantsearch/commit/cb8cfb7))
- make all components SSR ready ([4db0720](https://github.com/algolia/vue-instantsearch/commit/4db0720))

### Features

- **index:** add a prop to enable/disable cache ([268c0b6](https://github.com/algolia/vue-instantsearch/commit/268c0b6))
- **index:** add a prop to toggle auto search on load ([3c85017](https://github.com/algolia/vue-instantsearch/commit/3c85017))
- **store:** add methods to interact with cache ([98406fb](https://github.com/algolia/vue-instantsearch/commit/98406fb))
- **store:** do not automatically refresh when using start() ([cda198c](https://github.com/algolia/vue-instantsearch/commit/cda198c))
- **store:** do not register facet if already existing ([6370bd1](https://github.com/algolia/vue-instantsearch/commit/6370bd1))

### Performance Improvements

- use unique keys in all v-for loops ([fdbf56a](https://github.com/algolia/vue-instantsearch/commit/fdbf56a))

### BREAKING CHANGES

- **store:** using `store.start()` will no longer trigger an Algolia call. if you were using `store.stop()`/`store.start()` you should now also call `store.refresh()` if you want your store to stay in sync with Algolia.

<a name="0.5.0"></a>

# [0.5.0](https://github.com/algolia/vue-instantsearch/compare/v0.4.0...v0.5.0) (2017-08-05)

### Features

- **pagination:** emit "page-change" event after page has changed ([a259cc5](https://github.com/algolia/vue-instantsearch/commit/a259cc5))
- **refinement-list:** add BEM classes for labels and checkboxes ([5c4f463](https://github.com/algolia/vue-instantsearch/commit/5c4f463))

<a name="0.4.0"></a>

# [0.4.0](https://github.com/algolia/vue-instantsearch/compare/v0.3.2...v0.4.0) (2017-08-02)

### Bug Fixes

- **component:** avoid raising injection failure warning ([3185548](https://github.com/algolia/vue-instantsearch/commit/3185548))
- **index:** trigger error message when index context is missing ([edbabdd](https://github.com/algolia/vue-instantsearch/commit/edbabdd))
- **powered-by:** ensure search store is not required ([bc0a19f](https://github.com/algolia/vue-instantsearch/commit/bc0a19f))
- **spelling:** run most code through a spell checker (#226) ([640fec3](https://github.com/algolia/vue-instantsearch/commit/640fec3))

### Code Refactoring

- **store:** do not expose highlighting tags ([d3ee912](https://github.com/algolia/vue-instantsearch/commit/d3ee912))
- **store:** remove pagination utility methods ([3bdf759](https://github.com/algolia/vue-instantsearch/commit/3bdf759)), closes [#228](https://github.com/algolia/vue-instantsearch/issues/228)

### Features

- add keys to all for loops ([a36a493](https://github.com/algolia/vue-instantsearch/commit/a36a493))

### BREAKING CHANGES

- **store:** pagination utility methods have been removed. This includes `goToFirstPage`, `goToPreviousPage`, `goToNextPage` and `goToLastPage`.
- **store:** HIGHLIGHT_PRE_TAG and HIGHLIGHT_POST_TAG are no longer exported.

<a name="0.3.2"></a>

## [0.3.2](https://github.com/algolia/vue-instantsearch/compare/v0.3.1...v0.3.2) (2017-07-30)

### Bug Fixes

- **rating:** correct star counts ([a499be4](https://github.com/algolia/vue-instantsearch/commit/a499be4))

<a name="0.3.1"></a>

## [0.3.1](https://github.com/algolia/vue-instantsearch/compare/v0.3.0...v0.3.1) (2017-07-26)

Update the readme on npm website.

<a name="0.3.0"></a>

# [0.3.0](https://github.com/algolia/vue-instantsearch/compare/v0.2.1...v0.3.0) (2017-07-21)

### Bug Fixes

- **pagination:** ensure page never drops below first page ([e851553](https://github.com/algolia/vue-instantsearch/commit/e851553))
- **pagination:** hide pagination if there are not results ([f4dac58](https://github.com/algolia/vue-instantsearch/commit/f4dac58))
- **store:** catch errors on facet values retrieval ([a51a547](https://github.com/algolia/vue-instantsearch/commit/a51a547))
- **store:** make sure serialization contains hl tags ([4e8a7de](https://github.com/algolia/vue-instantsearch/commit/4e8a7de))
- **store:** reject wait sync if error occurs ([9568ddf](https://github.com/algolia/vue-instantsearch/commit/9568ddf))

### Features

- **sanitize-results:** add a module to sanitize results ([e78cacd](https://github.com/algolia/vue-instantsearch/commit/e78cacd))
- **search-box:** add autofocus capabilities ([0c91334](https://github.com/algolia/vue-instantsearch/commit/0c91334))
- **store:** allow to use custom highlight tags ([c77f336](https://github.com/algolia/vue-instantsearch/commit/c77f336))
- **store:** escape results when fetched ([61341a9](https://github.com/algolia/vue-instantsearch/commit/61341a9))

### Performance Improvements

- **store:** cache sanitized results ([62858b2](https://github.com/algolia/vue-instantsearch/commit/62858b2))

### BREAKING CHANGES

- Highlight and Snippet components no longer accept `tag-name` nor `escape-html` as props. Highlighted values are now escaped as responses are received. The highlighting tags can now be configured on the store itself.

<a name="0.2.1"></a>

## [0.2.1](https://github.com/algolia/vue-instantsearch/compare/v0.2.0...v0.2.1) (2017-05-29)

<a name="0.2.0"></a>

# 0.2.0 (2017-05-29)

### Bug Fixes

- **bem:** make sure blockClassName is provided by component ([826bbc9](https://github.com/algolia/vue-instantsearch/commit/826bbc9))
- **build:** build cjs and es builds before UMD to satisfy inheritance chain ([78545f9](https://github.com/algolia/vue-instantsearch/commit/78545f9))
- **build:** fix build scripts ([42beeb2](https://github.com/algolia/vue-instantsearch/commit/42beeb2))
- **clear:** use clearsQuery instead of clearQuery (#91) ([74e8dcb](https://github.com/algolia/vue-instantsearch/commit/74e8dcb))
- **clear-search:** remove "label" prop and inline it ([c1e74db](https://github.com/algolia/vue-instantsearch/commit/c1e74db))
- **empty-results:** prefix container class name ([6bd49ea](https://github.com/algolia/vue-instantsearch/commit/6bd49ea))
- **examples:** rename attribute to attribute-name ([6dc4740](https://github.com/algolia/vue-instantsearch/commit/6dc4740))
- **highlight:** gracefully display empty string if attr is not available ([3976dca](https://github.com/algolia/vue-instantsearch/commit/3976dca))
- **highlight:** support replacing multiple highlighting tags ([84478c2](https://github.com/algolia/vue-instantsearch/commit/84478c2))
- **input:** better mobile experience ([c58980b](https://github.com/algolia/vue-instantsearch/commit/c58980b))
- **input:** revert back to input as root element ([b293ac7](https://github.com/algolia/vue-instantsearch/commit/b293ac7))
- **navigation-tree:** fix invalid scss rule ([33f07ee](https://github.com/algolia/vue-instantsearch/commit/33f07ee))
- **navigation-tree:** make style rules less specific ([1570fac](https://github.com/algolia/vue-instantsearch/commit/1570fac))
- **navigation-tree:** remove non generic style rule ([a166d9e](https://github.com/algolia/vue-instantsearch/commit/a166d9e))
- **navigation-tree:** use more concise style rule ([5699228](https://github.com/algolia/vue-instantsearch/commit/5699228))
- **pagination:** avoids underlining disabled button ([312b06c](https://github.com/algolia/vue-instantsearch/commit/312b06c))
- **powered-by:** set a default width for the SVG logo ([5304df5](https://github.com/algolia/vue-instantsearch/commit/5304df5))
- **powered-by:** use shorter version of SVG logo ([5d4f760](https://github.com/algolia/vue-instantsearch/commit/5d4f760))
- **price-range-facet:** add missing props and respect class naming conventions ([99741db](https://github.com/algolia/vue-instantsearch/commit/99741db))
- **ranged-pagination:** make pagination start at 1 ([7c4864f](https://github.com/algolia/vue-instantsearch/commit/7c4864f))
- **ranged-pagination:** make style rules less specific ([7e284fc](https://github.com/algolia/vue-instantsearch/commit/7e284fc))
- **ranged-pagination:** removed non generic style rule from component ([cba0e5d](https://github.com/algolia/vue-instantsearch/commit/cba0e5d))
- **rating:** HTML UTF-8 characters ([b8012e9](https://github.com/algolia/vue-instantsearch/commit/b8012e9))
- **rating:** renamed StarsFacet to RatingFacet ([13b6ea7](https://github.com/algolia/vue-instantsearch/commit/13b6ea7))
- **rating-facet:** make style rule less specific ([60cbeb0](https://github.com/algolia/vue-instantsearch/commit/60cbeb0))
- **scss:** make price range component css less specific ([e5ea957](https://github.com/algolia/vue-instantsearch/commit/e5ea957))
- **search-facet:** make style rules less specific ([a1f8e14](https://github.com/algolia/vue-instantsearch/commit/a1f8e14))
- **search-facet:** remove non generic style rule ([3cace70](https://github.com/algolia/vue-instantsearch/commit/3cace70))
- **search-results:** make page start at 1 ([b284957](https://github.com/algolia/vue-instantsearch/commit/b284957))
- **search-store:** make page start at 1 ([917706b](https://github.com/algolia/vue-instantsearch/commit/917706b))
- **snippet:** gracefully handle missing snippet attribute ([d888f97](https://github.com/algolia/vue-instantsearch/commit/d888f97))
- **snippet:** support replacing multiple highlighting tags ([15280ee](https://github.com/algolia/vue-instantsearch/commit/15280ee))
- **store:** better handle facet addition and removal ([bda4dc1](https://github.com/algolia/vue-instantsearch/commit/bda4dc1))
- **store:** make page search parameter start at 1 ([062f09c](https://github.com/algolia/vue-instantsearch/commit/062f09c))
- **store:** remove SearchParameters explicit import ([4c665fe](https://github.com/algolia/vue-instantsearch/commit/4c665fe))
- **travis:** switch to npm client ([5065718](https://github.com/algolia/vue-instantsearch/commit/5065718))
- **tree-menu:** correct mis-usage of bem syntax ([d511d03](https://github.com/algolia/vue-instantsearch/commit/d511d03))

### Features

- **bem:** support block modifier class names ([7bde05c](https://github.com/algolia/vue-instantsearch/commit/7bde05c))
- **component-scss:** add the styles to the components ([372d635](https://github.com/algolia/vue-instantsearch/commit/372d635))
- **components:** add powered by support ([1f750b8](https://github.com/algolia/vue-instantsearch/commit/1f750b8))
- **e-commerce:** add powered by ([4666392](https://github.com/algolia/vue-instantsearch/commit/4666392))
- **empty-results:** expose the "query" inside of the slot ([4206d89](https://github.com/algolia/vue-instantsearch/commit/4206d89))
- **example-simple:** bootstrap a simple example using UMD build ([bb68c7c](https://github.com/algolia/vue-instantsearch/commit/bb68c7c))
- **examples:** add multi-index example ([cf9746d](https://github.com/algolia/vue-instantsearch/commit/cf9746d))
- **highlight:** add a functional Highlight component ([f411394](https://github.com/algolia/vue-instantsearch/commit/f411394))
- **highlight:** add an option to disable escaping the html ([988b572](https://github.com/algolia/vue-instantsearch/commit/988b572))
- **highlight:** add Highlight component to the InstantSearch plugin ([993fa51](https://github.com/algolia/vue-instantsearch/commit/993fa51))
- **highlight:** make examples use the new Highlight component ([fa377c6](https://github.com/algolia/vue-instantsearch/commit/fa377c6))
- **inline-scss:** add the basic css to the components ([1642a56](https://github.com/algolia/vue-instantsearch/commit/1642a56))
- **multi-index:** add powered by ([38bebb9](https://github.com/algolia/vue-instantsearch/commit/38bebb9))
- **navigation-tree:** introduce a slot to allow overriding of labels ([1e278a0](https://github.com/algolia/vue-instantsearch/commit/1e278a0))
- **pagination:** use bem method to generate customizable classes ([7e1c52d](https://github.com/algolia/vue-instantsearch/commit/7e1c52d))
- **playground:** add example of search facet label ovverriding ([7706f32](https://github.com/algolia/vue-instantsearch/commit/7706f32))
- **playground:** add example on how to override empty results ([302d1ad](https://github.com/algolia/vue-instantsearch/commit/302d1ad))
- **playground:** add slot overriding example for ranged pagination ([dd084a8](https://github.com/algolia/vue-instantsearch/commit/dd084a8))
- **playground:** example of navigation tree custom label ([512d4b4](https://github.com/algolia/vue-instantsearch/commit/512d4b4))
- **playground:** showcase stars in rating component ([b46ae70](https://github.com/algolia/vue-instantsearch/commit/b46ae70))
- **powered-by:** add hostname to generated URL ([01bc789](https://github.com/algolia/vue-instantsearch/commit/01bc789))
- **powered-by:** create powered by component ([5fc1915](https://github.com/algolia/vue-instantsearch/commit/5fc1915))
- **ranged-pagination:** better slots for ranged pagination ([85ac789](https://github.com/algolia/vue-instantsearch/commit/85ac789))
- **rating:** add example of label overriding to playground ([0919170](https://github.com/algolia/vue-instantsearch/commit/0919170))
- **rating:** allow for easy override of rating labels ([e51bb77](https://github.com/algolia/vue-instantsearch/commit/e51bb77))
- **search-box:** improve accessibility ([20b2725](https://github.com/algolia/vue-instantsearch/commit/20b2725))
- **search-facet:** add a slot to override label ([f78b8a0](https://github.com/algolia/vue-instantsearch/commit/f78b8a0))
- **search-form:** introduce SearchForm component ([beb34e1](https://github.com/algolia/vue-instantsearch/commit/beb34e1))
- **search-results:** add header and footer slot and hide when no results ([e5cb24a](https://github.com/algolia/vue-instantsearch/commit/e5cb24a))
- **search-store:** make query reactive in search store component ([e666ff3](https://github.com/algolia/vue-instantsearch/commit/e666ff3))
- **search-store:** override highlight tags and expose them ([687ff2a](https://github.com/algolia/vue-instantsearch/commit/687ff2a))
- **snippet:** add a Snippet component ([f62c78c](https://github.com/algolia/vue-instantsearch/commit/f62c78c))
- **snippet:** add an option to disable the html escaping ([70abc28](https://github.com/algolia/vue-instantsearch/commit/70abc28))
- **snippet:** add the Snippet component to the InstantSearch plugin ([26483b6](https://github.com/algolia/vue-instantsearch/commit/26483b6))
- **sort-by-selector:** add scoped properties to default slot ([6d56622](https://github.com/algolia/vue-instantsearch/commit/6d56622))
- **stats:** add scoped properties to default slot ([abdf64b](https://github.com/algolia/vue-instantsearch/commit/abdf64b))
- **store:** add query parameters setter & getter ([c6e09a5](https://github.com/algolia/vue-instantsearch/commit/c6e09a5))
- **store:** add serializing capabilities ([90f5347](https://github.com/algolia/vue-instantsearch/commit/90f5347))
- **store:** add user agent to client ([5b1e469](https://github.com/algolia/vue-instantsearch/commit/5b1e469))
- **store:** allow to set and get all search parameters at once ([32cc1a1](https://github.com/algolia/vue-instantsearch/commit/32cc1a1))
- **store:** allow to wait for the store to be in sync ([279f2bb](https://github.com/algolia/vue-instantsearch/commit/279f2bb))
- **store:** throw an error if not constructed with a helper ([cbec746](https://github.com/algolia/vue-instantsearch/commit/cbec746))
- **store:** unset query parameter when value is null or undefined ([801914e](https://github.com/algolia/vue-instantsearch/commit/801914e))
- **store-component:** add query parameters as a property ([c54bd8c](https://github.com/algolia/vue-instantsearch/commit/c54bd8c))
- **tree-menu:** add class to list element ([578c9ab](https://github.com/algolia/vue-instantsearch/commit/578c9ab))
- **tree-menu:** allow infinite number of nested levels ([b7217e9](https://github.com/algolia/vue-instantsearch/commit/b7217e9))
- **url-sync-example:** add URL sync example with Vue Router ([ec70e91](https://github.com/algolia/vue-instantsearch/commit/ec70e91))

### Performance Improvements

- **store:** use Algolia light client ([4a58b57](https://github.com/algolia/vue-instantsearch/commit/4a58b57))
