---
layout: documentation.pug
title: Upgrade guides
---

## Upgrade to version 4

Version 4 is the Helper shipped with InstantSearch v5. It removes APIs that were deprecated in earlier versions and drops support for `algoliasearch` v3.

### `algoliasearch` v3 is no longer supported

The `algoliasearch` peer dependency range is now `>= 4 < 6`. The `ClientV3_4` type exported from `algoliasearch-helper/types/algoliasearch` is renamed to `ClientV4`.

### Removed methods

These deprecated `AlgoliaSearchHelper` methods are removed:

| Removed | Replacement |
| --- | --- |
| `addRefine` | `addDisjunctiveFacetRefinement` |
| `removeRefine` | `removeDisjunctiveFacetRefinement` |
| `addDisjunctiveRefine` | `addDisjunctiveFacetRefinement` |
| `removeDisjunctiveRefine` | `removeDisjunctiveFacetRefinement` |
| `toggleRefine` | `toggleFacetRefinement` |
| `toggleRefinement` | `toggleFacetRefinement` |
| `addExclude` | `addFacetExclusion` |
| `removeExclude` | `removeFacetExclusion` |
| `toggleExclude` | `toggleFacetExclusion` |
| `isDisjunctiveRefined` | `helper.state.isDisjunctiveFacetRefined` |
| `isTagRefined` | `helper.state.isTagRefined` |
| `containsRefinement` | `helper.state.isFacetRefined`, `isDisjunctiveFacetRefined`, `isHierarchicalFacetRefined` or `isNumericRefined` |
| `getCurrentPage` | `getPage` |
| `setCurrentPage` | `setPage` |
| `nextPage` | `setPage(helper.state.page + 1)` |
| `previousPage` | `setPage(helper.state.page - 1)` |

`searchOnce` no longer accepts a callback: use the returned promise.

### Refinements

- `helper.hasRefinements(attribute)` is removed. Check the kind of refinement on `helper.state` with `isFacetRefined`, `isDisjunctiveFacetRefined`, `isHierarchicalFacetRefined` or `isNumericRefined`.
- `helper.getRefinements(attribute)` is removed. Read the refinements from `helper.state` with `getConjunctiveRefinements`, `getDisjunctiveRefinements`, `getHierarchicalRefinement`, `getExcludeRefinements` or `getNumericRefinements`.
- `SearchResults#getRefinements()` is removed. Read the refinements from `helper.state`, or from the render state of the `currentRefinements` or `clearRefinements` widgets.
- The deprecated `SearchResults#timeoutCounts` and `SearchResults#timeoutHits` fields are removed.

### Search

- `helper.searchForFacetValues`, used by searchable refinement lists, only calls `client.search` with `type: 'facet'` requests. The `client.searchForFacetValues` and `client.initIndex` fallbacks are removed, so custom search clients must handle facet requests in `search`.
- `error` listeners receive the `Error` directly: replace `helper.on('error', ({ error }) => {})` with `helper.on('error', (error) => {})`.
- `future.persistHierarchicalRootCount` and the `persistHierarchicalRootCount` search results option are removed. The root level of a hierarchical facet always keeps its own count.

### Internals

- `@algolia/events` is replaced by an internal emitter. The public `on`, `off` and `emit` methods are unchanged.
- The internal `find`, `findIndex` and `flat` helpers are replaced by the native `Array` methods, and the IE11 polyfills are removed.
- `findAnswers` is removed; the answers widget no longer exists.

## Upgrade to version 3

We are preparing to integrate the Helper directly inside InstantSearch, and for this are making some breaking changes. If you are happy using the current version of the Helper, there's no pressing need for you to upgrade to the next version. If you want to migrate to the next version of the Helper, breaking changes are in the following places:

### Lodash

We have fully migrated away from lodash in v3. This means that there are some cases which used to accept incorrect shapes (objects where it should be arrays) will throw errors now.

### URL sync

Synchronizing to the URL is no longer a responsibility of the Helper, but instead now it's a responsibility of the routing functionality of InstantSearch. This means the following methods no longer exist:

- `algoliasearch-helper/url`
- `algoliasearchHelper.url`
- `getStateAsQueryString`
- `getConfigurationFromQueryString`
- `getForeignConfigurationInQueryString`
- `setStateFromQueryString`

### Events

The event payload now always is an object, instead of multiple arguments:

```js
helper.on('search', ({ state: SearchParameters, results: SearchResults }) => {
  //
});
helper.on(
  'change',
  ({
    state: SearchParameters,
    results: SearchResults,
    isPageReset: boolean,
  }) => {
    //
  }
);
helper.on(
  'searchForFacetValues',
  ({ state: SearchParameters, facet: string, query: string }) => {
    //
  }
);
helper.on('searchOnce', ({ state: SearchParameters }) => {
  //
});
helper.on('result', ({ results: SearchResults, state: SearchParameters }) => {
  //
});
helper.on('error', ({ error: Error }) => {
  //
});
helper.on('searchQueueEmpty', () => {
  //
});
```

### Default values

SearchParameters no longer contains a default value for the parameters, from the previous `undefined`, `""` or `0`, we now have no more values on the object by default, this means an empty SearchParameters now looks like this:

```json
{
  "facets": [],
  "disjunctiveFacets": [],
  "hierarchicalFacets": [],
  "facetsRefinements": {},
  "facetsExcludes": {},
  "disjunctiveFacetsRefinements": {},
  "numericRefinements": {},
  "tagRefinements": [],
  "hierarchicalFacetsRefinements": {}
}
```

### Errors on getters

There were multiple places in SearchParameters or SearchResults which would throw an error when e.g. a refinement is requested which isn't set up via facets. This behavior was confusing, and especially unhelpful in InstantSearch where we have situations where we try to fetch before the results are in. We chose for that reason to migrate those cases to the default response:

- `SearchResults.getFacetValues` -> undefined
- `SearchResults.getFacetStats` -> undefined
- `SearchParameters.getConjunctiveRefinements` -> []
- `SearchParameters.getDisjunctiveRefinements` -> []
- `SearchParameters.getExcludeRefinements` -> []
- `SearchParameters.getHierarchicalFacetBreadcrumb` -> []
- `SearchParameters.isFacetRefined` -> false
- `SearchParameters.isExcludeRefined` -> false
- `SearchParameters.isDisjunctiveFacetRefined` -> false
- `SearchParameters.isHierarchicalFacetRefined` -> false

### Removed methods

- `getQueryParameter` & `helper.state.getQueryParameter`

```
// With getQueryParameter
helper.getQueryParameter('hitsPerPage');

// Without getQueryParameter
helper.state.hitsPerPage;
```

- `helper.state.filter`

You need to filter the returned object yourself using e.g. `Object.fromEntries(Object.entries(helper.state).filter(/**/))`

- `helper.state.mutateMe`

- `helper.getState` -> `helper.state`

- `helper.isRefined` -> `helper.hasRefinements`
