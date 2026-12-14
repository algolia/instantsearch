# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [8.0.0-beta.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.57.0...react-instantsearch-router-nextjs@8.0.0-beta.2) (2026-12-14)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([53f37db](https://github.com/algolia/instantsearch/commit/53f37dba5965149f76ef24b1857760d6c1c41f12))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([a616450](https://github.com/algolia/instantsearch/commit/a616450eccd621665b17c844c1972570e07e0d8d))


### BREAKING CHANGES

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





# [8.0.0-beta.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.55.1...react-instantsearch-router-nextjs@8.0.0-beta.1) (2026-12-04)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([980ce16](https://github.com/algolia/instantsearch/commit/980ce1658e20a75e7755d122c30a926568cab38c))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([090d590](https://github.com/algolia/instantsearch/commit/090d5901f9773ab7f169377710185745071092a6))


### BREAKING CHANGES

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





# [8.0.0-beta.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.55.1...react-instantsearch-router-nextjs@8.0.0-beta.0) (2026-11-19)


### chore

* introduce instantsearch-core ([#7018](https://github.com/algolia/instantsearch/issues/7018)) ([22e480b](https://github.com/algolia/instantsearch/commit/22e480b441333d92c6c2091a42b51295c4db9e20))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([eb9972a](https://github.com/algolia/instantsearch/commit/eb9972a3666103aa1f5797fa614618a306c1f2cf))


### BREAKING CHANGES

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





## [7.57.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.56.1...react-instantsearch-router-nextjs@7.57.0) (2026-12-14)

**Note:** Version bump only for package react-instantsearch-router-nextjs




## [7.56.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.55.2...react-instantsearch-router-nextjs@7.56.0) (2026-12-08)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.55.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.55.1...react-instantsearch-router-nextjs@7.55.2) (2026-12-08)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.55.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.55.0...react-instantsearch-router-nextjs@7.55.1) (2026-11-17)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.55.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.54.1...react-instantsearch-router-nextjs@7.55.0) (2026-11-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.54.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.54.0...react-instantsearch-router-nextjs@7.54.1) (2026-11-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.54.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.53.1...react-instantsearch-router-nextjs@7.54.0) (2026-11-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.53.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.53.0...react-instantsearch-router-nextjs@7.53.1) (2026-11-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.53.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.52.1...react-instantsearch-router-nextjs@7.53.0) (2026-10-26)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.52.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.52.0...react-instantsearch-router-nextjs@7.52.1) (2026-10-26)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.52.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.51.1...react-instantsearch-router-nextjs@7.52.0) (2026-10-12)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.51.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.51.0...react-instantsearch-router-nextjs@7.51.1) (2026-10-12)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.51.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.50.1...react-instantsearch-router-nextjs@7.51.0) (2026-10-01)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.50.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.50.0...react-instantsearch-router-nextjs@7.50.1) (2026-09-29)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.50.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.49.2...react-instantsearch-router-nextjs@7.50.0) (2026-09-22)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.49.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.49.1...react-instantsearch-router-nextjs@7.49.2) (2026-09-22)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.49.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.49.0...react-instantsearch-router-nextjs@7.49.1) (2026-09-15)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.49.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.48.1...react-instantsearch-router-nextjs@7.49.0) (2026-09-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.48.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.48.0...react-instantsearch-router-nextjs@7.48.1) (2026-09-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.48.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.47.0...react-instantsearch-router-nextjs@7.48.0) (2026-09-01)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.47.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.46.1...react-instantsearch-router-nextjs@7.47.0) (2026-08-31)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.46.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.46.0...react-instantsearch-router-nextjs@7.46.1) (2026-08-31)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.46.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.45.0...react-instantsearch-router-nextjs@7.46.0) (2026-08-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs

## [7.45.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.44.1...react-instantsearch-router-nextjs@7.45.0) (2026-08-19)

**Note:** Version bump only for package react-instantsearch-router-nextjs







## [7.44.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.44.0...react-instantsearch-router-nextjs@7.44.1) (2026-08-13)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.44.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.43.0...react-instantsearch-router-nextjs@7.44.0) (2026-08-12)

**Note:** Version bump only for package react-instantsearch-router-nextjs

## [7.43.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.42.0...react-instantsearch-router-nextjs@7.43.0) (2026-08-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs


## [7.42.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.41.0...react-instantsearch-router-nextjs@7.42.0) (2026-08-06)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.41.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.40.0...react-instantsearch-router-nextjs@7.41.0) (2026-07-23)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.40.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.39.1...react-instantsearch-router-nextjs@7.40.0) (2026-07-21)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.39.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.39.0...react-instantsearch-router-nextjs@7.39.1) (2026-07-14)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.39.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.38.0...react-instantsearch-router-nextjs@7.39.0) (2026-07-07)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.38.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.37.1...react-instantsearch-router-nextjs@7.38.0) (2026-06-30)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.37.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.36.0...react-instantsearch-router-nextjs@7.37.1) (2026-06-30)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.37.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.36.0...react-instantsearch-router-nextjs@7.37.0) (2026-06-25)

**Note:** Version bump only for package react-instantsearch-router-nextjs




## [7.36.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.35.2...react-instantsearch-router-nextjs@7.36.0) (2026-06-19)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.35.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.35.1...react-instantsearch-router-nextjs@7.35.2) (2026-06-19)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.35.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.35.0...react-instantsearch-router-nextjs@7.35.1) (2026-06-09)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.35.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.34.1...react-instantsearch-router-nextjs@7.35.0) (2026-06-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.34.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.34.0...react-instantsearch-router-nextjs@7.34.1) (2026-06-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.34.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.33.2...react-instantsearch-router-nextjs@7.34.0) (2026-06-02)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.33.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.33.1...react-instantsearch-router-nextjs@7.33.2) (2026-06-02)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.33.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.33.0...react-instantsearch-router-nextjs@7.33.1) (2026-05-26)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.33.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.32.4...react-instantsearch-router-nextjs@7.33.0) (2026-05-19)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.32.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.32.3...react-instantsearch-router-nextjs@7.32.4) (2026-05-19)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.32.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.32.2...react-instantsearch-router-nextjs@7.32.3) (2026-05-12)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.32.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.32.0...react-instantsearch-router-nextjs@7.32.1) (2026-05-05)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.32.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.31.1...react-instantsearch-router-nextjs@7.32.0) (2026-05-05)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.31.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.31.0...react-instantsearch-router-nextjs@7.31.1) (2026-05-05)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.31.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.30.0...react-instantsearch-router-nextjs@7.31.0) (2026-04-28)

**Note:** Version bump only for package react-instantsearch-router-nextjs




## [7.30.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.29.1...react-instantsearch-router-nextjs@7.30.0) (2026-04-21)

**Note:** Version bump only for package react-instantsearch-router-nextjs



## [7.29.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.29.0...react-instantsearch-router-nextjs@7.29.1) (2026-04-21)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.29.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.28.1...react-instantsearch-router-nextjs@7.29.0) (2026-03-31)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.28.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.28.0...react-instantsearch-router-nextjs@7.28.1) (2026-03-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs





# [7.28.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.27.0...react-instantsearch-router-nextjs@7.28.0) (2026-03-16)


### Features

* **autocomplete:** support autofocus ([#6921](https://github.com/algolia/instantsearch/issues/6921)) ([1d2156a](https://github.com/algolia/instantsearch/commit/1d2156aac5f5d236dabdbfa11821d0fee7a5f41d))





## [7.27.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.26.1...react-instantsearch-router-nextjs@7.27.0) (2026-03-10)


### Bug Fixes

* **build:** correct cjs interop ([#6915](https://github.com/algolia/instantsearch/issues/6915)) ([366e8a7](https://github.com/algolia/instantsearch/commit/366e8a7f586e470c8485c1b86b722ff73a92dc43)), closes [#6914](https://github.com/algolia/instantsearch/issues/6914) [#8668](https://github.com/algolia/instantsearch/issues/8668)






## [7.26.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.26.0...react-instantsearch-router-nextjs@7.26.1) (2026-02-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs


# [7.26.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.25.0...react-instantsearch-router-nextjs@7.26.0) (2026-02-25)


### Features

* **build:** unify build system across monorepo ([#6886](https://github.com/algolia/instantsearch/issues/6886)) ([e8b2ef7](https://github.com/algolia/instantsearch/commit/e8b2ef7dc1b7d98f1ee5518fad7607b5f31bbd96))





## [7.25.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.24.0...react-instantsearch-router-nextjs@7.25.0) (2026-02-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.23.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.23.2...react-instantsearch-router-nextjs@7.23.3) (2026-02-17)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.23.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.23.1...react-instantsearch-router-nextjs@7.23.2) (2026-02-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.23.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.23.0...react-instantsearch-router-nextjs@7.23.1) (2026-02-03)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.23.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.22.1...react-instantsearch-router-nextjs@7.23.0) (2026-01-27)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.22.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.22.0...react-instantsearch-router-nextjs@7.22.1) (2025-12-31)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.22.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.21.0...react-instantsearch-router-nextjs@7.22.0) (2025-12-30)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.21.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.20.2...react-instantsearch-router-nextjs@7.21.0) (2025-12-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.20.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.20.1...react-instantsearch-router-nextjs@7.20.2) (2025-12-09)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.20.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.20.0...react-instantsearch-router-nextjs@7.20.1) (2025-12-02)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.20.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.19.0...react-instantsearch-router-nextjs@7.20.0) (2025-11-18)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.19.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.18.0...react-instantsearch-router-nextjs@7.19.0) (2025-11-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs






## [7.18.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.17.1...react-instantsearch-router-nextjs@7.18.0) (2025-11-06)

**Note:** Version bump only for package react-instantsearch-router-nextjs






## [7.17.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.17.0...react-instantsearch-router-nextjs@7.17.1) (2025-11-06)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.16.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.16.3...react-instantsearch-router-nextjs@7.16.4) (2025-10-23)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.16.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.16.2...react-instantsearch-router-nextjs@7.16.3) (2025-09-09)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.16.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.16.1...react-instantsearch-router-nextjs@7.16.2) (2025-07-22)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.16.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.16.0...react-instantsearch-router-nextjs@7.16.1) (2025-07-08)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.8...react-instantsearch-router-nextjs@7.15.9) (2025-06-16)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.7...react-instantsearch-router-nextjs@7.15.8) (2025-05-27)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.6...react-instantsearch-router-nextjs@7.15.7) (2025-05-06)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.5...react-instantsearch-router-nextjs@7.15.6) (2025-04-29)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.4...react-instantsearch-router-nextjs@7.15.5) (2025-03-18)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.3...react-instantsearch-router-nextjs@7.15.4) (2025-03-04)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.2...react-instantsearch-router-nextjs@7.15.3) (2025-01-28)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.1...react-instantsearch-router-nextjs@7.15.2) (2025-01-28)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.15.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.15.0...react-instantsearch-router-nextjs@7.15.1) (2025-01-21)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.14.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.14.0...react-instantsearch-router-nextjs@7.14.1) (2025-01-16)

**Note:** Version bump only for package react-instantsearch-router-nextjs





# [7.14.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.10...react-instantsearch-router-nextjs@7.14.0) (2025-01-14)


### Features

* support for Next.js 15 ([#6524](https://github.com/algolia/instantsearch/issues/6524)) ([cdd35df](https://github.com/algolia/instantsearch/commit/cdd35df3802cb9f20e51c16ffea98574f64bb47a))





## [7.13.10](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.9...react-instantsearch-router-nextjs@7.13.10) (2025-01-07)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.9](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.8...react-instantsearch-router-nextjs@7.13.9) (2024-12-09)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.8](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.7...react-instantsearch-router-nextjs@7.13.8) (2024-11-14)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.7](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.6...react-instantsearch-router-nextjs@7.13.7) (2024-11-05)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.5...react-instantsearch-router-nextjs@7.13.6) (2024-10-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.4...react-instantsearch-router-nextjs@7.13.5) (2024-10-22)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.3...react-instantsearch-router-nextjs@7.13.4) (2024-10-15)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.2...react-instantsearch-router-nextjs@7.13.3) (2024-10-08)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.1...react-instantsearch-router-nextjs@7.13.2) (2024-09-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.13.0...react-instantsearch-router-nextjs@7.13.1) (2024-09-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.13.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.12.4...react-instantsearch-router-nextjs@7.13.0) (2024-08-20)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.12.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.12.3...react-instantsearch-router-nextjs@7.12.4) (2024-08-06)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.12.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.12.2...react-instantsearch-router-nextjs@7.12.3) (2024-07-30)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.12.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.12.1...react-instantsearch-router-nextjs@7.12.2) (2024-07-16)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.12.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.12.0...react-instantsearch-router-nextjs@7.12.1) (2024-07-09)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.11.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.11.4...react-instantsearch-router-nextjs@7.11.5) (2024-07-02)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.11.4](https://github.com/algolia/instantsearch/compare/instantsearch.js@7.11.5...instantsearch.js@7.11.4) (2024-06-25)


### Bug Fixes

* **typescript**: compile definitions using latest version of TypeScript ([54978fec1](https://https://github.com/algolia/instantsearch/commit/54978fec1))


## [7.11.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.11.2...react-instantsearch-router-nextjs@7.11.3) (2024-06-20)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.11.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.11.1...react-instantsearch-router-nextjs@7.11.2) (2024-06-18)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.11.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.11.0...react-instantsearch-router-nextjs@7.11.1) (2024-06-05)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.11.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.10.0...react-instantsearch-router-nextjs@7.11.0) (2024-06-04)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.10.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.9.0...react-instantsearch-router-nextjs@7.10.0) (2024-05-28)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.9.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.8.1...react-instantsearch-router-nextjs@7.9.0) (2024-05-21)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.8.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.8.0...react-instantsearch-router-nextjs@7.8.1) (2024-05-14)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.8.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.7.3...react-instantsearch-router-nextjs@7.8.0) (2024-05-07)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.7.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.7.2...react-instantsearch-router-nextjs@7.7.3) (2024-04-30)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.7.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.7.1...react-instantsearch-router-nextjs@7.7.2) (2024-04-18)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.7.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.7.0...react-instantsearch-router-nextjs@7.7.1) (2024-04-02)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.7.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.6.1...react-instantsearch-router-nextjs@7.7.0) (2024-02-27)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.6.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.6.0...react-instantsearch-router-nextjs@7.6.1) (2024-02-27)


### Bug Fixes

* **router-nextjs:** improve how locale is removed from url during route navigation ([#6056](https://github.com/algolia/instantsearch/issues/6056)) ([66ac853](https://github.com/algolia/instantsearch/commit/66ac85380720190c14a871c0c0b908fe34b54f9e))





## [7.6.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.6...react-instantsearch-router-nextjs@7.6.0) (2024-02-13)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.5.6](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.5...react-instantsearch-router-nextjs@7.5.6) (2024-02-13)


### Bug Fixes

* **packaging:** remove non-exposed "source" key ([#6044](https://github.com/algolia/instantsearch/issues/6044)) ([77f0c48](https://github.com/algolia/instantsearch/commit/77f0c48d6458aa2d2ab4af804fbaf45f0839d88b))





## [7.5.5](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.4...react-instantsearch-router-nextjs@7.5.5) (2024-02-06)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.5.4](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.3...react-instantsearch-router-nextjs@7.5.4) (2024-01-30)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.5.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.2...react-instantsearch-router-nextjs@7.5.3) (2024-01-23)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.5.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.1...react-instantsearch-router-nextjs@7.5.2) (2024-01-16)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.5.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.5.0...react-instantsearch-router-nextjs@7.5.1) (2024-01-16)


### Bug Fixes

* **nextjs:** prevent onUpdate/onStateChange on own write ([#5949](https://github.com/algolia/instantsearch/issues/5949)) ([bbb27fc](https://github.com/algolia/instantsearch/commit/bbb27fc8839e7b775b599f411f6e8336771b0466))





## [7.5.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.4.1...react-instantsearch-router-nextjs@7.5.0) (2023-12-19)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.4.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.4.0...react-instantsearch-router-nextjs@7.4.1) (2023-12-07)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.3.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.3.0...react-instantsearch-router-nextjs@7.3.1) (2023-11-28)


### Bug Fixes

* **next:** mark compatibility with next 14 ([#5934](https://github.com/algolia/instantsearch/issues/5934)) ([a894389](https://github.com/algolia/instantsearch/commit/a8943896a19c57fabf54d4b8fea495c57fe6846e))





## [7.3.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.2.1...react-instantsearch-router-nextjs@7.3.0) (2023-10-31)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.2.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.2.0...react-instantsearch-router-nextjs@7.2.1) (2023-10-24)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.2.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.1.0...react-instantsearch-router-nextjs@7.2.0) (2023-10-10)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.1.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.0.3...react-instantsearch-router-nextjs@7.0.4) (2023-09-19)


### Bug Fixes

* **prettier:** consistent version ([#5850](https://github.com/algolia/instantsearch/issues/5850)) ([ca59c6d](https://github.com/algolia/instantsearch/commit/ca59c6dbd5c9eac4e2e0179a24e39bca997ae141))





## [7.0.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.0.2...react-instantsearch-router-nextjs@7.0.3) (2023-09-12)

**Note:** Version bump only for package react-instantsearch-router-nextjs





## [7.0.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.0.1...react-instantsearch-router-nextjs@7.0.2) (2023-09-05)

**Note:** Version bump only for package react-instantsearch-router-nextjs

## [7.0.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-router-nextjs@7.0.0...react-instantsearch-router-nextjs@7.0.1) (2023-08-08)

**Note:** Version bump only for package react-instantsearch-router-nextjs

# 7.0.0 (2023-08-07)

### Features

- rename packages ([#5787](https://github.com/algolia/instantsearch/issues/5787)) ([c133170](https://github.com/algolia/instantsearch/commit/c133170e563592dfc15a95daced1f8447327a09a))

### Breaking Changes

The following APIs have been changed:

- `useInstantSearch().use` -> `useInstantSearch().addMiddlewares`
- `<Stats translations={{ stats: "..." }} />` -> `<Stats translations={{ rootElementText: "..." }} />`
- `getServerState` now requires `renderToString` to be passed as an option.

See detailed instructions in the [upgrade guide](https://www.algolia.com/doc/guides/building-search-ui/upgrade-guides/react/).

## [6.47.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.47.2...react-instantsearch-hooks-router-nextjs@6.47.3) (2023-07-27)

### Bug Fixes

- add a future warning when the package name changes ([#5778](https://github.com/algolia/instantsearch/issues/5778)) ([3d22ee4](https://github.com/algolia/instantsearch/commit/3d22ee45e1f03a443323a371621262f1fe45e664))

## [6.47.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.47.1...react-instantsearch-hooks-router-nextjs@6.47.2) (2023-07-25)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.47.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.47.0...react-instantsearch-hooks-router-nextjs@6.47.1) (2023-07-19)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.47.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.46.0...react-instantsearch-hooks-router-nextjs@6.47.0) (2023-07-18)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.46.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.45.1...react-instantsearch-hooks-router-nextjs@6.46.0) (2023-07-10)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.45.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.45.0...react-instantsearch-hooks-router-nextjs@6.45.1) (2023-07-04)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.45.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.44.3...react-instantsearch-hooks-router-nextjs@6.45.0) (2023-06-20)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.44.3](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.44.2...react-instantsearch-hooks-router-nextjs@6.44.3) (2023-06-13)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.44.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.44.1...react-instantsearch-hooks-router-nextjs@6.44.2) (2023-06-05)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.44.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.44.0...react-instantsearch-hooks-router-nextjs@6.44.1) (2023-05-30)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.43.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.43.0...react-instantsearch-hooks-router-nextjs@6.43.1) (2023-05-16)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

# [6.43.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.42.2...react-instantsearch-hooks-router-nextjs@6.43.0) (2023-04-24)

### Bug Fixes

- **dependencies:** depend on sync version of React InstantSearch Hooks ([#5600](https://github.com/algolia/instantsearch/issues/5600)) ([82cfbd8](https://github.com/algolia/instantsearch/commit/82cfbd8cba47b2e9d0c8f8c74107d2ead1d072bf)), closes [#5568](https://github.com/algolia/instantsearch/issues/5568)

### Features

- **metadata:** register metadata around middleware ([#5492](https://github.com/algolia/instantsearch/issues/5492)) ([3e72ec8](https://github.com/algolia/instantsearch/commit/3e72ec82894a05a071328a4802d2f764233fe005))

## [6.42.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.42.1...react-instantsearch-hooks-router-nextjs@6.42.2) (2023-04-11)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.42.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.42.0...react-instantsearch-hooks-router-nextjs@6.42.1) (2023-03-28)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.42.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.41.0...react-instantsearch-hooks-router-nextjs@6.42.0) (2023-03-21)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.41.0](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.40.1...react-instantsearch-hooks-router-nextjs@6.41.0) (2023-03-07)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.40.2](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.40.1...react-instantsearch-hooks-router-nextjs@6.40.2) (2023-02-28)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

## [6.40.1](https://github.com/algolia/instantsearch/compare/react-instantsearch-hooks-router-nextjs@6.40.0...react-instantsearch-hooks-router-nextjs@6.40.1) (2023-02-21)

**Note:** Version bump only for package react-instantsearch-hooks-router-nextjs

# 6.40.0 (2023-02-14)

### Features

- handling routing in Next.js ([#5432](https://github.com/algolia/instantsearch/issues/5432)) ([39b5859](https://github.com/algolia/instantsearch/commit/39b5859ba78a5e8472a80e357a35ba900c963b61))
