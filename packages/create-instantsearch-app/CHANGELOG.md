# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [8.0.0-beta.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.7.2...create-instantsearch-app@8.0.0-beta.2) (2026-12-14)


### Bug Fixes

* **create-instantsearch-app:** algoliasearch v5 ([#7481](https://github.com/algolia/instantsearch/issues/7481)) ([e83940b](https://github.com/algolia/instantsearch/commit/e83940b95073053c50cc0276b11450ed9289c1c4))
* **create-instantsearch-app:** support the v5 packages in template version ranges ([#7476](https://github.com/algolia/instantsearch/issues/7476)) ([6b287fb](https://github.com/algolia/instantsearch/commit/6b287fbdf419692d181522449530a3a12ba90488))
* **create-instantsearch-app:** use algoliasearch-helper 4 in the widget template ([#7477](https://github.com/algolia/instantsearch/issues/7477)) ([1f92ff9](https://github.com/algolia/instantsearch/commit/1f92ff92462ef433119f8e68b58830d312098c60))


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([53f37db](https://github.com/algolia/instantsearch/commit/53f37dba5965149f76ef24b1857760d6c1c41f12))


* feat!: drop support for algoliasearch v3 (#7407) ([2492b8b](https://github.com/algolia/instantsearch/commit/2492b8b1240c25f2e6fa57370549fce6dee809c6)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406)
* fix(instantsearch)!: remove future.preserveSharedStateOnUnmount ([054faa0](https://github.com/algolia/instantsearch/commit/054faa03fbeeeaecd40a64eda15903aca0dcd239)), closes [#6488](https://github.com/algolia/instantsearch/issues/6488)


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([a616450](https://github.com/algolia/instantsearch/commit/a616450eccd621665b17c844c1972570e07e0d8d))


### BREAKING CHANGES

* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
* `future.preserveSharedStateOnUnmount` is removed and InstantSearch behaves as if it were `true`: removing a widget keeps the state that remaining widgets with the same attribute use. Remove the option from `instantsearch()`, `<InstantSearch>` and `<ais-instant-search>`.

FX-4094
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





# [8.0.0-beta.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.7.0...create-instantsearch-app@8.0.0-beta.1) (2026-12-04)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([980ce16](https://github.com/algolia/instantsearch/commit/980ce1658e20a75e7755d122c30a926568cab38c))


* feat!: drop support for algoliasearch v3 (#7407) ([e62fb2b](https://github.com/algolia/instantsearch/commit/e62fb2bad6f3b38d291c552060827e6b5b3f733c)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406) [#7385](https://github.com/algolia/instantsearch/issues/7385)
* fix(instantsearch)!: remove future.preserveSharedStateOnUnmount ([98ae0ef](https://github.com/algolia/instantsearch/commit/98ae0efebecdbb277a6ddc67ff608ca08fa646ac)), closes [#6488](https://github.com/algolia/instantsearch/issues/6488)


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([090d590](https://github.com/algolia/instantsearch/commit/090d5901f9773ab7f169377710185745071092a6))


### BREAKING CHANGES

* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
* `future.preserveSharedStateOnUnmount` is removed and InstantSearch behaves as if it were `true`: removing a widget keeps the state that remaining widgets with the same attribute use. Remove the option from `instantsearch()`, `<InstantSearch>` and `<ais-instant-search>`.

FX-4094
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





# [8.0.0-beta.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.7.0...create-instantsearch-app@8.0.0-beta.0) (2026-11-19)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([22e480b](https://github.com/algolia/instantsearch/commit/22e480b441333d92c6c2091a42b51295c4db9e20))


* feat!: drop support for algoliasearch v3 (#7407) ([37bfc77](https://github.com/algolia/instantsearch/commit/37bfc779b761b73fe41e90c09720d4eb26930638)), closes [#7407](https://github.com/algolia/instantsearch/issues/7407) [#7406](https://github.com/algolia/instantsearch/issues/7406) [#7385](https://github.com/algolia/instantsearch/issues/7385)
* fix(instantsearch)!: remove future.preserveSharedStateOnUnmount ([a0dfce7](https://github.com/algolia/instantsearch/commit/a0dfce708661c0d60ae56ff0f1ddedf2a08c5375)), closes [#6488](https://github.com/algolia/instantsearch/issues/6488)


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([eb9972a](https://github.com/algolia/instantsearch/commit/eb9972a3666103aa1f5797fa614618a306c1f2cf))


### BREAKING CHANGES

* algoliasearch v3 is no longer supported: use algoliasearch v4 or v5. The `algoliasearch` peer dependency range of algoliasearch-helper, instantsearch.js, react-instantsearch-core, react-instantsearch and vue-instantsearch is now `>= 4 < 6`. The `ClientV3_4` type, exported from `algoliasearch-helper/types/algoliasearch`, instantsearch-core and instantsearch.js, is renamed to `ClientV4`.

Co-authored-by: Cursor <cursoragent@cursor.com>
* `future.preserveSharedStateOnUnmount` is removed and InstantSearch behaves as if it were `true`: removing a widget keeps the state that remaining widgets with the same attribute use. Remove the option from `instantsearch()`, `<InstantSearch>` and `<ais-instant-search>`.

FX-4094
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





## [7.7.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.7.1...create-instantsearch-app@7.7.2) (2026-12-14)

**Note:** Version bump only for package create-instantsearch-app





## [7.7.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.7.0...create-instantsearch-app@7.7.1) (2026-12-08)

**Note:** Version bump only for package create-instantsearch-app





# [7.7.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.16...create-instantsearch-app@7.7.0) (2026-11-17)


### Features

* **create-instantsearch-app:** use algoliasearch v5 in InstantSearch.js template ([#7408](https://github.com/algolia/instantsearch/issues/7408)) ([1066fcd](https://github.com/algolia/instantsearch/commit/1066fcd5031876c4dab66b02e8f8216946040d12))





## [7.6.16](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.15...create-instantsearch-app@7.6.16) (2026-11-10)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.15](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.14...create-instantsearch-app@7.6.15) (2026-11-03)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.14](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.13...create-instantsearch-app@7.6.14) (2026-10-26)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.13](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.12...create-instantsearch-app@7.6.13) (2026-10-12)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.12](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.11...create-instantsearch-app@7.6.12) (2026-10-01)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.11](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.10...create-instantsearch-app@7.6.11) (2026-09-29)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.10](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.9...create-instantsearch-app@7.6.10) (2026-09-22)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.9](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.8...create-instantsearch-app@7.6.9) (2026-09-15)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.8](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.7...create-instantsearch-app@7.6.8) (2026-09-03)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.7](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.6...create-instantsearch-app@7.6.7) (2026-09-01)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.6](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.5...create-instantsearch-app@7.6.6) (2026-08-31)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.5](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.4...create-instantsearch-app@7.6.5) (2026-08-24)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.4](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.3...create-instantsearch-app@7.6.4) (2026-08-19)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.3](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.2...create-instantsearch-app@7.6.3) (2026-08-13)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.1...create-instantsearch-app@7.6.2) (2026-08-12)

**Note:** Version bump only for package create-instantsearch-app





## [7.6.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.6.0...create-instantsearch-app@7.6.1) (2026-08-10)

**Note:** Version bump only for package create-instantsearch-app





# [7.6.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.61...create-instantsearch-app@7.6.0) (2026-08-06)


### Features

* **examples:** modernize and expand the React Native example with Recommend, query suggestions, routing & insights adapters ([#7150](https://github.com/algolia/instantsearch/issues/7150)) ([2cdbd68](https://github.com/algolia/instantsearch/commit/2cdbd6829323459233bb277d05d9debab8df1717))





## [7.5.61](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.60...create-instantsearch-app@7.5.61) (2026-07-23)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.60](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.59...create-instantsearch-app@7.5.60) (2026-07-21)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.59](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.58...create-instantsearch-app@7.5.59) (2026-07-14)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.58](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.57...create-instantsearch-app@7.5.58) (2026-07-07)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.57](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.55...create-instantsearch-app@7.5.57) (2026-06-30)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.56](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.55...create-instantsearch-app@7.5.56) (2026-06-25)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.55](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.54...create-instantsearch-app@7.5.55) (2026-06-19)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.54](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.53...create-instantsearch-app@7.5.54) (2026-06-09)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.53](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.52...create-instantsearch-app@7.5.53) (2026-06-03)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.52](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.51...create-instantsearch-app@7.5.52) (2026-06-02)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.51](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.50...create-instantsearch-app@7.5.51) (2026-05-26)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.50](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.49...create-instantsearch-app@7.5.50) (2026-05-19)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.48](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.47...create-instantsearch-app@7.5.48) (2026-05-05)


### Bug Fixes

* **deps:** update parcel in CISA templates ([#7005](https://github.com/algolia/instantsearch/issues/7005)) ([b19b4ed](https://github.com/algolia/instantsearch/commit/b19b4ed0c3d58d35b6dc11cd0fe096e0ae4fec7e))





## [7.5.47](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.46...create-instantsearch-app@7.5.47) (2026-04-28)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.46](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.45...create-instantsearch-app@7.5.46) (2026-04-21)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.45](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.44...create-instantsearch-app@7.5.45) (2026-03-31)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.44](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.43...create-instantsearch-app@7.5.44) (2026-03-24)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.43](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.42...create-instantsearch-app@7.5.43) (2026-03-16)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.42](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.41...create-instantsearch-app@7.5.42) (2026-03-10)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.41](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.40...create-instantsearch-app@7.5.41) (2026-02-25)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.40](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.39...create-instantsearch-app@7.5.40) (2026-02-24)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.39](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.38...create-instantsearch-app@7.5.39) (2026-02-17)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.38](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.37...create-instantsearch-app@7.5.38) (2026-02-10)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.37](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.36...create-instantsearch-app@7.5.37) (2026-02-03)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.36](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.35...create-instantsearch-app@7.5.36) (2026-01-27)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.35](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.34...create-instantsearch-app@7.5.35) (2025-12-30)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.34](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.33...create-instantsearch-app@7.5.34) (2025-12-09)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.33](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.32...create-instantsearch-app@7.5.33) (2025-12-02)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.32](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.31...create-instantsearch-app@7.5.32) (2025-11-18)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.31](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.30...create-instantsearch-app@7.5.31) (2025-11-10)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.30](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.29...create-instantsearch-app@7.5.30) (2025-11-06)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.29](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.28...create-instantsearch-app@7.5.29) (2025-10-23)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.28](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.27...create-instantsearch-app@7.5.28) (2025-07-08)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.27](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.26...create-instantsearch-app@7.5.27) (2025-06-16)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.26](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.25...create-instantsearch-app@7.5.26) (2025-04-29)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.25](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.24...create-instantsearch-app@7.5.25) (2025-03-18)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.24](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.23...create-instantsearch-app@7.5.24) (2025-03-04)


### Bug Fixes

* **create-instantsearch-app:** fix corejs version in vue-is template  ([#6567](https://github.com/algolia/instantsearch/issues/6567)) ([018ee43](https://github.com/algolia/instantsearch/commit/018ee43a0b18b0210cc06bab5b6a451e80a6deab))





## [7.5.23](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.22...create-instantsearch-app@7.5.23) (2025-01-28)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.22](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.21...create-instantsearch-app@7.5.22) (2025-01-28)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.21](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.20...create-instantsearch-app@7.5.21) (2025-01-21)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.20](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.19...create-instantsearch-app@7.5.20) (2025-01-16)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.19](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.18...create-instantsearch-app@7.5.19) (2025-01-14)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.18](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.17...create-instantsearch-app@7.5.18) (2025-01-07)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.17](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.16...create-instantsearch-app@7.5.17) (2024-12-09)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.16](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.15...create-instantsearch-app@7.5.16) (2024-10-15)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.15](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.14...create-instantsearch-app@7.5.15) (2024-09-10)


### Bug Fixes

* **flavors:** remove mentions of angular instantsearch ([#6341](https://github.com/algolia/instantsearch/issues/6341)) ([735e8d1](https://github.com/algolia/instantsearch/commit/735e8d1bc32e5532258a5551b11650b8362013b4))





## [7.5.14](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.13...create-instantsearch-app@7.5.14) (2024-08-20)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.13](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.12...create-instantsearch-app@7.5.13) (2024-07-30)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.12](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.11...create-instantsearch-app@7.5.12) (2024-07-16)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.11](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.10...create-instantsearch-app@7.5.11) (2024-07-02)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.10](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.9...create-instantsearch-app@7.5.10) (2024-06-20)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.9](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.8...create-instantsearch-app@7.5.9) (2024-06-18)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.8](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.7...create-instantsearch-app@7.5.8) (2024-06-04)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.7](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.6...create-instantsearch-app@7.5.7) (2024-05-28)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.6](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.5...create-instantsearch-app@7.5.6) (2024-05-21)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.5](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.4...create-instantsearch-app@7.5.5) (2024-04-30)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.4](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.3...create-instantsearch-app@7.5.4) (2024-04-18)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.3](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.2...create-instantsearch-app@7.5.3) (2024-04-02)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.1...create-instantsearch-app@7.5.2) (2024-02-27)

**Note:** Version bump only for package create-instantsearch-app





## [7.5.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.5.0...create-instantsearch-app@7.5.1) (2024-02-13)

**Note:** Version bump only for package create-instantsearch-app





# [7.5.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.4.1...create-instantsearch-app@7.5.0) (2024-02-06)


### Bug Fixes

* **config:** don't accept non-arrays for attributesToDisplay ([#6027](https://github.com/algolia/instantsearch/issues/6027)) ([0dbeb82](https://github.com/algolia/instantsearch/commit/0dbeb824349f535c0fb873216f6cb4b646c68b00)), closes [#6023](https://github.com/algolia/instantsearch/issues/6023)


### Features

* **cisa:** style images ([#6033](https://github.com/algolia/instantsearch/issues/6033)) ([1fc011e](https://github.com/algolia/instantsearch/commit/1fc011e8b97655b193b965c604097a42a353b09f))





## [7.4.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.4.0...create-instantsearch-app@7.4.1) (2024-01-23)

**Note:** Version bump only for package create-instantsearch-app





# [7.4.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.3.3...create-instantsearch-app@7.4.0) (2024-01-16)


### Bug Fixes

* **angular:** update versions to avoid typescript errors ([#5979](https://github.com/algolia/instantsearch/issues/5979)) ([fc97b45](https://github.com/algolia/instantsearch/commit/fc97b45e04ec6eb11e8c9274a60c21a76d348c18))


### Features

* **cisa:** can now display images by picking an attribute ([#5995](https://github.com/algolia/instantsearch/issues/5995)) ([e748401](https://github.com/algolia/instantsearch/commit/e74840183391574b05d3d281ee43972a677df1ec))





## [7.3.3](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.3.2...create-instantsearch-app@7.3.3) (2023-12-19)

**Note:** Version bump only for package create-instantsearch-app





## [7.3.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.3.1...create-instantsearch-app@7.3.2) (2023-12-07)

**Note:** Version bump only for package create-instantsearch-app





## [7.3.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.3.0...create-instantsearch-app@7.3.1) (2023-11-28)

**Note:** Version bump only for package create-instantsearch-app





# [7.3.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.2.1...create-instantsearch-app@7.3.0) (2023-10-26)


### Features

* prompt users to enable support for events ([#5906](https://github.com/algolia/instantsearch/issues/5906)) ([675f1a0](https://github.com/algolia/instantsearch/commit/675f1a06d9ce9b8452d14344d6f3de30eb766e6c))





## [7.2.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.2.0...create-instantsearch-app@7.2.1) (2023-10-24)

## Bug Fixes
* **templates:** add "future" flags ([#5904](https://github.com/algolia/instantsearch/issues/5904)) ([c82ce6d](https://github.com/algolia/instantsearch/commit/08305b910e8b057c9d13020a50f6615089a58412))






# [7.2.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.1.0...create-instantsearch-app@7.2.0) (2023-09-25)


### Features

* **create-instantsearch-app:** support Autocomplete in InstantSearch.js template ([#5857](https://github.com/algolia/instantsearch/issues/5857)) ([4a27e5b](https://github.com/algolia/instantsearch/commit/4a27e5bc3924bc289945c55a10da74dfda02fedb))





# [7.1.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.0.2...create-instantsearch-app@7.1.0) (2023-09-19)


### Bug Fixes

* **prettier:** consistent version ([#5850](https://github.com/algolia/instantsearch/issues/5850)) ([ca59c6d](https://github.com/algolia/instantsearch/commit/ca59c6dbd5c9eac4e2e0179a24e39bca997ae141))


### Features

* **choices:** clarify how to interact ([#5849](https://github.com/algolia/instantsearch/issues/5849)) ([e97029e](https://github.com/algolia/instantsearch/commit/e97029e9d62054b29da29c794d8de8bccd596285))





## [7.0.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.0.1...create-instantsearch-app@7.0.2) (2023-09-12)


### Bug Fixes

* **create-instantsearch-app:** fix option label for `attributesForFaceting` ([#5841](https://github.com/algolia/instantsearch/issues/5841)) ([9b2471e](https://github.com/algolia/instantsearch/commit/9b2471e65060d645c437cc115d7f423a3a1153a8))





## [7.0.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@7.0.0...create-instantsearch-app@7.0.1) (2023-09-05)

**Note:** Version bump only for package create-instantsearch-app





# [7.0.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@6.4.2...create-instantsearch-app@7.0.0) (2023-08-08)

### Features

- update react instantsearch templates ([#5790](https://github.com/algolia/instantsearch/issues/5790)) ([6f136ec](https://github.com/algolia/instantsearch/commit/6f136ec60a07f6cdbc5aac1382f6d77ea2554e95))
- **cisa:** remove outdated templates ([#5805](https://github.com/algolia/instantsearch/pull/5805)) ([bc33605](https://github.com/algolia/instantsearch/commit/bc33605f4a820fdc21237813ce81ba953ac1714c))

## [6.4.2](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@6.4.1...create-instantsearch-app@6.4.2) (2023-08-07)

### Bug Fixes

- use npm registry to retrieve library versions ([#5789](https://github.com/algolia/instantsearch/issues/5789)) ([f3906dc](https://github.com/algolia/instantsearch/commit/f3906dc72ddaaae7115cf948fb6c3ce6babc1783))

## [6.4.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@6.4.0...create-instantsearch-app@6.4.1) (2023-07-25)

**Note:** Version bump only for package create-instantsearch-app

# [6.4.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@6.3.1...create-instantsearch-app@6.4.0) (2023-05-30)

### Bug Fixes

- **dependencies:** remove fixed instantsearch.js dependency from react instantsearch hooks templates ([#5636](https://github.com/algolia/instantsearch/issues/5636)) ([9f41d7e](https://github.com/algolia/instantsearch/commit/9f41d7e702bfa482b229846e67ee4c7619f756cf))
- **dependencies:** update metalsmith packages ([#5642](https://github.com/algolia/instantsearch/issues/5642)) ([e001aa9](https://github.com/algolia/instantsearch/commit/e001aa9a06bab28777906901f4f4ea007c92a2a1))
- **js:** use html templates ([#5644](https://github.com/algolia/instantsearch/issues/5644)) ([4bcc426](https://github.com/algolia/instantsearch/commit/4bcc4267cdbecdb9274b0fe87e0a4f8701ec6475))

### Features

- **templates:** add "insights" flag if supported ([#5639](https://github.com/algolia/instantsearch/issues/5639)) ([212ad4f](https://github.com/algolia/instantsearch/commit/212ad4fd2d40c525dfc5e49d0c77fc3013275c38))

## [6.3.1](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@6.3.0...create-instantsearch-app@6.3.1) (2023-04-24)

**Note:** Version bump only for package create-instantsearch-app

# [6.3.0](https://github.com/algolia/instantsearch/compare/create-instantsearch-app@6.2.1...create-instantsearch-app@6.3.0) (2023-01-03)

### Bug Fixes

- ignore templates for tsc ([2c574a9](https://github.com/algolia/instantsearch/commit/2c574a9fa966934cd259662a04b24d5e1b1f3c1e))
- linting ([9712019](https://github.com/algolia/instantsearch/commit/9712019a242dc705505197018c4c4da23595e22e))
- **tests:** merge jest config files and fix a test ([a376943](https://github.com/algolia/instantsearch/commit/a376943e189f488a198519c21c67dc7866cf4522))
- **tests:** set concurrency to 1 ([34c6cc4](https://github.com/algolia/instantsearch/commit/34c6cc418028274d648a8712a62e5efeb4e2613b))
- **tests:** use lerna to run tests ([eae255f](https://github.com/algolia/instantsearch/commit/eae255f278ba0c81591bf6d4aaa08a7d023269af))

### Features

- **cisa:** change URLs in templates + update template release scripts ([7ba7e63](https://github.com/algolia/instantsearch/commit/7ba7e633e1dd582557217196e0009af0582aaeca))

## [6.2.1](https://github.com/algolia/create-instantsearch-app/compare/v6.2.0...v6.2.1) (2022-08-23)

### Bug Fixes

- **templates:** wrap React InstantSearch Hooks native hit attributes in `Fragment` ([#578](https://github.com/algolia/create-instantsearch-app/issues/578)) ([da7b811](https://github.com/algolia/create-instantsearch-app/commit/da7b811c3585f88214d7b8df2f07a5d5e5c13c63))

# [6.2.0](https://github.com/algolia/create-instantsearch-app/compare/v6.1.0...v6.2.0) (2022-08-01)

### Features

- **templates:** update react instantsearch web templates to react 18 ([#576](https://github.com/algolia/create-instantsearch-app/issues/576)) ([25f170f](https://github.com/algolia/create-instantsearch-app/commit/25f170f9b074ea0cd628ec535059a56d57908bc0))

# [6.1.0](https://github.com/algolia/create-instantsearch-app/compare/6.0.0...6.1.0) (2022-06-02)

### Bug Fixes

- **vue instantsearch with vue 3:** use `yarn start` to run template ([#571](https://github.com/algolia/create-instantsearch-app/issues/571)) ([c17089f](https://github.com/algolia/create-instantsearch-app/commit/c17089fe59bb10cde5963c43016526a8a736d338))

### Features

- **react instantsearch widget:** add connector and widget metadata ([#570](https://github.com/algolia/create-instantsearch-app/issues/570)) ([b22a9e6](https://github.com/algolia/create-instantsearch-app/commit/b22a9e6977ea98d8c354d0a634bda50cccb4ecaf))

# [6.0.0](https://github.com/algolia/create-instantsearch-app/compare/5.2.2...6.0.0) (2022-05-18)

### Bug Fixes

- **js:** update and simplify dependencies ([#567](https://github.com/algolia/create-instantsearch-app/issues/567)) ([f42cf21](https://github.com/algolia/create-instantsearch-app/commit/f42cf21d5b6b433c9cf3a8d6b871bcaa5e1c8618)), closes [#566](https://github.com/algolia/create-instantsearch-app/issues/566)

### Features

- **hooks:** add react instantsearch hooks template ([#568](https://github.com/algolia/create-instantsearch-app/issues/568)) ([d91e970](https://github.com/algolia/create-instantsearch-app/commit/d91e970b4683de2b7511b0621468d61a10c4f3f7))
- check for compatibility with current LTS versions of node ([#569](https://github.com/algolia/create-instantsearch-app/issues/569)) ([781642b](https://github.com/algolia/create-instantsearch-app/commit/781642b35a0df601f03b4cdf9b8b1f3b8aceaeac))

### BREAKING CHANGES

- compatibility with versions that are EOL (up to 12) is not guaranteed

- remove terminal colors from unit test snapshots

## [5.2.2](https://github.com/algolia/create-instantsearch-app/compare/5.2.1...5.2.2) (2022-02-21)

### Bug Fixes

- **vue:** support optional chaining ([#564](https://github.com/algolia/create-instantsearch-app/issues/564)) ([2dfa2ec](https://github.com/algolia/create-instantsearch-app/commit/2dfa2ecebdbcea5604db451c0e0e57010b36de04))

## [5.2.1](https://github.com/algolia/create-instantsearch-app/compare/5.2.0...5.2.1) (2022-02-16)

### Bug Fixes

- **Vue 3:** add vite plugin to correctly handle jsx ([#563](https://github.com/algolia/create-instantsearch-app/issues/563)) ([0a4162a](https://github.com/algolia/create-instantsearch-app/commit/0a4162ae2067a15b30242e0b54ae3ff768e836d9))

# [5.2.0](https://github.com/algolia/create-instantsearch-app/compare/5.1.2...5.2.0) (2022-02-14)

### Features

- **templates:** introduce React InstantSearch Hooks Native template ([#559](https://github.com/algolia/create-instantsearch-app/issues/559)) ([495f014](https://github.com/algolia/create-instantsearch-app/commit/495f0140301185bba9192ccd779597d4d5028241))
- **vue:** add vue3 template ([#558](https://github.com/algolia/create-instantsearch-app/issues/558)) ([117067e](https://github.com/algolia/create-instantsearch-app/commit/117067ea0c4da0d08105d2de1e8b611f935b533a))

## [5.1.2](https://github.com/algolia/create-instantsearch-app/compare/5.1.1...5.1.2) (2022-02-02)

### Bug Fixes

- **angular:** remove @types/algoliasearch dep ([#553](https://github.com/algolia/create-instantsearch-app/issues/553)) ([b280725](https://github.com/algolia/create-instantsearch-app/commit/b2807252dff74f79d887c746327f03f28f53840d))
- **angular:** update angular packages ([#555](https://github.com/algolia/create-instantsearch-app/issues/555)) ([9987264](https://github.com/algolia/create-instantsearch-app/commit/9987264f32582721ac2a8e7f3348fa3d54be3975))
- **React InstantSearch:** import RefinementList if DynamicWidgets used ([#554](https://github.com/algolia/create-instantsearch-app/issues/554)) ([402ec63](https://github.com/algolia/create-instantsearch-app/commit/402ec63261db8a60aa6927e84ec46d45eb27fef3))

## [5.1.1](https://github.com/algolia/create-instantsearch-app/compare/5.1.0...5.1.1) (2022-01-03)

### Bug Fixes

- **react-native:** update template and related dependencies ([#546](https://github.com/algolia/create-instantsearch-app/issues/546)) ([858d33f](https://github.com/algolia/create-instantsearch-app/commit/858d33fb01272e8a13964a739c247743cbd855dc))

# [5.1.0](https://github.com/algolia/create-instantsearch-app/compare/5.0.1...5.1.0) (2021-12-14)

### Features

- **templates:** use non-experimental dynamic widgets ([#544](https://github.com/algolia/create-instantsearch-app/issues/544)) ([efda539](https://github.com/algolia/create-instantsearch-app/commit/efda5395cef7865c7b4cebe741e7ab5e8ea4b2f8))

## [5.0.1](https://github.com/algolia/create-instantsearch-app/compare/5.0.0...5.0.1) (2021-12-02)

### Bug Fixes

- **dynamicWidgets:** allow only dynamicWidgets as attribute ([3717de6](https://github.com/algolia/create-instantsearch-app/commit/3717de6fc5811c191629d366988dcc2e05773a9c))

# [5.0.0](https://github.com/algolia/create-instantsearch-app/compare/4.11.1...5.0.0) (2021-12-02)

### Bug Fixes

- **dynamicWidgets:** prevent "ais.dynamicWidgets" attribute showing up ([#542](https://github.com/algolia/create-instantsearch-app/issues/542)) ([559f705](https://github.com/algolia/create-instantsearch-app/commit/559f705ebcef48a3794efd7a588abd187d6642c9))

### Code Refactoring

- **index:** rewrite answer parsing ([#541](https://github.com/algolia/create-instantsearch-app/issues/541)) ([efd2799](https://github.com/algolia/create-instantsearch-app/commit/efd279943e23545c3c0806f8e9632ae32c83c0d6))

### BREAKING CHANGES

the program now asks questions if some of the parameters are sent via arguments. Before this, giving an argument would cause it not to ask any questions anymore, even if they still would be useful. You can avoid this behaviour by passing --config or --no-interactive

## [4.11.1](https://github.com/algolia/create-instantsearch-app/compare/4.11.0...4.11.1) (2021-11-18)

### Bug Fixes

- **react:** add missing configure widget import ([#540](https://github.com/algolia/create-instantsearch-app/issues/540)) ([626a568](https://github.com/algolia/create-instantsearch-app/commit/626a56859c48e756429da66195d7da1a6c79e39e))

# [4.11.0](https://github.com/algolia/create-instantsearch-app/compare/4.10.3...4.11.0) (2021-11-16)

### Bug Fixes

- **angular:** move styles import to angular.json ([#532](https://github.com/algolia/create-instantsearch-app/issues/532)) ([d2f73b8](https://github.com/algolia/create-instantsearch-app/commit/d2f73b895c0ed7a2530920f770f67879cca0a9a5))
- **angular:** replace css imports with CDN <link>s ([#537](https://github.com/algolia/create-instantsearch-app/issues/537)) ([fb4c2a8](https://github.com/algolia/create-instantsearch-app/commit/fb4c2a87852fe2f4b3d2289a21234fdf04bddc98))
- **Angular IS:** enable esModuleInterop ([#527](https://github.com/algolia/create-instantsearch-app/issues/527)) ([502e776](https://github.com/algolia/create-instantsearch-app/commit/502e776cf9ca9eca489d6acbde5f8c603de56bd0))
- **ci:** replace legacy circleci node images ([#533](https://github.com/algolia/create-instantsearch-app/issues/533)) ([9ffb469](https://github.com/algolia/create-instantsearch-app/commit/9ffb46925db6e2a6e015be98b589f1b7cf22a9f3))
- **cli:** configure inquirer with correct initial values for attributesToDisplay ([#530](https://github.com/algolia/create-instantsearch-app/issues/530)) ([5cd6142](https://github.com/algolia/create-instantsearch-app/commit/5cd6142d12658dde616690ab1b045c613adf711a))

### Features

- **autocomplete:** add Autocomplete v1 template ([#528](https://github.com/algolia/create-instantsearch-app/issues/528)) ([5c72d05](https://github.com/algolia/create-instantsearch-app/commit/5c72d05100d90900afbc848eaa7417c175c126cc))
- **facets:** use dynamicWidgets ([#534](https://github.com/algolia/create-instantsearch-app/issues/534)) ([7df3225](https://github.com/algolia/create-instantsearch-app/commit/7df32252a0558f0e09288735cfddd8062af5dc09))

## [4.10.3](https://github.com/algolia/create-instantsearch-app/compare/4.10.2...4.10.3) (2021-09-01)

### Bug Fixes

- **js:** enable typescript completion using window ([1fd684b](https://github.com/algolia/create-instantsearch-app/commit/1fd684bf4c5c15b0f7c5d20a6bcf25037ddf9684))

## [4.10.2](https://github.com/algolia/create-instantsearch-app/compare/4.10.1...4.10.2) (2021-09-01)

## [4.10.1](https://github.com/algolia/create-instantsearch-app/compare/4.10.0...4.10.1) (2021-08-30)

### Bug Fixes

- **js:** correct umd url for algoliasearch ([a5d005d](https://github.com/algolia/create-instantsearch-app/commit/a5d005d4acba1f8833b8b2d50fb63e7b199c735e))

# [4.10.0](https://github.com/algolia/create-instantsearch-app/compare/4.9.0...4.10.0) (2021-08-24)

### Features

- **is widget:** upgrade to standard types ([#463](https://github.com/algolia/create-instantsearch-app/issues/463)) ([174c0ab](https://github.com/algolia/create-instantsearch-app/commit/174c0ab7901d09da24b3aeebba17b7dd62073810))
- **js:** add typescript to the js template ([#464](https://github.com/algolia/create-instantsearch-app/issues/464)) ([9b16b13](https://github.com/algolia/create-instantsearch-app/commit/9b16b1365659053821ad2fdac4ce73037c347819))
- **js-widget:** add example ([#461](https://github.com/algolia/create-instantsearch-app/issues/461)) ([017325d](https://github.com/algolia/create-instantsearch-app/commit/017325dd79d5d8ae849e5c17b7a20527bd142ed8))
- **vue:** support Vue InstantSearch 4 ([#465](https://github.com/algolia/create-instantsearch-app/issues/465)) ([f0ebec5](https://github.com/algolia/create-instantsearch-app/commit/f0ebec52f8013450a86b5b5fda191822a8b94a1e))

# [4.9.0](https://github.com/algolia/create-instantsearch-app/compare/4.8.0...4.9.0) (2021-07-22)

### Bug Fixes

- **templates:** add `packageNamePrefix` to widget templates ([#458](https://github.com/algolia/create-instantsearch-app/issues/458)) ([25da57e](https://github.com/algolia/create-instantsearch-app/commit/25da57eeea01b9e77b34460ea8179e7411a71588))

### Features

- **cli:** make app path optional ([#457](https://github.com/algolia/create-instantsearch-app/issues/457)) ([d5a5655](https://github.com/algolia/create-instantsearch-app/commit/d5a5655c2c284eb43499aad6c490b95a2b7b4b0c))
- **templates:** update README and LICENSE for widget templates ([#459](https://github.com/algolia/create-instantsearch-app/issues/459)) ([813c7bf](https://github.com/algolia/create-instantsearch-app/commit/813c7bfbaebdba5eb7277c59022455b51ea65b23))

# [4.8.0](https://github.com/algolia/create-instantsearch-app/compare/4.7.0...4.8.0) (2021-06-10)

### Features

- **template:** add widget template for react ([#456](https://github.com/algolia/create-instantsearch-app/issues/456)) ([cf2c81b](https://github.com/algolia/create-instantsearch-app/commit/cf2c81bf76601dea82556f89df2846321384b1b9))

# [4.7.0](https://github.com/algolia/create-instantsearch-app/compare/4.6.0...4.7.0) (2021-05-19)

### Bug Fixes

- **templates:** add `main` entry point ([#447](https://github.com/algolia/create-instantsearch-app/issues/447)) ([988336d](https://github.com/algolia/create-instantsearch-app/commit/988336dac4e92ce545e9ea0ebb79565f5043f61a))
- **templates:** remove `main` entry points for Vue and React ([51c5f3c](https://github.com/algolia/create-instantsearch-app/commit/51c5f3cdc73d32a0008fc2bdb05ab3378ba2d422))
- **templates:** update to latest Parcel version ([#454](https://github.com/algolia/create-instantsearch-app/issues/454)) ([7bb892e](https://github.com/algolia/create-instantsearch-app/commit/7bb892ea0d61db2562b2e76246e928ec7deb3b96))
- **templates:** use function component in React template ([#445](https://github.com/algolia/create-instantsearch-app/issues/445)) ([17f8cc9](https://github.com/algolia/create-instantsearch-app/commit/17f8cc98c3e0b1bb1930cd94e88033c6d8b10071))

### Features

- **template:** add widget template ([#455](https://github.com/algolia/create-instantsearch-app/issues/455)) ([e48f9c6](https://github.com/algolia/create-instantsearch-app/commit/e48f9c6cd1721625e2de5f43336ab812ef70cae2))
- **templates:** update Autocomplete.js template to Satellite ([#450](https://github.com/algolia/create-instantsearch-app/issues/450)) ([1ce212b](https://github.com/algolia/create-instantsearch-app/commit/1ce212bd206c5e09c3ee2873bf41720e8aa85dcb))
- **vue:** update vue template for vue-instantsearch 3 ([#452](https://github.com/algolia/create-instantsearch-app/issues/452)) ([2b3d6ff](https://github.com/algolia/create-instantsearch-app/commit/2b3d6ffd106b6cf3969b075a1451d8ec4ed4b381))

# [4.6.0](https://github.com/algolia/create-instantsearch-app/compare/4.5.0...4.6.0) (2019-12-18)

### Features

- **templates:** add JavaScript Helper 3 template ([#444](https://github.com/algolia/create-instantsearch-app/issues/444)) ([dea6714](https://github.com/algolia/create-instantsearch-app/commit/dea6714a16e4f47e52a7824348064a962b9a93ff))

## [4.4.2](https://github.com/algolia/create-instantsearch-app/compare/4.4.1...4.4.2) (2019-04-10)

### Bug Fixes

- **deps:** update dependency chalk to v2.4.2 ([#385](https://github.com/algolia/create-instantsearch-app/issues/385)) ([1bb0e23](https://github.com/algolia/create-instantsearch-app/commit/1bb0e23))
- **deps:** update dependency load-json-file to v5.2.0 ([#387](https://github.com/algolia/create-instantsearch-app/issues/387)) ([2b5f396](https://github.com/algolia/create-instantsearch-app/commit/2b5f396))
- **templates:** use expo for react-native ([#392](https://github.com/algolia/create-instantsearch-app/issues/392)) ([e7de93c](https://github.com/algolia/create-instantsearch-app/commit/e7de93c))

## [4.4.1](https://github.com/algolia/create-instantsearch-app/compare/4.4.0...4.4.1) (2019-02-26)

### Bug Fixes

- **api:** resolve template path ([375212b](https://github.com/algolia/create-instantsearch-app/commit/375212b))

# [4.4.0](https://github.com/algolia/create-instantsearch-app/compare/4.3.2...4.4.0) (2019-02-20)

### Features

- **vue:** add template for Vue v2 ([#370](https://github.com/algolia/create-instantsearch-app/issues/370)) ([ec43d28](https://github.com/algolia/create-instantsearch-app/commit/ec43d28))

## [4.3.2](https://github.com/algolia/create-instantsearch-app/compare/4.3.1...4.3.2) (2019-02-15)

### Bug Fixes

- **api:** fix template resolver ([1b0d2a1](https://github.com/algolia/create-instantsearch-app/commit/1b0d2a1))

## [4.3.1](https://github.com/algolia/create-instantsearch-app/compare/4.3.0...4.3.1) (2019-02-15)

### Bug Fixes

- **api:** resolve relative paths ([#365](https://github.com/algolia/create-instantsearch-app/issues/365)) ([fc8c421](https://github.com/algolia/create-instantsearch-app/commit/fc8c421))

# [4.3.0](https://github.com/algolia/create-instantsearch-app/compare/4.2.0...4.3.0) (2019-02-14)

### Bug Fixes

- **deps:** update dependency inquirer to v6.2.2 ([#340](https://github.com/algolia/create-instantsearch-app/issues/340)) ([40d7419](https://github.com/algolia/create-instantsearch-app/commit/40d7419))
- **deps:** update vue monorepo to v2.6.2 ([#345](https://github.com/algolia/create-instantsearch-app/issues/345)) ([53cc4dc](https://github.com/algolia/create-instantsearch-app/commit/53cc4dc))
- **React InstantSearch:** placeholder template ([#361](https://github.com/algolia/create-instantsearch-app/issues/361)) ([caf15a0](https://github.com/algolia/create-instantsearch-app/commit/caf15a0))
- **templates:** remove community links ([#362](https://github.com/algolia/create-instantsearch-app/issues/362)) ([8709534](https://github.com/algolia/create-instantsearch-app/commit/8709534))

### Features

- **api:** add support for template versioning ([#351](https://github.com/algolia/create-instantsearch-app/issues/351)) ([e679daa](https://github.com/algolia/create-instantsearch-app/commit/e679daa))
- **api:** throw when unsupported template version ([#354](https://github.com/algolia/create-instantsearch-app/issues/354)) ([f7a6a4e](https://github.com/algolia/create-instantsearch-app/commit/f7a6a4e))

# [4.2.0](https://github.com/algolia/create-instantsearch-app/compare/4.1.0...4.2.0) (2019-01-14)

### Bug Fixes

- **angular:** use instantsearch.css styles directly ([#347](https://github.com/algolia/create-instantsearch-app/issues/347)) ([4e410d5](https://github.com/algolia/create-instantsearch-app/commit/4e410d5))
- **deps:** update dependency react-scripts to v2.1.1 ([20bbb6a](https://github.com/algolia/create-instantsearch-app/commit/20bbb6a))
- **deps:** update react monorepo to v16.6.3 ([66fd398](https://github.com/algolia/create-instantsearch-app/commit/66fd398))

### Features

- **js:** migrate template to InstantSearch.js 3 ([#350](https://github.com/algolia/create-instantsearch-app/issues/350)) ([819b056](https://github.com/algolia/create-instantsearch-app/commit/819b056)), closes [#349](https://github.com/algolia/create-instantsearch-app/issues/349)

<a name="4.1.0"></a>

# [4.1.0](https://github.com/algolia/create-instantsearch-app/compare/4.0.0...4.1.0) (2018-10-29)

### Bug Fixes

- **angular:** add prod param to build command ([#278](https://github.com/algolia/create-instantsearch-app/issues/278)) ([0bc801b](https://github.com/algolia/create-instantsearch-app/commit/0bc801b))
- **angular:** fix manifest and Angular dependencies ([#310](https://github.com/algolia/create-instantsearch-app/issues/310)) ([d4dd811](https://github.com/algolia/create-instantsearch-app/commit/d4dd811))
- **autocomplete:** remove useless \$hits variable ([#252](https://github.com/algolia/create-instantsearch-app/issues/252)) ([1b04e8d](https://github.com/algolia/create-instantsearch-app/commit/1b04e8d))
- **cli:** Fix prompt typo ([#230](https://github.com/algolia/create-instantsearch-app/issues/230)) ([bf74d80](https://github.com/algolia/create-instantsearch-app/commit/bf74d80))
- **deps:** update angular monorepo to v6.1.10 ([#287](https://github.com/algolia/create-instantsearch-app/issues/287)) ([173ae07](https://github.com/algolia/create-instantsearch-app/commit/173ae07))
- **deps:** update angular monorepo to v6.1.7 ([#234](https://github.com/algolia/create-instantsearch-app/issues/234)) ([976612e](https://github.com/algolia/create-instantsearch-app/commit/976612e))
- **deps:** update angular monorepo to v6.1.9 ([#269](https://github.com/algolia/create-instantsearch-app/issues/269)) ([f696ac0](https://github.com/algolia/create-instantsearch-app/commit/f696ac0))
- **deps:** update dependency commander to v2.18.0 ([#235](https://github.com/algolia/create-instantsearch-app/issues/235)) ([ea3ab43](https://github.com/algolia/create-instantsearch-app/commit/ea3ab43))
- **deps:** update dependency commander to v2.19.0 ([#288](https://github.com/algolia/create-instantsearch-app/issues/288)) ([4ab3fd3](https://github.com/algolia/create-instantsearch-app/commit/4ab3fd3))
- **deps:** update dependency expo to v29.0.1 ([#249](https://github.com/algolia/create-instantsearch-app/issues/249)) ([9eed507](https://github.com/algolia/create-instantsearch-app/commit/9eed507))
- **deps:** update dependency expo to v30 ([#241](https://github.com/algolia/create-instantsearch-app/issues/241)) ([45b7ae5](https://github.com/algolia/create-instantsearch-app/commit/45b7ae5))
- **deps:** update dependency load-json-file to v5.1.0 ([#270](https://github.com/algolia/create-instantsearch-app/issues/270)) ([2c16283](https://github.com/algolia/create-instantsearch-app/commit/2c16283))
- **deps:** update dependency metalsmith-ignore to v1 ([#242](https://github.com/algolia/create-instantsearch-app/issues/242)) ([2352281](https://github.com/algolia/create-instantsearch-app/commit/2352281))
- **deps:** update dependency rxjs to v6.3.2 ([#236](https://github.com/algolia/create-instantsearch-app/issues/236)) ([950a737](https://github.com/algolia/create-instantsearch-app/commit/950a737))
- **deps:** update dependency rxjs to v6.3.3 ([#271](https://github.com/algolia/create-instantsearch-app/issues/271)) ([a13c192](https://github.com/algolia/create-instantsearch-app/commit/a13c192))
- **deps:** update dependency vue to v2.5.17 ([#176](https://github.com/algolia/create-instantsearch-app/issues/176)) ([99fd4c1](https://github.com/algolia/create-instantsearch-app/commit/99fd4c1))
- **deps:** update react monorepo to v16.5.0 ([#238](https://github.com/algolia/create-instantsearch-app/issues/238)) ([cf5d036](https://github.com/algolia/create-instantsearch-app/commit/cf5d036))
- **deps:** update react monorepo to v16.5.1 ([#251](https://github.com/algolia/create-instantsearch-app/issues/251)) ([0086764](https://github.com/algolia/create-instantsearch-app/commit/0086764))
- **deps:** update react monorepo to v16.5.2 ([#272](https://github.com/algolia/create-instantsearch-app/issues/272)) ([8401d1b](https://github.com/algolia/create-instantsearch-app/commit/8401d1b))
- **InstantSearch:** disable autofocus ([#257](https://github.com/algolia/create-instantsearch-app/issues/257)) ([ed1d98a](https://github.com/algolia/create-instantsearch-app/commit/ed1d98a))
- **templates:** Add Vue ESLint config ([#240](https://github.com/algolia/create-instantsearch-app/issues/240)) ([c1a5ecf](https://github.com/algolia/create-instantsearch-app/commit/c1a5ecf))

### Features

- **cli:** add default Algolia credentials ([#291](https://github.com/algolia/create-instantsearch-app/issues/291)) ([b3dc47f](https://github.com/algolia/create-instantsearch-app/commit/b3dc47f))
- **react:** upgrade to react-scripts@2 ([#300](https://github.com/algolia/create-instantsearch-app/issues/300)) ([f8ac929](https://github.com/algolia/create-instantsearch-app/commit/f8ac929))

### Reverts

- fix(deps): update dependency react-native to v0.57.1 ([#250](https://github.com/algolia/create-instantsearch-app/issues/250)) ([24b1935](https://github.com/algolia/create-instantsearch-app/commit/24b1935))

<a name="4.0.0"></a>

# [4.0.0](https://github.com/algolia/create-instantsearch-app/compare/3.3.0...4.0.0) (2018-09-03)

### Bug Fixes

- **cli:** Update question for "Attribute to display" ([#149](https://github.com/algolia/create-instantsearch-app/issues/149)) ([1ccd5b9](https://github.com/algolia/create-instantsearch-app/commit/1ccd5b9))
- **deps:** update dependency algoliasearch to v3.30.0 ([#174](https://github.com/algolia/create-instantsearch-app/issues/174)) ([1e9a2a1](https://github.com/algolia/create-instantsearch-app/commit/1e9a2a1))
- **deps:** update dependency commander to v2.17.0 ([#175](https://github.com/algolia/create-instantsearch-app/issues/175)) ([08819c5](https://github.com/algolia/create-instantsearch-app/commit/08819c5))
- **deps:** update dependency commander to v2.17.1 ([#191](https://github.com/algolia/create-instantsearch-app/issues/191)) ([f0beb2e](https://github.com/algolia/create-instantsearch-app/commit/f0beb2e))
- **deps:** update dependency expo to v27.1.1 ([#163](https://github.com/algolia/create-instantsearch-app/issues/163)) ([4fbba69](https://github.com/algolia/create-instantsearch-app/commit/4fbba69))
- **deps:** update dependency expo to v29 ([#155](https://github.com/algolia/create-instantsearch-app/issues/155)) ([53b63bb](https://github.com/algolia/create-instantsearch-app/commit/53b63bb))
- **deps:** update dependency inquirer to v6.1.0 ([#192](https://github.com/algolia/create-instantsearch-app/issues/192)) ([493185e](https://github.com/algolia/create-instantsearch-app/commit/493185e))
- **deps:** update dependency inquirer to v6.2.0 ([#217](https://github.com/algolia/create-instantsearch-app/issues/217)) ([08ee151](https://github.com/algolia/create-instantsearch-app/commit/08ee151))
- **deps:** update dependency react-native to v0.56.0 ([#193](https://github.com/algolia/create-instantsearch-app/issues/193)) ([2826658](https://github.com/algolia/create-instantsearch-app/commit/2826658))
- **deps:** update dependency react-scripts to v1.1.5 ([#218](https://github.com/algolia/create-instantsearch-app/issues/218)) ([4ca0ab9](https://github.com/algolia/create-instantsearch-app/commit/4ca0ab9))
- **deps:** update dependency rxjs to v6.3.1 ([#228](https://github.com/algolia/create-instantsearch-app/issues/228)) ([5eb3149](https://github.com/algolia/create-instantsearch-app/commit/5eb3149))
- **deps:** update react monorepo to v16.4.2 ([#177](https://github.com/algolia/create-instantsearch-app/issues/177)) ([c9cdb13](https://github.com/algolia/create-instantsearch-app/commit/c9cdb13))

### Features

- **cli:** Accept multiple attributes to display ([#153](https://github.com/algolia/create-instantsearch-app/issues/153)) ([0b93202](https://github.com/algolia/create-instantsearch-app/commit/0b93202)), closes [#151](https://github.com/algolia/create-instantsearch-app/issues/151)

### Reverts

- fix(deps): update dependency react-native to v0.56.0 ([#193](https://github.com/algolia/create-instantsearch-app/issues/193)) ([#229](https://github.com/algolia/create-instantsearch-app/issues/229)) ([14d2e58](https://github.com/algolia/create-instantsearch-app/commit/14d2e58))

### BREAKING CHANGES

- **cli:** The option `mainAttribute` has been renamed `attributesToDisplay` and now accepts multiple attributes.

<a name="3.3.0"></a>

# [3.3.0](https://github.com/algolia/create-instantsearch-app/compare/3.2.0...3.3.0) (2018-07-24)

### Bug Fixes

- **deps:** update dependency metalsmith-in-place to v4.2.0 ([#146](https://github.com/algolia/create-instantsearch-app/issues/146)) ([a7dc371](https://github.com/algolia/create-instantsearch-app/commit/a7dc371))

### Features

- **templates:** Update InstantSearch.js to 2.9.0 ([b36ce30](https://github.com/algolia/create-instantsearch-app/commit/b36ce30))

<a name="3.2.0"></a>

# [3.2.0](https://github.com/algolia/create-instantsearch-app/compare/3.1.0...3.2.0) (2018-07-19)

### Bug Fixes

- **deps:** update dependency algoliasearch to v3.29.0 ([#106](https://github.com/algolia/create-instantsearch-app/issues/106)) ([73f64f3](https://github.com/algolia/create-instantsearch-app/commit/73f64f3))
- **deps:** update dependency commander to v2.16.0 ([#107](https://github.com/algolia/create-instantsearch-app/issues/107)) ([6c31090](https://github.com/algolia/create-instantsearch-app/commit/6c31090))
- **deps:** update dependency inquirer to v6 ([#127](https://github.com/algolia/create-instantsearch-app/issues/127)) ([185c2a3](https://github.com/algolia/create-instantsearch-app/commit/185c2a3))
- **deps:** update dependency react to v16.4.1 ([#133](https://github.com/algolia/create-instantsearch-app/issues/133)) ([fe5090f](https://github.com/algolia/create-instantsearch-app/commit/fe5090f))
- **deps:** update dependency react-native to v0.56.0 ([#134](https://github.com/algolia/create-instantsearch-app/issues/134)) ([c578859](https://github.com/algolia/create-instantsearch-app/commit/c578859))
- **deps:** update dependency rxjs to v6.2.2 ([#135](https://github.com/algolia/create-instantsearch-app/issues/135)) ([15429d6](https://github.com/algolia/create-instantsearch-app/commit/15429d6))
- **templates:** Fix failing default tests in Angular ([#138](https://github.com/algolia/create-instantsearch-app/issues/138)) ([2974e98](https://github.com/algolia/create-instantsearch-app/commit/2974e98))
- **templates:** Use single quotes in Angular ([#137](https://github.com/algolia/create-instantsearch-app/issues/137)) ([b461f86](https://github.com/algolia/create-instantsearch-app/commit/b461f86))

### Features

- **templates:** Add types for AlgoliaSearch in Angular ([#116](https://github.com/algolia/create-instantsearch-app/issues/116)) ([63ab3c1](https://github.com/algolia/create-instantsearch-app/commit/63ab3c1))
- **templates:** Reorder Angular `devDependencies` ([#115](https://github.com/algolia/create-instantsearch-app/issues/115)) ([2fd585a](https://github.com/algolia/create-instantsearch-app/commit/2fd585a))
- **templates:** Use `searchClient` in Angular ([#114](https://github.com/algolia/create-instantsearch-app/issues/114)) ([6b6cb2f](https://github.com/algolia/create-instantsearch-app/commit/6b6cb2f))
- **templates:** Use `searchClient` in React ([#113](https://github.com/algolia/create-instantsearch-app/issues/113)) ([33e646c](https://github.com/algolia/create-instantsearch-app/commit/33e646c))

### Reverts

- chore(deps): update dependency typescript to v2.9.2 ([#132](https://github.com/algolia/create-instantsearch-app/issues/132)) ([1c0819b](https://github.com/algolia/create-instantsearch-app/commit/1c0819b))

<a name="3.1.0"></a>

# [3.1.0](https://github.com/algolia/create-instantsearch-app/compare/3.0.0...3.1.0) (2018-07-05)

### Bug Fixes

- **cli:** Remove command shortcuts ([#67](https://github.com/algolia/create-instantsearch-app/issues/67)) ([4bc6ba1](https://github.com/algolia/create-instantsearch-app/commit/4bc6ba1))
- **ios:** run pod repo update before install ([#72](https://github.com/algolia/create-instantsearch-app/issues/72)) ([1d10805](https://github.com/algolia/create-instantsearch-app/commit/1d10805))
- **templates:** Pin library dependencies ([#79](https://github.com/algolia/create-instantsearch-app/issues/79)) ([8ea5a77](https://github.com/algolia/create-instantsearch-app/commit/8ea5a77))

### Features

- **cli:** Add template categories ([#76](https://github.com/algolia/create-instantsearch-app/issues/76)) ([a04e9c6](https://github.com/algolia/create-instantsearch-app/commit/a04e9c6))
- **cli:** Add empty lines before intro line ([b4b4fcc](https://github.com/algolia/create-instantsearch-app/commit/b4b4fcc))
- **templates:** Add Android template ([#73](https://github.com/algolia/create-instantsearch-app/issues/73)) ([d35e9c9](https://github.com/algolia/create-instantsearch-app/commit/d35e9c9))
- **templates:** Add Autocomplete.js template ([#80](https://github.com/algolia/create-instantsearch-app/issues/80)) ([fe9a51c](https://github.com/algolia/create-instantsearch-app/commit/fe9a51c))
- **templates:** Add iOS template ([#69](https://github.com/algolia/create-instantsearch-app/issues/69)) ([aa061f8](https://github.com/algolia/create-instantsearch-app/commit/aa061f8))
- **templates:** Add JavaScript Client template ([#77](https://github.com/algolia/create-instantsearch-app/issues/77)) ([1dc0d03](https://github.com/algolia/create-instantsearch-app/commit/1dc0d03))
- **templates:** Add JavaScript Helper template ([#78](https://github.com/algolia/create-instantsearch-app/issues/78)) ([34d0e94](https://github.com/algolia/create-instantsearch-app/commit/34d0e94))

<a name="3.0.0"></a>

# [3.0.0](https://github.com/algolia/create-instantsearch-app/compare/3.0.0-beta.5...3.0.0) (2018-06-18)

### Bug Fixes

- **cli:** Use latest version when stable unavailable ([#57](https://github.com/algolia/create-instantsearch-app/issues/57)) ([e764cd5](https://github.com/algolia/create-instantsearch-app/commit/e764cd5))

<a name="3.0.0-beta.5"></a>

# [3.0.0-beta.5](https://github.com/algolia/create-instantsearch-app/compare/3.0.0-beta.4...3.0.0-beta.5) (2018-06-15)

### Features

- **templates:** Update Parcel on InstantSearch.js template ([2f9d529](https://github.com/algolia/create-instantsearch-app/commit/2f9d529))

<a name="3.0.0-beta.4"></a>

# [3.0.0-beta.4](https://github.com/algolia/create-instantsearch-app/compare/3.0.0-beta.3...3.0.0-beta.4) (2018-06-15)

### Bug Fixes

- **cli:** Fallback on latest version when stable unavailable ([#50](https://github.com/algolia/create-instantsearch-app/issues/50)) ([0bd64a2](https://github.com/algolia/create-instantsearch-app/commit/0bd64a2))

### Features

- **cli:** Print relative cd path ([#45](https://github.com/algolia/create-instantsearch-app/issues/45)) ([37907e1](https://github.com/algolia/create-instantsearch-app/commit/37907e1))
- **cli:** Recommend attributes to display in hits ([#43](https://github.com/algolia/create-instantsearch-app/issues/43)) ([0d9cb6a](https://github.com/algolia/create-instantsearch-app/commit/0d9cb6a))
- **task:** Ignore error log when user aborts during installation ([#42](https://github.com/algolia/create-instantsearch-app/issues/42)) ([9e99aad](https://github.com/algolia/create-instantsearch-app/commit/9e99aad))
- **template:** Use default IS import from jsDelivr ([#46](https://github.com/algolia/create-instantsearch-app/issues/46)) ([8e0c54b](https://github.com/algolia/create-instantsearch-app/commit/8e0c54b))
- **templates:** Add React Native template ([#53](https://github.com/algolia/create-instantsearch-app/issues/53)) ([8b14d31](https://github.com/algolia/create-instantsearch-app/commit/8b14d31))
- **templates:** Warn facets usage with React Native template ([#56](https://github.com/algolia/create-instantsearch-app/issues/56)) ([6502feb](https://github.com/algolia/create-instantsearch-app/commit/6502feb))

<a name="3.0.0-beta.3"></a>

# [3.0.0-beta.3](https://github.com/algolia/create-instantsearch-app/compare/3.0.0-beta.1...3.0.0-beta.3) (2018-06-11)

### Bug Fixes

- **templates:** Remove empty div when no facets ([#38](https://github.com/algolia/create-instantsearch-app/issues/38)) ([f860c2c](https://github.com/algolia/create-instantsearch-app/commit/f860c2c))

### Features

- **release:** Set up `release-it` for releasing ([#40](https://github.com/algolia/create-instantsearch-app/issues/40)) ([054a755](https://github.com/algolia/create-instantsearch-app/commit/054a755))
- **templates:** Add config files ([#39](https://github.com/algolia/create-instantsearch-app/issues/39)) ([b34b49b](https://github.com/algolia/create-instantsearch-app/commit/b34b49b)), closes [#34](https://github.com/algolia/create-instantsearch-app/issues/34)

<a name="3.0.0-beta.1"></a>

# [3.0.0-beta.1](https://github.com/algolia/create-instantsearch-app/compare/3.0.0-beta.0...3.0.0-beta.1) (2018-06-05)

### Features

- **cli:** Move hashbang to `index.js` ([fd70338](https://github.com/algolia/create-instantsearch-app/commit/fd70338))

<a name="3.0.0-beta.0"></a>

# [3.0.0-beta.0](https://github.com/algolia/create-instantsearch-app/compare/2.3.0...3.0.0-beta.0) (2018-06-05)

### Features

- **api:** Create InstantSearch App v3 ([#10](https://github.com/algolia/create-instantsearch-app/issues/10)) ([8833cfb](https://github.com/algolia/create-instantsearch-app/commit/8833cfb)), closes [#9](https://github.com/algolia/create-instantsearch-app/issues/9) [#30](https://github.com/algolia/create-instantsearch-app/issues/30) [#14](https://github.com/algolia/create-instantsearch-app/issues/14) [#22](https://github.com/algolia/create-instantsearch-app/issues/22) [#26](https://github.com/algolia/create-instantsearch-app/issues/26) [#27](https://github.com/algolia/create-instantsearch-app/issues/27) [#28](https://github.com/algolia/create-instantsearch-app/issues/28)

<a name="2.3.0"></a>

# [2.3.0](https://github.com/algolia/create-instantsearch-app/compare/2.2.0...2.3.0) (2018-02-01)

### Bug Fixes

- **boilerplate:** minor HTML fixes ([#6](https://github.com/algolia/create-instantsearch-app/issues/6)) ([51c00a4](https://github.com/algolia/create-instantsearch-app/commit/51c00a4))

### Features

- **version:** add dynamic versioning ([#8](https://github.com/algolia/create-instantsearch-app/issues/8)) ([decf54c](https://github.com/algolia/create-instantsearch-app/commit/decf54c)), closes [#1](https://github.com/algolia/create-instantsearch-app/issues/1)

<a name="2.2.0"></a>

# [2.2.0](https://github.com/algolia/create-instantsearch-app/compare/d7693d6...2.2.0) (2017-09-01)

### Features

- can create new basic instantsearch.js projects ([d7693d6](https://github.com/algolia/create-instantsearch-app/commit/d7693d6))
- **boilerplate:** add server to vanilla instantsearch.js ([02eb820](https://github.com/algolia/create-instantsearch-app/commit/02eb820))
- **boilerplate:** configuration of the new app by the script ([da6758c](https://github.com/algolia/create-instantsearch-app/commit/da6758c))
- **cli:** added config handling ([00d0a40](https://github.com/algolia/create-instantsearch-app/commit/00d0a40))
