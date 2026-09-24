# No results → chat: findings

Goal: when a search returns nothing, make it easy to offer the chat, with the query that returned nothing as the message, without the no-results widget knowing about chat.

Branch `poc/no-results-chat` holds five proofs of concept, one commit each. Every POC has passing tests (`yarn jest poc-`, 39 tests). Later POCs revise earlier ones: C's chat hand-off was removed in E.

| POC | Commit | Library change | Tests |
| --- | --- | --- | --- |
| A: workarounds with today's APIs | `a4ed2574c` | none | `connectors/chat/__tests__/poc-no-results-a-workaround-test.ts`, `react-instantsearch-core/…/poc-no-results-a-workaround.test.tsx` |
| B: chat trigger picks its message from the search state | `3515900d2` | `connectChatTrigger`, `chatTrigger`, `<ChatTrigger>` | `connectors/chat/__tests__/poc-no-results-b-trigger-search-state-test.ts` |
| C: a `noResults` connector and widget | `5a719dcae` | new `connectNoResults`, `noResults`, `useNoResults`, `<NoResults>` | `connectors/no-results/__tests__/poc-no-results-c-connector-test.ts`, `react-instantsearch/…/poc-NoResults.test.tsx` |
| D: hide the results column on no results, without unmounting it | `8069ba38c` | new `noResultsBoundary` (JS), `<NoResultsBoundary>` (React) | `widgets/no-results/__tests__/poc-no-results-d-boundary-test.ts`, `poc-dynamic-widgets-dispose-test.ts`, `react-instantsearch/…/poc-NoResultsBoundary.test.tsx` |
| E: compose the fallback from existing widgets; `noResults` no longer knows about chat | `b5d12624f` | `connectNoResults` drops chat; boundaries get a fallback slot | `widgets/no-results/__tests__/poc-no-results-e-compose-test.ts`, `react-instantsearch/…/poc-NoResultsBoundary-compose.test.tsx` |

## Recommendation

The no-results widget is a **switch with two slots**: the results column, and a fallback made of ordinary widgets. It knows when there are no results, and nothing about what to offer. The chat is one fallback among others, wired through the chat trigger.

