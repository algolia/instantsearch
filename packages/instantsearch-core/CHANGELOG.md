# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# 1.0.0-beta.2 (2026-12-14)


### Bug Fixes

* **chat:** export the tool type constants from the public entry [FX-4166] ([#7429](https://github.com/algolia/instantsearch/issues/7429)) ([5c653e1](https://github.com/algolia/instantsearch/commit/5c653e141b0336de26d06e849ef51b6e609004e8))
* **chat:** queue entry-point messages while a reply runs ([#7482](https://github.com/algolia/instantsearch/issues/7482)) ([72dedce](https://github.com/algolia/instantsearch/commit/72dedce66369b30ce84da43ca97829f0b499caa6))
* **index:** keep the search parameters of the feed children on remove and update ([#7398](https://github.com/algolia/instantsearch/issues/7398)) ([33d63d3](https://github.com/algolia/instantsearch/commit/33d63d386bb92ba5998e6f046030086bdff4c6c5))
* **insights:** report the flavor version in usage events ([#7358](https://github.com/algolia/instantsearch/issues/7358)) ([d7b72f6](https://github.com/algolia/instantsearch/commit/d7b72f68cb55188a4b2c5c762a26664c528d7dc5))
* **instantsearch:** drop removeWidget hint from removeWidgets error ([4c29eef](https://github.com/algolia/instantsearch/commit/4c29eef69d21ef5ac6116ed0a80a8eaccfe65e6f))
* **recommend:** type addMissingQueryID like addQueryID ([#7406](https://github.com/algolia/instantsearch/issues/7406)) ([e10f53c](https://github.com/algolia/instantsearch/commit/e10f53c64ac4e75a5167f205daee663a619dd98c)), closes [#7361](https://github.com/algolia/instantsearch/issues/7361) [#7018](https://github.com/algolia/instantsearch/issues/7018)
* **result-card:** queue the chat handoff while a reply runs ([#7484](https://github.com/algolia/instantsearch/issues/7484)) ([370ee72](https://github.com/algolia/instantsearch/commit/370ee724269058f9de520d1a623a6b6e83a81734))
* **widgets:** drop stale Suggestion type re-export ([acb0e7a](https://github.com/algolia/instantsearch/commit/acb0e7a61c95f0c38037907ad7493b5bd49d4a5a))


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([53f37db](https://github.com/algolia/instantsearch/commit/53f37dba5965149f76ef24b1857760d6c1c41f12))


### Code Refactoring

* **core:** move highlight/snippet helpers and suit to core ([#7342](https://github.com/algolia/instantsearch/issues/7342)) ([d55b1e0](https://github.com/algolia/instantsearch/commit/d55b1e066c6fd64a924032a1722516bc1e0d11bc))


* fix(instantsearch-core)!: remove unused BuiltinTypes and BuiltinWidgetTypes (#7422) ([c56a953](https://github.com/algolia/instantsearch/commit/c56a953d68b843774324a3d9cad4289d14cdbb67)), closes [#7422](https://github.com/algolia/instantsearch/issues/7422)
* fix(insights)!: remove the insights render option type (#7409) ([155af8f](https://github.com/algolia/instantsearch/commit/155af8f381f0dd1fbdf4d3530bf657770585f70f)), closes [#7409](https://github.com/algolia/instantsearch/issues/7409) [#7394](https://github.com/algolia/instantsearch/issues/7394)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([55e383d](https://github.com/algolia/instantsearch/commit/55e383df70a2b4d408de0b03f242674055ed8e92)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* feat!: drop support for algoliasearch v3 (#7407) ([2492b8b](https://github.com/algolia/instantsearch/commit/2492b8b1240c25f2e6fa57370549fce6dee809c6)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406)
* fix(instantsearch)!: remove the legacy insightsClient [FX-4099] (#7394) ([28020ee](https://github.com/algolia/instantsearch/commit/28020eedda49addb4154a380a3a548712a6ae24b)), closes [#7394](https://github.com/algolia/instantsearch/issues/7394) [#6403](https://github.com/algolia/instantsearch/issues/6403) [#6462](https://github.com/algolia/instantsearch/issues/6462)
* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([8328ec9](https://github.com/algolia/instantsearch/commit/8328ec9884e56878e91475ca9769e33253b35966)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(routing)!: replace qs with a built-in query string codec (#7401) ([1a7a74a](https://github.com/algolia/instantsearch/commit/1a7a74a55b07d8db526d08125ca0df31970b3b66)), closes [#7401](https://github.com/algolia/instantsearch/issues/7401)
* fix(algoliasearch-helper)!: remove getRefinements and hasRefinements [FX-4101] (#7389) ([9260673](https://github.com/algolia/instantsearch/commit/9260673677ad7c0ba54b74dea64eb243233a27ec)), closes [#7389](https://github.com/algolia/instantsearch/issues/7389) [#6570](https://github.com/algolia/instantsearch/issues/6570)
* fix(algoliasearch-helper)!: only call client.search for facet values [FX-4100] (#7385) ([6d4fee6](https://github.com/algolia/instantsearch/commit/6d4fee61a093551cb02f83f62e89d71b493437bd)), closes [#7385](https://github.com/algolia/instantsearch/issues/7385) [#6465](https://github.com/algolia/instantsearch/issues/6465)
* fix(errors)!: emit errors directly ([ff99281](https://github.com/algolia/instantsearch/commit/ff9928195774eb6e09031b0f3c31014135b1d2a9)), closes [#6472](https://github.com/algolia/instantsearch/issues/6472)
* fix(algoliasearch-helper)!: always persist the hierarchical root count ([950fb11](https://github.com/algolia/instantsearch/commit/950fb119d637662c6568d2223f587848905c5555)), closes [#6478](https://github.com/algolia/instantsearch/issues/6478)
* fix(instantsearch)!: remove future.preserveSharedStateOnUnmount ([054faa0](https://github.com/algolia/instantsearch/commit/054faa03fbeeeaecd40a64eda15903aca0dcd239)), closes [#6488](https://github.com/algolia/instantsearch/issues/6488)
* fix(insights)!: remove the insights helper and the hits click listener ([900094b](https://github.com/algolia/instantsearch/commit/900094bebb021b11bbbace522a4fb950e7bd438b))
* fix(insights)!: remove bindEvent ([964f79a](https://github.com/algolia/instantsearch/commit/964f79a890b2980766fb783ebcfedc7895e36422))
* fix(instantsearch)!: remove templatesConfig and numberLocale ([10814ea](https://github.com/algolia/instantsearch/commit/10814eac23b6b1104ffc440fe30b23b6cfe00c77))
* fix(connectors)!: update the connector render states for v5 [FX-4096] (#7383) ([b9f0610](https://github.com/algolia/instantsearch/commit/b9f06103036cc5e5de03b04542a6d0996b851208)), closes [#7383](https://github.com/algolia/instantsearch/issues/7383)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([1560e90](https://github.com/algolia/instantsearch/commit/1560e90a5595492a3d1047beee9ba19704694981))
* fix(connectors)!: remove deprecated render state fields ([6ebed60](https://github.com/algolia/instantsearch/commit/6ebed60f0d95fa07240c53a563597dfb7df757c4))
* fix(instantsearch)!: remove deprecated instance and index APIs ([2729a03](https://github.com/algolia/instantsearch/commit/2729a0344840ac1681a4a65741027552036dd193))
* fix(widgets)!: remove filter suggestions ([4f485cb](https://github.com/algolia/instantsearch/commit/4f485cb3081ecef2f9724ee88156702e72112721))
* fix(widgets)!: remove experimental widgets ([7fd5b34](https://github.com/algolia/instantsearch/commit/7fd5b34cd8e6a632eee636deae614f8f4bb11e12))
* fix(widgets)!: remove answers widget ([471a94a](https://github.com/algolia/instantsearch/commit/471a94a70eaba101fbf163a4827aec7bb33284e4))
* fix(widgets)!: remove analytics widget ([3bf2c27](https://github.com/algolia/instantsearch/commit/3bf2c27223e3f832139d751eea928d49086decf1))
* fix(widgets)!: remove places widget ([075e2ca](https://github.com/algolia/instantsearch/commit/075e2cab4d0a8b884bd5d8b86d7de2acfef3f6ff))


### Features

* **ui-components:** shared factories for the classic refinement widgets ([#7413](https://github.com/algolia/instantsearch/issues/7413)) ([da4efad](https://github.com/algolia/instantsearch/commit/da4efad02c2fd3618eb9d07e96a89d49df28235e))


### BREAKING CHANGES

* the `BuiltinTypes` and `BuiltinWidgetTypes` types are removed. Use `string` or `Widget['$$widgetType']` instead.

Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>
* `RendererOptions` no longer has an `insights` property.
Send events with the `sendEvent` function of the render state instead.

Co-authored-by: Cursor <cursoragent@cursor.com>
* `find`, `findIndex` and `isFiniteNumber` are no longer exported from `instantsearch-core`. Use `Array.prototype.find`, `Array.prototype.findIndex` and `Number.isFinite` instead.

- algoliasearch-helper: remove the internal `find`, `findIndex` and `flat` functions in favor of `Array.prototype.find`, `findIndex` and `flat`
- instantsearch-core: remove the `find`, `findIndex` and `isFiniteNumber` utils and update all call sites across packages
- instantsearch-core: use `Object.assign` in `hydrateRecommendCache`

Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>
* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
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
* `instantsearch-core` and `instantsearch.js` no longer depend on `qs` and `@types/qs`. If your code imports `qs`, add it to your own dependencies.

Co-authored-by: Cursor <cursoragent@cursor.com>

* test(routing): check that v5 writes and reads the URLs of v4

The history router tests now use a URL that the v4.122.0 router wrote
with `qs`. For the same route state, v5 writes the same URL. It reads
that URL, and the same URL with raw brackets, `+` for spaces and
lowercase escapes, to the same state as v4 does.

Co-authored-by: Cursor <cursoragent@cursor.com>

* chore(routing): credit qs in the query string codec

The codec writes the qs@6.17.1 format, and its parsing is ported from
qs. The file now says so and keeps the BSD 3-Clause notice of qs, which
derived source has to retain. It's a regular comment, so minified
bundles don't grow.

Co-authored-by: Cursor <cursoragent@cursor.com>

* fix(routing): pass the codec to createURL and parseURL as qsModule

Custom `createURL` and `parseURL` functions get `qsModule` again, now
backed by the codec, so they keep working without importing `qs`. Its
`stringify` supports the `addQueryPrefix` and `arrayFormat` (`indices`,
`brackets`, `repeat`) options of `qs`, and its `parse` supports
`ignoreQueryPrefix` and `arrayLimit`, which defaults to 99 (100 items).
Other options are a TypeScript error and warn in development.

The e-commerce examples use `qsModule` again, with the same URLs.
* `qsModule` in the `createURL` and `parseURL` functions of the history router is a built-in codec instead of `qs`. It supports the `addQueryPrefix` and `arrayFormat` (`indices`, `brackets`, `repeat`) options of `stringify`, and `ignoreQueryPrefix` and `arrayLimit` of `parse`. For any other `qs` option, import `qs` yourself.

Co-authored-by: Cursor <cursoragent@cursor.com>
* `helper.hasRefinements(attribute)` is removed. Use the `helper.state` check for the kind of refinement: `isFacetRefined`, `isDisjunctiveFacetRefined`, `isHierarchicalFacetRefined` or `isNumericRefined`.
* `helper.getRefinements(attribute)` is removed. Read the refinements of that kind from `helper.state`: `getConjunctiveRefinements`, `getDisjunctiveRefinements`, `getHierarchicalRefinement`, `getExcludeRefinements` or `getNumericRefinements`.
* `SearchResults#getRefinements()` is removed. Read the refinements from `helper.state`, or from the render state of the `currentRefinements` or `clearRefinements` widgets.

FX-4101

Co-authored-by: Cursor <cursoragent@cursor.com>
* `helper.searchForFacetValues`, used by searchable refinement lists, only calls `client.search` with `type: 'facet'` requests; the `client.searchForFacetValues` and `client.initIndex` fallbacks are removed. Custom search clients must handle facet requests in `search`. algoliasearch v3 clients, whose `search` only forwards `indexName` and `params`, can no longer search for facet values.

FX-4100

Co-authored-by: Cursor <cursoragent@cursor.com>
* `error` listeners receive the `Error` directly. On the helper, replace `helper.on('error', ({ error }) => {})` with `helper.on('error', (error) => {})`. On the InstantSearch instance, read the error itself instead of `error.error`.

FX-4094
* `future.persistHierarchicalRootCount` and the helper's `persistHierarchicalRootCount` search results option are removed. The root level of a hierarchical facet always keeps its own count, as with `persistHierarchicalRootCount: true`.

FX-4094
* `future.preserveSharedStateOnUnmount` is removed and InstantSearch behaves as if it were `true`: removing a widget keeps the state that remaining widgets with the same attribute use. Remove the option from `instantsearch()`, `<InstantSearch>` and `<ais-instant-search>`.

FX-4094
* `instantsearch.insights()` is removed, along with
`readDataAttributes`, `writeDataAttributes`, `serializePayload`,
`deserializePayload` and `withInsightsListener`,
and `data-insights-method` attributes are no longer read. Use `sendEvent`
in templates, or the `insights` middleware.

FX-4085
* `bindEvent` is removed from the `hits` and `infiniteHits`
render state and from template params; use `sendEvent` instead. The
`TemplateWithBindEvent` type is renamed to `TemplateWithSendEvent`.

FX-4085
* the `numberLocale` option and the `templatesConfig`
property of the InstantSearch instance are removed, and `templatesConfig`
is no longer part of widgets' init and render options.

FX-4085
* the `hasMapMoveSinceLastRefine` render-state property of
connectGeoSearch (and useGeoSearch) is renamed to `hasMapMovedSinceLastRefine`.
The old name is removed without an alias.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(widgets)!: replace remaining hasRefinements with canRefine [FX-4096]
* **core:** `instantsearch.js/es/helpers/highlight`, `es/helpers/reverseHighlight`, `es/helpers/snippet`, `es/helpers/reverseSnippet` and `es/lib/suit` are removed. Import `highlight`, `snippet`, `reverseHighlight` and `reverseSnippet` from `instantsearch.js/es/helpers` or from `instantsearch-core`.

Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>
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
* the answers widget no longer exists
* the findAnswers in the helper no longer exists

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* the analytics widget no longer exists

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* the places widget no longer exists

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
