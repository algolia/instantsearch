# No results → chat: findings

Goal: when a search returns nothing, offer to ask the chat, with the query that returned nothing as the message.

Branch `poc/no-results-chat` holds four proofs of concept, one commit each. Every POC has passing tests (`yarn jest poc-`, 30 tests).

| POC | Commit | Library change | Files |
| --- | --- | --- | --- |
| A: workarounds with today's APIs | `a4ed2574c` | none | `connectors/chat/__tests__/poc-no-results-a-workaround-test.ts`, `react-instantsearch-core/…/poc-no-results-a-workaround.test.tsx` |
| B: chat trigger picks its message from the search state | `3515900d2` | `connectChatTrigger`, `chatTrigger`, `<ChatTrigger>` | `connectors/chat/__tests__/poc-no-results-b-trigger-search-state-test.ts` |
| C: a real `noResults` connector and widget with a chat hand-off | `5a719dcae` | new `connectNoResults`, `noResults`, `useNoResults`, `<NoResults>` | `connectors/no-results/__tests__/poc-no-results-c-connector-test.ts`, `react-instantsearch/…/poc-NoResults.test.tsx` |
| D: hide the results column on no results, without unmounting it | `8069ba38c` | new `noResultsBoundary` (JS), `<NoResultsBoundary>` (React) | `widgets/no-results/__tests__/poc-no-results-d-boundary-test.ts`, `poc-dynamic-widgets-dispose-test.ts`, `react-instantsearch/…/poc-NoResultsBoundary.test.tsx` |

## Recommendation

1. **Ship a real `noResults` connector (C), in all three flavors.** Its render state has `hasNoResults`, `query`, `hasRefinements` and `results`. When a sibling chat is mounted, it also has `askChat()`, `canAskChat` and `isChatBusy`. The JS and React widgets show an "Ask AI about '…'" button by default, but only when a chat is mounted.
   - **Its widgets are boundaries (D) around the results column,** not siblings next to it: the fallback replaces hits and pagination instead of stacking on top of their own empty states. See [Hiding the results column](#hiding-the-results-column-poc-d); the JS version depends on a fix in `index` first.
2. **Keep the core of B: a message can be a function of the search state.** `openChat({ message: ({ query, results, uiState }) => … })` answers "pick from the search state". It fits every entry point, not only no results. It belongs in the shared `openChat` path so `chatTrigger`, `noResults` and any future entry point resolve it the same way. In the POC it is duplicated in two connectors.
3. **Drop the `message` option on the `chatTrigger` _widget_** unless someone asks for it. The trigger widget can't know _when_ to show itself (it has no idea there are no results), so for this use case users still need C or custom code. The connector-level function from point 2 is the part worth keeping.

With the recommended API:

```js
// JS: a boundary around the results column (POC D)
noResultsBoundary({
  container: '#results',
  widgets: [
    (container) => hits({ container }),
    (container) => pagination({ container }),
  ],
});

// JS: just the empty state and its chat hand-off (POC C)
noResults({ container: '#no-results' });

// or custom
noResults({
  container: '#no-results',
  templates: {
    default: ({ query, canAskChat, askChat }, { html }) => html`
      <p>Nothing for “${query}”.</p>
      ${canAskChat && html`<button onClick=${() => askChat()}>Ask AI</button>`}
    `,
  },
});
```

```jsx
// React
<NoResultsBoundary>
  <Hits />
  <Pagination />
</NoResultsBoundary>;
// or just the empty state
<NoResults />;
// or
const { hasNoResults, query, askChat } = useNoResults();
askChat({
  message: ({ query }) => `I couldn't find "${query}", what do you suggest?`,
});
```

## Do the current workarounds work well enough?

**React: yes, mostly.** `useInstantSearch()` plus `useChatTrigger()` takes about 15 lines (POC A, React):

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
- The built-in `hits` / `infiniteHits` `templates.empty` gets only `SearchResults`. It has no way to reach the chat, so the obvious place for a JS user to put a CTA can't open the chat.
- Both variants hand-roll `__isArtificial`, `innerHTML` and event binding.

**Vue: not applicable yet.** Vue InstantSearch has no chat (`createChatWidgetTests` throws "Chat is not supported in Vue InstantSearch"). `ais-state-results` covers the no-results part. A Vue `connectNoResults` wrapper would still help as a plain empty-state component, and it would pick up `askChat` once Vue gets a chat.

## Why a dedicated widget is worth it

- **Everyone reimplements the same check, and it's easy to get wrong.** The e-commerce examples ship `NoResultsBoundary` (React), which checks `__isArtificial`, and `NoResults.vue`, which only checks `nbHits === 0`. The Vue version can match the placeholder results rendered before the first response. A connector puts the correct check in one place.
- **Picking the right query is subtle.** `results.query` is the query that returned nothing. `helper.state.query` is what's in the search box _now_, which may already have changed. The POC C test "askChat() sends the query that returned nothing" types again before clicking and still sends the failed query. POC B's `query` is the _current_ state query, which suits a generic trigger but not this use case.
- **Attribution comes for free.** `askChat` sends `x-algolia-referer: no-results` by default (overridable with the `referer` option). Workarounds only send it if the developer remembers to.
- **It is also useful without chat**: `hasRefinements` covers the classic "clear your filters" empty state.

## Hiding the results column (POC D)

POC C's `noResults` is a sibling. It renders on no results and leaves the other widgets alone. They then show their own empty states: JS `hits` prints "No results", pagination renders its disabled controls, and `instantsearch.css` hides none of them. POC D compares the ways to hide them.

### The trap: unmounting

Hiding the results column by unmounting it (`{hasNoResults ? fallback : children}`) loses state. Unmounting calls `dispose`, and e.g. `connectRefinementList`'s `dispose` removes its facet and refinement from the search state. POC D0 (JS) and the React contrast test both show it: refine a filter that returns nothing, the list unmounts, the filter is dropped, results come back, and the list remounts without the user's filter. The e-commerce example's `NoResultsBoundary` avoids this with `<div hidden>`. Every shape below hides and never unmounts.

### The shapes

| Shape | Flavor | Verdict |
| --- | --- | --- |
| D1: `panel({ hidden: ({ results }) => results.nbHits === 0 })(hits)` per widget | JS, works today | Escape hatch for scattered layouts. Repetitive, adds panel markup, nothing links it to the fallback, and `panel` renders `hidden: true` at init, so the widget is hidden until the first response (tested). |
| D2: `noResultsBoundary({ container, widgets: [(c) => hits({ container: c }), …] })`, `dynamicWidgets`-style compound | JS | **Best JS shape.** Owns its DOM, keeps children mounted, one fallback. Needs the `index` fix below. |
| D3: `<NoResultsBoundary fallback?>{children}</NoResultsBoundary>` | React | **Straightforward.** Children stay mounted inside one wrapper. |
| Vue: default slot + `#fallback` slot, toggled with `v-show` (not `v-if`) | Vue | Not built; same model as D3. |