1. **`connectNoResults`, chat-free.** Render state: `hasNoResults`, `query` (the query that returned nothing), `hasRefinements` and `results`. It's the correct version of the check every app re-implements.
2. **Boundaries on top, in every flavor:** JS `noResultsBoundary({ widgets, fallbackWidgets })`, React `<NoResultsBoundary fallback={…}>`, and Vue slots with `v-show`. The results column is hidden, never unmounted. Fallback widgets are mounted all the time and hidden while there are results, by default.
3. **Keep B, including the `message` option on the `chatTrigger` widget.** Earlier I suggested dropping the widget option. With chat taken out of `noResults`, `chatTrigger({ floating: false, message })` is exactly what makes "ask the chat" composable in the fallback. Move the "message as a function of search state" resolution into the shared `openChat` path.
4. **Fix nested `removeWidgets` in `index` first.** It's a bug that's already on `master` (`dynamicWidgets` has it too), and the JS boundary depends on the fix. See [Flaws](#flaws-found).

```js
noResultsBoundary({
  container: '#results',
  widgets: [
    (container) => hits({ container }),
    (container) => pagination({ container }),
  ],
  fallbackWidgets: [
    (container) =>
      chatTrigger({
        container,
        floating: false,
        message: ({ results }) => results?.query,
      }),
    (container) =>
      panel({ hidden: ({ canRefine }) => !canRefine })(clearRefinements)({
        container,
      }),
  ],
});
```

```jsx
<NoResultsBoundary
  fallback={
    <>
      <ChatTrigger floating={false} message={({ results }) => results?.query} />
      <ClearRefinements />
    </>
  }
>
  <Hits />
  <Pagination />
</NoResultsBoundary>
```

## What fits in the fallback

Anything that helps the user recover. Most of it already exists and needed no change:

| Widget | Makes a request? | Notes |
| --- | --- | --- |
| `chatTrigger({ floating: false, message })` | no | Uses B's `message`. Use `({ results }) => results?.query`, not `({ query }) => query` (see flaws). |
| `clearRefinements` | no | Keeps the query by default. Shown _disabled_ when only the query failed; wrap it in `panel({ hidden: ({ canRefine }) => !canRefine })` (tested). |
| `currentRefinements` | no | Shows which filters caused it, with one-click removal. Not tested in the fallback. |
| `queryRuleCustomData` | no | Merchandised no-results banners from Rules. The data is already in the response. |
| `promptSuggestions` | yes (Agent Studio) | Suggested questions for the chat. |
| `trendingItems` / `trendingFacets` | yes (Recommend) | "Popular right now". |
| An `index` for a suggestions index, or the same index without filters ("results without your filters") | yes (a search per query) | The most useful fallback, and the most expensive to keep mounted. |

That last column decides how the fallback should be mounted (see the tradeoff below).

## Do the current workarounds work well enough?

**React: yes, mostly.** `useInstantSearch()` plus `useChatTrigger()` takes about 15 lines (POC A):

```jsx
const { results } = useInstantSearch();
const { openChat, isChatBusy } = useChatTrigger();
if (results.__isArtificial || results.nbHits > 0) return null;
return (
  <button
    disabled={isChatBusy}
    onClick={() => openChat({ message: results.query })}
  >
    Ask AI
  </button>
);
```

It has two downsides. It depends on `__isArtificial`, an internal-looking flag that everyone has to know about. And `useInstantSearch()` re-renders on every InstantSearch render.

**JS: no.** Both variants work but are awkward (POC A):

- **A1**: a custom `connectChatTrigger` renderer that reads `instantSearchInstance.mainIndex.getResults()`. The trigger connector doesn't expose results. It only has them because another widget requires a search (`connectChatTrigger` is `dependsOn: 'none'`).
- **A2**: a custom `connectHits` renderer that reaches into `instantSearchInstance.renderState[indexId].chat` and calls `setOpen` and `sendMessage` by hand. That skips `openChat`, so it also skips the busy check, the empty-message handling and the referer header.
- The built-in `hits` / `infiniteHits` `templates.empty` gets only `SearchResults`. It has no way to reach the chat or host other widgets.

**Vue: partially.** Vue InstantSearch has no chat (`createChatWidgetTests` throws "Chat is not supported in Vue InstantSearch"). `ais-state-results` covers the no-results part, and the boundary needs no chat, so Vue gets the boundary as-is.

## Why a dedicated widget is worth it

- **Everyone reimplements the same check, and it's easy to get wrong.** The e-commerce examples ship `NoResultsBoundary` (React), which checks `__isArtificial`, and `NoResults.vue`, which only checks `nbHits === 0`. The Vue version can match the placeholder results rendered before the first response.
- **Picking the right query is subtle.** `results.query` is the query that returned nothing. `helper.state.query` is what's in the search box _now_. `connectNoResults`' `query` is the failed one (tested by typing again before reading it).
- **The results column's empty states need replacing, not supplementing.** Otherwise JS `hits` prints "No results" and pagination renders disabled controls under the fallback. That's what the boundary is for.

## Hiding the results column (POC D)

### The trap: unmounting

Hiding the results column by unmounting it (`{hasNoResults ? fallback : children}`) loses state. Unmounting calls `dispose`, and e.g. `connectRefinementList`'s `dispose` removes its facet and refinement from the search state. POC D0 (JS) and the React contrast test both show it: refine a filter that returns nothing, the list unmounts, the filter is dropped, results come back, and the list remounts without the user's filter. The e-commerce example's `NoResultsBoundary` avoids this with `<div hidden>`. Every shape below hides and never unmounts.

### The shapes

| Shape | Flavor | Verdict |
| --- | --- | --- |
| D1: `panel({ hidden: ({ results }) => results.nbHits === 0 })(hits)` per widget | JS, works today | Escape hatch for scattered layouts. Repetitive, adds panel markup, nothing links it to the fallback, and `panel` renders `hidden: true` at init, so the widget is hidden until the first response (tested). |
| D2: `noResultsBoundary({ container, widgets, fallbackWidgets })`, `dynamicWidgets`-style compound | JS | **Best JS shape.** Owns its DOM, keeps children mounted. Needs the `index` fix. |
| D3: `<NoResultsBoundary fallback>{children}</NoResultsBoundary>` | React | **Straightforward.** |
| Vue: default slot + `#fallback` slot, toggled with `v-show` (not `v-if`) | Vue | Not built; same model as D3. |

Both slots hide with an inline `display: none`, not the `hidden` attribute, and are layout-transparent (`display: contents`) when visible, so children stay grid/flex items of the page layout.

**Scope the boundary to the results column only** (hits, pagination, stats, sort). The search box, filters and current refinements stay outside: they are what the user needs to recover from no results.

### What the tests confirmed works

- **D2 children join the first search, in a single request.** Children are added to the parent index from the compound's `init`. Adding the boundary after `start()` (a nested `addWidgets`) also works and batches into one search.
- **State survives a no-results round trip.** A child's search parameters (`configure({ hitsPerPage: 5 })`) survive in JS. In React, a refinement list _inside_ the boundary keeps its refinement.
- **Children stay visible before the first response,** so there's no flash of the fallback (unlike D1).
- **Pagination isn't a problem.** A page past the last one (`nbHits > 0`, empty page) isn't "no results", so pagination stays to go back. Any change that _can_ cause no results (query, refinement) already resets the page to 0, so there's no page state to lose.
- **Removing the boundary removes its children and markup.**

## Composing the fallback (POC E)

### What the tests confirmed works

- **Chat trigger in the fallback** sends the query that returned nothing, with `message: ({ results }) => results?.query`. That works in JS and React.
- **Clear refinements in the fallback** recovers from a filter that returned nothing and keeps the query.
- **`panel` already handles relevance** for fallback widgets: `panel({ hidden: ({ canRefine }) => !canRefine })(clearRefinements)` hides the button when only the query failed.
- **The connector has no chat API left** (`askChat` is gone), and the plain `<NoResults>` renders only text.

### Tradeoff: when to mount fallback widgets

Both are implemented behind `mountFallback`, and the tests measure them:

|  | `'always'` (default) | `'onNoResults'` |
| --- | --- | --- |
| Searches per no-results toggle | 1 (the query itself) | **2** in JS and React: mounting and unmounting schedule a search of their own |
| Requests made by fallback widgets | at every page load, even if there are never no results (trending items: 1 Recommend request per load) | only once no results happen; content that needs its own request should then appear a moment later (not measured) |
| Chat "no way to be opened" warning | **silenced** by a trigger that's rarely visible | still fires (arguably correct) |

Neither is right for every widget, which points to deciding **per widget**: mount eagerly when a widget adds no request of its own (chat trigger, clear/current refinements, query rule data), and lazily when it does (index widgets, `dependsOn: 'recommend'`). The boundary can tell from the widget itself (`$$type === 'ais.index'`, `dependsOn`). I haven't built or tested this rule.

## Flaws found

| Flaw | Evidence | Impact / fix |
| --- | --- | --- |
| **Nested `removeWidgets` loses the children's cleanup.** `index.removeWidgets` reduces over a snapshot of `helper.state`, so the state a child's `dispose` cleaned in a nested `removeWidgets` is overwritten by the outer call. | D2 "removing the boundary…" failed until patched. **The same bug exists on `master` in `dynamicWidgets`**: removing it leaves its children's facets in the state (`poc-dynamic-widgets-dispose-test.ts` asserts the current, buggy behavior). | Blocker for D2. The POC works around it by returning `helper.state` from `dispose`, which is still wrong if other widgets are removed in the same batch. The real fix is in `index`: let composite widgets declare their children so they are removed in the same batch. It also fixes `dynamicWidgets` and is worth doing on its own. |
| **`({ query }) => query` in the fallback sends what's typed, not what failed.** B's `query` is the current search state. | E test: type after no results, click, `'zzz shoes'` is sent. | Use `({ results }) => results?.query`. Easy to get wrong, so document it, or give B's search state a field for the last searched query. |
| **Fallback widgets decide their own relevance.** `clearRefinements` shows _disabled_ when only the query failed. | E test. | `panel({ hidden })` solves it today (tested). A boundary-level `when` per widget would duplicate `panel`. |
| **Mounting strategy is a real tradeoff** (see above). | E tests: 2 searches per toggle vs. requests on every load; the silenced chat warning. | Per-widget mounting rule, untested. |
| **Children are top-level siblings in `getWidgets()`**, not nested in the boundary. | D2 test lists `['ais.searchBox', 'ais.noResultsBoundary', 'ais.hits', 'ais.configure', 'ais.pagination']`. | Confusing for devtools, telemetry and user code walking widgets. Same as `dynamicWidgets`; the `index` change could fix both. |
| **`[hidden]` loses to any author `display` rule.** It's a UA-stylesheet rule. | D2 test: a `hidden` element with `.x { display: flex }` stays `flex`. | Fixed with inline `display: none`. An author `!important` rule would still win in browsers (jsdom doesn't model that). |
| **A search box or filter inside the results column hides itself** on no results, so the user can't recover. | D2 test. | JS compound knows its children's `$$type` and can warn in development. React children are arbitrary, so it's docs-only there. |
| **Nested index: a chat trigger in the fallback doesn't find the root chat.** | E test: boundary in `index({ indexName: 'products' })`, clicking the trigger sends nothing. | No longer the boundary's problem, but the composition's. Same limitation as `compare`: decide once how entry points find the chat. |
| **Layout constraint:** each slot's widgets must be contiguous. | By construction. | Fine for a results column; D1 covers the rest. |
| **`widgets` / `fallbackWidgets` are fixed at construction** (D2). | By construction. | Same as `dynamicWidgets`. |
| **Federated search:** the boundary only looks at its own index. | By construction. | "No results in any index" would need a different condition (e.g. over `scopedResults`). |
| **Accessibility:** the fallback appears silently, and focus inside the hidden column would be lost. | Not tested. | Announce the fallback in a live region. Focus loss is rare if search box and filters are outside. |
| **SSR / hydration (React)** | Not tested. | Server results aren't artificial, so the server should render the fallback and hydrate consistently; needs a test. |

