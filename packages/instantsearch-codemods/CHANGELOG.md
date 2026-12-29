# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [1.0.2](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@1.0.0...instantsearch-codemods@1.0.2) (2026-12-29)


### Bug Fixes

* **codemods:** harden is-v4-to-v5 and emit all transforms ([#7501](https://github.com/algolia/instantsearch/issues/7501)) ([ffd5572](https://github.com/algolia/instantsearch/commit/ffd5572626fc2caae9846e38d0a15907592469af))





## [1.0.1](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@1.0.0...instantsearch-codemods@1.0.1) (2026-12-22)


### Bug Fixes

* **codemods:** harden is-v4-to-v5 and emit all transforms ([#7501](https://github.com/algolia/instantsearch/issues/7501)) ([ffd5572](https://github.com/algolia/instantsearch/commit/ffd5572626fc2caae9846e38d0a15907592469af))





# [1.0.0](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.2.2...instantsearch-codemods@1.0.0) (2026-12-14)


### Bug Fixes

* **codemods:** update is-v4-to-v5 to the single root entry ([#7431](https://github.com/algolia/instantsearch/issues/7431)) ([0ccd432](https://github.com/algolia/instantsearch/commit/0ccd4328e86d9c122718abc08f7c709350ac634d))


### Features

* **codemods:** add is-v4-to-v5 ([#7386](https://github.com/algolia/instantsearch/issues/7386)) ([4a64b75](https://github.com/algolia/instantsearch/commit/4a64b75b0121e56eaad1817316b38d2bd2a5bd5e))


### BREAKING CHANGES

* `AisExperimentalAutocomplete` (`<ais-experimental-autocomplete>`) is now `AisAutocomplete` (`<ais-autocomplete>`). The previous renderless `AisAutocomplete` (slot wrapper around `connectAutocomplete`) is removed; build it with `connectAutocomplete` and `createWidgetMixin` if needed. The `is-v4-to-v5` codemod renames the identifier and flags imports of the old component.

* the `item` template of `hits` and `infiniteHits` no longer receives `__hitIndex`. Use `__position`, the position of the hit across pages, starting at 1. The `is-v4-to-v5` codemod rewrites `hit.__hitIndex` to `hit.__position - 1` and `hit.__hitIndex + 1` to `hit.__position`; where it can't rewrite the access, such as with destructuring or optional chaining, it adds a TODO.






## [0.2.2](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.2.1...instantsearch-codemods@0.2.2) (2026-08-06)

**Note:** Version bump only for package instantsearch-codemods





# [0.2.0](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.1.5...instantsearch-codemods@0.2.0) (2026-02-25)


### Features

* **build:** unify build system across monorepo ([#6886](https://github.com/algolia/instantsearch/issues/6886)) ([e8b2ef7](https://github.com/algolia/instantsearch/commit/e8b2ef7dc1b7d98f1ee5518fad7607b5f31bbd96))





## [0.1.5](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.1.4...instantsearch-codemods@0.1.5) (2025-12-31)


### Bug Fixes

* **dependencies:** remove qs limitation ([#6850](https://github.com/algolia/instantsearch/issues/6850)) ([ca86687](https://github.com/algolia/instantsearch/commit/ca866878fb532f8f0667126b1c052b1fb1a7ff55)), closes [#6849](https://github.com/algolia/instantsearch/issues/6849)





## [0.1.4](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.1.3...instantsearch-codemods@0.1.4) (2023-10-24)

**Note:** Version bump only for package instantsearch-codemods





## [0.1.3](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.1.2...instantsearch-codemods@0.1.3) (2023-09-19)


### Bug Fixes

* **prettier:** consistent version ([#5850](https://github.com/algolia/instantsearch/issues/5850)) ([ca59c6d](https://github.com/algolia/instantsearch/commit/ca59c6dbd5c9eac4e2e0179a24e39bca997ae141))





## [0.1.2](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.1.1...instantsearch-codemods@0.1.2) (2023-08-15)


### Bug Fixes

* **use:** compatibility for modern babel ([#5807](https://github.com/algolia/instantsearch/issues/5807)) ([c4f9eeb](https://github.com/algolia/instantsearch/commit/c4f9eeb49dffb9caa12acef7ffa895e30d7f06fa))





## [0.1.1](https://github.com/algolia/instantsearch/compare/instantsearch-codemods@0.1.0...instantsearch-codemods@0.1.1) (2023-08-08)


### Bug Fixes

* **codemods:** add empty transforms object so that script does not fail ([#5802](https://github.com/algolia/instantsearch/issues/5802)) ([9b05a72](https://github.com/algolia/instantsearch/commit/9b05a726c263aadf35b5a6bd5eb0cf4212496052))





# 0.1.0 (2023-08-07)


### Features

* add more info to instantsearch-codemods `package.json` ([#5800](https://github.com/algolia/instantsearch/issues/5800)) ([279a70e](https://github.com/algolia/instantsearch/commit/279a70e1358c681b862836e2549b332230d67805))
* **getServerState:** require `renderToString` ([#5786](https://github.com/algolia/instantsearch/issues/5786)) ([f9762ce](https://github.com/algolia/instantsearch/commit/f9762ce3e78e246e2633fd29bde9ec57980d7a02))
* **react-instantsearch:** provide codemods to help with migration ([#5771](https://github.com/algolia/instantsearch/issues/5771)) ([4db165e](https://github.com/algolia/instantsearch/commit/4db165e77b73714dc206e6e88cec848136f1e32f))
