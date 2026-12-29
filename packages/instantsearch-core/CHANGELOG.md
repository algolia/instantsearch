# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [1.0.2](https://github.com/algolia/instantsearch/compare/instantsearch-core@1.0.0...instantsearch-core@1.0.2) (2026-12-29)

**Note:** Version bump only for package instantsearch-core





## [1.0.1](https://github.com/algolia/instantsearch/compare/instantsearch-core@1.0.0...instantsearch-core@1.0.1) (2026-12-22)

**Note:** Version bump only for package instantsearch-core





# 1.0.0 (2026-12-14)


### Bug Fixes

* **chat:** export the tool type constants from the public entry ([#7429](https://github.com/algolia/instantsearch/issues/7429)) ([5c653e1](https://github.com/algolia/instantsearch/commit/5c653e141b0336de26d06e849ef51b6e609004e8))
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
* **core:** replace IE11 polyfills with native methods ([#7399](https://github.com/algolia/instantsearch/issues/7399)) ([55e383d](https://github.com/algolia/instantsearch/commit/55e383df70a2b4d408de0b03f242674055ed8e92))


### Features

* drop support for algoliasearch v3 ([#7407](https://github.com/algolia/instantsearch/issues/7407)) ([2492b8b](https://github.com/algolia/instantsearch/commit/2492b8b1240c25f2e6fa57370549fce6dee809c6)), closes [#7406](https://github.com/algolia/instantsearch/issues/7406)
* **ui-components:** shared factories for the classic refinement widgets ([#7413](https://github.com/algolia/instantsearch/issues/7413)) ([da4efad](https://github.com/algolia/instantsearch/commit/da4efad02c2fd3618eb9d07e96a89d49df28235e))


### BREAKING CHANGES

* the `BuiltinTypes` and `BuiltinWidgetTypes` types are removed. Use `string` or `Widget['$$widgetType']` instead.

* `RendererOptions` no longer has an `insights` property.
Send events with the `sendEvent` function of the render state instead.

* `find`, `findIndex` and `isFiniteNumber` are no longer exported from `instantsearch-core`. Use `Array.prototype.find`, `Array.prototype.findIndex` and `Number.isFinite` instead.

* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type is renamed to `ClientV4`.

* `withInsights`, `inferInsightsPayload`, `connectHitsWithInsights` and `connectInfiniteHitsWithInsights` are removed from `instantsearch-core` and `instantsearch.js`, and the slots of Vue's `ais-hits` and `ais-infinite-hits` no longer receive `insights`. Use the `insights` option of InstantSearch and the `sendEvent` function from the render state or the slot instead.



* the `insightsClient` option of InstantSearch, `search.insightsClient` and the `insights-client` prop of Vue's `ais-instant-search` are removed. Pass the client to the insights middleware instead, with `insights: { insightsClient }`.


* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.


* `instantsearch-core` and `instantsearch.js` no longer depend on `qs` and `@types/qs`. If your code imports `qs`, add it to your own dependencies.


* `qsModule` in the `createURL` and `parseURL` functions of the history router is a built-in codec instead of `qs`. It supports the `addQueryPrefix` and `arrayFormat` (`indices`, `brackets`, `repeat`) options of `stringify`, and `ignoreQueryPrefix` and `arrayLimit` of `parse`. For any other `qs` option, import `qs` yourself.

* the history router's `cleanUrlOnDispose` option now defaults to `false` (set it to `true` to keep the v4 behavior), `getLocation` is renamed to `getCurrentURL` and returns a `URL` object, and `createURL` and `parseURL` receive `currentURL` instead of `location`.

* `helper.hasRefinements(attribute)` is removed. Use the `helper.state` check for the kind of refinement: `isFacetRefined`, `isDisjunctiveFacetRefined`, `isHierarchicalFacetRefined` or `isNumericRefined`.
* `helper.getRefinements(attribute)` is removed. Read the refinements of that kind from `helper.state`: `getConjunctiveRefinements`, `getDisjunctiveRefinements`, `getHierarchicalRefinement`, `getExcludeRefinements` or `getNumericRefinements`.
* `SearchResults#getRefinements()` is removed. Read the refinements from `helper.state`, or from the render state of the `currentRefinements` or `clearRefinements` widgets.


* `helper.searchForFacetValues`, used by searchable refinement lists, only calls `client.search` with `type: 'facet'` requests; the `client.searchForFacetValues` and `client.initIndex` fallbacks are removed. Custom search clients must handle facet requests in `search`. algoliasearch v3 clients, whose `search` only forwards `indexName` and `params`, can no longer search for facet values.


* `error` listeners receive the `Error` directly. On the helper, replace `helper.on('error', ({ error }) => {})` with `helper.on('error', (error) => {})`. On the InstantSearch instance, read the error itself instead of `error.error`.

* the helper removes its deprecated methods `nextPage`, `previousPage`, `setCurrentPage`, `getCurrentPage`, `addRefine`, `removeRefine`, `toggleRefine`, `addDisjunctiveRefine`, `removeDisjunctiveRefine`, `addExclude`, `removeExclude`, `toggleExclude`, `toggleRefinement`, `isDisjunctiveRefined`, `isTagRefined`, `containsRefinement`, `getRefinements`, `hasRefinements`, `SearchResults#getRefinements` and `SearchResults#getFacetByName`, and the `searchOnce()` callback. See the algoliasearch-helper changelog for replacements. The `@algolia/events` package is replaced with a minimal event emitter.

* `future.persistHierarchicalRootCount` and the helper's `persistHierarchicalRootCount` search results option are removed. The root level of a hierarchical facet always keeps its own count, as with `persistHierarchicalRootCount: true`.

* `future.preserveSharedStateOnUnmount` is removed and InstantSearch behaves as if it were `true`: removing a widget keeps the state that remaining widgets with the same attribute use. Remove the option from `instantsearch()`, `<InstantSearch>` and `<ais-instant-search>`.

* `instantsearch.insights()` is removed, along with
`readDataAttributes`, `writeDataAttributes`, `serializePayload`,
`deserializePayload` and `withInsightsListener`,
and the `data-insights-event`, `data-insights-method` and `data-insights-payload` attributes are no longer read. Use `sendEvent`
in templates, or the `insights` middleware.

* `bindEvent` is removed from the `hits` and `infiniteHits`
render state and from template params; use `sendEvent` instead. The
`TemplateWithBindEvent` type is renamed to `TemplateWithSendEvent`.

* the `numberLocale` option and the `templatesConfig`
property of the InstantSearch instance are removed, and `templatesConfig`
is no longer part of widgets' init and render options.

* the `hasMapMoveSinceLastRefine` render-state property of `connectGeoSearch` is renamed to `hasMapMovedSinceLastRefine`. The old name is removed without an alias.


* **core:** `instantsearch.js/es/helpers/highlight`, `es/helpers/reverseHighlight`, `es/helpers/snippet`, `es/helpers/reverseSnippet` and `es/lib/suit` are removed. The string helpers `highlight`, `snippet`, `reverseHighlight` and `reverseSnippet` no longer exist, including on the global. Use the `Highlight`, `Snippet`, `ReverseHighlight` and `ReverseSnippet` components from `instantsearch.js` instead, for example from the `components` argument of function templates. `lib/suit` isn't public API: copy the code if you need it.

* `escapeHTML`, `searchableEscapeFacetValues` and `escapeFacetValues` are removed, and the `_highlightResult` and `_snippetResult` values and the `highlighted` value of refinement list items now contain `__ais-highlight__` placeholders instead of `<mark>` tags. Use the `Highlight`, `Snippet`, `ReverseHighlight` and `ReverseSnippet` components to replace the placeholders with highlight tags. These values aren't HTML-escaped, so don't insert them as raw HTML.

* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool `layout` templates and the
`empty` template now only receive a `context` object; the deprecated root
props (`message`, `status`, `onClose`, `sendMessage`, `setInput`),
`ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

* the `dispose` function of a widget no longer returns a search state and only receives `{ parent }`; the parent index recomputes the search parameters from the remaining widgets. The `configure` widget no longer adds its parameters to the UI state or the URL.

* the following deprecated connector render state fields are removed:

- `hits` from `connectHits` and `connectInfiniteHits`. Use `items`.
- `hasNoResults` from `connectSortBy`, `connectRatingMenu`, `connectNumericMenu` and `connectHitsPerPage`. Use `!canRefine`; for `connectSortBy`, `connectNumericMenu` and `connectRatingMenu`, it isn't always the exact opposite, so check the condition.
- `hasRefinements` from `connectClearRefinements`. Use `canRefine`.
- `isSearchStalled` from `connectSearchBox`. Use `instantSearchInstance.status === 'stalled'`.
- the `Hits` type. Use `Hit[]`.
- the `ToggleRefinementConnector` / `ToggleRefinementWidgetDescription` re-exports from `connectors/toggle-refinement/types`. Import them from `instantsearch.js`.

* the following deprecated APIs are removed:

- `searchFunction` option (and the React/Vue `searchFunction` / `search-function` props). Use `onStateChange` instead.
- `addWidget()` / `removeWidget()`. Use `addWidgets([widget])` / `removeWidgets([widget])`.
- `EXPERIMENTAL_use()`. Use `use()`.
- `_isSearchStalled`. Use `status === 'stalled'`.
- `EXPERIMENTAL_isolated` on the `index` widget. Use `isolated`.
- `getWidgetState` (on the `index` widget and as a widget lifecycle hook). Use `getWidgetUiState`.
- `searchMetadata` in widget init/render options. Use `status`.
- the `searchParameters` option warning (the option itself was removed in v4). Use the `configure` widget.

* these render state fields also change: `connectRefinementList` `canRefine` is `true` only when the list has items; `connectRange` replaces `start` with `currentRefinement`, an object with `min` and `max` (`refine` takes an object, and the `RangeBoundaries` type is removed); `clearRefinements` exposes `canRefine` instead of `hasRefinements` in the `resetLabel` template data.

* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist, with no replacement. If you use TypeScript, also remove the `FilterSuggestions*` and `Suggestion` types.

* `EXPERIMENTAL_configureRelatedItems` is replaced with `relatedProducts`, which uses Algolia Recommend and takes different options.
* `EXPERIMENTAL_dynamicWidgets` is replaced with `dynamicWidgets`, which takes the same options.

* the `EXPERIMENTAL_answers` widget and `EXPERIMENTAL_connectAnswers` connector no longer exist; remove them, or copy their v4 source if you need them.
* the helper's `findAnswers` method no longer exists.

* the `analytics` widget no longer exists; use the `insights` middleware instead. Its `onEvent` option doesn't receive searches, so it isn't a one-to-one replacement.

* the `places` widget no longer exists. If you need it, copy its v4 source into your project.

* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch.js` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `ChatState`, ...). These helpers aren't public API in v5: copy their code into your project. `UIMessage` is still exported as a type from `instantsearch.js`.
