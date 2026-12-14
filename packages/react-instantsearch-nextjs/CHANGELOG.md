# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [2.0.0-beta.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.5.0...react-instantsearch-nextjs@2.0.0-beta.2) (2026-12-14)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([53f37db](https://github.com/algolia/instantsearch/commit/53f37dba5965149f76ef24b1857760d6c1c41f12))


* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([8328ec9](https://github.com/algolia/instantsearch/commit/8328ec9884e56878e91475ca9769e33253b35966)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([1560e90](https://github.com/algolia/instantsearch/commit/1560e90a5595492a3d1047beee9ba19704694981))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([a616450](https://github.com/algolia/instantsearch/commit/a616450eccd621665b17c844c1972570e07e0d8d))


### BREAKING CHANGES

* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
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





# [2.0.0-beta.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.17...react-instantsearch-nextjs@2.0.0-beta.1) (2026-12-04)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([980ce16](https://github.com/algolia/instantsearch/commit/980ce1658e20a75e7755d122c30a926568cab38c))


* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([e71da78](https://github.com/algolia/instantsearch/commit/e71da78e341c3e65431e781969714773ae362f79)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([c491c05](https://github.com/algolia/instantsearch/commit/c491c0552511bbfd9d84abffef607a84272498b0))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([090d590](https://github.com/algolia/instantsearch/commit/090d5901f9773ab7f169377710185745071092a6))


### BREAKING CHANGES

* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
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





# [2.0.0-beta.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.17...react-instantsearch-nextjs@2.0.0-beta.0) (2026-11-19)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([22e480b](https://github.com/algolia/instantsearch/commit/22e480b441333d92c6c2091a42b51295c4db9e20))


* fix(instantsearch)!: make search.helper the helper that sends the requests [FX-4097] (#7392) ([dd48215](https://github.com/algolia/instantsearch/commit/dd4821516e48d1dac8de6c3bd19bbef406d55ef6)), closes [#7392](https://github.com/algolia/instantsearch/issues/7392) [#6516](https://github.com/algolia/instantsearch/issues/6516)
* fix(widgets)!: remove deprecated autocomplete aliases and chat shims ([e71bbc2](https://github.com/algolia/instantsearch/commit/e71bbc2efefb89fd515d47da5c822b497be47d08))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([eb9972a](https://github.com/algolia/instantsearch/commit/eb9972a3666103aa1f5797fa614618a306c1f2cf))


### BREAKING CHANGES

* `search.mainHelper` is removed, and `search.helper` is now the helper that sends the requests, which `search.mainHelper` was. Replace `search.mainHelper` with `search.helper`, and use `search.mainIndex.getHelper()` where you read the state or the results of the main index from `search.helper`.

FX-4097

Co-authored-by: Cursor <cursoragent@cursor.com>
* `EXPERIMENTAL_autocomplete` (instantsearch.js) and
`EXPERIMENTAL_Autocomplete` (React InstantSearch) are removed; use
`autocomplete` and `Autocomplete`. Chat tool and empty components now only
receive `context`; the deprecated root props (`status`, `tools`, `onClose`,
...), `ChatEmptyProps` and the `DisplayResultsToolType` export are removed.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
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





# [1.5.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.18...react-instantsearch-nextjs@1.5.0) (2026-12-14)


### Bug Fixes

* **recommend:** hydrate Recommend widgets with InstantSearchNext ([#7487](https://github.com/algolia/instantsearch/issues/7487)) ([6f55651](https://github.com/algolia/instantsearch/commit/6f55651faa60d707708cee489b6afa985972add2))


### Features

* **recommend:** add Recommended-For-You connector ([#7492](https://github.com/algolia/instantsearch/issues/7492)) ([781d33e](https://github.com/algolia/instantsearch/commit/781d33e4ff72c5f7c5c7252ba33530b72f04d36a))





## [1.4.18](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.17...react-instantsearch-nextjs@1.4.18) (2026-12-08)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.17](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.16...react-instantsearch-nextjs@1.4.17) (2026-11-17)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.16](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.15...react-instantsearch-nextjs@1.4.16) (2026-11-10)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.15](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.14...react-instantsearch-nextjs@1.4.15) (2026-11-03)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.14](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.13...react-instantsearch-nextjs@1.4.14) (2026-10-26)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.13](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.12...react-instantsearch-nextjs@1.4.13) (2026-10-12)


### Bug Fixes

* **react-instantsearch-nextjs:** do not apply a popstate URL a second time ([#7287](https://github.com/algolia/instantsearch/issues/7287)) ([042b8f6](https://github.com/algolia/instantsearch/commit/042b8f68d2ec315047ebb0ff6e8be782048f1446))
* **react-instantsearch-nextjs:** ignore the router's own URL writes in the routing effect ([#7286](https://github.com/algolia/instantsearch/issues/7286)) ([919943a](https://github.com/algolia/instantsearch/commit/919943a100037aee75c679d912a426bf3b28ea07))





## [1.4.12](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.11...react-instantsearch-nextjs@1.4.12) (2026-10-01)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.11](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.10...react-instantsearch-nextjs@1.4.11) (2026-09-29)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.10](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.9...react-instantsearch-nextjs@1.4.10) (2026-09-22)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.8...react-instantsearch-nextjs@1.4.9) (2026-09-15)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.7...react-instantsearch-nextjs@1.4.8) (2026-09-03)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.6...react-instantsearch-nextjs@1.4.7) (2026-09-01)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.5...react-instantsearch-nextjs@1.4.6) (2026-08-31)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.4...react-instantsearch-nextjs@1.4.5) (2026-08-24)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.3...react-instantsearch-nextjs@1.4.4) (2026-08-19)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.2...react-instantsearch-nextjs@1.4.3) (2026-08-13)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.1...react-instantsearch-nextjs@1.4.2) (2026-08-12)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.4.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.4.0...react-instantsearch-nextjs@1.4.1) (2026-08-10)

**Note:** Version bump only for package react-instantsearch-nextjs





# [1.4.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.3.1...react-instantsearch-nextjs@1.4.0) (2026-08-06)


### Features

* **examples:** modernize and expand the React Native example with Recommend, query suggestions, routing & insights adapters ([#7150](https://github.com/algolia/instantsearch/issues/7150)) ([2cdbd68](https://github.com/algolia/instantsearch/commit/2cdbd6829323459233bb277d05d9debab8df1717))





## [1.3.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.3.0...react-instantsearch-nextjs@1.3.1) (2026-07-23)

**Note:** Version bump only for package react-instantsearch-nextjs





# [1.3.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.13...react-instantsearch-nextjs@1.3.0) (2026-07-21)


### Features

* allow chat and autocomplete to opt out of main search ([#7111](https://github.com/algolia/instantsearch/issues/7111)) ([997a511](https://github.com/algolia/instantsearch/commit/997a511f7ca034c92fcc53bd707c6448cf1bfdcf))





## [1.2.13](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.12...react-instantsearch-nextjs@1.2.13) (2026-07-14)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.12](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.11...react-instantsearch-nextjs@1.2.12) (2026-07-07)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.11](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.9...react-instantsearch-nextjs@1.2.11) (2026-06-30)


### Bug Fixes

* **react-instantsearch-nextjs:** trigger client search on App Router SPA navigation ([#7019](https://github.com/algolia/instantsearch/issues/7019)) ([7dc4f73](https://github.com/algolia/instantsearch/commit/7dc4f73ec6f7b391a1f272db7c37bb7b080fa0cc))





## [1.2.10](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.9...react-instantsearch-nextjs@1.2.10) (2026-06-25)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.8...react-instantsearch-nextjs@1.2.9) (2026-06-19)


### Bug Fixes

* **react-instantsearch-nextjs:** refresh results on App Router client… ([#7072](https://github.com/algolia/instantsearch/issues/7072)) ([780176f](https://github.com/algolia/instantsearch/commit/780176ff26b19ea9e863f8f8d22bc74c999e157a))





## [1.2.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.7...react-instantsearch-nextjs@1.2.8) (2026-06-09)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.6...react-instantsearch-nextjs@1.2.7) (2026-06-03)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.5...react-instantsearch-nextjs@1.2.6) (2026-06-02)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.4...react-instantsearch-nextjs@1.2.5) (2026-05-26)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.3...react-instantsearch-nextjs@1.2.4) (2026-05-19)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.2...react-instantsearch-nextjs@1.2.3) (2026-05-12)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.2.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.2.0...react-instantsearch-nextjs@1.2.1) (2026-05-05)

**Note:** Version bump only for package react-instantsearch-nextjs





# [1.2.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.6...react-instantsearch-nextjs@1.2.0) (2026-05-05)


### Bug Fixes

* **react-instantsearch-nextjs:** preserve URL on mount with nested <Index> ([#6995](https://github.com/algolia/instantsearch/issues/6995)) ([986d9f4](https://github.com/algolia/instantsearch/commit/986d9f4169e85fb23e84e027e52540d55bcf1594))


### Features

* **composition:** add Feeds widget to support multifeed ([#7004](https://github.com/algolia/instantsearch/issues/7004)) ([ecc40d9](https://github.com/algolia/instantsearch/commit/ecc40d98dd19922b510dd3d769fc490519cede64)), closes [#6954](https://github.com/algolia/instantsearch/issues/6954)





## [1.1.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.5...react-instantsearch-nextjs@1.1.6) (2026-04-28)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.1.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.4...react-instantsearch-nextjs@1.1.5) (2026-04-21)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.1.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.3...react-instantsearch-nextjs@1.1.4) (2026-03-31)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.1.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.2...react-instantsearch-nextjs@1.1.3) (2026-03-24)


### Bug Fixes

* **next:** import headers statically ([#6936](https://github.com/algolia/instantsearch/issues/6936)) ([ee49f25](https://github.com/algolia/instantsearch/commit/ee49f25a4f307a2e50096fcbb74c70ac59f3b2e7)), closes [#6886](https://github.com/algolia/instantsearch/issues/6886) [#6934](https://github.com/algolia/instantsearch/issues/6934)





## [1.1.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.1...react-instantsearch-nextjs@1.1.2) (2026-03-16)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.1.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.1.0...react-instantsearch-nextjs@1.1.1) (2026-03-10)


### Bug Fixes

* **build:** correct cjs interop ([#6915](https://github.com/algolia/instantsearch/issues/6915)) ([366e8a7](https://github.com/algolia/instantsearch/commit/366e8a7f586e470c8485c1b86b722ff73a92dc43)), closes [#6914](https://github.com/algolia/instantsearch/issues/6914) [#8668](https://github.com/algolia/instantsearch/issues/8668)





# [1.1.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.16...react-instantsearch-nextjs@1.1.0) (2026-02-25)


### Features

* **build:** unify build system across monorepo ([#6886](https://github.com/algolia/instantsearch/issues/6886)) ([e8b2ef7](https://github.com/algolia/instantsearch/commit/e8b2ef7dc1b7d98f1ee5518fad7607b5f31bbd96))





## [1.0.16](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.15...react-instantsearch-nextjs@1.0.16) (2026-02-24)


### Bug Fixes

* **next:** remove experimental warning ([#6909](https://github.com/algolia/instantsearch/issues/6909)) ([d624f06](https://github.com/algolia/instantsearch/commit/d624f064259d892ca4902cb0cd44f7cd393ca1e6))





## [1.0.15](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.14...react-instantsearch-nextjs@1.0.15) (2026-02-17)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.14](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.13...react-instantsearch-nextjs@1.0.14) (2026-02-10)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.13](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.12...react-instantsearch-nextjs@1.0.13) (2026-02-03)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.12](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.11...react-instantsearch-nextjs@1.0.12) (2026-01-27)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.11](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.10...react-instantsearch-nextjs@1.0.11) (2025-12-31)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.10](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.9...react-instantsearch-nextjs@1.0.10) (2025-12-30)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.8...react-instantsearch-nextjs@1.0.9) (2025-12-10)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.7...react-instantsearch-nextjs@1.0.8) (2025-12-09)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.6...react-instantsearch-nextjs@1.0.7) (2025-12-02)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.5...react-instantsearch-nextjs@1.0.6) (2025-11-18)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.4...react-instantsearch-nextjs@1.0.5) (2025-11-10)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.3...react-instantsearch-nextjs@1.0.4) (2025-11-06)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.2...react-instantsearch-nextjs@1.0.3) (2025-10-23)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.1...react-instantsearch-nextjs@1.0.2) (2025-09-09)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@1.0.0...react-instantsearch-nextjs@1.0.1) (2025-07-22)

**Note:** Version bump only for package react-instantsearch-nextjs





## [1.0.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.5.0...react-instantsearch-nextjs@1.0.0) (2025-07-08)

### Features

* **next:** release stable version, with new `instance` option and ways to compose hooks ([#6647](https://github.com/algolia/instantsearch/issues/6647)) ([4769e20](https://github.com/algolia/instantsearch/commit/4769e20c1581ba7b4436b0da0dc9dd03cba3ef38))


# [0.5.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.9...react-instantsearch-nextjs@0.5.0) (2025-06-16)


### Features

* **server:** reset scheduleSearch only after all components mount ([#6650](https://github.com/algolia/instantsearch/issues/6650)) ([7aca759](https://github.com/algolia/instantsearch/commit/7aca7595d5a5bb026b0bd2e456f144c1eec61664))





## [0.4.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.8...react-instantsearch-nextjs@0.4.9) (2025-05-27)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.4.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.7...react-instantsearch-nextjs@0.4.8) (2025-05-06)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.4.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.6...react-instantsearch-nextjs@0.4.7) (2025-04-29)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.4.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.5...react-instantsearch-nextjs@0.4.6) (2025-03-18)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.4.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.4...react-instantsearch-nextjs@0.4.5) (2025-03-04)


### Bug Fixes

* **next:** insert empty initial results for page with no widgets ([#6595](https://github.com/algolia/instantsearch/issues/6595)) ([8e1012f](https://github.com/algolia/instantsearch/commit/8e1012f26562e656867d08f140adccf2fddff4b1))





## [0.4.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.3...react-instantsearch-nextjs@0.4.4) (2025-01-28)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.4.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.2...react-instantsearch-nextjs@0.4.3) (2025-01-28)


### Bug Fixes

* **next-app-router:** hydration error breaks routing ([#6542](https://github.com/algolia/instantsearch/issues/6542)) ([e598230](https://github.com/algolia/instantsearch/commit/e598230f2c73cc01cce091fb67b1435492900c9d))





## [0.4.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.1...react-instantsearch-nextjs@0.4.2) (2025-01-21)


### Bug Fixes

* **next-app-router:** do not use SSR context for CSR ([#6534](https://github.com/algolia/instantsearch/issues/6534)) ([81ccb99](https://github.com/algolia/instantsearch/commit/81ccb99a315d752daabaf3432d9a14f78ac82850))





## [0.4.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.4.0...react-instantsearch-nextjs@0.4.1) (2025-01-16)

**Note:** Version bump only for package react-instantsearch-nextjs





# [0.4.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.21...react-instantsearch-nextjs@0.4.0) (2025-01-14)


### Features

* composition ([#6437](https://github.com/algolia/instantsearch/issues/6437)) ([cee83ab](https://github.com/algolia/instantsearch/commit/cee83ab4473dc738dda7c6d928ebed88e3ec4c8d))
* support for Next.js 15 ([#6524](https://github.com/algolia/instantsearch/issues/6524)) ([cdd35df](https://github.com/algolia/instantsearch/commit/cdd35df3802cb9f20e51c16ffea98574f64bb47a))
* support for React 19 ([#6520](https://github.com/algolia/instantsearch/issues/6520)) ([3283795](https://github.com/algolia/instantsearch/commit/32837951f11e49fbe01a7b46f5ec9c3fe2a4ae0f))





## [0.3.21](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.20...react-instantsearch-nextjs@0.3.21) (2025-01-07)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.20](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.19...react-instantsearch-nextjs@0.3.20) (2024-12-10)


### Bug Fixes

* **next-app-router:** better detection of route change ([#6467](https://github.com/algolia/instantsearch/issues/6467)) ([8da8096](https://github.com/algolia/instantsearch/commit/8da8096e9bb135d35e0aaa6a9bda5ce3a3704b6a))





## [0.3.19](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.18...react-instantsearch-nextjs@0.3.19) (2024-12-09)


### Bug Fixes

* **next-app-router:** prevent client-side search when rerendering ([#6452](https://github.com/algolia/instantsearch/issues/6452)) ([00aff64](https://github.com/algolia/instantsearch/commit/00aff64a1d69e4b3868d05fab75f9a6bbcbd4c5f))





## [0.3.18](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.17...react-instantsearch-nextjs@0.3.18) (2024-11-14)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.17](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.16...react-instantsearch-nextjs@0.3.17) (2024-11-05)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.16](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.15...react-instantsearch-nextjs@0.3.16) (2024-10-24)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.15](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.14...react-instantsearch-nextjs@0.3.15) (2024-10-22)


### Bug Fixes

* **dependencies:** strict semver for peerDependencies ([#6395](https://github.com/algolia/instantsearch/issues/6395)) ([1a9f6d6](https://github.com/algolia/instantsearch/commit/1a9f6d6b334315a6cb3053f3d89523a497e07194))
* **next-app-router:** remove search.dispose ([#6406](https://github.com/algolia/instantsearch/issues/6406)) ([51f94c2](https://github.com/algolia/instantsearch/commit/51f94c268725754b1ab0177aad5b4fdf2cc1ba0e))





## [0.3.14](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.13...react-instantsearch-nextjs@0.3.14) (2024-10-15)


### Bug Fixes

* **routing:** manually push changed path ([#6385](https://github.com/algolia/instantsearch/issues/6385)) ([e5f0bdd](https://github.com/algolia/instantsearch/commit/e5f0bdd9cebcae9d7f6b854515fa79951d8ac5c4))





## [0.3.13](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.12...react-instantsearch-nextjs@0.3.13) (2024-10-08)


### Bug Fixes

* **next-app-router:** mitigate memory leak ([#6372](https://github.com/algolia/instantsearch/issues/6372)) ([b24c858](https://github.com/algolia/instantsearch/commit/b24c858b66de50d8dde6c85ce7ffc90ab0f712e8))





## [0.3.12](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.11...react-instantsearch-nextjs@0.3.12) (2024-09-24)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.11](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.10...react-instantsearch-nextjs@0.3.11) (2024-09-10)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.10](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.9...react-instantsearch-nextjs@0.3.10) (2024-08-20)


### Bug Fixes

* **client:** support v5 fully ([#6270](https://github.com/algolia/instantsearch/issues/6270)) ([c3b5e80](https://github.com/algolia/instantsearch/commit/c3b5e80bbb449acb3b9719a7449c6c926d034e34)), closes [#6271](https://github.com/algolia/instantsearch/issues/6271) [#6286](https://github.com/algolia/instantsearch/issues/6286)





## [0.3.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.8...react-instantsearch-nextjs@0.3.9) (2024-08-06)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.7...react-instantsearch-nextjs@0.3.8) (2024-07-30)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.6...react-instantsearch-nextjs@0.3.7) (2024-07-16)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.5...react-instantsearch-nextjs@0.3.6) (2024-07-09)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.4...react-instantsearch-nextjs@0.3.5) (2024-07-02)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.3...react-instantsearch-nextjs@0.3.4) (2024-06-20)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.2...react-instantsearch-nextjs@0.3.3) (2024-06-18)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.3.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.1...react-instantsearch-nextjs@0.3.2) (2024-06-05)


### Bug Fixes

* **next-app-router:** do not retrieve headers in csr ([#6228](https://github.com/algolia/instantsearch/issues/6228)) ([4fca256](https://github.com/algolia/instantsearch/commit/4fca256a117b0cd04686873230a30e6999b608de))





## [0.3.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.3.0...react-instantsearch-nextjs@0.3.1) (2024-06-04)


### Bug Fixes

* **next-app-router:** set nonce in injected script when provided ([#6223](https://github.com/algolia/instantsearch/issues/6223)) ([7cd2be9](https://github.com/algolia/instantsearch/commit/7cd2be91e29f0b93c187c4e813ee24d6b1d16c9b))





# [0.3.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.2.5...react-instantsearch-nextjs@0.3.0) (2024-05-28)


### Features

* **recommend:** enable server-side rendering ([#6215](https://github.com/algolia/instantsearch/issues/6215)) ([21404fc](https://github.com/algolia/instantsearch/commit/21404fc530a9aad640a88fac1a48244f4e665828))





## [0.2.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.2.4...react-instantsearch-nextjs@0.2.5) (2024-05-21)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.2.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.2.3...react-instantsearch-nextjs@0.2.4) (2024-05-14)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.2.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.2.2...react-instantsearch-nextjs@0.2.3) (2024-05-07)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.2.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.2.1...react-instantsearch-nextjs@0.2.2) (2024-04-30)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.2.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.2.0...react-instantsearch-nextjs@0.2.1) (2024-04-18)


### Bug Fixes

* **next-app-router:** escape injected results for hydration ([#6141](https://github.com/algolia/instantsearch/issues/6141)) ([2e6f0de](https://github.com/algolia/instantsearch/commit/2e6f0de329ca9e951eb962767ee836c8f7c6ede9))





# [0.2.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.14...react-instantsearch-nextjs@0.2.0) (2024-04-02)


### Bug Fixes

* **next-app-router:** using wrong initial results when mounting on client ([#6099](https://github.com/algolia/instantsearch/issues/6099)) ([8328b13](https://github.com/algolia/instantsearch/commit/8328b13e6c71f2c8a426f3d5b332dda5325ddc24))


### Features

* **next-app-router:** listen to external URL changes ([#6107](https://github.com/algolia/instantsearch/issues/6107)) ([6f1f40b](https://github.com/algolia/instantsearch/commit/6f1f40b092bc6bbeb7814418d0dfc2619d2beea6))





## [0.1.14](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.13...react-instantsearch-nextjs@0.1.14) (2024-02-27)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.13](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.12...react-instantsearch-nextjs@0.1.13) (2024-02-13)


### Bug Fixes

* **packaging:** remove non-exposed "source" key ([#6044](https://github.com/algolia/instantsearch/issues/6044)) ([77f0c48](https://github.com/algolia/instantsearch/commit/77f0c48d6458aa2d2ab4af804fbaf45f0839d88b))





## [0.1.12](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.11...react-instantsearch-nextjs@0.1.12) (2024-02-06)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.11](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.10...react-instantsearch-nextjs@0.1.11) (2024-01-30)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.10](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.9...react-instantsearch-nextjs@0.1.10) (2024-01-23)


### Bug Fixes

* **hydration:** generate cache with search parameters from server-side request ([#5991](https://github.com/algolia/instantsearch/issues/5991)) ([968cf43](https://github.com/algolia/instantsearch/commit/968cf433511eb172acee8eaf6a7c90740f7ee0a6))





## [0.1.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.8...react-instantsearch-nextjs@0.1.9) (2024-01-16)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.7...react-instantsearch-nextjs@0.1.8) (2024-01-16)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.6...react-instantsearch-nextjs@0.1.7) (2023-12-19)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.5...react-instantsearch-nextjs@0.1.6) (2023-12-07)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.4...react-instantsearch-nextjs@0.1.5) (2023-11-28)


### Bug Fixes

* **next:** mark compatibility with next 14 ([#5934](https://github.com/algolia/instantsearch/issues/5934)) ([a894389](https://github.com/algolia/instantsearch/commit/a8943896a19c57fabf54d4b8fea495c57fe6846e))





## [0.1.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.3...react-instantsearch-nextjs@0.1.4) (2023-10-31)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.2...react-instantsearch-nextjs@0.1.3) (2023-10-24)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.1...react-instantsearch-nextjs@0.1.2) (2023-10-10)

**Note:** Version bump only for package react-instantsearch-nextjs





## [0.1.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-nextjs@0.1.0...react-instantsearch-nextjs@0.1.1) (2023-09-25)


### Bug Fixes

* **InstantSearchNext:** do not scroll on push ([#5861](https://github.com/algolia/instantsearch/issues/5861)) ([771deea](https://github.com/algolia/instantsearch/commit/771deea2efa89012d47405d871b794e7889f5dff))





# 0.1.0 (2023-09-19)


### Features

* **server:** add experimental support for React Server Components and Next.js app directory ([#5827](https://github.com/algolia/instantsearch/issues/5827)) ([44de9ec](https://github.com/algolia/instantsearch/commit/44de9ecbb2bf2e10085b884ab4089b6a5d968da6)), closes [#5830](https://github.com/algolia/instantsearch/issues/5830)
