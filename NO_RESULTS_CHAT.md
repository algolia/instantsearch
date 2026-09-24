# No results → chat: findings

Goal: when a search returns nothing, offer to ask the chat, with the query that returned nothing as the message.

Branch `poc/no-results-chat` holds three proofs of concept, one commit each. Every POC has passing tests (`yarn jest poc-`, 12 tests).

| POC | Commit | Library change | Files |
| --- | --- | --- | --- |
| A: workarounds with today's APIs | `a4ed2574c` | none | `connectors/chat/__tests__/poc-no-results-a-workaround-test.ts`, `react-instantsearch-core/…/poc-no-results-a-workaround.test.tsx` |
| B: chat trigger picks its message from the search state | `3515900d2` | `connectChatTrigger`, `chatTrigger`, `<ChatTrigger>` | `connectors/chat/__tests__/poc-no-results-b-trigger-search-state-test.ts` |
| C: a real `noResults` connector and widget with a chat hand-off | `5a719dcae` | new `connectNoResults`, `noResults`, `useNoResults`, `<NoResults>` | `connectors/no-results/__tests__/poc-no-results-c-connector-test.ts`, `react-instantsearch/…/poc-NoResults.test.tsx` |

## Recommendation

1. **Ship a real `noResults` connector (C), in all three flavors.** Its render state has `hasNoResults`, `query`, `hasRefinements` and `results`. When a sibling chat is mounted, it also has `askChat()`, `canAskChat` and `isChatBusy`. The JS and React widgets show an "Ask AI about '…'" button by default, but only when a chat is mounted.
2. **Keep the core of B: a message can be a function of the search state.** `openChat({ message: ({ query, results, uiState }) => … })` answers "pick from the search state". It fits every entry point, not only no results. It belongs in the shared `openChat` path so `chatTrigger`, `noResults` and any future entry point resolve it the same way. In the POC it is duplicated in two connectors.
3. **Drop the `message` option on the `chatTrigger` _widget_** unless someone asks for it. The trigger widget can't know _when_ to show itself (it has no idea there are no results), so for this use case users still need C or custom code. The connector-level function from point 2 is the part worth keeping.

With the recommended API:

```js
// JS: the empty state and its chat hand-off, in one widget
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

## What productionizing C involves

- Markup in `instantsearch-ui-components` (`createNoResultsComponent`) with `ais-NoResults*` classes, styles in `instantsearch.css`, and translations (`text`, `askChatButtonText`). The POC widgets use inline markup.
- A Vue component (no-results only, see above).
- Common tests in `tests/common/widgets/no-results/`, registered in all three `common-widgets.test.*` files. The POC tests are per-flavor.
- Move the "message as a function of search state" resolution into `lib/chat/openChat.ts` (or a sibling helper) and use it from `connectChatTrigger`, `connectNoResults` and the other entry points.
- Register `ais.noResults` in the widget lists (`widgets/index.ts`, React `all-widgets` utils) and the docs and showcase.
- Rename open question: `noResults` vs `emptyState`.
