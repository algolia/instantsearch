# No results → chat: findings

Goal: when a search returns nothing, make it easy to offer the chat, with the query that returned nothing as the message, without the no-results widget knowing about chat.

Branch `poc/no-results-chat` holds six proofs of concept, one commit each. Every POC has passing tests (`yarn jest poc-`, 47 tests). Later POCs revise earlier ones: C's chat hand-off was removed in E, and F replaces the JS compound from D/E.

| POC | Commit | Library change | Tests |
| --- | --- | --- | --- |
| A: workarounds with today's APIs | `a4ed2574c` | none | `connectors/chat/__tests__/poc-no-results-a-workaround-test.ts`, `react-instantsearch-core/…/poc-no-results-a-workaround.test.tsx` |
| B: chat trigger picks its message from the search state | `3515900d2` | `connectChatTrigger`, `chatTrigger`, `<ChatTrigger>` | `connectors/chat/__tests__/poc-no-results-b-trigger-search-state-test.ts` |
| C: a `noResults` connector and widget | `5a719dcae` | new `connectNoResults`, `noResults`, `useNoResults`, `<NoResults>` | `connectors/no-results/__tests__/poc-no-results-c-connector-test.ts`, `react-instantsearch/…/poc-NoResults.test.tsx` |
| D: hide the results column on no results, without unmounting it | `8069ba38c` | new `noResultsBoundary` (JS), `<NoResultsBoundary>` (React) | `widgets/no-results/__tests__/poc-no-results-d-boundary-test.ts`, `poc-dynamic-widgets-dispose-test.ts`, `react-instantsearch/…/poc-NoResultsBoundary.test.tsx` |
| E: compose the fallback from existing widgets; `noResults` no longer knows about chat | `b5d12624f` | `connectNoResults` drops chat; boundaries get a fallback slot | `widgets/no-results/__tests__/poc-no-results-e-compose-test.ts`, `react-instantsearch/…/poc-NoResultsBoundary-compose.test.tsx` |
| F: JS toggles two user-authored regions instead of owning widgets | `139087d97` | new `noResultsRegions` (JS; would ship as `noResults`) | `widgets/no-results/__tests__/poc-no-results-f-regions-test.ts` |

## Recommendation

The no-results widget is a **switch between two regions**: the results column, and a fallback made of ordinary widgets and markup. It knows when there are no results, and nothing about what to offer. The chat is one fallback among others, wired through the chat trigger.