## Gotchas found while building the POCs

- **Persisted open state breaks "toggle" triggers.** Chat open state persists in sessionStorage by default. A trigger that toggles would _close_ an already-open chat instead of sending the query. A trigger that carries a message must always open and send, never toggle. POC B's widgets do this, and a test covers it. (This leaked between tests too: always pass `persistence: false` to `connectChat` in tests.)
- **`dependsOn: 'none'`.** `chatTrigger` doesn't cause a search, so on a chat-only page B's `results` is `null`. `connectNoResults` keeps the default (it requires a search), which is correct: without a search there is nothing to be empty.
- **`Record<string, never>` as connector params** makes every param intersected with it `never`. `connectChatTrigger` gets away with it because its widget params aren't intersected; `connectNoResults` uses `Record<never, never>`.
- **Don't clear the query.** The SearchBox AI-mode button calls `refine('')` after sending. A no-results CTA shouldn't: the user still wants to see what they searched for.

## Not built, but considered

- **Auto-sending on no results (no click).** Not recommended as a default. With search-as-you-type, every prefix that returns nothing would start an agent completion. That costs money and fills the conversation with noise. If a customer wants it, the safe version is: only on submit, once per query, only when the chat is idle. It can be built on `connectNoResults` in user land.
- **Passing chat helpers into `hits` `templates.empty`.** It couples every hits widget to chat; the fallback slot keeps the coupling in the app.
- **Empty query + filters that return nothing.** The chat trigger's message is then empty, so it only opens the chat. The refinements could go along as `turnContext` (flat `Record<string, string>`, validated server-side), but that needs a format decision and a test against Agent Studio.

## What productionizing involves

- The `index` fix for nested `removeWidgets`, with the `dynamicWidgets` test flipped to the correct assertion.
- Markup in `instantsearch-ui-components` (`ais-NoResults*` classes), styles in `instantsearch.css`, and translations. The POC widgets use inline markup.
- The Vue boundary.
- Common tests in `tests/common/widgets/no-results/`, registered in all three `common-widgets.test.*` files. The POC tests are per-flavor.
- Move the "message as a function of search state" resolution into `lib/chat/openChat.ts` and use it from every entry point. Decide whether its search state should carry the last searched query.
- Decide the mounting strategy (per-widget rule or an option).
- Register `ais.noResults` / `ais.noResultsBoundary` in the widget lists, docs and showcase, and decide whether the boundary is its own widget or a `widgets` / `children` option on `noResults`.
- Naming: `noResults` vs `emptyState`.
