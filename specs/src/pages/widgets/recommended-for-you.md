---
layout: ../../layouts/WidgetLayout.astro
title: RecommendedForYou
type: widget
info: |
  The widget needs a user token, the one the events for this user were sent with. It takes `queryParameters.userToken` first, then the token of the insights middleware. Without a token, it sends no request and renders its empty state. With `insights: true`, the middleware sets an anonymous token when none is set, and the widget sends it: hide the widget for anonymous users if they shouldn't see it. With server-side rendering, pass the token in `insightsInitParams.userToken` so the server render is personalized. A token only the browser has isn't used until the next search, because hydration reuses the server render without a new request. With the default `insights` (unset), the token only comes after the first search response, on the server too: the server then sends a request with an anonymous token it generated but doesn't wait for it, so its recommendations are usually missing from the server render. The browser then requests them only after the next search. To clear the token on logout, set `queryParameters.userToken` to `undefined` when the token comes from there, or remove the insights middleware you added with `use()` by passing it to `unuse()` when it comes from the middleware. The insights client's `setUserToken` ignores an empty token. A response to a request sent before the token was cleared still renders the previous user's recommendations, so reload the page on logout if that matters.
html: |
  <section class="ais-RecommendedForYou">
    <h3 class="ais-RecommendedForYou-title">Recommended for you</h3>
    <div class="ais-RecommendedForYou-container">
      <ol class="ais-RecommendedForYou-list">
        <li class="ais-RecommendedForYou-item">
          Hit 5477500: Amazon - Fire TV Stick with Alexa Voice Remote - Black
        </li>
        <li class="ais-RecommendedForYou-item">
          Hit 4397400: Google - Chromecast - Black
        </li>
        <li class="ais-RecommendedForYou-item">
          Hit 5477500: Amazon - Fire TV Stick with Alexa Voice Remote - Black
        </li>
      </ol>
    </div>
  </section>
alt1: empty, or no user token
althtml1: |
  <section class="ais-RecommendedForYou ais-RecommendedForYou--empty">
    No results
  </section>
classes:
  - name: .ais-RecommendedForYou
    description: the root element of the widget
  - name: .ais-RecommendedForYou--empty
    description: the root element of the widget with no items, also used when there is no user token and no request is sent
  - name: .ais-RecommendedForYou-title
    description: the title heading of the widget
  - name: .ais-RecommendedForYou-container
    description: the container for the list of results
  - name: .ais-RecommendedForYou-list
    description: the list of results
  - name: .ais-RecommendedForYou-item
    description: the hit list item
options:
  - name: limit
    description: Number of recommendations to retrieve
  - name: threshold
    description: Threshold for the recommendations confidence score (between 0 and 100)
  - name: queryParameters
    description: Search parameters to send. Only `userToken`, `analytics`, `clickAnalytics`, `analyticsTags`, `filters`, `facetFilters`, `numericFilters`, `tagFilters`, `attributesToRetrieve`, `enableRules`, `ruleContexts` and `getRankingInfo` are supported. `userToken` overrides the token of the insights middleware.
  - name: escapeHTML
    description: Whether to escape HTML in the highlighted and snippeted values of the hits.
    default: true
  - name: transformItems
    description: Function which receives the items, which will be called before displaying them. Should return a new array with the same shape as the original array. Useful for mapping over the items to transform, remove or reorder them
translations:
  - name: title
    default: 'Recommended for you'
    description: The text for the header element
  - name: sliderLabel
    default: 'Recommended for you'
    description: The label for the horizontal slider
---