1. **`connectNoResults`, chat-free.** Render state: `hasNoResults`, `query` (the query that returned nothing), `hasRefinements` and `results`. It's the correct version of the check every app re-implements.
2. **Each flavor expresses the two regions its own way** (see [Across flavors](#across-flavors)). JS: `noResults({ content: '#results', fallback: '#no-results' })` toggles markup the user wrote, with the widgets added normally (F). React: `<NoResultsBoundary fallback={…}>{children}</NoResultsBoundary>` (D/E). Vue: a default slot and a `#fallback` slot with `v-show` (not built). In all of them the results column is hidden, never unmounted, and the fallback widgets are mounted all the time.
3. **Keep B, including the `message` option on the `chatTrigger` widget.** Earlier I suggested dropping the widget option. With chat taken out of `noResults`, `chatTrigger({ floating: false, message })` is exactly what makes "ask the chat" composable in the fallback. Move the "message as a function of search state" resolution into the shared `openChat` path.
4. **Fix nested `removeWidgets` in `index` anyway.** It's a bug that's already on `master`, in `dynamicWidgets`. F doesn't depend on it; only the E compound did. See [Flaws](#flaws-found).

```html
<main id="results">
  <h2>Results</h2>
  <div id="hits"></div>
  <div id="pagination"></div>
</main>
<section id="no-results">
  <p>Nothing found.</p>
  <div id="ask-ai"></div>
  <div id="clear"></div>
</section>
```

```js
search.addWidgets([
  noResults({ content: '#results', fallback: '#no-results' }),
  hits({ container: '#hits' }),
  pagination({ container: '#pagination' }),
  chatTrigger({
    container: '#ask-ai',
    floating: false,
    message: ({ results }) => results?.query,
  }),
  panel({ hidden: ({ canRefine }) => !canRefine })(clearRefinements)({
    container: '#clear',
  }),
]);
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
| D2/E: `noResultsBoundary({ container, widgets, fallbackWidgets })`, `dynamicWidgets`-style compound | JS | **Superseded by F.** Owns its DOM, keeps children mounted, but DOM between widgets has to be built in JS, and it needs the `index` fix. |
| F: `noResults({ content, fallback })` toggling two user-authored regions | JS | **Best JS shape.** See [POC F](#user-authored-regions-in-js-poc-f). |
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

## User-authored regions in JS (POC F)

The E compound creates its own wrappers and appends them after whatever is already in its container. A throwaway test showed where user DOM ends up on no results:

| Where the DOM is | E compound | F regions |
| --- | --- | --- |
| Static HTML already in the container (a "Results" heading) | **stays visible** | hidden with its region |
| DOM appended in a widget callback | hidden | n/a: no callbacks |

So with E, anything between widgets must be built in JS inside the widget callbacks. That goes against how JS InstantSearch pages are written: markup in HTML, each widget pointed at a selector.

F flips it. The user writes both regions in HTML and adds the widgets normally; `noResults({ content, fallback })` only toggles the two regions.

### What the tests confirmed works

- **Arbitrary DOM between widgets** (headings, dividers) hides with its region.
- **The fallback is hidden at construction,** so it doesn't flash before the first response.
- **The user's own inline `display` is restored** (e.g. `style="display: grid"` on the results region).
- **Widgets are plain siblings.** `getWidgets()` is exactly what the user added, a filter's refinement survives the no-results state, and there's no nested add/remove, so the `index` bug doesn't apply.
- **The fallback composes** a chat trigger (sends the failed query) and clear refinements, like E.
- **A development warning** fires when a built-in search box, refinement list, current refinements or clear refinements widget is found inside `content`. F checks the DOM for their `ais-*` classes, which works regardless of how the widgets were added.
- **Removing the widget while on no results** restores the results region and hides the fallback.

### Downsides

- **Mounting fallback widgets only on no results is now the user's job,** since they're ordinary widgets. Eager mounting is fine for chat trigger, clear refinements and the like. For request-heavy fallback widgets (an extra `index`, Recommend), a later `lazyWidgets` option could bring back E's `'onNoResults'` mode, with its 2-searches-per-switch cost.
- **Regions are resolved once, at construction,** like every JS widget's `container` (tested: it throws if the element isn't in the DOM yet).
- **The recovery-widget warning only knows built-in widgets,** because it matches their `ais-*` classes.
- **An author `!important` on the region's `display`** still wins over the inline `display: none`.

## Across flavors

Every shape differs between flavors, not only F. Here is what's shared and what isn't:

|  | JS (F) | React (D3/E) | Vue (not built) |
| --- | --- | --- | --- |
| Connector | `connectNoResults` | `useNoResults` | `connectNoResults` via mixin |
| Regions expressed as | two selectors to user-authored DOM | `children` + `fallback` prop | default slot + `#fallback` slot |
| Widgets inside | added separately with `addWidgets` | nested JSX | nested components |
| Hiding | inline `display` on the user's elements | inline `display` on a `display: contents` wrapper | `v-show` |

**What's shared is the part that matters:** the connector and its semantics. That covers the correct no-results check, the failed query, hiding without unmounting, two regions, a fallback made of ordinary widgets, and eager mounting. The chat hand-off (`chatTrigger` with `message`) is identical everywhere. The only difference is how each flavor expresses layout, which already differs today:

- **`dynamicWidgets`:** `widgets` callbacks in JS, `children` in React, a slot in Vue.
- **`panel`:** a widget wrapper, `panel()(widget)`, in JS; a component with header/default/footer slots in Vue; no widget at all in React.

The E compound was _closer in shape_ to React (widgets nested inside the widget), but it was worse JS: DOM built in callbacks, a composite widget that depends on the `index` fix, and children listed as siblings. Matching React's syntax isn't worth that. Matching the _concept_ is: the docs can explain "two regions, toggled, never unmounted" once, with per-flavor syntax.

For tests, cross-flavor common tests stay possible. `tests/common` already lets each flavor mount widgets its own way, so a no-results suite can assert the shared behavior: region visibility, a filter surviving, the failed query, and a chat trigger in the fallback.

## Flaws found

| Flaw | Evidence | Impact / fix |
| --- | --- | --- |
| **Nested `removeWidgets` loses the children's cleanup.** `index.removeWidgets` reduces over a snapshot of `helper.state`, so the state a child's `dispose` cleaned in a nested `removeWidgets` is overwritten by the outer call. | D2 "removing the boundary…" failed until patched. **The same bug exists on `master` in `dynamicWidgets`**: removing it leaves its children's facets in the state (`poc-dynamic-widgets-dispose-test.ts` asserts the current, buggy behavior). | Blocked the E compound; F avoids it. The POC compound works around it by returning `helper.state` from `dispose`, which is still wrong if other widgets are removed in the same batch. The real fix is in `index`: let composite widgets declare their children so they are removed in the same batch. It also fixes `dynamicWidgets` and is worth doing on its own. |
| **`({ query }) => query` in the fallback sends what's typed, not what failed.** B's `query` is the current search state. | E test: type after no results, click, `'zzz shoes'` is sent. | Use `({ results }) => results?.query`. Easy to get wrong, so document it, or give B's search state a field for the last searched query. |
| **Fallback widgets decide their own relevance.** `clearRefinements` shows _disabled_ when only the query failed. | E test. | `panel({ hidden })` solves it today (tested). A boundary-level `when` per widget would duplicate `panel`. |
| **Mounting strategy is a real tradeoff** (see above). | E tests: 2 searches per toggle vs. requests on every load; the silenced chat warning. | Per-widget mounting rule, untested. |
| **Children are top-level siblings in `getWidgets()`**, not nested in the boundary. | D2 test lists `['ais.searchBox', 'ais.noResultsBoundary', 'ais.hits', 'ais.configure', 'ais.pagination']`. | E compound only; F has no composite. |
| **`[hidden]` loses to any author `display` rule.** It's a UA-stylesheet rule. | D2 test: a `hidden` element with `.x { display: flex }` stays `flex`. | Fixed with inline `display: none`. An author `!important` rule would still win in browsers (jsdom doesn't model that). |
| **A search box or filter inside the results column hides itself** on no results, so the user can't recover. | D2 test. | F warns in development by finding built-in recovery widgets inside `content` (tested). React children are arbitrary, so it's docs-only there. |
| **Nested index: a chat trigger in the fallback doesn't find the root chat.** | E test: boundary in `index({ indexName: 'products' })`, clicking the trigger sends nothing. | No longer the boundary's problem, but the composition's. Same limitation as `compare`: decide once how entry points find the chat. |
| **Layout constraint:** each region must be contiguous. | By construction. | Fine for a results column; D1 covers the rest. F no longer restricts what's _inside_ a region. |
| **`widgets` / `fallbackWidgets` are fixed at construction** (E compound). | By construction. | Gone in F: widgets are added and removed normally. |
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

- The `index` fix for nested `removeWidgets`, with the `dynamicWidgets` test flipped to the correct assertion. It's independent of this feature now.
- Markup in `instantsearch-ui-components` (`ais-NoResults*` classes), styles in `instantsearch.css`, and translations. The POC widgets use inline markup.
- The JS `noResults({ content, fallback })` (F) as the JS widget, dropping the E compound. Decide whether it also renders a default text when neither region is given.
- The Vue boundary.
- Common tests in `tests/common/widgets/no-results/`, registered in all three `common-widgets.test.*` files. The POC tests are per-flavor.
- Move the "message as a function of search state" resolution into `lib/chat/openChat.ts` and use it from every entry point. Decide whether its search state should carry the last searched query.
- Decide whether mounting fallback widgets on demand is worth an option (`lazyWidgets` in JS, `mountFallback` in React).
- Register the widgets in the widget lists, docs and showcase. Naming across flavors: JS `noResults({ content, fallback })` vs React `<NoResultsBoundary>` / `<NoResults>`; one name everywhere would help the docs explain the shared concept.
- Naming: `noResults` vs `emptyState`.
