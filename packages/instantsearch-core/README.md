<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->

**Table of Contents** _generated with [DocToc](https://github.com/thlorenz/doctoc)_

- [instantsearch-core](#instantsearch-core)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->

# instantsearch-core

Shared implementation behind the InstantSearch flavors (`instantsearch.js`, `react-instantsearch`, `vue-instantsearch`). It is published for dependency and type resolution, but it is not intended for direct end-user use.

Install and import from your flavor package instead: each flavor re-exports this package's public API (connectors, routers, state mappings, middlewares and types).

`instantsearch-core/internal` is reserved for the first-party flavor packages. It has no stability guarantee and can change in any release.