D2 and D3 both hide with an inline `display: none`, not the `hidden` attribute, and are layout-transparent (`display: contents`) when visible, so children stay grid/flex items of the page layout.

**Scope the boundary to the results column only** (hits, pagination, stats, sort). The search box, filters and current refinements stay outside: they are what the user needs to recover from no results.

### What the tests confirmed works

- **D2 children join the first search, in a single request.** Children are added to the parent index from the compound's `init`. Adding the boundary after `start()` (a nested `addWidgets`) also works and batches into one search.
- **State survives a no-results round trip.** A child's search parameters (`configure({ hitsPerPage: 5 })`) survive in JS. In React, a refinement list _inside_ the boundary keeps its refinement.
- **Children stay visible before the first response,** so there's no flash of the fallback (unlike D1).
- **Pagination isn't a problem.** A page past the last one (`nbHits > 0`, empty page) isn't "no results", so pagination stays to go back. Any change that _can_ cause no results (query, refinement) already resets the page to 0, so there's no page state to lose.
- **Removing the boundary removes its children and markup.**

### Flaws found

| Flaw | Evidence | Impact / fix |
| --- | --- | --- |
| **Nested `removeWidgets` loses the children's cleanup.** `index.removeWidgets` reduces over a snapshot of `helper.state`, so the state a child's `dispose` cleaned in a nested `removeWidgets` is overwritten by the outer call. | D2 "removing the boundary…" failed until patched. **The same bug exists on `master` in `dynamicWidgets`**: removing it leaves its children's facets in the state (`poc-dynamic-widgets-dispose-test.ts` asserts the current, buggy behavior). | Blocker for D2. POC works around it by returning `helper.state` from `dispose`, which is still wrong if other widgets are removed in the same batch. The real fix is in `index`: let composite widgets declare their children so they are removed in the same batch. It also fixes `dynamicWidgets` and is worth doing on its own. |
| **Children are top-level siblings in `getWidgets()`**, not nested in the boundary. | D2 test lists `['ais.searchBox', 'ais.noResultsBoundary', 'ais.hits', 'ais.configure', 'ais.pagination']`. | Confusing for devtools, telemetry and user code walking widgets. Same as `dynamicWidgets` today; the `index` change above could fix both. |
| **`[hidden]` loses to any author `display` rule.** It's a UA-stylesheet rule. | D2 test: a `hidden` element with `.x { display: flex }` stays `flex`. | Fixed in the POC with inline `display: none`. An author `!important` rule would still win in browsers (jsdom doesn't model that). |
| **A search box or filter inside the boundary hides itself** on no results, so the user can't recover. | D2 test. | JS compound knows its children's `$$type` and can warn in development. React children are arbitrary, so it's docs-only there. |
| **Nested index: the root chat isn't found.** | D2 test: boundary in `index({ indexName: 'products' })` shows the fallback without the Ask AI button. | Same limitation as `chatTrigger` / `compare`: decide once for all entry points. |
| **Layout constraint:** D2/D3 children must be contiguous. | By construction. | Fine for a results column; D1 covers the rest. |
| **`widgets` is fixed at construction** (D2). | By construction. | Same as `dynamicWidgets`. |
| **Federated search:** the boundary only looks at its own index. | By construction. | "No results in any index" would need a different condition (e.g. over `scopedResults`). |
| **Accessibility:** the fallback appears silently, and focus inside the hidden column would be lost. | Not tested. | Announce the fallback in a live region. Focus loss is rare if search box and filters are outside. |
| **SSR / hydration (React)** | Not tested. | Server results aren't artificial, so the server should render the fallback and hydrate consistently; needs a test. |

