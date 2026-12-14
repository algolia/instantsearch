# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [9.0.0-beta.2](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.27.0...instantsearch.css@9.0.0-beta.2) (2026-12-14)


* fix(range-slider, geo-search)!: fix markup inconsistencies (#7452) ([25d954f](https://github.com/algolia/instantsearch/commit/25d954fee2b009dbaf06be6e063da865a63f1a5d)), closes [#7452](https://github.com/algolia/instantsearch/issues/7452)
* fix(widgets)!: remove filter suggestions ([4f485cb](https://github.com/algolia/instantsearch/commit/4f485cb3081ecef2f9724ee88156702e72112721))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([a616450](https://github.com/algolia/instantsearch/commit/a616450eccd621665b17c844c1972570e07e0d8d))


### BREAKING CHANGES

* the RangeSlider handles use `rheostat-handle--lower`
and `rheostat-handle--upper` instead of `rheostat-handle-lower` and
`rheostat-handle-upper`, large markers use `rheostat-marker--large`
instead of `rheostat-marker-large`, and markers no longer have
`rheostat-marker-horizontal`. Custom CSS or test selectors targeting the
old class names must be updated. The algolia theme no longer ships the
unused `.ais-RangeSlider-handle`, `-tooltip`, `-marker` and `-value`
rules.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(geo-search)!: give the buttons type="button" and drop the extra wrapper

The redo and reset buttons had no `type`, so they submitted any form
wrapping the widget. They now render `type="button"`.

The controls were wrapped in an unclassed `<div>` inside
`.ais-GeoSearch-tree`, which already groups them; the wrapper is gone.
`.ais-GeoSearch-tree` stays (it is the Preact render target) and is now
documented in the spec, along with the `<span>` the templates render
into and the button types.
* `.ais-GeoSearch-control` and `.ais-GeoSearch-reset` are
now direct children of `.ais-GeoSearch-tree`. Custom CSS or selectors
that relied on the unclassed wrapper (for example
`.ais-GeoSearch-tree > div`) must be updated.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* browser support is now: "chrome >= 60, firefox >= 55, safari >= 12.2, not op_mini all". If you need any lower browser support, ensure you run the package through a bundler and/or transformer.

Co-authored-by: Haroen Viaene <hello@haroen.me>
Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>





# [9.0.0-beta.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.25.1...instantsearch.css@9.0.0-beta.1) (2026-12-04)


* fix(range-slider, geo-search)!: fix markup inconsistencies (#7452) ([ae099a2](https://github.com/algolia/instantsearch/commit/ae099a29614338f8d6948ccfe80cfa3b39ca5c95)), closes [#7452](https://github.com/algolia/instantsearch/issues/7452)
* fix(widgets)!: remove filter suggestions ([7466eab](https://github.com/algolia/instantsearch/commit/7466eabce62a5b7fd21984aeaec87e891abeb144))


### Features

* **chat:** show queued messages and queue sends while a reply runs ([#7462](https://github.com/algolia/instantsearch/issues/7462)) ([da834a6](https://github.com/algolia/instantsearch/commit/da834a6358b0fd69493ab4289a480b08dfc5898f))
* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([090d590](https://github.com/algolia/instantsearch/commit/090d5901f9773ab7f169377710185745071092a6))


### BREAKING CHANGES

* the RangeSlider handles use `rheostat-handle--lower`
and `rheostat-handle--upper` instead of `rheostat-handle-lower` and
`rheostat-handle-upper`, large markers use `rheostat-marker--large`
instead of `rheostat-marker-large`, and markers no longer have
`rheostat-marker-horizontal`. Custom CSS or test selectors targeting the
old class names must be updated. The algolia theme no longer ships the
unused `.ais-RangeSlider-handle`, `-tooltip`, `-marker` and `-value`
rules.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix(geo-search)!: give the buttons type="button" and drop the extra wrapper

The redo and reset buttons had no `type`, so they submitted any form
wrapping the widget. They now render `type="button"`.

The controls were wrapped in an unclassed `<div>` inside
`.ais-GeoSearch-tree`, which already groups them; the wrapper is gone.
`.ais-GeoSearch-tree` stays (it is the Preact render target) and is now
documented in the spec, along with the `<span>` the templates render
into and the button types.
* `.ais-GeoSearch-control` and `.ais-GeoSearch-reset` are
now direct children of `.ais-GeoSearch-tree`. Custom CSS or selectors
that relied on the unclassed wrapper (for example
`.ais-GeoSearch-tree > div`) must be updated.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* browser support is now: "chrome >= 60, firefox >= 55, safari >= 12.2, not op_mini all". If you need any lower browser support, ensure you run the package through a bundler and/or transformer.

Co-authored-by: Haroen Viaene <hello@haroen.me>
Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>





# [9.0.0-beta.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.25.1...instantsearch.css@9.0.0-beta.0) (2026-11-19)


* fix(widgets)!: remove filter suggestions ([9100931](https://github.com/algolia/instantsearch/commit/910093119344dbda1aa599f58793e56e6fe907df))


### Features

* drop ie11 support ([#7113](https://github.com/algolia/instantsearch/issues/7113)) ([eb9972a](https://github.com/algolia/instantsearch/commit/eb9972a3666103aa1f5797fa614618a306c1f2cf))


### BREAKING CHANGES

* the filterSuggestions widget, connectFilterSuggestions, useFilterSuggestions and FilterSuggestions no longer exist

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
* browser support is now: "chrome >= 60, firefox >= 55, safari >= 12.2, not op_mini all". If you need any lower browser support, ensure you run the package through a bundler and/or transformer.

Co-authored-by: Haroen Viaene <hello@haroen.me>
Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com>





# [8.27.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.26.0...instantsearch.css@8.27.0) (2026-12-14)


### Features

* **recommend:** add Recommended-For-You JS widget ([#7493](https://github.com/algolia/instantsearch/issues/7493)) ([77421f4](https://github.com/algolia/instantsearch/commit/77421f44d4576b4cb296ef7ce0ca3d893a6e2ad1))





# [8.26.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.25.1...instantsearch.css@8.26.0) (2026-12-08)


### Features

* **chat:** show queued messages and queue sends while a reply runs ([#7462](https://github.com/algolia/instantsearch/issues/7462)) ([da834a6](https://github.com/algolia/instantsearch/commit/da834a6358b0fd69493ab4289a480b08dfc5898f))





## [8.25.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.25.0...instantsearch.css@8.25.1) (2026-11-03)


### Bug Fixes

* **chat:** scroll wide tables and code inside the message [FX-4057] ([#7331](https://github.com/algolia/instantsearch/issues/7331)) ([9905a80](https://github.com/algolia/instantsearch/commit/9905a806e07342552e92abbc39e31e1fa80d5ffe))





# [8.25.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.24.1...instantsearch.css@8.25.0) (2026-10-26)


### Bug Fixes

* **chat:** align wrapped suggestion text to the start in RTL [FX-4062] ([#7320](https://github.com/algolia/instantsearch/issues/7320)) ([1e0d63a](https://github.com/algolia/instantsearch/commit/1e0d63a583a649815abc45cd818d30766bf69910))
* **compareBar:** render the title as a heading ([#7301](https://github.com/algolia/instantsearch/issues/7301)) ([0d5c338](https://github.com/algolia/instantsearch/commit/0d5c338cc0ae48b3b0d323835ca64b71bfd7ced6))


### Features

* **chat:** announce replies once and make the history keyboard-scrollable ([#7295](https://github.com/algolia/instantsearch/issues/7295)) ([1a72e31](https://github.com/algolia/instantsearch/commit/1a72e31b6304e9d829c237003e7f6320c900716b))
* **result-card:** stream the answer and cap the expanded card ([#7316](https://github.com/algolia/instantsearch/issues/7316)) ([845e01c](https://github.com/algolia/instantsearch/commit/845e01c40ef223e785de97f66847b146ff6b44c2))





## [8.24.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.24.0...instantsearch.css@8.24.1) (2026-10-12)


### Bug Fixes

* **compareBar:** styling tweaks ([#7276](https://github.com/algolia/instantsearch/issues/7276)) ([e0129e4](https://github.com/algolia/instantsearch/commit/e0129e4ee19c4ffb8da5cda7c244abc8f59a9b89))





# [8.24.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.23.0...instantsearch.css@8.24.0) (2026-10-01)


### Features

* **chat:** lay the comparison table out as products × criteria ([#7268](https://github.com/algolia/instantsearch/issues/7268)) ([a41d107](https://github.com/algolia/instantsearch/commit/a41d107ae4e000ed04be13e08441d4a015f42e33))
* **instantsearch.css:** add `--ais-font-size-sm` variable ([#7270](https://github.com/algolia/instantsearch/issues/7270)) ([b590cad](https://github.com/algolia/instantsearch/commit/b590cad84e135ba6512ed8b578efdd7c693d32cf))
* **result-card:** add result card widget ([#7243](https://github.com/algolia/instantsearch/issues/7243)) ([a04eb0d](https://github.com/algolia/instantsearch/commit/a04eb0d65a5653e96afb0ff182239bd335e7cc6b))
* **result-card:** minimize instead of dismiss ([#7264](https://github.com/algolia/instantsearch/issues/7264)) ([8972961](https://github.com/algolia/instantsearch/commit/89729618ec0c5519789290238cebc6188988a139))





# [8.23.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.22.1...instantsearch.css@8.23.0) (2026-09-22)


### Bug Fixes

* **chat:** Grouped Results renaming follow up [FX-4013] ([#7245](https://github.com/algolia/instantsearch/issues/7245)) ([9471c07](https://github.com/algolia/instantsearch/commit/9471c078b8c34dc6d87caf4fcbbb65e6b27da8cb))


### Features

* **compare:** funnel product selections into a grounded chat comparison ([#7207](https://github.com/algolia/instantsearch/issues/7207)) ([fe56799](https://github.com/algolia/instantsearch/commit/fe567997e5ffafaa00ad95c043e88545df6c40fa)), closes [algolia/conversational-ai#1662](https://github.com/algolia/conversational-ai/issues/1662)





## [8.22.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.22.0...instantsearch.css@8.22.1) (2026-09-15)

**Note:** Version bump only for package instantsearch.css





# [8.22.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.21.0...instantsearch.css@8.22.0) (2026-09-03)


### Features

* **chat:** add opt-in failed tool retry ([#7227](https://github.com/algolia/instantsearch/issues/7227)) ([5c37b66](https://github.com/algolia/instantsearch/commit/5c37b6641ad771a8ee38df69c07084d8bbf76b39))





# [8.21.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.20.0...instantsearch.css@8.21.0) (2026-09-01)


### Features

* **chat:** show reasoning progress ([#7191](https://github.com/algolia/instantsearch/issues/7191)) ([1b0cced](https://github.com/algolia/instantsearch/commit/1b0ccededc7df5a1a5cf0b3b5893a41345a3edc9))





# [8.20.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.19.1...instantsearch.css@8.20.0) (2026-08-24)


### Features

* **chat:** customizable loader placement, rendering and timing ([#7171](https://github.com/algolia/instantsearch/issues/7171)) ([073abbd](https://github.com/algolia/instantsearch/commit/073abbd159aee6772a55c3f244688cdbe62750d4))





## [8.19.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.19.0...instantsearch.css@8.19.1) (2026-08-19)


### Bug Fixes

* **chat:** keep the maximized overlay panel inside the viewport ([#7177](https://github.com/algolia/instantsearch/issues/7177)) ([10966a5](https://github.com/algolia/instantsearch/commit/10966a5362a96cc45295fa2a2becc5cc9489f297))





# [8.19.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.18.0...instantsearch.css@8.19.0) (2026-08-06)


### Features

* **agent studio:** add prompt suggestions widget ([#7054](https://github.com/algolia/instantsearch/issues/7054)) ([0eb1ca7](https://github.com/algolia/instantsearch/commit/0eb1ca7eb7fd90faf428b0bbe553cbefe327ea97))
* **chat:** render reasoning parts ([#7139](https://github.com/algolia/instantsearch/issues/7139)) ([415313c](https://github.com/algolia/instantsearch/commit/415313cd85df1f7aad92cc9d0726189368c98115))





# [8.18.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.17.0...instantsearch.css@8.18.0) (2026-06-19)


### Features

* **chat:** add parseMarkdown opt-out to render message text as plain… ([#7073](https://github.com/algolia/instantsearch/issues/7073)) ([d9add3a](https://github.com/algolia/instantsearch/commit/d9add3a8000e3163f3206fce5e077766f378fcb3))





# [8.17.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.16.2...instantsearch.css@8.17.0) (2026-06-02)


### Features

* **chat:** split chat trigger widget ([#6966](https://github.com/algolia/instantsearch/issues/6966)) ([379084c](https://github.com/algolia/instantsearch/commit/379084cd459a0d8b0f4f2a55b0dae336cf331008))





## [8.16.2](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.16.1...instantsearch.css@8.16.2) (2026-05-26)


### Bug Fixes

* **chat:** collapse empty tool wrapper to prevent extra spacing ([#7051](https://github.com/algolia/instantsearch/issues/7051)) ([ded937f](https://github.com/algolia/instantsearch/commit/ded937fae53d6338bcccc873c3eb0ffc2f7e84f3))





# [8.16.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.15.0...instantsearch.css@8.16.0) (2026-05-05)


### Bug Fixes

* **instantsearch.css:** move select reset from shared reset to Nova theme ([#7007](https://github.com/algolia/instantsearch/issues/7007)) ([b09ebc4](https://github.com/algolia/instantsearch/commit/b09ebc46ffdf29e5206532bc2f735a766a8dbd02)), closes [#7003](https://github.com/algolia/instantsearch/issues/7003)


### Features

* **chat:** add search display tool to chat ([#6987](https://github.com/algolia/instantsearch/issues/6987)) ([b8655df](https://github.com/algolia/instantsearch/commit/b8655dfa98baade5ce0177849bac44e7a36d9ab3))





# [8.15.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.14.0...instantsearch.css@8.15.0) (2026-04-28)


### Bug Fixes

* **instantsearch.css:** skip hover styles on disabled items in Nova theme ([#6986](https://github.com/algolia/instantsearch/issues/6986)) ([a306fde](https://github.com/algolia/instantsearch/commit/a306fde67a0b816bdb5629f7d46cea6d7c710f41)), closes [#6984](https://github.com/algolia/instantsearch/issues/6984)


### Features

* **autocomplete:** replace "cancel" with a back button in detached mode ([#6942](https://github.com/algolia/instantsearch/issues/6942)) ([14f1ba7](https://github.com/algolia/instantsearch/commit/14f1ba7689194a133b4b3aa64f2b559736188d6d))
* **instantsearch.css:** share `AiModeButton` styles across themes ([#6990](https://github.com/algolia/instantsearch/issues/6990)) ([8b1cb61](https://github.com/algolia/instantsearch/commit/8b1cb61d97cb2f9f87457fadf71fe9bb6ec9618f))





# [8.14.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.13.0...instantsearch.css@8.14.0) (2026-04-21)


### Features

* **chat:** add greeting screen component ([#6965](https://github.com/algolia/instantsearch/issues/6965)) ([8797bad](https://github.com/algolia/instantsearch/commit/8797bad681f1cddb1f8e36cfbf0b78412957e7db))
* **chat:** add sidepanel layout to chat widgets ([#6923](https://github.com/algolia/instantsearch/issues/6923)) ([c127355](https://github.com/algolia/instantsearch/commit/c1273551ae4c6cb1714d95273d80cb1b83b5e6a3))
* **instantsearch.css:** add experimental Nova theme ([#6949](https://github.com/algolia/instantsearch/issues/6949)) ([5289c69](https://github.com/algolia/instantsearch/commit/5289c69229fd63ead59b717bc9b8492a73bdc239))
* **searchbox:** introduce AI Mode ([#6944](https://github.com/algolia/instantsearch/issues/6944)) ([e64c784](https://github.com/algolia/instantsearch/commit/e64c784b118d10f2606886a52f1b8dd9d6912d94))





# [8.13.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.12.0...instantsearch.css@8.13.0) (2026-03-31)


### Features

* **chat:** add inline layout to chat widgets ([#6920](https://github.com/algolia/instantsearch/issues/6920)) ([147e2af](https://github.com/algolia/instantsearch/commit/147e2af66c92f2f33a2d9fc9fd83ccee60640eb7))
* **chat:** add support for feedback ([#6945](https://github.com/algolia/instantsearch/issues/6945)) ([0034a40](https://github.com/algolia/instantsearch/commit/0034a4042cc8b4e65a1554a030be1f85b790805e))





# [8.12.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.11.0...instantsearch.css@8.12.0) (2026-03-10)


### Features

* **autocomplete:** add prompt suggestions ([#6900](https://github.com/algolia/instantsearch/issues/6900)) ([02c3cfe](https://github.com/algolia/instantsearch/commit/02c3cfe6e30b3577066250c2dcac69a695b9c7ad))





# [8.11.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.10.0...instantsearch.css@8.11.0) (2026-02-17)


### Features

* **autocomplete:** add responsive detached mode ([#6898](https://github.com/algolia/instantsearch/issues/6898)) ([ac15ace](https://github.com/algolia/instantsearch/commit/ac15acebec121c547b3517e7ac9ad81cea6ae264))





# [8.10.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.9.0...instantsearch.css@8.10.0) (2026-01-27)


### Features

* add `FilterSuggestions` widget ([#6861](https://github.com/algolia/instantsearch/issues/6861)) ([3ff224f](https://github.com/algolia/instantsearch/commit/3ff224f0c0823c47ace52306ad810a98231a8f83))
* **chat:** support prompt suggestions ([#6831](https://github.com/algolia/instantsearch/issues/6831)) ([aca8934](https://github.com/algolia/instantsearch/commit/aca8934163c047ca56db0dad679737f331efac29))





# [8.9.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.8.0...instantsearch.css@8.9.0) (2025-12-02)


### Features

* **css:** add devtools for CSS variable config ([#6809](https://github.com/algolia/instantsearch/issues/6809)) ([b5d7f91](https://github.com/algolia/instantsearch/commit/b5d7f9121c3cd9306f1143631dfd99077dbd27a0))





# [8.8.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.7.0...instantsearch.css@8.8.0) (2025-11-10)


### Features

* **autocomplete:** implement recent searches ([#6747](https://github.com/algolia/instantsearch/issues/6747)) ([630a9e6](https://github.com/algolia/instantsearch/commit/630a9e6ad407941a7bdad64448f2cced52ec0ef8))





# [8.7.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.6.0...instantsearch.css@8.7.0) (2025-11-06)


### Features

* **autocomplete:** implement styling ([#6776](https://github.com/algolia/instantsearch/issues/6776)) ([46aa79a](https://github.com/algolia/instantsearch/commit/46aa79aa20700d9c52754f09f9d45e9250237117))
* **autocomplete:** support header template for autocomplete index ([#6782](https://github.com/algolia/instantsearch/issues/6782)) ([a27123f](https://github.com/algolia/instantsearch/commit/a27123f46de052620989af72a182e48dd94c4b3e))





# [8.6.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.5.1...instantsearch.css@8.6.0) (2025-10-23)


### Bug Fixes

* **chat:** improve carousel focus outline and styling ([#6765](https://github.com/algolia/instantsearch/issues/6765)) ([f3e0396](https://github.com/algolia/instantsearch/commit/f3e0396e4d092c0632b357a8d7594bcd9e37f068))
* **chat:** prevent overscroll ([#6744](https://github.com/algolia/instantsearch/issues/6744)) ([0b57bee](https://github.com/algolia/instantsearch/commit/0b57beef56471b5c150ae2938b56fd32265a9cba))
* **chat:** use css var for font-size ([#6763](https://github.com/algolia/instantsearch/issues/6763)) ([93772c1](https://github.com/algolia/instantsearch/commit/93772c16f9b66079805f0e613441c8a31de8d956))


### Features

* **chat:** add custom toggle button support ([#6740](https://github.com/algolia/instantsearch/issues/6740)) ([ee9c31b](https://github.com/algolia/instantsearch/commit/ee9c31ba1fff7401cdc4f450cc42d070589c93fc))
* **chat:** add recommend tool ([#6746](https://github.com/algolia/instantsearch/issues/6746)) ([4108174](https://github.com/algolia/instantsearch/commit/4108174047e9a5ff81156751e2fe7b4719fa4213))
* **instantsearch-ui-components:** add `Button` component and refactor chat components ([#6734](https://github.com/algolia/instantsearch/issues/6734)) ([3b65ede](https://github.com/algolia/instantsearch/commit/3b65ede9c706b674e01bdd066e99761ae538d9b8))
* **instantsearch-ui-components:** implement chat carousel design ([#6719](https://github.com/algolia/instantsearch/issues/6719)) ([e29f0d5](https://github.com/algolia/instantsearch/commit/e29f0d56a63bee5db596e6b9918ccafa4a8112b8))
* **react-instantsearch-ui:** implement chat components design ([#6704](https://github.com/algolia/instantsearch/issues/6704)) ([dbea460](https://github.com/algolia/instantsearch/commit/dbea4600184666c913f952fcdf7a4971e89ac266))
* **ui-components:** introduce chat components ([#6678](https://github.com/algolia/instantsearch/issues/6678)) ([4967237](https://github.com/algolia/instantsearch/commit/4967237ebcc73095dd02f686b1fbb161b48b6d3e))





## [8.5.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.5.0...instantsearch.css@8.5.1) (2024-09-10)


### Bug Fixes

* **flavors:** remove mentions of angular instantsearch ([#6341](https://github.com/algolia/instantsearch/issues/6341)) ([735e8d1](https://github.com/algolia/instantsearch/commit/735e8d1bc32e5532258a5551b11650b8362013b4))





# [8.5.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.4.0...instantsearch.css@8.5.0) (2024-08-20)


### Features

* **carousel:** introduce styling for all themes ([#6313](https://github.com/algolia/instantsearch/issues/6313)) ([73b760a](https://github.com/algolia/instantsearch/commit/73b760a241e47bbd4aabb281beb38c3da169b87f))





# [8.4.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.3.0...instantsearch.css@8.4.0) (2024-07-30)


### Features

* **ui-components:** introduce `Carousel` ([#6289](https://github.com/algolia/instantsearch/issues/6289)) ([6085d11](https://github.com/algolia/instantsearch/commit/6085d110c90ebb3ce51e6afed0157f76da6996a7))





# [8.3.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.2.1...instantsearch.css@8.3.0) (2024-07-02)


### Features

* **infinite-hits:** add top banner to InfiniteHits widget ([#6243](https://github.com/algolia/instantsearch/issues/6243)) ([9287532](https://github.com/algolia/instantsearch/commit/9287532ec277da963cfddcff82f46bec50ad9a14))





## [8.2.1](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.2.0...instantsearch.css@8.2.1) (2024-06-04)

**Note:** Version bump only for package instantsearch.css





# [8.2.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.1.0...instantsearch.css@8.2.0) (2024-05-21)


### Features

* **recommend:** introduce `relatedProducts` widget ([#6154](https://github.com/algolia/instantsearch/issues/6154)) ([b8602af](https://github.com/algolia/instantsearch/commit/b8602afc042ec28158cdd70e12a01630adce11fa))
* **recommend:** introduce `TrendingItems` UI component ([#6167](https://github.com/algolia/instantsearch/issues/6167)) ([a9f6535](https://github.com/algolia/instantsearch/commit/a9f65358ce585e01b282e381f4998ad32f942a41))
* **recommend:** set up base CSS styles for `frequentlyBoughtTogether` widget ([#6118](https://github.com/algolia/instantsearch/issues/6118)) ([1f67ba2](https://github.com/algolia/instantsearch/commit/1f67ba2d83c736d7f9ad13e48a3a3a3e1a508faf))
* **recommend:** set up base CSS styles for `relatedProducts` widget ([#6148](https://github.com/algolia/instantsearch/issues/6148)) ([75a4b49](https://github.com/algolia/instantsearch/commit/75a4b495c411dc6f0d592b6d1c89656214c83028))





# [8.1.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@8.0.0...instantsearch.css@8.1.0) (2023-09-19)


version bump only





## [8.0.0](https://github.com/algolia/instantsearch/compare/instantsearch.css@7.4.5...instantsearch.css@8.0.0) (2023-01-03)

### BREAKING CHANGES

* Vendor prefixes are updated to reflect latest browser usage





See [previous releases](https://github.com/algolia/instantsearch-specs/releases).
