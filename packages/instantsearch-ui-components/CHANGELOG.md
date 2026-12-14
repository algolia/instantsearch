# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [1.0.0-beta.2](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.48.0...instantsearch-ui-components@1.0.0-beta.2) (2026-12-14)


### Bug Fixes

* **chat:** queue entry-point messages while a reply runs ([#7482](https://github.com/algolia/instantsearch/issues/7482)) ([72dedce](https://github.com/algolia/instantsearch/commit/72dedce66369b30ce84da43ca97829f0b499caa6))


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([53f37db](https://github.com/algolia/instantsearch/commit/53f37dba5965149f76ef24b1857760d6c1c41f12))


* refactor(stats)!: render the shared Stats markup in every flavor (#7451) ([08cb7d6](https://github.com/algolia/instantsearch/commit/08cb7d6fb02bc3a8784b873f04a322aa37b35037)), closes [#7451](https://github.com/algolia/instantsearch/issues/7451)
* refactor(hits)!: share the default hit component across flavors (#7411) ([3a254ba](https://github.com/algolia/instantsearch/commit/3a254ba6518710bb1e4bcd7d265e6f75cee0ac91)), closes [#7411](https://github.com/algolia/instantsearch/issues/7411)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([55e383d](https://github.com/algolia/instantsearch/commit/55e383df70a2b4d408de0b03f242674055ed8e92)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([1560e90](https://github.com/algolia/instantsearch/commit/1560e90a5595492a3d1047beee9ba19704694981))
* fix(widgets)!: remove filter suggestions ([4f485cb](https://github.com/algolia/instantsearch/commit/4f485cb3081ecef2f9724ee88156702e72112721))


### Features

* **chat:** adopt the shared chat components in Vue ([#7412](https://github.com/algolia/instantsearch/issues/7412)) ([47a4954](https://github.com/algolia/instantsearch/commit/47a495431d4661c9bccc0e13d950f354f191c359)), closes [#7425](https://github.com/algolia/instantsearch/issues/7425) [#7425](https://github.com/algolia/instantsearch/issues/7425)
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
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>





# [1.0.0-beta.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.46.1...instantsearch-ui-components@1.0.0-beta.1) (2026-12-04)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([980ce16](https://github.com/algolia/instantsearch/commit/980ce1658e20a75e7755d122c30a926568cab38c))


* refactor(stats)!: render the shared Stats markup in every flavor (#7451) ([9bb4668](https://github.com/algolia/instantsearch/commit/9bb4668e53e5f6f1b230d240a94564b3e0aae960)), closes [#7451](https://github.com/algolia/instantsearch/issues/7451)
* refactor(hits)!: share the default hit component across flavors (#7411) ([9ad8635](https://github.com/algolia/instantsearch/commit/9ad86357ca91c1ffba1a1ab961d39e82b3090c9b)), closes [#7411](https://github.com/algolia/instantsearch/issues/7411)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([325e7eb](https://github.com/algolia/instantsearch/commit/325e7ebfc2295f3a7877919d813b993e83334044)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([c491c05](https://github.com/algolia/instantsearch/commit/c491c0552511bbfd9d84abffef607a84272498b0))
* fix(widgets)!: remove filter suggestions ([7466eab](https://github.com/algolia/instantsearch/commit/7466eabce62a5b7fd21984aeaec87e891abeb144))


### Features

* **chat:** adopt the shared chat components in Vue ([#7412](https://github.com/algolia/instantsearch/issues/7412)) ([62ff8b3](https://github.com/algolia/instantsearch/commit/62ff8b3e366a4ef4daf1788a094ee86dc8360002)), closes [#7425](https://github.com/algolia/instantsearch/issues/7425) [#7425](https://github.com/algolia/instantsearch/issues/7425)
* **chat:** show a declined shortcut in the chat ([#7466](https://github.com/algolia/instantsearch/issues/7466)) ([a000c0d](https://github.com/algolia/instantsearch/commit/a000c0d2632b49749895d394c651f485dfef441e))
* **chat:** show queued messages and queue sends while a reply runs ([#7462](https://github.com/algolia/instantsearch/issues/7462)) ([da834a6](https://github.com/algolia/instantsearch/commit/da834a6358b0fd69493ab4289a480b08dfc5898f))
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
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>





# [1.0.0-beta.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.46.1...instantsearch-ui-components@1.0.0-beta.0) (2026-11-19)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([22e480b](https://github.com/algolia/instantsearch/commit/22e480b441333d92c6c2091a42b51295c4db9e20))


* refactor(hits)!: share the default hit component across flavors (#7411) ([2e651ec](https://github.com/algolia/instantsearch/commit/2e651eca4321a8af42e3c13aae677b937b471d38)), closes [#7411](https://github.com/algolia/instantsearch/issues/7411)
* refactor(core)!: replace IE11 polyfills with native methods (#7399) ([3f8400c](https://github.com/algolia/instantsearch/commit/3f8400c0aecb795e387d38290d8f34113beaf2f4)), closes [#7399](https://github.com/algolia/instantsearch/issues/7399)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([e71bbc2](https://github.com/algolia/instantsearch/commit/e71bbc2efefb89fd515d47da5c822b497be47d08))
* fix(widgets)!: remove filter suggestions ([9100931](https://github.com/algolia/instantsearch/commit/910093119344dbda1aa599f58793e56e6fe907df))


### Features

* **ui-components:** shared factories for the classic refinement widgets ([#7413](https://github.com/algolia/instantsearch/issues/7413)) ([b8a140a](https://github.com/algolia/instantsearch/commit/b8a140a2c6668a25c7449d4c69f75e04c3b6474f))


### BREAKING CHANGES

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
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* instantsearch.js no longer exposes the modules that moved to instantsearch-core at their old deep paths (`instantsearch.js/es/connectors/<name>/connect<Name>`, `es/lib/utils/*`, `es/lib/chat`, `es/lib/ai-lite`, `es/lib/tasks`, `es/lib/infiniteHitsCache`, `es/middlewares`, and the type modules under `es/types`). Import them from `instantsearch-core` instead. instantsearch-ui-components no longer re-exports the chat types and helpers that moved to core (`find`, `startsWith`, `addAbsolutePosition`, `collectChatRecords`, `getPromptSuggestionHits`, `UIMessage`, `ChatState`, ...); import them from `instantsearch-core`.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

* fix(tests): import core test helper by relative path

instantsearch-core's exports map does not expose test/, so
instantsearch-core/test/createWidget failed to resolve with
ERR_PACKAGE_PATH_NOT_EXPORTED and broke every suite that loads
@instantsearch/testutils.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>





# [0.48.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.47.0...instantsearch-ui-components@0.48.0) (2026-12-14)


### Bug Fixes

* **autocomplete:** dedupe recent searches case-insensitively ([#7489](https://github.com/algolia/instantsearch/issues/7489)) ([4fa568c](https://github.com/algolia/instantsearch/commit/4fa568c8c22af15442792f22c7978285b58c00c0))
* **autocomplete:** match recent searches case-insensitively ([#7483](https://github.com/algolia/instantsearch/issues/7483)) ([b4fd631](https://github.com/algolia/instantsearch/commit/b4fd63192728f440a779cf8e708a02cb434fea49))
* **chat:** handle both shortcut decline codes ([#7485](https://github.com/algolia/instantsearch/issues/7485)) ([5a7389c](https://github.com/algolia/instantsearch/commit/5a7389c184d177737b155d1f9f3bb41884a97746))
* **recommend:** fix issues shared by the Recommend widgets ([#7496](https://github.com/algolia/instantsearch/issues/7496)) ([f4e6b0f](https://github.com/algolia/instantsearch/commit/f4e6b0fe557f5569f4e95868adfeb29a5f86f0a0))


### Features

* **recommend:** add Recommended-For-You JS widget ([#7493](https://github.com/algolia/instantsearch/issues/7493)) ([77421f4](https://github.com/algolia/instantsearch/commit/77421f44d4576b4cb296ef7ce0ca3d893a6e2ad1))





# [0.47.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.46.1...instantsearch-ui-components@0.47.0) (2026-12-08)


### Bug Fixes

* **autocomplete:** navigate to the search page on free-text submission ([#7473](https://github.com/algolia/instantsearch/issues/7473)) ([dd6b60d](https://github.com/algolia/instantsearch/commit/dd6b60defc81db66c1c39bd083fdd02d72001fe7))


### Features

* **chat:** expose stick-to-bottom scroll options ([#7471](https://github.com/algolia/instantsearch/issues/7471)) ([65658c8](https://github.com/algolia/instantsearch/commit/65658c8e516982215c149203a76931c2146b37fc))
* **chat:** show a declined shortcut in the chat ([#7466](https://github.com/algolia/instantsearch/issues/7466)) ([a000c0d](https://github.com/algolia/instantsearch/commit/a000c0d2632b49749895d394c651f485dfef441e))
* **chat:** show queued messages and queue sends while a reply runs ([#7462](https://github.com/algolia/instantsearch/issues/7462)) ([da834a6](https://github.com/algolia/instantsearch/commit/da834a6358b0fd69493ab4289a480b08dfc5898f))





## [0.46.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.46.0...instantsearch-ui-components@0.46.1) (2026-11-17)

**Note:** Version bump only for package instantsearch-ui-components





# [0.46.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.45.0...instantsearch-ui-components@0.46.0) (2026-11-10)


### Bug Fixes

* **chat:** keep the place when scrolling up with the keyboard while a reply streams [FX-4080] ([#7336](https://github.com/algolia/instantsearch/issues/7336)) ([913e83b](https://github.com/algolia/instantsearch/commit/913e83b453ba6ca183da4fc6ab45f225cfa21b5f))
* **chat:** type provider metadata as JSON so messages fit AI SDK types [FX-4077] ([#7352](https://github.com/algolia/instantsearch/issues/7352)) ([d5fd7bb](https://github.com/algolia/instantsearch/commit/d5fd7bb282f394bc9ce4ccd7a4f5e1b429dd9417))


### Features

* **autocomplete:** add submitTarget option to keep queries in the autocomplete [FX-4090] ([#7372](https://github.com/algolia/instantsearch/issues/7372)) ([8a54a31](https://github.com/algolia/instantsearch/commit/8a54a31f58abae4e4bc835fd4e382ea01e49c6d6))





# [0.45.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.44.0...instantsearch-ui-components@0.45.0) (2026-11-03)


### Bug Fixes

* **chat:** don't send on Enter when the page already handled the key [FX-4055] ([#7327](https://github.com/algolia/instantsearch/issues/7327)) ([ee2f8de](https://github.com/algolia/instantsearch/commit/ee2f8de2bd2e2526b1922ed74bbefb7ddf537815))
* **chat:** don't send when Enter confirms an accent or IME text [FX-4054] ([#7329](https://github.com/algolia/instantsearch/issues/7329)) ([4dc32e8](https://github.com/algolia/instantsearch/commit/4dc32e87beb315eece06639109eb58942bdc4236))
* **chat:** end bare URLs where CJK text starts [FX-4061] ([#7321](https://github.com/algolia/instantsearch/issues/7321)) ([437ab83](https://github.com/algolia/instantsearch/commit/437ab83992020e2214c1e761e5f8be5e1c1b52a5))
* **chat:** hide decorative icons from screen readers ([#7330](https://github.com/algolia/instantsearch/issues/7330)) ([f2ee627](https://github.com/algolia/instantsearch/commit/f2ee62716f621237902df4e310039e1ccd6b6aab))
* **chat:** hide half-written markdown while a reply streams [FX-4059] ([#7346](https://github.com/algolia/instantsearch/issues/7346)) ([b482aa9](https://github.com/algolia/instantsearch/commit/b482aa998a06257d0361da0e91c57137100161a1))


### Features

* **chat:** add accessible names to the launcher and carousel buttons ([#7332](https://github.com/algolia/instantsearch/issues/7332)) ([7780406](https://github.com/algolia/instantsearch/commit/7780406c56c96b1d2287a38b5e26dce9229da720))





# [0.44.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.43.0...instantsearch-ui-components@0.44.0) (2026-10-26)


### Bug Fixes

* **chat:** keep the scroll position when the chat is hidden and shown again [FX-4058] ([#7322](https://github.com/algolia/instantsearch/issues/7322)) ([a3484e1](https://github.com/algolia/instantsearch/commit/a3484e1b32f663be6ab36bdccbd47d7a3109e9bf))
* **compareBar:** keep focus in the bar after removing an item ([#7303](https://github.com/algolia/instantsearch/issues/7303)) ([ac71f2e](https://github.com/algolia/instantsearch/commit/ac71f2e0dd28e5b9275432be5433d7b00f606122))
* **compareBar:** render the title as a heading ([#7301](https://github.com/algolia/instantsearch/issues/7301)) ([0d5c338](https://github.com/algolia/instantsearch/commit/0d5c338cc0ae48b3b0d323835ca64b71bfd7ced6))


### Features

* **chat:** announce replies once and make the history keyboard-scrollable ([#7295](https://github.com/algolia/instantsearch/issues/7295)) ([1a72e31](https://github.com/algolia/instantsearch/commit/1a72e31b6304e9d829c237003e7f6320c900716b))
* **result-card:** stream the answer and cap the expanded card ([#7316](https://github.com/algolia/instantsearch/issues/7316)) ([845e01c](https://github.com/algolia/instantsearch/commit/845e01c40ef223e785de97f66847b146ff6b44c2))





# [0.43.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.42.0...instantsearch-ui-components@0.43.0) (2026-10-12)


### Bug Fixes

* **compareBar:** styling tweaks ([#7276](https://github.com/algolia/instantsearch/issues/7276)) ([e0129e4](https://github.com/algolia/instantsearch/commit/e0129e4ee19c4ffb8da5cda7c244abc8f59a9b89))


### Features

* **chat:** show nothing for a silent comparison shortcut ([#7275](https://github.com/algolia/instantsearch/issues/7275)) ([cc8de5f](https://github.com/algolia/instantsearch/commit/cc8de5f8519b2c4b528b6a21dcf6db057cd9cff1))
* **chat:** stream the comparison table as the tool input arrives ([#7273](https://github.com/algolia/instantsearch/issues/7273)) ([a7917a6](https://github.com/algolia/instantsearch/commit/a7917a6999d5fd6b50681151903450db5fa1a86e))


### Performance Improvements

* **chat:** vendor markdown-to-jsx without its React runtime ([#7280](https://github.com/algolia/instantsearch/issues/7280)) ([c66ec75](https://github.com/algolia/instantsearch/commit/c66ec75030c2e186a84653abf4f3ec3075d48361))





# [0.42.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.41.0...instantsearch-ui-components@0.42.0) (2026-10-01)


### Features

* **chat:** hydrate the comparison table from the selected records ([#7262](https://github.com/algolia/instantsearch/issues/7262)) ([034e740](https://github.com/algolia/instantsearch/commit/034e740c2d17ee4fd7983b18f027976f2b8f844c))
* **chat:** lay the comparison table out as products × criteria ([#7268](https://github.com/algolia/instantsearch/issues/7268)) ([a41d107](https://github.com/algolia/instantsearch/commit/a41d107ae4e000ed04be13e08441d4a015f42e33))
* **result-card:** add result card widget ([#7243](https://github.com/algolia/instantsearch/issues/7243)) ([a04eb0d](https://github.com/algolia/instantsearch/commit/a04eb0d65a5653e96afb0ff182239bd335e7cc6b))
* **result-card:** minimize instead of dismiss ([#7264](https://github.com/algolia/instantsearch/issues/7264)) ([8972961](https://github.com/algolia/instantsearch/commit/89729618ec0c5519789290238cebc6188988a139))





# [0.41.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.40.1...instantsearch-ui-components@0.41.0) (2026-09-22)


### Bug Fixes

* **chat:** Grouped Results renaming follow up [FX-4013] ([#7245](https://github.com/algolia/instantsearch/issues/7245)) ([9471c07](https://github.com/algolia/instantsearch/commit/9471c078b8c34dc6d87caf4fcbbb65e6b27da8cb))


### Features

* **compare:** funnel product selections into a grounded chat comparison ([#7207](https://github.com/algolia/instantsearch/issues/7207)) ([fe56799](https://github.com/algolia/instantsearch/commit/fe567997e5ffafaa00ad95c043e88545df6c40fa)), closes [algolia/conversational-ai#1662](https://github.com/algolia/conversational-ai/issues/1662)





## [0.40.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.40.0...instantsearch-ui-components@0.40.1) (2026-09-15)


### Bug Fixes

* **chat:** hide suggestions until response finishes ([#7231](https://github.com/algolia/instantsearch/issues/7231)) ([795f1de](https://github.com/algolia/instantsearch/commit/795f1de7d1dd9f5fe0debdc67d39e7ca567955b7))
* **chat:** support both results tool names ([#7238](https://github.com/algolia/instantsearch/issues/7238)) ([3a5f924](https://github.com/algolia/instantsearch/commit/3a5f924cac5bc57559a2c2e33c35831876f0cae7))





# [0.40.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.39.0...instantsearch-ui-components@0.40.0) (2026-09-03)


### Bug Fixes

* **chat:** drop the empty row a contentless turn leaves behind ([#7217](https://github.com/algolia/instantsearch/issues/7217)) ([5ba4284](https://github.com/algolia/instantsearch/commit/5ba428429047315d9958413361c0e0c5cd16bdbb))
* **chat:** hide empty assistant placeholder ([#7215](https://github.com/algolia/instantsearch/issues/7215)) ([1e643e5](https://github.com/algolia/instantsearch/commit/1e643e5307d90f72026f8966f02139a3bf2a8083))
* **chat:** keep loader until assistant message exists ([#7216](https://github.com/algolia/instantsearch/issues/7216)) ([0b6b451](https://github.com/algolia/instantsearch/commit/0b6b451a83845bb6aa3209f846d87addc773cbd8))
* **chat:** keep the actions on completed answers during a turn ([#7218](https://github.com/algolia/instantsearch/issues/7218)) ([f1f09c2](https://github.com/algolia/instantsearch/commit/f1f09c28abef1018505c1bfc5828d4b73c6d1cb2))
* **chat:** render failed tools by default ([#7226](https://github.com/algolia/instantsearch/issues/7226)) ([147040f](https://github.com/algolia/instantsearch/commit/147040f8ab3bcc9f206dd10e61a9352aaad59b15))
* **chat:** settle failed client-side tools ([#7219](https://github.com/algolia/instantsearch/issues/7219)) ([5fb7790](https://github.com/algolia/instantsearch/commit/5fb779013519dbcf8d3d341816eb4e0749047be5))
* **chat:** time out stalled client-side tools ([#7222](https://github.com/algolia/instantsearch/issues/7222)) ([471d5c7](https://github.com/algolia/instantsearch/commit/471d5c729884b06fd49574b31b0ba6a67acde079))


### Features

* **chat:** add opt-in failed tool retry ([#7227](https://github.com/algolia/instantsearch/issues/7227)) ([5c37b66](https://github.com/algolia/instantsearch/commit/5c37b6641ad771a8ee38df69c07084d8bbf76b39))





# [0.39.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.38.0...instantsearch-ui-components@0.39.0) (2026-09-01)


### Bug Fixes

* **chat:** restore automatic scrolling ([#7211](https://github.com/algolia/instantsearch/issues/7211)) ([4fc1e19](https://github.com/algolia/instantsearch/commit/4fc1e19c77531c53aa966cf65da0ed04922d24c9))


### Features

* **chat:** show reasoning progress ([#7191](https://github.com/algolia/instantsearch/issues/7191)) ([1b0cced](https://github.com/algolia/instantsearch/commit/1b0ccededc7df5a1a5cf0b3b5893a41345a3edc9))





# [0.38.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.37.0...instantsearch-ui-components@0.38.0) (2026-08-31)


### Bug Fixes

* **chat:** apply MCP boolean and numeric facets on view all ([#7197](https://github.com/algolia/instantsearch/issues/7197)) ([3406263](https://github.com/algolia/instantsearch/commit/3406263da649958be08d9286e25e8ca35d4ddc34))


### Features

* **chat:** let tools claim the names a server derives from them ([#7185](https://github.com/algolia/instantsearch/issues/7185)) ([02fc09f](https://github.com/algolia/instantsearch/commit/02fc09f182a86774962ea40304a4f6fbf2b58784))





# [0.37.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.36.0...instantsearch-ui-components@0.37.0) (2026-08-24)


### Bug Fixes

* **chat:** keep loader timing stable across React renders ([#7187](https://github.com/algolia/instantsearch/issues/7187)) ([44f0dd1](https://github.com/algolia/instantsearch/commit/44f0dd18674f3ab70e02d1db57bac3c42cf128d2))


### Features

* **chat:** customizable loader placement, rendering and timing ([#7171](https://github.com/algolia/instantsearch/issues/7171)) ([073abbd](https://github.com/algolia/instantsearch/commit/073abbd159aee6772a55c3f244688cdbe62750d4))
* **chat:** let tools control their own rendering ([#7172](https://github.com/algolia/instantsearch/issues/7172)) ([3b35274](https://github.com/algolia/instantsearch/commit/3b35274f097ab250497717df9c24345893d7ea0f))





# [0.36.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.35.1...instantsearch-ui-components@0.36.0) (2026-08-19)


### Features

* **chat:** allow client side tool calls to cancel automatically if output not given before a new message ([#7162](https://github.com/algolia/instantsearch/issues/7162)) ([bdc5a5c](https://github.com/algolia/instantsearch/commit/bdc5a5cb17a1006146fcf86e57151881df2ed1d1))
* **chat:** consolidate overridable-component props into a single `context` object ([#7123](https://github.com/algolia/instantsearch/issues/7123)) ([33eae92](https://github.com/algolia/instantsearch/commit/33eae92d39acda73b923998551f6b1672c9b3392))
* **chat:** save search results from search tool into a chat wide map ([#7152](https://github.com/algolia/instantsearch/issues/7152)) ([236e582](https://github.com/algolia/instantsearch/commit/236e582562b48e46dc3c87b582c951ee14434a5e))





## [0.35.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.35.0...instantsearch-ui-components@0.35.1) (2026-08-13)


### Bug Fixes

* **chat:** make closed layouts non-interactive ([#7164](https://github.com/algolia/instantsearch/issues/7164)) ([d3869f7](https://github.com/algolia/instantsearch/commit/d3869f710fce3d8fcf4f5c19856c1389750597b3))





# [0.35.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.34.0...instantsearch-ui-components@0.35.0) (2026-08-12)


### Features

* **chat:** support custom text rendering ([#7160](https://github.com/algolia/instantsearch/issues/7160)) ([7eb2bf0](https://github.com/algolia/instantsearch/commit/7eb2bf0d4c4514985d54868df5a77e9a8af1eb92))





# [0.34.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.33.2...instantsearch-ui-components@0.34.0) (2026-08-06)


### Bug Fixes

* **chat:** update query extraction in search index tool ([#7149](https://github.com/algolia/instantsearch/issues/7149)) ([62a45e5](https://github.com/algolia/instantsearch/commit/62a45e54686f4c61af3f2d14e243e7ba8e5747b5))


### Features

* **agent studio:** add prompt suggestions widget ([#7054](https://github.com/algolia/instantsearch/issues/7054)) ([0eb1ca7](https://github.com/algolia/instantsearch/commit/0eb1ca7eb7fd90faf428b0bbe553cbefe327ea97))
* **chat:** built in support for agentic insights events [CEC-1465] ([#7114](https://github.com/algolia/instantsearch/issues/7114)) ([f7c7f52](https://github.com/algolia/instantsearch/commit/f7c7f52aac694f2346c9433e3f43cb8bb18840e3))
* **chat:** render reasoning parts ([#7139](https://github.com/algolia/instantsearch/issues/7139)) ([415313c](https://github.com/algolia/instantsearch/commit/415313cd85df1f7aad92cc9d0726189368c98115))
* **chat:** render v1 display results from tool input ([#7137](https://github.com/algolia/instantsearch/issues/7137)) ([4f777dc](https://github.com/algolia/instantsearch/commit/4f777dce22025ca0ab2f7c93f10a13b8634ff86c))
* **examples:** modernize and expand the React Native example with Recommend, query suggestions, routing & insights adapters ([#7150](https://github.com/algolia/instantsearch/issues/7150)) ([2cdbd68](https://github.com/algolia/instantsearch/commit/2cdbd6829323459233bb277d05d9debab8df1717))





## [0.33.2](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.33.1...instantsearch-ui-components@0.33.2) (2026-07-23)


### Bug Fixes

* **chat:** allow tool result submission during response streaming ([#7118](https://github.com/algolia/instantsearch/issues/7118)) ([2d196b3](https://github.com/algolia/instantsearch/commit/2d196b3c003c616e2a0a0fd57b800cef7125f641))





## [0.33.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.33.0...instantsearch-ui-components@0.33.1) (2026-07-07)

**Note:** Version bump only for package instantsearch-ui-components





# [0.33.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.31.0...instantsearch-ui-components@0.33.0) (2026-06-30)


### Bug Fixes

* **chat:** move clear-animation lifecycle to the view layer ([#7092](https://github.com/algolia/instantsearch/issues/7092)) ([bf5857e](https://github.com/algolia/instantsearch/commit/bf5857e28d19e084b6ef283d9dc7ddebd588ebf4))


### Features

* **autocomplete:** defer index registration until first user focus ([#7077](https://github.com/algolia/instantsearch/issues/7077)) ([6444d87](https://github.com/algolia/instantsearch/commit/6444d87a92441ebc3bea3e296313a4091a5c6642))





# [0.32.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.31.0...instantsearch-ui-components@0.32.0) (2026-06-25)


### Features

* **autocomplete:** defer index registration until first user focus ([#7077](https://github.com/algolia/instantsearch/issues/7077)) ([6444d87](https://github.com/algolia/instantsearch/commit/6444d87a92441ebc3bea3e296313a4091a5c6642))





# [0.31.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.30.1...instantsearch-ui-components@0.31.0) (2026-06-19)


### Bug Fixes

* **chat:** stop carousel remount, transcript re-render, and lost auto-scroll while streaming ([#7069](https://github.com/algolia/instantsearch/issues/7069)) ([bbba058](https://github.com/algolia/instantsearch/commit/bbba058991ae6ab518bc0de4b68c9059cb6abfe6))


### Features

* **chat:** add parseMarkdown opt-out to render message text as plain… ([#7073](https://github.com/algolia/instantsearch/issues/7073)) ([d9add3a](https://github.com/algolia/instantsearch/commit/d9add3a8000e3163f3206fce5e077766f378fcb3))





## [0.30.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.30.0...instantsearch-ui-components@0.30.1) (2026-06-09)


### Bug Fixes

* **chat:** hydrate full objects in display results tool ([#7064](https://github.com/algolia/instantsearch/issues/7064)) ([5362808](https://github.com/algolia/instantsearch/commit/536280866f3a5b6eaf398fb5b1b4db145f89d6f6))
* **chat:** update carousel view all button handler for mcp search tool ([#7068](https://github.com/algolia/instantsearch/issues/7068)) ([031afd0](https://github.com/algolia/instantsearch/commit/031afd0f0c72a628c5c01cdd8b13f3bab4626569))





# [0.30.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.29.0...instantsearch-ui-components@0.30.0) (2026-06-03)


### Features

* **chat:** generic error handling ([#6997](https://github.com/algolia/instantsearch/issues/6997)) ([c307370](https://github.com/algolia/instantsearch/commit/c307370479f5764430160e4d3d007463ecd5e361))





# [0.29.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.28.0...instantsearch-ui-components@0.29.0) (2026-06-02)


### Bug Fixes

* **chat:** show loader during gap in tool calls ([#7062](https://github.com/algolia/instantsearch/issues/7062)) ([dab5756](https://github.com/algolia/instantsearch/commit/dab57560188de233440ce8f653f21f746be0b927))


### Features

* **chat:** split chat trigger widget ([#6966](https://github.com/algolia/instantsearch/issues/6966)) ([379084c](https://github.com/algolia/instantsearch/commit/379084cd459a0d8b0f4f2a55b0dae336cf331008))





# [0.28.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.27.0...instantsearch-ui-components@0.28.0) (2026-05-26)


### Bug Fixes

* **deps:** remove unused zod dependency ([#6996](https://github.com/algolia/instantsearch/issues/6996)) ([6903aa5](https://github.com/algolia/instantsearch/commit/6903aa565befdbd451f551389382cfc8a99a04bf)), closes [#6880](https://github.com/algolia/instantsearch/issues/6880)


### Features

* **chat:** send hidden context via message metadata.turnContext ([#7042](https://github.com/algolia/instantsearch/issues/7042)) ([4b64e1f](https://github.com/algolia/instantsearch/commit/4b64e1f6ac69f690dc5cad997ce5319672f8aa3c))





# [0.27.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.26.1...instantsearch-ui-components@0.27.0) (2026-05-19)


### Features

* **chat:** centralize AI mode entry points behind openChat helper ([#7036](https://github.com/algolia/instantsearch/issues/7036)) ([fcb40dd](https://github.com/algolia/instantsearch/commit/fcb40dd1f7ee2e12abe99bb590a64bdcfdd29157))





# [0.26.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.25.0...instantsearch-ui-components@0.26.0) (2026-05-05)


### Features

* **autocomplete:** add missing `classNames`/`cssClasses` support ([#7015](https://github.com/algolia/instantsearch/issues/7015)) ([c5a8fbe](https://github.com/algolia/instantsearch/commit/c5a8fbe6bcecf3a0a50d88f7fa5aa2feb1d98631))
* **chat:** add search display tool to chat ([#6987](https://github.com/algolia/instantsearch/issues/6987)) ([b8655df](https://github.com/algolia/instantsearch/commit/b8655dfa98baade5ce0177849bac44e7a36d9ab3))





# [0.25.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.24.0...instantsearch-ui-components@0.25.0) (2026-04-28)


### Features

* **autocomplete:** default insights events ([#6976](https://github.com/algolia/instantsearch/issues/6976)) ([aac9b5d](https://github.com/algolia/instantsearch/commit/aac9b5d9ac48f864c3411946409f23988561181c))
* **autocomplete:** replace "cancel" with a back button in detached mode ([#6942](https://github.com/algolia/instantsearch/issues/6942)) ([14f1ba7](https://github.com/algolia/instantsearch/commit/14f1ba7689194a133b4b3aa64f2b559736188d6d))
* **chat:** add tool input streaming support and chat loader component ([#6947](https://github.com/algolia/instantsearch/issues/6947)) ([6795d5f](https://github.com/algolia/instantsearch/commit/6795d5fd14999792ec14d7c0283bcbac9bdfc58c))





# [0.24.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.23.0...instantsearch-ui-components@0.24.0) (2026-04-21)


### Features

* **chat:** add greeting screen component ([#6965](https://github.com/algolia/instantsearch/issues/6965)) ([8797bad](https://github.com/algolia/instantsearch/commit/8797bad681f1cddb1f8e36cfbf0b78412957e7db))
* **chat:** add hidden context support for completions ([#6973](https://github.com/algolia/instantsearch/issues/6973)) ([6f8b05b](https://github.com/algolia/instantsearch/commit/6f8b05b5996b16cbb48dbdf060414b51ca74f589))
* **chat:** add sidepanel layout to chat widgets ([#6923](https://github.com/algolia/instantsearch/issues/6923)) ([c127355](https://github.com/algolia/instantsearch/commit/c1273551ae4c6cb1714d95273d80cb1b83b5e6a3))
* **chat:** send events from hits in chat ([#6943](https://github.com/algolia/instantsearch/issues/6943)) ([7c9a6dd](https://github.com/algolia/instantsearch/commit/7c9a6dd20a14547ffdc805058378716ff99ab37a))
* **recommend:** add Trending Facets widget ([#6957](https://github.com/algolia/instantsearch/issues/6957)) ([7a4b137](https://github.com/algolia/instantsearch/commit/7a4b137264b5814bc21d9011bab877e9661729c9))
* **searchbox:** introduce AI Mode ([#6944](https://github.com/algolia/instantsearch/issues/6944)) ([e64c784](https://github.com/algolia/instantsearch/commit/e64c784b118d10f2606886a52f1b8dd9d6912d94))





# [0.23.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.22.1...instantsearch-ui-components@0.23.0) (2026-03-31)


### Bug Fixes

* **ui-components:** hide submit button during stalled search and optimize loading SVG ([#6941](https://github.com/algolia/instantsearch/issues/6941)) ([17b24bc](https://github.com/algolia/instantsearch/commit/17b24bc58bf2d36fed311deab2c17929d0271440))


### Features

* **chat:** add inline layout to chat widgets ([#6920](https://github.com/algolia/instantsearch/issues/6920)) ([147e2af](https://github.com/algolia/instantsearch/commit/147e2af66c92f2f33a2d9fc9fd83ccee60640eb7))
* **chat:** add support for feedback ([#6945](https://github.com/algolia/instantsearch/issues/6945)) ([0034a40](https://github.com/algolia/instantsearch/commit/0034a4042cc8b4e65a1554a030be1f85b790805e))





## [0.22.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.22.0...instantsearch-ui-components@0.22.1) (2026-03-24)

**Note:** Version bump only for package instantsearch-ui-components





# [0.22.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.21.0...instantsearch-ui-components@0.22.0) (2026-03-16)


### Bug Fixes

* **autocomplete:** forward the root ref ([#6922](https://github.com/algolia/instantsearch/issues/6922)) ([a7f62d8](https://github.com/algolia/instantsearch/commit/a7f62d81a7d68dc2b8bd5645425df0f9ec3dab8c))


### Features

* **autocomplete:** `noResults` template ([#6917](https://github.com/algolia/instantsearch/issues/6917)) ([a59db2f](https://github.com/algolia/instantsearch/commit/a59db2f45a430b0ca5324e6cf4bb1809cc5a4598))
* **autocomplete:** support autofocus ([#6921](https://github.com/algolia/instantsearch/issues/6921)) ([1d2156a](https://github.com/algolia/instantsearch/commit/1d2156aac5f5d236dabdbfa11821d0fee7a5f41d))





# [0.21.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.20.0...instantsearch-ui-components@0.21.0) (2026-03-10)


### Bug Fixes

* **build:** correct cjs interop ([#6915](https://github.com/algolia/instantsearch/issues/6915)) ([366e8a7](https://github.com/algolia/instantsearch/commit/366e8a7f586e470c8485c1b86b722ff73a92dc43)), closes [#6914](https://github.com/algolia/instantsearch/issues/6914) [#8668](https://github.com/algolia/instantsearch/issues/8668)
* **chat:** show loader when agent is still processing on the backend ([#6912](https://github.com/algolia/instantsearch/issues/6912)) ([6d180e6](https://github.com/algolia/instantsearch/commit/6d180e69893e2bbe73131746ee52c774893c1fb7))


### Features

* **autocomplete:** add prompt suggestions ([#6900](https://github.com/algolia/instantsearch/issues/6900)) ([02c3cfe](https://github.com/algolia/instantsearch/commit/02c3cfe6e30b3577066250c2dcac69a695b9c7ad))





# [0.20.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.19.0...instantsearch-ui-components@0.20.0) (2026-02-25)


### Features

* **build:** unify build system across monorepo ([#6886](https://github.com/algolia/instantsearch/issues/6886)) ([e8b2ef7](https://github.com/algolia/instantsearch/commit/e8b2ef7dc1b7d98f1ee5518fad7607b5f31bbd96))





# [0.19.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.18.0...instantsearch-ui-components@0.19.0) (2026-02-24)


### Bug Fixes

* **autocomplete:** left and right arrow keys do not navigate items ([#6907](https://github.com/algolia/instantsearch/issues/6907)) ([d47dc84](https://github.com/algolia/instantsearch/commit/d47dc8497cbd3043d7bf7a6178d3c0133d1ae559))


### Features

* **chat:** add compatibility with algolia mcp search tool [DASH-2294] ([#6904](https://github.com/algolia/instantsearch/issues/6904)) ([adf1037](https://github.com/algolia/instantsearch/commit/adf1037eb4f7088e2972212917ed2ac32b23072a))





# [0.18.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.17.1...instantsearch-ui-components@0.18.0) (2026-02-17)


### Features

* **autocomplete:** add responsive detached mode ([#6898](https://github.com/algolia/instantsearch/issues/6898)) ([ac15ace](https://github.com/algolia/instantsearch/commit/ac15acebec121c547b3517e7ac9ad81cea6ae264))
* **chat:** handle setting refinements from the search index tool 'view all' button ([#6866](https://github.com/algolia/instantsearch/issues/6866)) ([e68506f](https://github.com/algolia/instantsearch/commit/e68506f45b0123cc2dac5dd0ed2b1ee336b8c646))





## [0.17.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.17.0...instantsearch-ui-components@0.17.1) (2026-02-03)


### Bug Fixes

* **autocomplete:** hide header when there are no items to display ([#6883](https://github.com/algolia/instantsearch/issues/6883)) ([81e677a](https://github.com/algolia/instantsearch/commit/81e677ac9e891d685005b0c0f4752b9b05737c9e))
* **ui-components:** export `ChatPromptSuggestions` component from index ([#6885](https://github.com/algolia/instantsearch/issues/6885)) ([0b75380](https://github.com/algolia/instantsearch/commit/0b7538069e9207c0f4629ffd78236e7dca79dd24))





# [0.17.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.16.0...instantsearch-ui-components@0.17.0) (2026-01-27)


### Bug Fixes

* **autocomplete:** item ids are shifted when there are deduped items ([#6862](https://github.com/algolia/instantsearch/issues/6862)) ([2b24d3b](https://github.com/algolia/instantsearch/commit/2b24d3b864549fca2a9d75f704e33095846ccbaa))


### Features

* add `FilterSuggestions` widget ([#6861](https://github.com/algolia/instantsearch/issues/6861)) ([3ff224f](https://github.com/algolia/instantsearch/commit/3ff224f0c0823c47ace52306ad810a98231a8f83))
* **autocomplete:** add `transformItems` prop ([#6853](https://github.com/algolia/instantsearch/issues/6853)) ([664892a](https://github.com/algolia/instantsearch/commit/664892a51c290433530ccf6314305b3e9228e8c3))
* **chat:** support prompt suggestions ([#6831](https://github.com/algolia/instantsearch/issues/6831)) ([aca8934](https://github.com/algolia/instantsearch/commit/aca8934163c047ca56db0dad679737f331efac29))





# [0.16.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.15.2...instantsearch-ui-components@0.16.0) (2025-12-30)


### Features

* **autocomplete:** implement apply suggestion button ([#6844](https://github.com/algolia/instantsearch/issues/6844)) ([730e6f0](https://github.com/algolia/instantsearch/commit/730e6f0dd2271d8e044c5b65d891243c21d0af27))





## [0.15.2](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.15.1...instantsearch-ui-components@0.15.2) (2025-12-09)


### Bug Fixes

* **ui-components:** portable types ([#6829](https://github.com/algolia/instantsearch/issues/6829)) ([4f54f16](https://github.com/algolia/instantsearch/commit/4f54f1683077f0b0b81e46818f76b84658a0bf88))





## [0.15.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.15.0...instantsearch-ui-components@0.15.1) (2025-12-02)


### Bug Fixes

* **autocomplete:** add `placeholder` input prop ([#6817](https://github.com/algolia/instantsearch/issues/6817)) ([9ed31df](https://github.com/algolia/instantsearch/commit/9ed31dffd1b931bf69cf6cba3e98d3aa820ad55c))
* **autocomplete:** keep input focused when clicking inside panel + more specific React keys ([#6820](https://github.com/algolia/instantsearch/issues/6820)) ([85d0bfb](https://github.com/algolia/instantsearch/commit/85d0bfb57089463cbbe11977f4907b8880eade66))





# [0.15.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.14.0...instantsearch-ui-components@0.15.0) (2025-11-18)


### Bug Fixes

* **autocomplete:** enhance focus and keyboard behavior ([#6805](https://github.com/algolia/instantsearch/issues/6805)) ([75f41c2](https://github.com/algolia/instantsearch/commit/75f41c269eead4964660bd8bfd904f72fc81e24c))


### Features

* **autocomplete:** implement reverse highlighting ([#6806](https://github.com/algolia/instantsearch/issues/6806)) ([05fdd2c](https://github.com/algolia/instantsearch/commit/05fdd2c5214d4809a71b069839caf12b3d5fb341))





# [0.14.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.13.0...instantsearch-ui-components@0.14.0) (2025-11-10)


### Features

* **autocomplete:** implement recent searches ([#6747](https://github.com/algolia/instantsearch/issues/6747)) ([630a9e6](https://github.com/algolia/instantsearch/commit/630a9e6ad407941a7bdad64448f2cced52ec0ef8))
* **chat:** add assistant and user message components/templates in widget ([#6797](https://github.com/algolia/instantsearch/issues/6797)) ([a86b6f3](https://github.com/algolia/instantsearch/commit/a86b6f3c0e43a3ed1ae99e5c21259d890e005025))





# [0.13.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.12.0...instantsearch-ui-components@0.13.0) (2025-11-06)


### Bug Fixes

* **autocomplete:** scroll active item into view ([#6790](https://github.com/algolia/instantsearch/issues/6790)) ([510c2bb](https://github.com/algolia/instantsearch/commit/510c2bbc51a451046eecd8410a7519e75c8afe01))


### Features

* **autocomplete:** implement styling ([#6776](https://github.com/algolia/instantsearch/issues/6776)) ([46aa79a](https://github.com/algolia/instantsearch/commit/46aa79aa20700d9c52754f09f9d45e9250237117))
* **autocomplete:** support global onSelect and redirect to search page ([#6777](https://github.com/algolia/instantsearch/issues/6777)) ([44ffb9a](https://github.com/algolia/instantsearch/commit/44ffb9a43d75f7f3bdd83383d0ad500cb0924024))
* **autocomplete:** support header template for autocomplete index ([#6782](https://github.com/algolia/instantsearch/issues/6782)) ([a27123f](https://github.com/algolia/instantsearch/commit/a27123f46de052620989af72a182e48dd94c4b3e))
* **instantsearch.js:** introduce autocomplete widget ([#6759](https://github.com/algolia/instantsearch/issues/6759)) ([59f8fbf](https://github.com/algolia/instantsearch/commit/59f8fbf1a70262ab0927f5fdcde5c3ecbd10e3ba))





# [0.12.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.11.2...instantsearch-ui-components@0.12.0) (2025-10-23)


### Bug Fixes

* **chat:** fix `stickToBottom` auto scroll behavior ([#6754](https://github.com/algolia/instantsearch/issues/6754)) ([21bf41d](https://github.com/algolia/instantsearch/commit/21bf41d9a118aa14e2c3d5ab1960eef554dcfb93))
* **chat:** move stick-to-bottom logic to widget-level hooks ([#6762](https://github.com/algolia/instantsearch/issues/6762)) ([676e2d8](https://github.com/algolia/instantsearch/commit/676e2d8d57cc35a87aaa1ac648eb1a4406187749))
* **chat:** update tools api in chat widgets ([#6728](https://github.com/algolia/instantsearch/issues/6728)) ([8c9f388](https://github.com/algolia/instantsearch/commit/8c9f3883207e5f55efff095dc1f2da4a30a6c568))
* **deps:** latest markdown-to-jsx ([#6736](https://github.com/algolia/instantsearch/issues/6736)) ([2ac5110](https://github.com/algolia/instantsearch/commit/2ac5110e6bb836ce74d37bf8abead3cb6e45234e))
* **deps:** resolve ai dependencies on all levels ([#6731](https://github.com/algolia/instantsearch/issues/6731)) ([5cec774](https://github.com/algolia/instantsearch/commit/5cec774ae11293b91e6d2e4bae51eca81e3bc2c3))
* **instantsearch-ui-components:** fix auto focus on open ([#6725](https://github.com/algolia/instantsearch/issues/6725)) ([2daeede](https://github.com/algolia/instantsearch/commit/2daeedeef2eac49061c927b45b84171e3736e8c6))
* **instantsearch-ui-components:** separate own props from component props in chat ([#6741](https://github.com/algolia/instantsearch/issues/6741)) ([9813b16](https://github.com/algolia/instantsearch/commit/9813b162e1d5b8e95569de2959ae3586baa3666a))


### Features

* **autocomplete:** generate component props for keyboard navigation and accessibility ([#6749](https://github.com/algolia/instantsearch/issues/6749)) ([14d7a4e](https://github.com/algolia/instantsearch/commit/14d7a4e1e3f5e0a90026158cf0b8d718436d656e))
* **autocomplete:** implement basic shared DOM ([#6709](https://github.com/algolia/instantsearch/issues/6709)) ([47e95af](https://github.com/algolia/instantsearch/commit/47e95af233650197d7f5303f794a1dc04b1e7caa))
* **autocomplete:** implement suggestions for React ([#6735](https://github.com/algolia/instantsearch/issues/6735)) ([df2a0f6](https://github.com/algolia/instantsearch/commit/df2a0f670ef6d1bf592b7896fec366b388a33bfd))
* **chat:** add custom toggle button support ([#6740](https://github.com/algolia/instantsearch/issues/6740)) ([ee9c31b](https://github.com/algolia/instantsearch/commit/ee9c31ba1fff7401cdc4f450cc42d070589c93fc))
* **chat:** add fallbacks for unhandled tools ([#6757](https://github.com/algolia/instantsearch/issues/6757)) ([4210d55](https://github.com/algolia/instantsearch/commit/4210d55bcb1e73dc49affcd0df1c5fd2d2163221))
* **chat:** add recommend tool ([#6746](https://github.com/algolia/instantsearch/issues/6746)) ([4108174](https://github.com/algolia/instantsearch/commit/4108174047e9a5ff81156751e2fe7b4719fa4213))
* **chat:** add support for client side tools ([#6708](https://github.com/algolia/instantsearch/issues/6708)) ([268f1f8](https://github.com/algolia/instantsearch/commit/268f1f8ec8ad87d34b104884242a7378fa07a4c1))
* **chat:** add top level components and templates ([#6730](https://github.com/algolia/instantsearch/issues/6730)) ([703471b](https://github.com/algolia/instantsearch/commit/703471b06cef4abd2f3b7edcb5b2c2eae2a1c0a3))
* **chat:** add top level translations and classnames ([#6729](https://github.com/algolia/instantsearch/issues/6729)) ([cc586f5](https://github.com/algolia/instantsearch/commit/cc586f55f30c7c238f445887a41644fac08b9d36))
* **chat:** move stickToBottom lib to ui components ([#6724](https://github.com/algolia/instantsearch/issues/6724)) ([e1b654f](https://github.com/algolia/instantsearch/commit/e1b654f5d2e274c059980fc6c9e37d6777ad7e4a))
* **instantsearch-ui-components:** add `Button` component and refactor chat components ([#6734](https://github.com/algolia/instantsearch/issues/6734)) ([3b65ede](https://github.com/algolia/instantsearch/commit/3b65ede9c706b674e01bdd066e99761ae538d9b8))
* **instantsearch-ui-components:** implement chat carousel design ([#6719](https://github.com/algolia/instantsearch/issues/6719)) ([e29f0d5](https://github.com/algolia/instantsearch/commit/e29f0d56a63bee5db596e6b9918ccafa4a8112b8))
* **instantsearch.js:** introduce chat widget ([#6705](https://github.com/algolia/instantsearch/issues/6705)) ([d7b360b](https://github.com/algolia/instantsearch/commit/d7b360b0a2d18e3eae42bf89ffae87f10142d0c1))
* **react-instantsearch-ui:** implement chat components design ([#6704](https://github.com/algolia/instantsearch/issues/6704)) ([dbea460](https://github.com/algolia/instantsearch/commit/dbea4600184666c913f952fcdf7a4971e89ac266))
* **react-instantsearch:** introduce chat widget ([#6698](https://github.com/algolia/instantsearch/issues/6698)) ([9e79c1f](https://github.com/algolia/instantsearch/commit/9e79c1f2bca03e37de18c882a7f7dd929894bc06))
* **ui-components:** introduce chat components ([#6678](https://github.com/algolia/instantsearch/issues/6678)) ([4967237](https://github.com/algolia/instantsearch/commit/4967237ebcc73095dd02f686b1fbb161b48b6d3e))





## [0.11.2](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.11.1...instantsearch-ui-components@0.11.2) (2025-07-08)


### Bug Fixes

* **babel:** update babel/runtime ([#6666](https://github.com/algolia/instantsearch/issues/6666)) ([33807d7](https://github.com/algolia/instantsearch/commit/33807d728f949555a66d2a930a1b29701354264c)), closes [#6664](https://github.com/algolia/instantsearch/issues/6664) [#6665](https://github.com/algolia/instantsearch/issues/6665)





## [0.11.1](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.11.0...instantsearch-ui-components@0.11.1) (2025-01-21)


### Bug Fixes

* **recommend:** fix sendEvent function passing to Recommend components ([#6533](https://github.com/algolia/instantsearch/issues/6533)) ([38d9f95](https://github.com/algolia/instantsearch/commit/38d9f952861164eca01c7cba2403396d4f194bee))





# [0.11.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.10.0...instantsearch-ui-components@0.11.0) (2025-01-16)


### Features

* **recommend:** add support for event collection in recommend ([#6523](https://github.com/algolia/instantsearch/issues/6523)) ([2679a5e](https://github.com/algolia/instantsearch/commit/2679a5e6a5e5767fc3b1c1e074c53ab6a084e7f3))





# [0.10.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.9.0...instantsearch-ui-components@0.10.0) (2025-01-14)


### Features

* support for React 19 ([#6520](https://github.com/algolia/instantsearch/issues/6520)) ([3283795](https://github.com/algolia/instantsearch/commit/32837951f11e49fbe01a7b46f5ec9c3fe2a4ae0f))





# [0.9.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.8.0...instantsearch-ui-components@0.9.0) (2024-08-20)


### Bug Fixes

* **client:** support v5 fully ([#6270](https://github.com/algolia/instantsearch/issues/6270)) ([c3b5e80](https://github.com/algolia/instantsearch/commit/c3b5e80bbb449acb3b9719a7449c6c926d034e34)), closes [#6271](https://github.com/algolia/instantsearch/issues/6271) [#6286](https://github.com/algolia/instantsearch/issues/6286)


### Features

* **instantsearch.js:** introduce `carousel` template ([#6314](https://github.com/algolia/instantsearch/issues/6314)) ([b40f2a9](https://github.com/algolia/instantsearch/commit/b40f2a93dfba64e7963f2500ec45c703937bcaed))
* **react-instantsearch:** add `Carousel` layout component ([#6321](https://github.com/algolia/instantsearch/issues/6321)) ([41b0c96](https://github.com/algolia/instantsearch/commit/41b0c96f3d215d24eb1fb17109f911c11a71f434))





# [0.8.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.7.0...instantsearch-ui-components@0.8.0) (2024-07-30)


### Features

* **ui-components:** introduce `Carousel` ([#6289](https://github.com/algolia/instantsearch/issues/6289)) ([6085d11](https://github.com/algolia/instantsearch/commit/6085d110c90ebb3ce51e6afed0157f76da6996a7))





# [0.7.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.6.0...instantsearch-ui-components@0.7.0) (2024-06-18)


### Features

* **infinite-hits:** return banner info with connectInfiniteHits ([#6230](https://github.com/algolia/instantsearch/issues/6230)) ([0d50f0d](https://github.com/algolia/instantsearch/commit/0d50f0deaa20602d0fe51043f58ec2cf40d6c107))





# [0.6.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.5.0...instantsearch-ui-components@0.6.0) (2024-05-21)


### Features

* **recommend:** harmonize UI component for FBT and Related Products ([#6157](https://github.com/algolia/instantsearch/issues/6157)) ([82d3001](https://github.com/algolia/instantsearch/commit/82d30012c7051531ca7f906571c74663bdce2fcc))
* **recommend:** introduce `<RelatedProducts>` widget ([#6162](https://github.com/algolia/instantsearch/issues/6162)) ([313b0ea](https://github.com/algolia/instantsearch/commit/313b0eae9313925a305fbee17a9eac8c3b433938))
* **recommend:** introduce `FrequentlyBoughtTogether` UI component ([#6114](https://github.com/algolia/instantsearch/issues/6114)) ([7d78f63](https://github.com/algolia/instantsearch/commit/7d78f633628eb615cc8ef7377a3368f15e3adf98))
* **recommend:** introduce `frequentlyBoughtTogether` widget ([#6126](https://github.com/algolia/instantsearch/issues/6126)) ([984704e](https://github.com/algolia/instantsearch/commit/984704e6070f220a357791279f6864a4624073f2))
* **recommend:** introduce `LookingSimilar` UI component ([#6179](https://github.com/algolia/instantsearch/issues/6179)) ([07b0d9e](https://github.com/algolia/instantsearch/commit/07b0d9e82d5ec995464a13c6380dd335d83f351c))
* **recommend:** introduce `RelatedProducts` UI component ([#6129](https://github.com/algolia/instantsearch/issues/6129)) ([08e39e2](https://github.com/algolia/instantsearch/commit/08e39e20067a264eec386f54587f4c8a0d02c7b4))
* **recommend:** introduce `TrendingItems` UI component ([#6167](https://github.com/algolia/instantsearch/issues/6167)) ([a9f6535](https://github.com/algolia/instantsearch/commit/a9f65358ce585e01b282e381f4998ad32f942a41))





# [0.5.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.4.0...instantsearch-ui-components@0.5.0) (2024-04-30)


### Bug Fixes

* **templates:** text nodes with fragment as `rootTagName` ([fb16091](https://github.com/algolia/instantsearch/commit/fb16091859314ebbb2d600b1391e9fb0faebaeb0))


### Features

* **hits:** add banner to hits UI component ([1b8e1d9](https://github.com/algolia/instantsearch/commit/1b8e1d9680ca141861c715c030448b114b96f435))





# [0.4.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.3.0...instantsearch-ui-components@0.4.0) (2024-02-27)


### Bug Fixes

* require @babel/runtime dependency ([#6072](https://github.com/algolia/instantsearch/issues/6072)) ([7929f52](https://github.com/algolia/instantsearch/commit/7929f52784e7cd99d330b6e495fb097ecf77c1a8))


### Features

* **ui-components:** migrate `Hits` component ([#6042](https://github.com/algolia/instantsearch/issues/6042)) ([55d550e](https://github.com/algolia/instantsearch/commit/55d550eb1030a3b2091917b1a84d280a73a28a3a))





# [0.3.0](https://github.com/algolia/instantsearch/compare/instantsearch-ui-components@0.2.0...instantsearch-ui-components@0.3.0) (2024-02-13)


### Bug Fixes

* **packaging:** remove non-exposed "source" key ([#6044](https://github.com/algolia/instantsearch/issues/6044)) ([77f0c48](https://github.com/algolia/instantsearch/commit/77f0c48d6458aa2d2ab4af804fbaf45f0839d88b))


### Features

* **instantsearch-ui-components:** update build ([#6037](https://github.com/algolia/instantsearch/issues/6037)) ([b4ed187](https://github.com/algolia/instantsearch/commit/b4ed187d5ffab1067b68f553278e0d5feffd3527))
* **instantsearch.js:** replace `Highlight` and `cx` ([#6030](https://github.com/algolia/instantsearch/issues/6030)) ([ff8b345](https://github.com/algolia/instantsearch/commit/ff8b3458f147349f4c041ded7a1b426b45b28b5a))





# 0.2.0 (2024-02-06)


### Features

* **instantsearch-ui-components:** introduce `Highlight` component ([#6029](https://github.com/algolia/instantsearch/issues/6029)) ([06882b1](https://github.com/algolia/instantsearch/commit/06882b1f9bd2f1872599cdb350487cb5428a5914))