### Conclusion

It's not obvious because neither flavor has a primitive for this. React needs a wrapper element and JS needs a composite widget, and `index` doesn't fully support composite widgets: `dynamicWidgets` already has the removal bug. The recommended order:

1. Fix nested removal in `index` (with the `dynamicWidgets` test), ideally as a small "widget with children" contract.
2. `connectNoResults` plus the boundaries: D3 React, D2 JS, Vue slots. Keep `noResults` (C) for the sibling case and document D1 for scattered layouts.
3. Dev warnings for search box / filters inside the boundary, and a live-region announcement.

## Gotchas found while building the POCs

- **Persisted open state breaks "toggle" triggers.** Chat open state persists in sessionStorage by default. A trigger that toggles would _close_ an already-open chat instead of sending the query. A trigger that carries a message must always open and send, never toggle. POC B's widgets do this, and a test covers it. (This leaked between tests too: always pass `persistence: false` to `connectChat` in tests.)
- **`dependsOn: 'none'`.** `chatTrigger` doesn't cause a search, so on a chat-only page B's `results` is `null`. `connectNoResults` keeps the default (it requires a search), which is correct: without a search there is nothing to be empty.
- **`opensChat` marker.** `noResults` should _not_ set `opensChat: true`. It only shows up conditionally, so it can't be counted as the way to open the chat, and the "chat has no way to be opened" warning should still fire.
- **Nested indices.** Like `chatTrigger` and `compare`, the chat is looked up in the _parent index's_ render state. A `noResults` inside an `<Index>` won't find a chat mounted at the root. Same limitation as today; decide once for all entry points.
- **Don't clear the query.** The SearchBox AI-mode button calls `refine('')` after sending. A no-results CTA shouldn't: the user still wants to see what they searched for.

## Not built, but considered

- **Auto-sending on no results (no click).** Not recommended as a default. With search-as-you-type, every prefix that returns nothing would start an agent completion. That costs money and fills the conversation with noise. If a customer wants it, the safe version is: only on submit, once per query, only when the chat is idle. It can be built on `connectNoResults` in user land.
- **Passing chat helpers into `hits` `templates.empty`.** It would fix the JS gap in place, but it couples every hits widget to chat. `noResults` keeps that coupling in one widget.
- **Empty query + filters that return nothing.** `askChat()` then only opens the chat, because an empty message doesn't send. The refinements could go along as `turnContext` (flat `Record<string, string>`, validated server-side), but that needs a decision on the format and should be tried against Agent Studio first.

## What productionizing C and D involves

- Markup in `instantsearch-ui-components` (`createNoResultsComponent`) with `ais-NoResults*` classes, styles in `instantsearch.css`, and translations (`text`, `askChatButtonText`). The POC widgets use inline markup.
- A Vue component (no-results only, see above).
- Common tests in `tests/common/widgets/no-results/`, registered in all three `common-widgets.test.*` files. The POC tests are per-flavor.
- Move the "message as a function of search state" resolution into `lib/chat/openChat.ts` (or a sibling helper) and use it from `connectChatTrigger`, `connectNoResults` and the other entry points.
- Register `ais.noResults` in the widget lists (`widgets/index.ts`, React `all-widgets` utils) and the docs and showcase.
- The `index` fix for nested `removeWidgets` (before D2 ships).
- Register `ais.noResultsBoundary` too, and decide whether the boundary is its own widget or a `widgets` / `children` option on `noResults`.
- Rename open question: `noResults` vs `emptyState`.
