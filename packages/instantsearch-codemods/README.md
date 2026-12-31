<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->

- [Codemods](#codemods)
  - [`rish-to-ris`](#rish-to-ris)
  - [`ris-v6-to-v7`](#ris-v6-to-v7)
  - [`is-v4-to-v5`](#is-v4-to-v5)
    - [Flavor](#flavor)
  - [`addWidget-to-addWidgets`](#addwidget-to-addwidgets)
  - [Notes](#notes)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->

## Codemods

These codemods (code transformers) can be ran with [jscodeshift](https://github.com/facebook/jscodeshift).

### `rish-to-ris`

This will replace all imports from `react-instantsearch-hooks` to their `react-instantsearch` equivalent.

```
npx @codeshift/cli --packages 'instantsearch-codemods#rish-to-ris' <path>
```

### `ris-v6-to-v7`

This will:

- Replace `react-instantsearch-dom` imports to `react-instantsearch`
- Replace prop names to their new equivalent
- Replace `translations` keys to their new equivalent if they are defined inline, otherwise it will add a TODO comment
- Add some TODO comments to help you migrate

```
npx @codeshift/cli --packages 'instantsearch-codemods#ris-v6-to-v7' <path>
```

### `is-v4-to-v5`

Migrates InstantSearch.js, React InstantSearch and Vue InstantSearch code from v4 to v5. It transforms JavaScript and TypeScript files (`.js`, `.jsx`, `.ts`, `.tsx`), not `.vue` files. It will:

- Rename removed `EXPERIMENTAL_*` APIs (`EXPERIMENTAL_autocomplete`, `EXPERIMENTAL_dynamicWidgets`, `EXPERIMENTAL_use`, `EXPERIMENTAL_isolated`, and Vue's `AisExperimentalAutocomplete`) and other renamed APIs (`getWidgetState`, `hasMapMoveSinceLastRefine`, `hasRefinements` in connector render state, deprecated helper methods like `addRefine`)
- Replace `addWidget`/`removeWidget` with `addWidgets`/`removeWidgets`
- Replace `hasNoResults` with `!canRefine` (only in files using the `hitsPerPage`, `numericMenu` or `ratingMenu` connectors, since Stats templates still have it) and `hits` with `items` for `useHits`/`useInfiniteHits`
- Replace `__hitIndex` with `__position - 1` in `hits` and `infiniteHits` item templates (and `__hitIndex + 1` with `__position`), or add a TODO comment where it can't be replaced, like when it's destructured or read through optional chaining (`hit?.__hitIndex`), where `- 1` would turn a missing hit into `NaN`. `__position` is the position in the search results, so the values differ after the first page of `hits`, or when `transformItems` filters or reorders the hits
- Replace deep imports (`instantsearch.js/es/...`) with imports from the root, renaming `history`, `simple` and `singleIndex` to `historyRouter`, `simpleStateMapping` and `singleIndexStateMapping`. In React and Vue InstantSearch code, imports from `instantsearch.js` (other than its widgets, templates, `instantsearch` and their types) move to `react-instantsearch`, `react-instantsearch-core` or `vue-instantsearch`, since React and Vue InstantSearch don't depend on `instantsearch.js` anymore. See [Flavor](#flavor) for how the package is chosen
- Replace the `instantsearch` default import with the named export, and its namespaces (`instantsearch.widgets.searchBox`, `const { hits } = instantsearch.widgets`, `instantsearch.routers.history`, `instantsearch.version`, …) with named imports. The global from the UMD build keeps its namespaces, so it's left alone
- Rename `getLocation` to `getCurrentURL` and `location` to `currentURL` in custom routers
- Pass `cleanUrlOnDispose: true` to history routers, to keep the v4 behavior, with a TODO comment to adopt the new default
- Add TODO comments where a manual change is needed (the old renderless Vue `AisAutocomplete` import, `searchFunction`, `isSearchStalled`, `escapeHTML`, range `start`, removed widgets, `routing: true`, `getInsightsAnonymousUserToken`, the `highlight`/`snippet` helpers, deep imports of internal modules, spelling out the replacement to use)

`.vue` files are not transformed, so Vue templates and script blocks (for example the `has-no-results` slot prop and `search-function` prop) need manual changes, including renaming `<ais-experimental-autocomplete>` to `<ais-autocomplete>`.

**Vue autocomplete (breaking):** `AisExperimentalAutocomplete` / `<ais-experimental-autocomplete>` is now `AisAutocomplete` / `<ais-autocomplete>` (the experimental name is removed, as in InstantSearch.js and React InstantSearch). The previous renderless `AisAutocomplete` (a slot wrapper around `connectAutocomplete` exposing `refine`, `currentRefinement` and `indices`) is removed, since the name now belongs to the full autocomplete UI. If you relied on it, build your own component with `connectAutocomplete` and `createWidgetMixin`. The codemod renames the identifier in script files and flags imports of the old `AisAutocomplete`; templates must be updated by hand.

```
npx @codeshift/cli --packages 'instantsearch-codemods#is-v4-to-v5' <path>
```

#### Flavor

A file that imports `react-instantsearch`, `react-instantsearch-core` or `vue-instantsearch` uses that package. Other files, like a `routing.js` that only imports from `instantsearch.js`, use the flavor of the closest `package.json` above them that lists one of `react-instantsearch`, `react-instantsearch-core`, `vue-instantsearch` or `instantsearch.js` (in that order, when it lists several). A file that imports the widgets, templates or `instantsearch` of InstantSearch.js (even only a type) keeps importing from `instantsearch.js`, and its connector, router and other imports stay there too.

Vue 3 code imports from `vue-instantsearch/vue3/es` and Vue 2 code from `vue-instantsearch`, following the `vue` (or `nuxt`) version of that `package.json`, and Vue 3 when it doesn't list one or its range allows both.

If no `package.json` says the flavor, or it's the wrong one, set it (`js`, `react`, `vue`, or `vue2` and `vue3` to also choose the Vue version) in the `INSTANTSEARCH_FLAVOR` environment variable. Setting it also splits the connector, router and other imports of a file that uses InstantSearch.js into that flavor, while its widgets, templates and `instantsearch` stay on `instantsearch.js`:

```
INSTANTSEARCH_FLAVOR=react npx @codeshift/cli --packages 'instantsearch-codemods#is-v4-to-v5' <path>
```

Running the transform with jscodeshift, `--flavor=react` does the same.

If a React or Vue project doesn't list `instantsearch.js` in a `package.json`, the imports that stay on it get a TODO comment, since it's not installed with React and Vue InstantSearch anymore.

### `addWidget-to-addWidgets`

This will replace all `addWidget` calls to `addWidgets` and `removeWidget` calls to `removeWidgets`.

```
npx @codeshift/cli --packages 'instantsearch-codemods#addWidget-to-addWidgets' <path>
```

### Notes

If you are using a formatter or a linter, make sure to run its autofixing after this transformation, since code can be formatted differently after it has been transformed. In our repository, that would be:

```
yarn format
```
