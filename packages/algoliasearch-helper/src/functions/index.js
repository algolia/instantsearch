'use strict';

function compact(array) {
  if (!Array.isArray(array)) {
    return [];
  }

  return array.filter(Boolean);
}

// NOTE: this behaves like lodash/defaults, but doesn't mutate the target
// it also preserve keys order
function defaultsPure() {
  var sources = [].slice.call(arguments);

  return sources.reduceRight(function (acc, source) {
    Object.keys(Object(source)).forEach(function (key) {
      if (source[key] === undefined) {
        return;
      }
      if (acc[key] !== undefined) {
        // remove if already added, so that we can add it in correct order
        delete acc[key];
      }
      acc[key] = source[key];
    });
    return acc;
  }, {});
}

function escapeFacetValue(value) {
  if (typeof value !== 'string') return value;

  return value.replace(/^-/, '\\-');
}

function unescapeFacetValue(value) {
  if (typeof value !== 'string') return value;

  return value.replace(/^\\-/, '-');
}

function formatSort(sortBy, defaults) {
  var defaultInstructions = (defaults || []).map(function (sort) {
    return sort.split(':');
  });

  return sortBy.reduce(
    function preparePredicate(out, sort) {
      var sortInstruction = sort.split(':');

      var matchingDefault = defaultInstructions.find(
        function (defaultInstruction) {
          return defaultInstruction[0] === sortInstruction[0];
        }
      );

      var instruction =
        matchingDefault && sortInstruction.length === 1
          ? matchingDefault
          : sortInstruction;
      out[0].push(instruction[0]);
      out[1].push(instruction[1]);
      return out;
    },
    [[], []]
  );
}

function inherits(ctor, superCtor) {
  ctor.prototype = Object.create(superCtor.prototype, {
    constructor: {
      value: ctor,
      enumerable: false,
      writable: true,
      configurable: true,
    },
  });
}

function intersection(arr1, arr2) {
  return arr1.filter(function (value, index) {
    return (
      arr2.indexOf(value) > -1 &&
      arr1.indexOf(value) === index /* skips duplicates */
    );
  });
}

function clone(value) {
  return typeof value === 'object' && value !== null
    ? _merge(Array.isArray(value) ? [] : {}, value)
    : value;
}

function isObjectOrArrayOrFunction(value) {
  return (
    typeof value === 'function' ||
    Array.isArray(value) ||
    Object.prototype.toString.call(value) === '[object Object]'
  );
}

function _merge(target, source) {
  if (target === source) {
    return target;
  }

  // eslint-disable-next-line instantsearch/no-for-in
  for (var key in source) {
    if (
      !Object.prototype.hasOwnProperty.call(source, key) ||
      key === '__proto__' ||
      key === 'constructor'
    ) {
      // eslint-disable-next-line no-continue
      continue;
    }

    var sourceVal = source[key];
    var targetVal = target[key];

    if (sourceVal === undefined && targetVal !== undefined) {
      // eslint-disable-next-line no-continue
      continue;
    }

    if (
      isObjectOrArrayOrFunction(targetVal) &&
      isObjectOrArrayOrFunction(sourceVal)
    ) {
      target[key] = _merge(targetVal, sourceVal);
    } else {
      target[key] = clone(sourceVal);
    }
  }
  return target;
}

function merge(target) {
  if (!isObjectOrArrayOrFunction(target)) {
    target = {};
  }

  for (var i = 1, l = arguments.length; i < l; i++) {
    var source = arguments[i];

    if (isObjectOrArrayOrFunction(source)) {
      _merge(target, source);
    }
  }
  return target;
}

// NOTE: this behaves like lodash/defaults, but doesn't mutate the target
// it also keeps the highest numeric value, and the order of the keys of the
// last source: a key that already exists is updated in place, not moved
function mergeNumericMax() {
  var sources = [].slice.call(arguments);

  return sources.reduceRight(function (acc, source) {
    Object.keys(Object(source)).forEach(function (key) {
      var accValue = typeof acc[key] === 'number' ? acc[key] : 0;
      var sourceValue = source[key];

      if (sourceValue === undefined) {
        return;
      }

      if (sourceValue >= accValue) {
        acc[key] = sourceValue;
      }
    });
    return acc;
  }, {});
}

function objectHasKeys(obj) {
  return obj && Object.keys(obj).length > 0;
}

// https://github.com/babel/babel/blob/3aaafae053fa75febb3aa45d45b6f00646e30ba4/packages/babel-helpers/src/helpers.js#L604-L620
function omit(source, excluded) {
  if (source === null) return {};
  var target = {};
  Object.keys(source).forEach(function (key) {
    if (excluded.indexOf(key) < 0) target[key] = source[key];
  });
  return target;
}

function compareAscending(value, other) {
  if (value === other) return 0;
  if (value === undefined) return 1;
  if (other === undefined) return -1;
  if (value === null) return 1;
  if (other === null) return -1;
  if (value > other) return 1;
  if (value < other) return -1;
  return 0;
}

function orderBy(collection, iteratees, orders) {
  if (!Array.isArray(collection)) {
    return [];
  }

  if (!Array.isArray(orders)) {
    orders = [];
  }

  var result = collection.map(function (value, index) {
    return [
      iteratees.map(function (iteratee) {
        return value[iteratee];
      }),
      index,
      value,
    ];
  });

  result.sort(function comparer(object, other) {
    var index = -1;

    while (++index < object[0].length) {
      var res = compareAscending(object[0][index], other[0][index]);
      if (res) {
        if (index >= orders.length) {
          return res;
        }
        if (orders[index] === 'desc') {
          return -res;
        }
        return res;
      }
    }

    // This ensures a stable sort in V8 and other engines.
    // See https://bugs.chromium.org/p/v8/issues/detail?id=90 for more details.
    return object[1] - other[1];
  });

  return result.map(function (res) {
    return res[2];
  });
}

function valToNumber(v) {
  if (typeof v === 'number') {
    return v;
  } else if (typeof v === 'string') {
    return parseFloat(v);
  } else if (Array.isArray(v)) {
    return v.map(valToNumber);
  }

  throw new Error(
    'The value should be a number, a parsable string or an array of those.'
  );
}

function isValidUserToken(userToken) {
  if (userToken === null) {
    return false;
  }
  return /^[a-zA-Z0-9_-]{1,64}$/.test(userToken);
}

function sortAndMergeRecommendations(objectIDs, results, queryIDs) {
  var indexTracker = Object.create(null);

  results.forEach(function (hits) {
    hits.forEach(function (hit, index) {
      if (objectIDs.includes(hit.objectID)) return;

      var tracker = indexTracker[hit.objectID];
      if (tracker) {
        tracker[0] += index;
        tracker[1]++;
      } else {
        indexTracker[hit.objectID] = [index, 1];
      }
    });
  });

  var sortedAverageIndices = [];
  Object.keys(indexTracker).forEach(function (key) {
    var tracker = indexTracker[key];
    if (tracker[1] < 2) {
      tracker[0] += 100;
    }
    sortedAverageIndices.push([key, tracker[0] / results.length]);
  });
  sortedAverageIndices.sort(function (a, b) {
    return a[1] > b[1] ? 1 : -1;
  });

  var hitsById = Object.create(null);
  results.forEach(function (hits, resultIndex) {
    hits.forEach(function (hit) {
      if (!hitsById[hit.objectID]) {
        hitsById[hit.objectID] = [hit, queryIDs && queryIDs[resultIndex]];
      }
    });
  });

  return sortedAverageIndices.reduce(function (orderedHits, avgIndexRef) {
    var entry = hitsById[avgIndexRef[0]];
    if (!entry) return orderedHits;

    // Copied so the cached response isn't mutated.
    return orderedHits.concat(
      entry[1] ? Object.assign({}, entry[0], { __queryID: entry[1] }) : entry[0]
    );
  }, []);
}

function addRefinement(refinementList, attribute, value) {
  if (isRefined(refinementList, attribute, value)) {
    return refinementList;
  }

  var valueAsString = '' + value;

  var facetRefinement = !refinementList[attribute]
    ? [valueAsString]
    : refinementList[attribute].concat(valueAsString);

  var mod = {};

  mod[attribute] = facetRefinement;

  return defaultsPure(mod, refinementList);
}

function removeRefinement(refinementList, attribute, value) {
  // we use the "filter" form of clearRefinement, since it leaves empty values as-is
  // the form with a string will remove the attribute completely
  var valueAsString = '' + value;
  return clearRefinement(refinementList, function (v, f) {
    return attribute === f && (value === undefined || valueAsString === v);
  });
}

function toggleRefinement(refinementList, attribute, value) {
  if (value === undefined)
    throw new Error('toggleRefinement should be used with a value');

  if (isRefined(refinementList, attribute, value)) {
    return removeRefinement(refinementList, attribute, value);
  }

  return addRefinement(refinementList, attribute, value);
}

function clearRefinement(refinementList, attribute, refinementType) {
  if (attribute === undefined) {
    // return the same object if the list is already empty
    // this is mainly for tests, as it doesn't have much impact on performance
    if (!objectHasKeys(refinementList)) {
      return refinementList;
    }
    return {};
  }
  if (typeof attribute === 'string') {
    return omit(refinementList, [attribute]);
  }
  if (typeof attribute !== 'function') {
    // We return nothing if the attribute is not undefined, a string or a function,
    // as it is not a valid value for a refinement
    return undefined;
  }

  var hasChanged = false;
  var newRefinementList = {};
  Object.keys(refinementList).forEach(function (key) {
    var values = refinementList[key] || [];
    var facetList = values.filter(function (value) {
      return !attribute(value, key, refinementType);
    });
    if (facetList.length !== values.length) hasChanged = true;
    newRefinementList[key] = facetList;
  });

  return hasChanged ? newRefinementList : refinementList;
}

function isRefined(refinementList, attribute, refinementValue) {
  var refinements = refinementList[attribute];
  var containsRefinements = Boolean(refinements && refinements.length > 0);

  if (refinementValue === undefined || !containsRefinements) {
    return containsRefinements;
  }

  return refinements.indexOf('' + refinementValue) !== -1;
}

function generateTrees(state) {
  return function generate(hierarchicalFacetResult, hierarchicalFacetIndex) {
    var hierarchicalFacet = state.hierarchicalFacets[hierarchicalFacetIndex];
    var hierarchicalFacetRefinement =
      (state.hierarchicalFacetsRefinements[hierarchicalFacet.name] &&
        state.hierarchicalFacetsRefinements[hierarchicalFacet.name][0]) ||
      '';
    var hierarchicalSeparator =
      state._getHierarchicalFacetSeparator(hierarchicalFacet);
    var hierarchicalRootPath =
      state._getHierarchicalRootPath(hierarchicalFacet);
    var hierarchicalShowParentLevel =
      state._getHierarchicalShowParentLevel(hierarchicalFacet);
    var sortBy = formatSort(
      state._getHierarchicalFacetSortBy(hierarchicalFacet)
    );

    var rootExhaustive = hierarchicalFacetResult.every(function (facetResult) {
      return facetResult.exhaustive;
    });

    var generateTreeFn = generateHierarchicalTree(
      sortBy,
      hierarchicalSeparator,
      hierarchicalRootPath,
      hierarchicalShowParentLevel,
      hierarchicalFacetRefinement
    );

    var results = hierarchicalFacetResult;

    if (hierarchicalRootPath) {
      results = hierarchicalFacetResult.slice(
        hierarchicalRootPath.split(hierarchicalSeparator).length
      );
    }

    return results.reduce(generateTreeFn, {
      name: hierarchicalFacet.name,
      count: null, // root level, no count
      isRefined: true, // root level, always refined
      path: null, // root level, no path
      escapedValue: null,
      exhaustive: rootExhaustive,
      data: null,
    });
  };
}

function generateHierarchicalTree(
  sortBy,
  hierarchicalSeparator,
  hierarchicalRootPath,
  hierarchicalShowParentLevel,
  currentRefinement
) {
  return function generateTree(
    hierarchicalTree,
    hierarchicalFacetResult,
    currentHierarchicalLevel
  ) {
    var parent = hierarchicalTree;

    for (var level = 0; level < currentHierarchicalLevel; level++) {
      parent =
        parent && Array.isArray(parent.data)
          ? parent.data.find(function (subtree) {
              return subtree.isRefined;
            })
          : undefined;
    }

    // we found a refined parent, let's add current level data under it
    if (parent) {
      // filter values in case an object has multiple categories:
      //   {
      //     categories: {
      //       level0: ['beers', 'bières'],
      //       level1: ['beers > IPA', 'bières > Belges']
      //     }
      //   }
      //
      // If parent refinement is `beers`, then we do not want to have `bières > Belges`
      // showing up

      var parentPath = parent.path || hierarchicalRootPath;
      var unescapedRefinement = unescapeFacetValue(currentRefinement);
      var picked = Object.keys(hierarchicalFacetResult.data)
        .filter(function (facetValue) {
          return onlyMatchingTree(
            facetValue,
            parentPath,
            currentRefinement,
            hierarchicalSeparator,
            hierarchicalRootPath,
            hierarchicalShowParentLevel
          );
        })
        .map(function (facetValue) {
          var parts = facetValue.split(hierarchicalSeparator);
          return {
            name: parts[parts.length - 1].trim(),
            path: facetValue,
            escapedValue: escapeFacetValue(facetValue),
            count: hierarchicalFacetResult.data[facetValue],
            isRefined:
              unescapedRefinement === facetValue ||
              unescapedRefinement.indexOf(
                facetValue + hierarchicalSeparator
              ) === 0,
            exhaustive: hierarchicalFacetResult.exhaustive,
            data: null,
          };
        });

      parent.data = orderBy(picked, sortBy[0], sortBy[1]);
    }

    return hierarchicalTree;
  };
}

// eslint-disable-next-line max-params
function onlyMatchingTree(
  facetValue,
  parentPath,
  currentRefinement,
  hierarchicalSeparator,
  hierarchicalRootPath,
  hierarchicalShowParentLevel
) {
  // we want the facetValue is a child of hierarchicalRootPath
  if (
    hierarchicalRootPath &&
    (facetValue.indexOf(hierarchicalRootPath) !== 0 ||
      hierarchicalRootPath === facetValue)
  ) {
    return false;
  }

  // we always want root levels (only when there is no prefix path)
  return (
    (!hierarchicalRootPath &&
      facetValue.indexOf(hierarchicalSeparator) === -1) ||
    // if there is a rootPath, being root level mean 1 level under rootPath
    (hierarchicalRootPath &&
      facetValue.split(hierarchicalSeparator).length -
        hierarchicalRootPath.split(hierarchicalSeparator).length ===
        1) ||
    // if current refinement is a root level and current facetValue is a root level,
    // keep the facetValue
    (facetValue.indexOf(hierarchicalSeparator) === -1 &&
      currentRefinement.indexOf(hierarchicalSeparator) === -1) ||
    // currentRefinement is a child of the facet value
    currentRefinement === facetValue ||
    currentRefinement.indexOf(facetValue + hierarchicalSeparator) === 0 ||
    // facetValue is a child of the current parent, add it
    (facetValue.indexOf(parentPath + hierarchicalSeparator) === 0 &&
      (hierarchicalShowParentLevel ||
        facetValue === currentRefinement ||
        facetValue.indexOf(currentRefinement + hierarchicalSeparator) === 0))
  );
}

function EventEmitter() {}

EventEmitter.prototype.on = EventEmitter.prototype.addListener = function (
  type,
  listener
) {
  var events = this._events || (this._events = Object.create(null));
  (events[type] || (events[type] = [])).push(listener);
  return this;
};

EventEmitter.prototype.once = function (type, listener) {
  var fired = false;

  function wrapper() {
    this.removeListener(type, wrapper);
    // A listener emitting the same event can reach this wrapper again
    // through the copy of the listeners taken by the outer `emit`.
    if (!fired) {
      fired = true;
      listener.apply(this, arguments);
    }
  }

  wrapper.listener = listener;
  return this.on(type, wrapper);
};

EventEmitter.prototype.removeListener = function (type, listener) {
  var list = this._events && this._events[type];
  if (!list || !listener) return this;

  for (var i = list.length - 1; i >= 0; i--) {
    if (list[i] === listener || list[i].listener === listener) {
      list.splice(i, 1);
      break;
    }
  }

  if (!list.length) delete this._events[type];
  return this;
};

EventEmitter.prototype.removeAllListeners = function (type) {
  if (!this._events) return this;

  if (arguments.length === 0) {
    this._events = Object.create(null);
  } else {
    delete this._events[type];
  }
  return this;
};

EventEmitter.prototype.listeners = function (type) {
  var list = this._events && this._events[type];
  return list ? list.slice() : [];
};

EventEmitter.prototype.listenerCount = function (type) {
  var list = this._events && this._events[type];
  return list ? list.length : 0;
};

EventEmitter.prototype.emit = function (type) {
  var list = this.listeners(type);
  var args = [].slice.call(arguments, 1);

  if (type === 'error' && !list.length) {
    var error = args[0];
    if (error instanceof Error) throw error;
    var wrapped = new Error('Unhandled "error" event (' + error + ')');
    wrapped.context = error;
    throw wrapped;
  }

  for (var i = 0; i < list.length; i++) {
    list[i].apply(this, args);
  }
  return list.length > 0;
};

function DerivedHelper(mainHelper, fn, recommendFn) {
  this.main = mainHelper;
  this.fn = fn;
  this.recommendFn = recommendFn;
  this.lastResults = null;
  this.lastRecommendResults = null;
}

inherits(DerivedHelper, EventEmitter);

DerivedHelper.prototype.detach = function () {
  this.removeAllListeners();
  this.main.detachDerivedHelper(this);
};

DerivedHelper.prototype.getModifiedState = function (parameters) {
  return this.fn(parameters);
};

DerivedHelper.prototype.getModifiedRecommendState = function (parameters) {
  return this.recommendFn(parameters);
};

function RecommendParameters(opts) {
  opts = opts || {};
  this.params = opts.params || [];
}

RecommendParameters.prototype = {
  constructor: RecommendParameters,

  addParams: function (params) {
    var newParams = this.params.slice();

    newParams.push(params);

    return new RecommendParameters({ params: newParams });
  },

  removeParams: function (id) {
    return new RecommendParameters({
      params: this.params.filter(function (param) {
        return param.$$id !== id;
      }),
    });
  },

  addFrequentlyBoughtTogether: function (params) {
    return this.addParams(
      Object.assign({}, params, { model: 'bought-together' })
    );
  },

  addRelatedProducts: function (params) {
    return this.addParams(
      Object.assign({}, params, { model: 'related-products' })
    );
  },

  addTrendingItems: function (params) {
    return this.addParams(
      Object.assign({}, params, { model: 'trending-items' })
    );
  },

  addTrendingFacets: function (params) {
    return this.addParams(
      Object.assign({}, params, { model: 'trending-facets' })
    );
  },

  addLookingSimilar: function (params) {
    return this.addParams(
      Object.assign({}, params, { model: 'looking-similar' })
    );
  },

  addRecommendedForYou: function (params) {
    return this.addParams(
      Object.assign({}, params, { model: 'recommended-for-you' })
    );
  },

  _buildQueries: function (indexName, cache) {
    return this.params
      .filter(function (params) {
        return cache[params.$$id] === undefined;
      })
      .map(function (params) {
        var query = Object.assign({}, params, {
          indexName: indexName,
          // @TODO: remove this if it ever gets handled by the API
          threshold: params.threshold || 0,
        });
        delete query.$$id;

        return query;
      });
  },
};

function RecommendResults(state, results) {
  this._state = state;
  this._rawResults = {};

  // eslint-disable-next-line consistent-this
  var self = this;

  state.params.forEach(function (param) {
    var id = param.$$id;
    self[id] = self._rawResults[id] = results[id];
  });
}

RecommendResults.prototype = {
  constructor: RecommendResults,
};

function sortObject(obj) {
  return Object.keys(obj)
    .sort()
    .reduce(function (acc, curr) {
      acc[curr] = obj[curr];
      return acc;
    }, {});
}

function buildParams(queryParams, additionalParams) {
  return sortObject(merge({}, queryParams, additionalParams));
}

function addFilters(
  additionalParams,
  facetFilters,
  numericFilters,
  tagFilters
) {
  if (tagFilters.length > 0) additionalParams.tagFilters = tagFilters;
  if (facetFilters.length > 0) additionalParams.facetFilters = facetFilters;
  if (numericFilters.length > 0)
    additionalParams.numericFilters = numericFilters;
  return additionalParams;
}

function addSortedFacetFilters(target, facetName, facetValues, prefix) {
  (facetValues || [])
    .slice()
    .sort()
    .forEach(function (facetValue) {
      target.push(facetName + prefix + facetValue);
    });
}

function getQueries(index, state) {
  var queries = [];

  // One query for the hits
  queries.push({
    indexName: index,
    params: getHitsSearchParams(state),
  });

  // One for each disjunctive facets
  state.getRefinedDisjunctiveFacets().forEach(function (refinedFacet) {
    queries.push({
      indexName: index,
      params: getDisjunctiveFacetSearchParams(state, refinedFacet),
    });
  });

  // More to get the parent levels of the hierarchical facets when refined
  state.getRefinedHierarchicalFacets().forEach(function (refinedFacet) {
    var hierarchicalFacet = state.getHierarchicalFacetByName(refinedFacet);
    var currentRefinement = state.getHierarchicalRefinement(refinedFacet);
    var separator = state._getHierarchicalFacetSeparator(hierarchicalFacet);

    // If we are deeper than level 0 (starting from `beer > IPA`)
    // we want to get all parent values
    var segments =
      currentRefinement.length > 0 && currentRefinement[0].split(separator);
    if (segments && segments.length > 1) {
      // We generate a map of the filters we will use for our facet values queries
      var filtersMap = segments.slice(0, -1).map(function (segment, level) {
        return {
          attribute: hierarchicalFacet.attributes[level],
          value: segments.slice(0, level + 1).join(separator),
        };
      });

      // Keep facet filters unrelated to current hierarchical attributes
      function hasHierarchicalFacetFilter(value) {
        return hierarchicalFacet.attributes.indexOf(value.split(':')[0]) !== -1;
      }

      filtersMap.forEach(function (filter, level) {
        var params = getDisjunctiveFacetSearchParams(
          state,
          filter.attribute,
          level === 0
        );

        var filteredFacetFilters = (params.facetFilters || []).reduce(function (
          acc,
          facetFilter
        ) {
          if (Array.isArray(facetFilter)) {
            var filtered = facetFilter.filter(function (filterValue) {
              return !hasHierarchicalFacetFilter(filterValue);
            });

            if (filtered.length > 0) {
              acc.push(filtered);
            }
          } else if (
            typeof facetFilter === 'string' &&
            !hasHierarchicalFacetFilter(facetFilter)
          ) {
            acc.push(facetFilter);
          }

          return acc;
        }, []);

        var parent = filtersMap[level - 1];
        if (level > 0) {
          params.facetFilters = filteredFacetFilters.concat(
            parent.attribute + ':' + parent.value
          );
        } else if (filteredFacetFilters.length > 0) {
          params.facetFilters = filteredFacetFilters;
        } else {
          delete params.facetFilters;
        }

        queries.push({ indexName: index, params: params });
      });
    }
  });

  return queries;
}

function getCompositionQueries(state) {
  return [
    {
      compositionID: state.index,
      requestBody: {
        params: getCompositionHitsSearchParams(state),
      },
    },
  ];
}

function getHitsSearchParams(state) {
  var facets = state.facets
    .concat(state.disjunctiveFacets)
    .concat(getHitsHierarchicalFacetsAttributes(state))
    .sort();

  var facetFilters = getFacetFilters(state);
  var numericFilters = getNumericFilters(state);
  var tagFilters = getTagFilters(state);
  var additionalParams = {};

  if (facets.length > 0) {
    additionalParams.facets = facets.indexOf('*') > -1 ? ['*'] : facets;
  }

  addFilters(additionalParams, facetFilters, numericFilters, tagFilters);

  return buildParams(state.getQueryParams(), additionalParams);
}

function getCompositionHitsSearchParams(state) {
  var disjunctiveFacetsRefinements = state.disjunctiveFacetsRefinements;
  var facets = state.facets
    .concat(
      state.disjunctiveFacets.map(function (value) {
        if (
          disjunctiveFacetsRefinements &&
          disjunctiveFacetsRefinements[value] &&
          disjunctiveFacetsRefinements[value].length > 0
        ) {
          // only tag a disjunctiveFacet as disjunctive if it has a value selected
          // this helps avoid hitting the limit of 20 disjunctive facets in the Composition API
          return 'disjunctive(' + value + ')';
        }
        return value;
      })
    )
    .concat(getHitsHierarchicalFacetsAttributes(state))
    .sort();

  var facetFilters = getFacetFilters(state);
  var numericFilters = getNumericFilters(state);
  var tagFilters = getTagFilters(state);
  var additionalParams = {};

  if (facets.length > 0) {
    additionalParams.facets =
      facets.indexOf('*') > -1
        ? facets.filter(function (f) {
            return f === '*' || f.indexOf('disjunctive(') === 0;
          })
        : facets;
  }

  addFilters(additionalParams, facetFilters, numericFilters, tagFilters);

  var params = state.getQueryParams();

  delete params.highlightPreTag;
  delete params.highlightPostTag;
  // not a valid search parameter, it is handled in _getCompositionQueries
  delete params.index;

  return buildParams(params, additionalParams);
}

function getDisjunctiveFacetSearchParams(state, facet, hierarchicalRootLevel) {
  var facetFilters = getFacetFilters(state, facet, hierarchicalRootLevel);
  var numericFilters = getNumericFilters(state, facet);
  var tagFilters = getTagFilters(state);
  var additionalParams = {
    hitsPerPage: 0,
    page: 0,
    analytics: false,
    clickAnalytics: false,
  };

  if (tagFilters.length > 0) {
    additionalParams.tagFilters = tagFilters;
  }

  var hierarchicalFacet = state.getHierarchicalFacetByName(facet);

  if (hierarchicalFacet) {
    additionalParams.facets = getDisjunctiveHierarchicalFacetAttribute(
      state,
      hierarchicalFacet,
      hierarchicalRootLevel
    );
  } else {
    additionalParams.facets = facet;
  }

  if (numericFilters.length > 0) {
    additionalParams.numericFilters = numericFilters;
  }

  if (facetFilters.length > 0) {
    additionalParams.facetFilters = facetFilters;
  }

  return buildParams(state.getQueryParams(), additionalParams);
}

function getNumericFilters(state, facetName) {
  if (state.numericFilters) {
    return state.numericFilters;
  }

  var numericFilters = [];
  var numericRefinements = state.numericRefinements;

  Object.keys(numericRefinements).forEach(function (attribute) {
    if (facetName === attribute) return;
    var operators = numericRefinements[attribute] || {};
    Object.keys(operators).forEach(function (operator) {
      (operators[operator] || []).forEach(function (value) {
        if (Array.isArray(value)) {
          numericFilters.push(
            value.map(function (v) {
              return attribute + operator + v;
            })
          );
        } else {
          numericFilters.push(attribute + operator + value);
        }
      });
    });
  });

  return numericFilters;
}

function getTagFilters(state) {
  if (state.tagFilters) {
    return state.tagFilters;
  }

  return state.tagRefinements.join(',');
}

function getFacetFilters(state, facet, hierarchicalRootLevel) {
  var facetFilters = [];

  var facetsRefinements = state.facetsRefinements || {};
  Object.keys(facetsRefinements)
    .sort()
    .forEach(function (facetName) {
      addSortedFacetFilters(
        facetFilters,
        facetName,
        facetsRefinements[facetName],
        ':'
      );
    });

  var facetsExcludes = state.facetsExcludes || {};
  Object.keys(facetsExcludes)
    .sort()
    .forEach(function (facetName) {
      var facetValues = facetsExcludes[facetName] || [];
      facetValues.sort().forEach(function (facetValue) {
        facetFilters.push(facetName + ':-' + facetValue);
      });
    });

  var disjunctiveFacetsRefinements = state.disjunctiveFacetsRefinements || {};
  Object.keys(disjunctiveFacetsRefinements)
    .sort()
    .forEach(function (facetName) {
      var facetValues = disjunctiveFacetsRefinements[facetName] || [];
      if (facetName === facet || facetValues.length === 0) {
        return;
      }
      var orFilters = [];
      addSortedFacetFilters(orFilters, facetName, facetValues, ':');
      facetFilters.push(orFilters);
    });

  var hierarchicalFacetsRefinements = state.hierarchicalFacetsRefinements || {};
  Object.keys(hierarchicalFacetsRefinements)
    .sort()
    .forEach(function (facetName) {
      var facetValues = hierarchicalFacetsRefinements[facetName] || [];
      var facetValue = facetValues[0];

      if (facetValue === undefined) {
        return;
      }

      var hierarchicalFacet = state.getHierarchicalFacetByName(facetName);
      var separator = state._getHierarchicalFacetSeparator(hierarchicalFacet);
      var rootPath = state._getHierarchicalRootPath(hierarchicalFacet);
      var facetValueParts = facetValue.split(separator).length;
      var attributeToRefine;

      // we ask for parent facet values only when the `facet` is the current hierarchical facet
      if (facet === facetName) {
        // if we are at the root level already, no need to ask for facet values, we get them from
        // the hits query
        if (
          facetValue.indexOf(separator) === -1 ||
          (!rootPath && hierarchicalRootLevel === true) ||
          (rootPath && rootPath.split(separator).length === facetValueParts)
        ) {
          return;
        }

        if (rootPath) {
          attributeToRefine =
            hierarchicalFacet.attributes[rootPath.split(separator).length - 1];
          facetValue = rootPath;
        } else {
          attributeToRefine = hierarchicalFacet.attributes[facetValueParts - 2];
          facetValue = facetValue.slice(0, facetValue.lastIndexOf(separator));
        }
      } else {
        attributeToRefine = hierarchicalFacet.attributes[facetValueParts - 1];
      }

      if (attributeToRefine) {
        facetFilters.push([attributeToRefine + ':' + facetValue]);
      }
    });

  return facetFilters;
}

function getHitsHierarchicalFacetsAttributes(state) {
  var out = [];

  state.hierarchicalFacets.forEach(function (hierarchicalFacet) {
    var hierarchicalRefinement = state.getHierarchicalRefinement(
      hierarchicalFacet.name
    )[0];

    // if no refinement, ask for root level
    if (!hierarchicalRefinement) {
      out.push(hierarchicalFacet.attributes[0]);
      return;
    }

    var separator = state._getHierarchicalFacetSeparator(hierarchicalFacet);
    var level = hierarchicalRefinement.split(separator).length;
    out = out.concat(hierarchicalFacet.attributes.slice(0, level + 1));
  });

  return out;
}

function getDisjunctiveHierarchicalFacetAttribute(
  state,
  hierarchicalFacet,
  rootLevel
) {
  var separator = state._getHierarchicalFacetSeparator(hierarchicalFacet);
  if (rootLevel === true) {
    var rootPath = state._getHierarchicalRootPath(hierarchicalFacet);
    return [
      hierarchicalFacet.attributes[
        rootPath ? rootPath.split(separator).length : 0
      ],
    ];
  }

  var hierarchicalRefinement =
    state.getHierarchicalRefinement(hierarchicalFacet.name)[0] || '';
  // if refinement is 'beers > IPA > Flying dog',
  // then we want `facets: ['beers > IPA']` as disjunctive facet (parent level values)

  var parentLevel = hierarchicalRefinement.split(separator).length - 1;
  return hierarchicalFacet.attributes.slice(0, parentLevel + 1);
}

function getSearchForFacetQuery(facetName, query, maxFacetHits, state) {
  var stateForSearchForFacetValues = state.isDisjunctiveFacet(facetName)
    ? state.clearRefinements(facetName)
    : state;
  var additionalParams = { facetQuery: query };
  if (typeof maxFacetHits === 'number') {
    additionalParams.maxFacetHits = maxFacetHits;
  }
  return buildParams(
    getHitsSearchParams(stateForSearchForFacetValues),
    additionalParams
  );
}

function setQueryParameters(state, params) {
  return state.setQueryParameters(params);
}

/**
 * isEqual, but only for numeric refinement values, possible values:
 * - 5
 * - [5]
 * - [[5]]
 * - [[5,5],[4]]
 * @param {any} a numeric refinement value
 * @param {any} b numeric refinement value
 * @return {boolean} true if the values are equal
 */
function isEqualNumericRefinement(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length &&
      a.every(function (el, i) {
        return isEqualNumericRefinement(b[i], el);
      })
    );
  }
  return a === b;
}

/**
 * like _.find but using deep equality to be able to use it
 * to find arrays.
 * @private
 * @param {any[]} array array to search into (elements are base or array of base)
 * @param {any} searchedValue the value we're looking for (base or array of base)
 * @return {any} the searched value or undefined
 */
function findArray(array, searchedValue) {
  return array.find(function (currentValue) {
    return isEqualNumericRefinement(currentValue, searchedValue);
  });
}

/**
 * The facet list is the structure used to store the list of values used to
 * filter a single attribute.
 * @typedef {string[]} SearchParameters.FacetList
 */

/**
 * Structure to store numeric filters with the operator as the key. The supported operators
 * are `=`, `>`, `<`, `>=`, `<=` and `!=`.
 * @typedef {Object.<string, Array.<number|number[]>>} SearchParameters.OperatorList
 */

var PARAM_DEFAULTS = {
  facets: 1,
  disjunctiveFacets: 1,
  hierarchicalFacets: 1,
  facetsRefinements: 0,
  facetsExcludes: 0,
  disjunctiveFacetsRefinements: 0,
  numericRefinements: 0,
  tagRefinements: 1,
  hierarchicalFacetsRefinements: 0,
};

/**
 * SearchParameters is the data structure that contains all the information
 * usable for making a search to Algolia API. It doesn't do the search itself,
 * nor does it contains logic about the parameters.
 * It is an immutable object, therefore it has been created in a way that each
 * changes does not change the object itself but returns a copy with the
 * modification.
 * This object should probably not be instantiated outside of the helper. It will
 * be provided when needed. This object is documented for reference as you'll
 * get it from events generated by the {@link AlgoliaSearchHelper}.
 * If need be, instantiate the Helper from the factory function {@link SearchParameters.make}
 * @constructor
 * @classdesc contains all the parameters of a search
 * @param {object|SearchParameters} newParameters existing parameters or partial object
 * for the properties of a new SearchParameters
 * @see SearchParameters.make
 * @example <caption>SearchParameters of the first query in
 *   <a href="http://demos.algolia.com/instant-search-demo/">the instant search demo</a></caption>
{
   "query": "",
   "disjunctiveFacets": [
      "customerReviewCount",
      "category",
      "salePrice_range",
      "manufacturer"
  ],
   "maxValuesPerFacet": 30,
   "page": 0,
   "hitsPerPage": 10,
   "facets": [
      "type",
      "shipping"
  ]
}
 */
function SearchParameters(newParameters) {
  var params = newParameters
    ? SearchParameters._parseNumbers(newParameters)
    : {};

  if (params.userToken !== undefined && !isValidUserToken(params.userToken)) {
    // eslint-disable-next-line no-console
    console.warn(
      '[algoliasearch-helper] The `userToken` parameter is invalid. This can lead to wrong analytics.\n  - Format: [a-zA-Z0-9_-]{1,64}'
    );
  }
  /**
   * This attribute contains the list of all the conjunctive facets
   * used. This list will be added to requested facets in the
   * [facets attribute](https://www.algolia.com/doc/rest-api/search#param-facets) sent to algolia.
   * @member {string[]}
   */
  this.facets = params.facets || [];
  /**
   * This attribute contains the list of all the disjunctive facets
   * used. This list will be added to requested facets in the
   * [facets attribute](https://www.algolia.com/doc/rest-api/search#param-facets) sent to algolia.
   * @member {string[]}
   */
  this.disjunctiveFacets = params.disjunctiveFacets || [];
  /**
   * This attribute contains the list of all the hierarchical facets
   * used. This list will be added to requested facets in the
   * [facets attribute](https://www.algolia.com/doc/rest-api/search#param-facets) sent to algolia.
   * Hierarchical facets are a sub type of disjunctive facets that
   * let you filter faceted attributes hierarchically.
   * @member {string[]|object[]}
   */
  this.hierarchicalFacets = params.hierarchicalFacets || [];

  // Refinements
  /**
   * This attribute contains all the filters that need to be
   * applied on the conjunctive facets. Each facet must be properly
   * defined in the `facets` attribute.
   *
   * The key is the name of the facet, and the `FacetList` contains all
   * filters selected for the associated facet name.
   *
   * When querying algolia, the values stored in this attribute will
   * be translated into the `facetFilters` attribute.
   * @member {Object.<string, SearchParameters.FacetList>}
   */
  this.facetsRefinements = params.facetsRefinements || {};
  /**
   * This attribute contains all the filters that need to be
   * excluded from the conjunctive facets. Each facet must be properly
   * defined in the `facets` attribute.
   *
   * The key is the name of the facet, and the `FacetList` contains all
   * filters excluded for the associated facet name.
   *
   * When querying algolia, the values stored in this attribute will
   * be translated into the `facetFilters` attribute.
   * @member {Object.<string, SearchParameters.FacetList>}
   */
  this.facetsExcludes = params.facetsExcludes || {};
  /**
   * This attribute contains all the filters that need to be
   * applied on the disjunctive facets. Each facet must be properly
   * defined in the `disjunctiveFacets` attribute.
   *
   * The key is the name of the facet, and the `FacetList` contains all
   * filters selected for the associated facet name.
   *
   * When querying algolia, the values stored in this attribute will
   * be translated into the `facetFilters` attribute.
   * @member {Object.<string, SearchParameters.FacetList>}
   */
  this.disjunctiveFacetsRefinements = params.disjunctiveFacetsRefinements || {};
  /**
   * This attribute contains all the filters that need to be
   * applied on the numeric attributes.
   *
   * The key is the name of the attribute, and the value is the
   * filters to apply to this attribute.
   *
   * When querying algolia, the values stored in this attribute will
   * be translated into the `numericFilters` attribute.
   * @member {Object.<string, SearchParameters.OperatorList>}
   */
  this.numericRefinements = params.numericRefinements || {};
  /**
   * This attribute contains all the tags used to refine the query.
   *
   * When querying algolia, the values stored in this attribute will
   * be translated into the `tagFilters` attribute.
   * @member {string[]}
   */
  this.tagRefinements = params.tagRefinements || [];
  /**
   * This attribute contains all the filters that need to be
   * applied on the hierarchical facets. Each facet must be properly
   * defined in the `hierarchicalFacets` attribute.
   *
   * The key is the name of the facet, and the `FacetList` contains all
   * filters selected for the associated facet name. The FacetList values
   * are structured as a string that contain the values for each level
   * separated by the configured separator.
   *
   * When querying algolia, the values stored in this attribute will
   * be translated into the `facetFilters` attribute.
   * @member {Object.<string, SearchParameters.FacetList>}
   */
  this.hierarchicalFacetsRefinements =
    params.hierarchicalFacetsRefinements || {};
  // eslint-disable-next-line consistent-this
  var self = this;

  Object.keys(params).forEach(function (paramName) {
    if (
      SearchParameters.PARAMETERS.indexOf(paramName) === -1 &&
      params[paramName] !== undefined
    ) {
      self[paramName] = params[paramName];
    }
  });
}

/**
 * List all the properties in SearchParameters and therefore all the known Algolia properties
 * This doesn't contain any beta/hidden features.
 * @private
 */
SearchParameters.PARAMETERS = Object.keys(PARAM_DEFAULTS);

function parseNumber(value, keepInvalidString) {
  if (typeof value === 'string') {
    var parsed = parseFloat(value);
    if (isNaN(parsed)) return keepInvalidString ? value : null;
    value = parsed;
  }
  return typeof value === 'number' && !isFinite(value) ? null : value;
}

var NUMBER_KEYS = [
  'aroundPrecision',
  'aroundRadius',
  'getRankingInfo',
  'minWordSizefor2Typos',
  'minWordSizefor1Typo',
  'page',
  'maxValuesPerFacet',
  'distinct',
  'minimumAroundRadius',
  'hitsPerPage',
  'minProximity',
];

/**
 * @private
 * @param {object} partialState full or part of a state
 * @return {object} a new object with the number keys as number
 */
SearchParameters._parseNumbers = function (partialState) {
  // Do not parse numbers again in SearchParameters, they ought to be parsed already
  if (partialState instanceof SearchParameters) return partialState;

  var numbers = {};

  NUMBER_KEYS.forEach(function (key) {
    var value = partialState[key];
    var parsed = parseNumber(value, true);
    if (parsed !== value) numbers[key] = parsed;
  });

  // there's two formats of insideBoundingBox, we need to parse
  // the one which is an array of float geo rectangles
  if (Array.isArray(partialState.insideBoundingBox)) {
    numbers.insideBoundingBox = partialState.insideBoundingBox.map(
      function (geoRect) {
        return Array.isArray(geoRect)
          ? geoRect.map(function (value) {
              return parseNumber(value, false);
            })
          : geoRect;
      }
    );
  }

  if (partialState.numericRefinements) {
    var numericRefinements = {};
    Object.keys(partialState.numericRefinements).forEach(function (attribute) {
      var operators = partialState.numericRefinements[attribute] || {};
      var parsedOperators = {};
      Object.keys(operators).forEach(function (operator) {
        parsedOperators[operator] = operators[operator].map(function (value) {
          return Array.isArray(value)
            ? value.map(function (nested) {
                return parseNumber(nested, false);
              })
            : parseNumber(value, false);
        });
      });
      numericRefinements[attribute] = parsedOperators;
    });
    numbers.numericRefinements = numericRefinements;
  }

  return merge(partialState, numbers);
};

/**
 * Factory for SearchParameters
 * @param {object|SearchParameters} newParameters existing parameters or partial
 * object for the properties of a new SearchParameters
 * @return {SearchParameters} frozen instance of SearchParameters
 */
SearchParameters.make = function makeSearchParameters(newParameters) {
  var instance = new SearchParameters(newParameters);

  var hierarchicalFacets = newParameters.hierarchicalFacets || [];
  hierarchicalFacets.forEach(function (facet) {
    if (facet.rootPath) {
      var currentRefinement = instance.getHierarchicalRefinement(facet.name);

      if (
        currentRefinement.length > 0 &&
        currentRefinement[0].indexOf(facet.rootPath) !== 0
      ) {
        instance = instance.clearRefinements(facet.name);
      }

      // get it again in case it has been cleared
      currentRefinement = instance.getHierarchicalRefinement(facet.name);
      if (currentRefinement.length === 0) {
        instance = instance.toggleHierarchicalFacetRefinement(
          facet.name,
          facet.rootPath
        );
      }
    }
  });

  return instance;
};

/**
 * Validates the new parameters based on the previous state
 * @param {SearchParameters} currentState the current state
 * @param {object|SearchParameters} parameters the new parameters to set
 * @return {Error|null} Error if the modification is invalid, null otherwise
 */
SearchParameters.validate = function (currentState, parameters) {
  var params = parameters || {};

  if (
    currentState.tagFilters &&
    params.tagRefinements &&
    params.tagRefinements.length > 0
  ) {
    return new Error(
      '[Tags] Cannot switch from the managed tag API to the advanced API. It is probably ' +
        'an error, if it is really what you want, you should first clear the tags with clearTags method.'
    );
  }

  if (currentState.tagRefinements.length > 0 && params.tagFilters) {
    return new Error(
      '[Tags] Cannot switch from the advanced tag API to the managed API. It is probably ' +
        'an error, if it is not, you should first clear the tags with clearTags method.'
    );
  }

  if (
    currentState.numericFilters &&
    params.numericRefinements &&
    objectHasKeys(params.numericRefinements)
  ) {
    return new Error(
      "[Numeric filters] Can't switch from the advanced to the managed API. It" +
        ' is probably an error, if this is really what you want, you have to first' +
        ' clear the numeric filters.'
    );
  }

  if (objectHasKeys(currentState.numericRefinements) && params.numericFilters) {
    return new Error(
      "[Numeric filters] Can't switch from the managed API to the advanced. It" +
        ' is probably an error, if this is really what you want, you have to first' +
        ' clear the numeric filters.'
    );
  }

  return null;
};

SearchParameters.prototype = {
  constructor: SearchParameters,

  /**
   * Remove all refinements (disjunctive + conjunctive + excludes + numeric filters)
   * @method
   * @param {undefined|string|SearchParameters.clearCallback} [attribute] optional string or function
   * - If not given, means to clear all the filters.
   * - If `string`, means to clear all refinements for the `attribute` named filter.
   * - If `function`, means to clear all the refinements that return truthy values.
   * @return {SearchParameters} new instance with filters cleared
   */
  clearRefinements: function clearRefinements(attribute) {
    var patch = {
      numericRefinements: this._clearNumericRefinements(attribute),
      facetsRefinements: clearRefinement(
        this.facetsRefinements,
        attribute,
        'conjunctiveFacet'
      ),
      facetsExcludes: clearRefinement(
        this.facetsExcludes,
        attribute,
        'exclude'
      ),
      disjunctiveFacetsRefinements: clearRefinement(
        this.disjunctiveFacetsRefinements,
        attribute,
        'disjunctiveFacet'
      ),
      hierarchicalFacetsRefinements: clearRefinement(
        this.hierarchicalFacetsRefinements,
        attribute,
        'hierarchicalFacet'
      ),
    };
    if (
      patch.numericRefinements === this.numericRefinements &&
      patch.facetsRefinements === this.facetsRefinements &&
      patch.facetsExcludes === this.facetsExcludes &&
      patch.disjunctiveFacetsRefinements ===
        this.disjunctiveFacetsRefinements &&
      patch.hierarchicalFacetsRefinements === this.hierarchicalFacetsRefinements
    ) {
      return this;
    }
    return setQueryParameters(this, patch);
  },
  /**
   * Remove all the refined tags from the SearchParameters
   * @method
   * @return {SearchParameters} new instance with tags cleared
   */
  clearTags: function clearTags() {
    if (this.tagFilters === undefined && this.tagRefinements.length === 0)
      return this;

    return setQueryParameters(this, {
      tagFilters: undefined,
      tagRefinements: [],
    });
  },
  /**
   * Set the index.
   * @method
   * @param {string} index the index name
   * @return {SearchParameters} new instance
   */
  setIndex: function setIndex(index) {
    if (index === this.index) return this;

    return setQueryParameters(this, {
      index: index,
    });
  },
  /**
   * Query setter
   * @method
   * @param {string} newQuery value for the new query
   * @return {SearchParameters} new instance
   */
  setQuery: function setQuery(newQuery) {
    if (newQuery === this.query) return this;

    return setQueryParameters(this, {
      query: newQuery,
    });
  },
  /**
   * Page setter
   * @method
   * @param {number} newPage new page number
   * @return {SearchParameters} new instance
   */
  setPage: function setPage(newPage) {
    if (newPage === this.page) return this;

    return setQueryParameters(this, {
      page: newPage,
    });
  },
  /**
   * Facets setter
   * The facets are the simple facets, used for conjunctive (and) faceting.
   * @method
   * @param {string[]} facets all the attributes of the algolia records used for conjunctive faceting
   * @return {SearchParameters} new instance
   */
  setFacets: function setFacets(facets) {
    return setQueryParameters(this, {
      facets: facets,
    });
  },
  /**
   * Disjunctive facets setter
   * Change the list of disjunctive (or) facets the helper chan handle.
   * @method
   * @param {string[]} facets all the attributes of the algolia records used for disjunctive faceting
   * @return {SearchParameters} new instance
   */
  setDisjunctiveFacets: function setDisjunctiveFacets(facets) {
    return setQueryParameters(this, {
      disjunctiveFacets: facets,
    });
  },
  /**
   * HitsPerPage setter
   * Hits per page represents the number of hits retrieved for this query
   * @method
   * @param {number} n number of hits retrieved per page of results
   * @return {SearchParameters} new instance
   */
  setHitsPerPage: function setHitsPerPage(n) {
    if (this.hitsPerPage === n) return this;

    return setQueryParameters(this, {
      hitsPerPage: n,
    });
  },
  /**
   * typoTolerance setter
   * Set the value of typoTolerance
   * @method
   * @param {string} typoTolerance new value of typoTolerance ("true", "false", "min" or "strict")
   * @return {SearchParameters} new instance
   */
  setTypoTolerance: function setTypoTolerance(typoTolerance) {
    if (this.typoTolerance === typoTolerance) return this;

    return setQueryParameters(this, {
      typoTolerance: typoTolerance,
    });
  },
  /**
   * Add a numeric filter for a given attribute
   * When value is an array, they are combined with OR
   * When value is a single value, it will combined with AND
   * @method
   * @param {string} attribute attribute to set the filter on
   * @param {string} operator operator of the filter (possible values: =, >, >=, <, <=, !=)
   * @param {number | number[]} value value of the filter
   * @return {SearchParameters} new instance
   * @example
   * // for price = 50 or 40
   * state.addNumericRefinement('price', '=', [50, 40]);
   * @example
   * // for size = 38 and 40
   * state.addNumericRefinement('size', '=', 38);
   * state.addNumericRefinement('size', '=', 40);
   */
  addNumericRefinement: function (attribute, operator, value) {
    var val = valToNumber(value);

    if (this.isNumericRefined(attribute, operator, val)) return this;

    var mod = merge({}, this.numericRefinements);
    var attributeMod = merge({}, mod[attribute]);

    if (attributeMod[operator]) {
      // Array copy
      attributeMod[operator] = attributeMod[operator].slice();
      // Add the element. Concat can't be used here because value can be an array.
      attributeMod[operator].push(val);
    } else {
      attributeMod[operator] = [val];
    }
    mod[attribute] = attributeMod;

    return setQueryParameters(this, {
      numericRefinements: mod,
    });
  },
  /**
   * Get the list of conjunctive refinements for a single facet
   * @param {string} facetName name of the attribute used for faceting
   * @return {string[]} list of refinements
   */
  getConjunctiveRefinements: function (facetName) {
    if (!this.isConjunctiveFacet(facetName)) {
      return [];
    }
    return this.facetsRefinements[facetName] || [];
  },
  /**
   * Get the list of disjunctive refinements for a single facet
   * @param {string} facetName name of the attribute used for faceting
   * @return {string[]} list of refinements
   */
  getDisjunctiveRefinements: function (facetName) {
    if (!this.isDisjunctiveFacet(facetName)) {
      return [];
    }
    return this.disjunctiveFacetsRefinements[facetName] || [];
  },
  /**
   * Get the list of hierarchical refinements for a single facet
   * @param {string} facetName name of the attribute used for faceting
   * @return {string[]} list of refinements
   */
  getHierarchicalRefinement: function (facetName) {
    // we send an array but we currently do not support multiple
    // hierarchicalRefinements for a hierarchicalFacet
    return this.hierarchicalFacetsRefinements[facetName] || [];
  },
  /**
   * Get the list of exclude refinements for a single facet
   * @param {string} facetName name of the attribute used for faceting
   * @return {string[]} list of refinements
   */
  getExcludeRefinements: function (facetName) {
    if (!this.isConjunctiveFacet(facetName)) {
      return [];
    }
    return this.facetsExcludes[facetName] || [];
  },

  /**
   * Remove all the numeric filter for a given (attribute, operator)
   * @method
   * @param {string} attribute attribute to set the filter on
   * @param {string} [operator] operator of the filter (possible values: =, >, >=, <, <=, !=)
   * @param {number} [number] the value to be removed
   * @return {SearchParameters} new instance
   */
  removeNumericRefinement: function (attribute, operator, number) {
    if (!this.isNumericRefined(attribute, operator, number)) return this;

    var predicate;
    if (number !== undefined) {
      var parsedNumber = valToNumber(number);
      predicate = function (value, key) {
        return (
          key === attribute &&
          value.op === operator &&
          isEqualNumericRefinement(value.val, parsedNumber)
        );
      };
    } else if (operator !== undefined) {
      predicate = function (value, key) {
        return key === attribute && value.op === operator;
      };
    } else {
      predicate = function (value, key) {
        return key === attribute;
      };
    }

    return setQueryParameters(this, {
      numericRefinements: this._clearNumericRefinements(predicate),
    });
  },
  /**
   * Get the list of numeric refinements for a single facet
   * @param {string} facetName name of the attribute used for faceting
   * @return {SearchParameters.OperatorList} list of refinements
   */
  getNumericRefinements: function (facetName) {
    return this.numericRefinements[facetName] || {};
  },
  /**
   * Return the current refinement for the (attribute, operator)
   * @param {string} attribute attribute in the record
   * @param {string} operator operator applied on the refined values
   * @return {Array.<number|number[]>} refined values
   */
  getNumericRefinement: function (attribute, operator) {
    return (
      this.numericRefinements[attribute] &&
      this.numericRefinements[attribute][operator]
    );
  },
  /**
   * Clear numeric filters.
   * @method
   * @private
   * @param {string|SearchParameters.clearCallback} [attribute] optional string or function
   * - If not given, means to clear all the filters.
   * - If `string`, means to clear all refinements for the `attribute` named filter.
   * - If `function`, means to clear all the refinements that return truthy values.
   * @return {Object.<string, OperatorList>} new numeric refinements
   */
  _clearNumericRefinements: function _clearNumericRefinements(attribute) {
    if (attribute === undefined) {
      return objectHasKeys(this.numericRefinements)
        ? {}
        : this.numericRefinements;
    }
    if (typeof attribute === 'string') {
      return omit(this.numericRefinements, [attribute]);
    }
    if (typeof attribute !== 'function') {
      // We return nothing if the attribute is not undefined, a string or a function,
      // as it is not a valid value for a refinement
      return undefined;
    }

    var hasChanged = false;
    var numericRefinements = this.numericRefinements;
    var newNumericRefinements = {};
    Object.keys(numericRefinements).forEach(function (key) {
      var operators = numericRefinements[key] || {};
      var operatorList = {};
      Object.keys(operators).forEach(function (operator) {
        var values = operators[operator] || [];
        var outValues = values.filter(function (value) {
          return !attribute({ val: value, op: operator }, key, 'numeric');
        });
        if (outValues.length !== values.length) hasChanged = true;
        operatorList[operator] = outValues;
      });
      newNumericRefinements[key] = operatorList;
    });

    return hasChanged ? newNumericRefinements : numericRefinements;
  },
  /**
   * Add a facet to the facets attribute of the helper configuration, if it
   * isn't already present.
   * @method
   * @param {string} facet facet name to add
   * @return {SearchParameters} new instance
   */
  addFacet: function addFacet(facet) {
    if (this.isConjunctiveFacet(facet)) {
      return this;
    }

    return setQueryParameters(this, {
      facets: this.facets.concat([facet]),
    });
  },
  /**
   * Add a disjunctive facet to the disjunctiveFacets attribute of the helper
   * configuration, if it isn't already present.
   * @method
   * @param {string} facet disjunctive facet name to add
   * @return {SearchParameters} new instance
   */
  addDisjunctiveFacet: function addDisjunctiveFacet(facet) {
    if (this.isDisjunctiveFacet(facet)) {
      return this;
    }

    return setQueryParameters(this, {
      disjunctiveFacets: this.disjunctiveFacets.concat([facet]),
    });
  },
  /**
   * Add a hierarchical facet to the hierarchicalFacets attribute of the helper
   * configuration.
   * @method
   * @param {object} hierarchicalFacet hierarchical facet to add
   * @return {SearchParameters} new instance
   * @throws will throw an error if a hierarchical facet with the same name was already declared
   */
  addHierarchicalFacet: function addHierarchicalFacet(hierarchicalFacet) {
    if (this.isHierarchicalFacet(hierarchicalFacet.name)) {
      throw new Error(
        'Cannot declare two hierarchical facets with the same name: `' +
          hierarchicalFacet.name +
          '`'
      );
    }

    return setQueryParameters(this, {
      hierarchicalFacets: this.hierarchicalFacets.concat([hierarchicalFacet]),
    });
  },
  /**
   * Add a refinement on a "normal" facet
   * @method
   * @param {string} facet attribute to apply the faceting on
   * @param {string} value value of the attribute (will be converted to string)
   * @return {SearchParameters} new instance
   */
  addFacetRefinement: function addFacetRefinement(facet, value) {
    if (!this.isConjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the facets attribute of the helper configuration'
      );
    }
    if (isRefined(this.facetsRefinements, facet, value)) return this;

    return setQueryParameters(this, {
      facetsRefinements: addRefinement(this.facetsRefinements, facet, value),
    });
  },
  /**
   * Exclude a value from a "normal" facet
   * @method
   * @param {string} facet attribute to apply the exclusion on
   * @param {string} value value of the attribute (will be converted to string)
   * @return {SearchParameters} new instance
   */
  addExcludeRefinement: function addExcludeRefinement(facet, value) {
    if (!this.isConjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the facets attribute of the helper configuration'
      );
    }
    if (isRefined(this.facetsExcludes, facet, value)) return this;

    return setQueryParameters(this, {
      facetsExcludes: addRefinement(this.facetsExcludes, facet, value),
    });
  },
  /**
   * Adds a refinement on a disjunctive facet.
   * @method
   * @param {string} facet attribute to apply the faceting on
   * @param {string} value value of the attribute (will be converted to string)
   * @return {SearchParameters} new instance
   */
  addDisjunctiveFacetRefinement: function addDisjunctiveFacetRefinement(
    facet,
    value
  ) {
    if (!this.isDisjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the disjunctiveFacets attribute of the helper configuration'
      );
    }

    if (isRefined(this.disjunctiveFacetsRefinements, facet, value)) return this;

    return setQueryParameters(this, {
      disjunctiveFacetsRefinements: addRefinement(
        this.disjunctiveFacetsRefinements,
        facet,
        value
      ),
    });
  },
  /**
   * addTagRefinement adds a tag to the list used to filter the results
   * @param {string} tag tag to be added
   * @return {SearchParameters} new instance
   */
  addTagRefinement: function addTagRefinement(tag) {
    if (this.isTagRefined(tag)) return this;

    var modification = {
      tagRefinements: this.tagRefinements.concat(tag),
    };

    return setQueryParameters(this, modification);
  },
  /**
   * Remove a facet from the facets attribute of the helper configuration, if it
   * is present.
   * @method
   * @param {string} facet facet name to remove
   * @return {SearchParameters} new instance
   */
  removeFacet: function removeFacet(facet) {
    if (!this.isConjunctiveFacet(facet)) {
      return this;
    }

    return this.clearRefinements(facet).setQueryParameters({
      facets: this.facets.filter(function (f) {
        return f !== facet;
      }),
    });
  },
  /**
   * Remove a disjunctive facet from the disjunctiveFacets attribute of the
   * helper configuration, if it is present.
   * @method
   * @param {string} facet disjunctive facet name to remove
   * @return {SearchParameters} new instance
   */
  removeDisjunctiveFacet: function removeDisjunctiveFacet(facet) {
    if (!this.isDisjunctiveFacet(facet)) {
      return this;
    }

    return this.clearRefinements(facet).setQueryParameters({
      disjunctiveFacets: this.disjunctiveFacets.filter(function (f) {
        return f !== facet;
      }),
    });
  },
  /**
   * Remove a hierarchical facet from the hierarchicalFacets attribute of the
   * helper configuration, if it is present.
   * @method
   * @param {string} facet hierarchical facet name to remove
   * @return {SearchParameters} new instance
   */
  removeHierarchicalFacet: function removeHierarchicalFacet(facet) {
    if (!this.isHierarchicalFacet(facet)) {
      return this;
    }

    return this.clearRefinements(facet).setQueryParameters({
      hierarchicalFacets: this.hierarchicalFacets.filter(function (f) {
        return f.name !== facet;
      }),
    });
  },
  /**
   * Remove a refinement set on facet. If a value is provided, it will clear the
   * refinement for the given value, otherwise it will clear all the refinement
   * values for the faceted attribute.
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {string} [value] value used to filter
   * @return {SearchParameters} new instance
   */
  removeFacetRefinement: function removeFacetRefinement(facet, value) {
    if (!this.isConjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the facets attribute of the helper configuration'
      );
    }
    if (!isRefined(this.facetsRefinements, facet, value)) return this;

    return setQueryParameters(this, {
      facetsRefinements: removeRefinement(this.facetsRefinements, facet, value),
    });
  },
  /**
   * Remove a negative refinement on a facet
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {string} value value used to filter
   * @return {SearchParameters} new instance
   */
  removeExcludeRefinement: function removeExcludeRefinement(facet, value) {
    if (!this.isConjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the facets attribute of the helper configuration'
      );
    }
    if (!isRefined(this.facetsExcludes, facet, value)) return this;

    return setQueryParameters(this, {
      facetsExcludes: removeRefinement(this.facetsExcludes, facet, value),
    });
  },
  /**
   * Remove a refinement on a disjunctive facet
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {string} value value used to filter
   * @return {SearchParameters} new instance
   */
  removeDisjunctiveFacetRefinement: function removeDisjunctiveFacetRefinement(
    facet,
    value
  ) {
    if (!this.isDisjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the disjunctiveFacets attribute of the helper configuration'
      );
    }
    if (!isRefined(this.disjunctiveFacetsRefinements, facet, value))
      return this;

    return setQueryParameters(this, {
      disjunctiveFacetsRefinements: removeRefinement(
        this.disjunctiveFacetsRefinements,
        facet,
        value
      ),
    });
  },
  /**
   * Remove a tag from the list of tag refinements
   * @method
   * @param {string} tag the tag to remove
   * @return {SearchParameters} new instance
   */
  removeTagRefinement: function removeTagRefinement(tag) {
    if (!this.isTagRefined(tag)) return this;

    var modification = {
      tagRefinements: this.tagRefinements.filter(function (t) {
        return t !== tag;
      }),
    };

    return setQueryParameters(this, modification);
  },
  /**
   * Generic toggle refinement method to use with facet, disjunctive facets
   * and hierarchical facets
   * @param  {string} facet the facet to refine
   * @param  {string} value the associated value
   * @return {SearchParameters} new instance
   * @throws will throw an error if the facet is not declared in the settings of the helper
   */
  toggleFacetRefinement: function toggleFacetRefinement(facet, value) {
    if (this.isHierarchicalFacet(facet)) {
      return this.toggleHierarchicalFacetRefinement(facet, value);
    }
    if (this.isConjunctiveFacet(facet)) {
      return this.toggleConjunctiveFacetRefinement(facet, value);
    }
    if (this.isDisjunctiveFacet(facet)) {
      return this.toggleDisjunctiveFacetRefinement(facet, value);
    }

    throw new Error(
      'Cannot refine the undeclared facet ' +
        facet +
        '; it should be added to the helper options facets, disjunctiveFacets or hierarchicalFacets'
    );
  },
  /**
   * Switch the refinement applied over a facet/value
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {value} value value used for filtering
   * @return {SearchParameters} new instance
   */
  toggleConjunctiveFacetRefinement: function toggleConjunctiveFacetRefinement(
    facet,
    value
  ) {
    if (!this.isConjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the facets attribute of the helper configuration'
      );
    }

    return setQueryParameters(this, {
      facetsRefinements: toggleRefinement(this.facetsRefinements, facet, value),
    });
  },
  /**
   * Switch the refinement applied over a facet/value
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {value} value value used for filtering
   * @return {SearchParameters} new instance
   */
  toggleExcludeFacetRefinement: function toggleExcludeFacetRefinement(
    facet,
    value
  ) {
    if (!this.isConjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the facets attribute of the helper configuration'
      );
    }

    return setQueryParameters(this, {
      facetsExcludes: toggleRefinement(this.facetsExcludes, facet, value),
    });
  },
  /**
   * Switch the refinement applied over a facet/value
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {value} value value used for filtering
   * @return {SearchParameters} new instance
   */
  toggleDisjunctiveFacetRefinement: function toggleDisjunctiveFacetRefinement(
    facet,
    value
  ) {
    if (!this.isDisjunctiveFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the disjunctiveFacets attribute of the helper configuration'
      );
    }

    return setQueryParameters(this, {
      disjunctiveFacetsRefinements: toggleRefinement(
        this.disjunctiveFacetsRefinements,
        facet,
        value
      ),
    });
  },
  /**
   * Switch the refinement applied over a facet/value
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {value} value value used for filtering
   * @return {SearchParameters} new instance
   */
  toggleHierarchicalFacetRefinement: function toggleHierarchicalFacetRefinement(
    facet,
    value
  ) {
    if (!this.isHierarchicalFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the hierarchicalFacets attribute of the helper configuration'
      );
    }

    var separator = this._getHierarchicalFacetSeparator(
      this.getHierarchicalFacetByName(facet)
    );

    var mod = {};

    var currentRefinements = this.hierarchicalFacetsRefinements[facet];
    var upOneOrMultipleLevel =
      currentRefinements !== undefined &&
      currentRefinements.length > 0 &&
      // remove current refinement:
      // refinement was 'beer > IPA', call is toggleFacetRefinement('beer > IPA'), refinement should be `beer`
      (currentRefinements[0] === value ||
        // remove a parent refinement of the current refinement:
        //  - refinement was 'beer > IPA > Flying dog'
        //  - call is toggleFacetRefinement('beer > IPA')
        //  - refinement should be `beer`
        currentRefinements[0].indexOf(value + separator) === 0);

    if (upOneOrMultipleLevel) {
      if (value.indexOf(separator) === -1) {
        // go back to root level
        mod[facet] = [];
      } else {
        mod[facet] = [value.slice(0, value.lastIndexOf(separator))];
      }
    } else {
      mod[facet] = [value];
    }

    return setQueryParameters(this, {
      hierarchicalFacetsRefinements: defaultsPure(
        mod,
        this.hierarchicalFacetsRefinements
      ),
    });
  },

  /**
   * Adds a refinement on a hierarchical facet.
   * @param {string} facet the facet name
   * @param {string} path the hierarchical facet path
   * @return {SearchParameter} the new state
   * @throws Error if the facet is not defined or if the facet is refined
   */
  addHierarchicalFacetRefinement: function (facet, path) {
    if (this.isHierarchicalFacetRefined(facet)) {
      throw new Error(facet + ' is already refined.');
    }
    if (!this.isHierarchicalFacet(facet)) {
      throw new Error(
        facet +
          ' is not defined in the hierarchicalFacets attribute of the helper configuration.'
      );
    }
    var mod = {};
    mod[facet] = [path];
    return setQueryParameters(this, {
      hierarchicalFacetsRefinements: defaultsPure(
        mod,
        this.hierarchicalFacetsRefinements
      ),
    });
  },

  /**
   * Removes the refinement set on a hierarchical facet.
   * @param {string} facet the facet name
   * @return {SearchParameter} the new state
   * @throws Error if the facet is not defined or if the facet is not refined
   */
  removeHierarchicalFacetRefinement: function (facet) {
    if (!this.isHierarchicalFacetRefined(facet)) {
      return this;
    }
    var mod = {};
    mod[facet] = [];
    return setQueryParameters(this, {
      hierarchicalFacetsRefinements: defaultsPure(
        mod,
        this.hierarchicalFacetsRefinements
      ),
    });
  },
  /**
   * Switch the tag refinement
   * @method
   * @param {string} tag the tag to remove or add
   * @return {SearchParameters} new instance
   */
  toggleTagRefinement: function toggleTagRefinement(tag) {
    if (this.isTagRefined(tag)) {
      return this.removeTagRefinement(tag);
    }

    return this.addTagRefinement(tag);
  },
  /**
   * Test if the facet name is from one of the disjunctive facets
   * @method
   * @param {string} facet facet name to test
   * @return {boolean} true if facet is a disjunctive facet
   */
  isDisjunctiveFacet: function (facet) {
    return this.disjunctiveFacets.indexOf(facet) > -1;
  },
  /**
   * Test if the facet name is from one of the hierarchical facets
   * @method
   * @param {string} facetName facet name to test
   * @return {boolean} true if facetName is a hierarchical facet
   */
  isHierarchicalFacet: function (facetName) {
    return this.getHierarchicalFacetByName(facetName) !== undefined;
  },
  /**
   * Test if the facet name is from one of the conjunctive/normal facets
   * @method
   * @param {string} facet facet name to test
   * @return {boolean} true if facet is a conjunctive facet
   */
  isConjunctiveFacet: function (facet) {
    return this.facets.indexOf(facet) > -1;
  },
  /**
   * Returns true if the facet is refined, either for a specific value or in
   * general.
   * @method
   * @param {string} facet name of the attribute for used for faceting
   * @param {string} value, optional value. If passed will test that this value
   * is filtering the given facet.
   * @return {boolean} returns true if refined
   */
  isFacetRefined: function isFacetRefined(facet, value) {
    if (!this.isConjunctiveFacet(facet)) {
      return false;
    }
    return isRefined(this.facetsRefinements, facet, value);
  },
  /**
   * Returns true if the facet contains exclusions or if a specific value is
   * excluded.
   *
   * @method
   * @param {string} facet name of the attribute for used for faceting
   * @param {string} [value] optional value. If passed will test that this value
   * is filtering the given facet.
   * @return {boolean} returns true if refined
   */
  isExcludeRefined: function isExcludeRefined(facet, value) {
    if (!this.isConjunctiveFacet(facet)) {
      return false;
    }
    return isRefined(this.facetsExcludes, facet, value);
  },
  /**
   * Returns true if the facet contains a refinement, or if a value passed is a
   * refinement for the facet.
   * @method
   * @param {string} facet name of the attribute for used for faceting
   * @param {string} value optional, will test if the value is used for refinement
   * if there is one, otherwise will test if the facet contains any refinement
   * @return {boolean} true if the facet is refined
   */
  isDisjunctiveFacetRefined: function isDisjunctiveFacetRefined(facet, value) {
    if (!this.isDisjunctiveFacet(facet)) {
      return false;
    }
    return isRefined(this.disjunctiveFacetsRefinements, facet, value);
  },
  /**
   * Returns true if the facet contains a refinement, or if a value passed is a
   * refinement for the facet.
   * @method
   * @param {string} facet name of the attribute for used for faceting
   * @param {string} value optional, will test if the value is used for refinement
   * if there is one, otherwise will test if the facet contains any refinement
   * @return {boolean} true if the facet is refined
   */
  isHierarchicalFacetRefined: function isHierarchicalFacetRefined(
    facet,
    value
  ) {
    if (!this.isHierarchicalFacet(facet)) {
      return false;
    }

    var refinements = this.getHierarchicalRefinement(facet);

    if (!value) {
      return refinements.length > 0;
    }

    return refinements.indexOf(value) !== -1;
  },
  /**
   * Test if the triple (attribute, operator, value) is already refined.
   * If only the attribute and the operator are provided, it tests if the
   * contains any refinement value.
   * @method
   * @param {string} attribute attribute for which the refinement is applied
   * @param {string} [operator] operator of the refinement
   * @param {string} [value] value of the refinement
   * @return {boolean} true if it is refined
   */
  isNumericRefined: function isNumericRefined(attribute, operator, value) {
    if (value === undefined && operator === undefined) {
      return Boolean(this.numericRefinements[attribute]);
    }

    var attributeRefinements = this.numericRefinements[attribute];
    var isOperatorDefined =
      attributeRefinements && attributeRefinements[operator] !== undefined;

    if (value === undefined || !isOperatorDefined) {
      return isOperatorDefined;
    }

    return (
      findArray(attributeRefinements[operator], valToNumber(value)) !==
      undefined
    );
  },
  /**
   * Returns true if the tag refined, false otherwise
   * @method
   * @param {string} tag the tag to check
   * @return {boolean} true if tag is refined
   */
  isTagRefined: function isTagRefined(tag) {
    return this.tagRefinements.indexOf(tag) !== -1;
  },
  /**
   * Returns the list of all disjunctive facets refined
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {value} value value used for filtering
   * @return {string[]} returns the list of refinements
   */
  getRefinedDisjunctiveFacets: function getRefinedDisjunctiveFacets() {
    var numericRefinements = this.numericRefinements;
    var disjunctiveFacetsRefinements = this.disjunctiveFacetsRefinements;

    // attributes used for numeric filter can also be disjunctive
    var disjunctiveNumericRefinedFacets = intersection(
      Object.keys(numericRefinements).filter(function (facet) {
        return Object.keys(numericRefinements[facet]).length > 0;
      }),
      this.disjunctiveFacets
    );

    return Object.keys(disjunctiveFacetsRefinements)
      .filter(function (facet) {
        return disjunctiveFacetsRefinements[facet].length > 0;
      })
      .concat(disjunctiveNumericRefinedFacets)
      .concat(this.getRefinedHierarchicalFacets())
      .sort();
  },
  /**
   * Returns the list of all disjunctive facets refined
   * @method
   * @param {string} facet name of the attribute used for faceting
   * @param {value} value value used for filtering
   * @return {string[]} returns the list of refinements
   */
  getRefinedHierarchicalFacets: function getRefinedHierarchicalFacets() {
    var hierarchicalFacetsRefinements = this.hierarchicalFacetsRefinements;
    return intersection(
      // enforce the order between the two arrays,
      // so that refinement name index === hierarchical facet index
      this.hierarchicalFacets.map(function (facet) {
        return facet.name;
      }),
      Object.keys(hierarchicalFacetsRefinements).filter(function (facet) {
        return hierarchicalFacetsRefinements[facet].length > 0;
      })
    ).sort();
  },
  /**
   * Returned the list of all disjunctive facets not refined
   * @method
   * @return {string[]} returns the list of facets that are not refined
   */
  getUnrefinedDisjunctiveFacets: function () {
    var refinedFacets = this.getRefinedDisjunctiveFacets();

    return this.disjunctiveFacets.filter(function (f) {
      return refinedFacets.indexOf(f) === -1;
    });
  },

  managedParameters: [
    'index',

    'facets',
    'disjunctiveFacets',
    'facetsRefinements',
    'hierarchicalFacets',
    'facetsExcludes',

    'disjunctiveFacetsRefinements',
    'numericRefinements',
    'tagRefinements',
    'hierarchicalFacetsRefinements',
  ],

  getQueryParams: function getQueryParams() {
    var managedParameters = this.managedParameters;

    var queryParams = {};

    // eslint-disable-next-line consistent-this
    var self = this;
    Object.keys(this).forEach(function (paramName) {
      var paramValue = self[paramName];
      if (
        managedParameters.indexOf(paramName) === -1 &&
        paramValue !== undefined
      ) {
        queryParams[paramName] = paramValue;
      }
    });

    return queryParams;
  },
  /**
   * Let the user set a specific value for a given parameter. Will return the
   * same instance if the parameter is invalid or if the value is the same as the
   * previous one.
   * @method
   * @param {string} parameter the parameter name
   * @param {any} value the value to be set, must be compliant with the definition
   * of the attribute on the object
   * @return {SearchParameters} the updated state
   */
  setQueryParameter: function setParameter(parameter, value) {
    if (this[parameter] === value) return this;

    var modification = {};

    modification[parameter] = value;

    return setQueryParameters(this, modification);
  },
  /**
   * Let the user set any of the parameters with a plain object.
   * @method
   * @param {object} params all the keys and the values to be updated
   * @return {SearchParameters} a new updated instance
   */
  setQueryParameters: function setQueryParameters(params) {
    if (!params) return this;

    var error = SearchParameters.validate(this, params);

    if (error) {
      throw error;
    }

    var nextWithNumbers = SearchParameters._parseNumbers(params);
    var nextPlainObject = Object.assign({}, this);
    Object.keys(nextWithNumbers).forEach(function (key) {
      if (nextWithNumbers[key] === undefined) {
        delete nextPlainObject[key];
      } else {
        nextPlainObject[key] = nextWithNumbers[key];
      }
    });

    return new this.constructor(nextPlainObject);
  },

  /**
   * Returns a new instance with the page reset. Two scenarios possible:
   * the page is omitted -> return the given instance
   * the page is set -> return a new instance with a page of 0
   * @return {SearchParameters} a new updated instance
   */
  resetPage: function () {
    if (this.page === undefined) {
      return this;
    }

    return this.setPage(0);
  },

  /**
   * Helper function to get the hierarchicalFacet separator or the default one (`>`)
   * @param  {object} hierarchicalFacet the hierarchicalFacet object
   * @return {string} returns the hierarchicalFacet.separator or `>` as default
   */
  _getHierarchicalFacetSortBy: function (hierarchicalFacet) {
    return hierarchicalFacet.sortBy || ['isRefined:desc', 'name:asc'];
  },

  /**
   * Helper function to get the hierarchicalFacet separator or the default one (`>`)
   * @private
   * @param  {object} hierarchicalFacet the hierarchicalFacet object
   * @return {string} returns the hierarchicalFacet.separator or `>` as default
   */
  _getHierarchicalFacetSeparator: function (hierarchicalFacet) {
    return hierarchicalFacet.separator || ' > ';
  },

  /**
   * Helper function to get the hierarchicalFacet prefix path or null
   * @private
   * @param  {object} hierarchicalFacet the hierarchicalFacet object
   * @return {string} returns the hierarchicalFacet.rootPath or null as default
   */
  _getHierarchicalRootPath: function (hierarchicalFacet) {
    return hierarchicalFacet.rootPath || null;
  },

  /**
   * Helper function to check if we show the parent level of the hierarchicalFacet
   * @private
   * @param  {object} hierarchicalFacet the hierarchicalFacet object
   * @return {string} returns the hierarchicalFacet.showParentLevel or true as default
   */
  _getHierarchicalShowParentLevel: function (hierarchicalFacet) {
    if (typeof hierarchicalFacet.showParentLevel === 'boolean') {
      return hierarchicalFacet.showParentLevel;
    }
    return true;
  },

  /**
   * Helper function to get the hierarchicalFacet by it's name
   * @param  {string} hierarchicalFacetName the hierarchicalFacet name
   * @return {object} a hierarchicalFacet
   */
  getHierarchicalFacetByName: function (hierarchicalFacetName) {
    return this.hierarchicalFacets.find(function (f) {
      return f.name === hierarchicalFacetName;
    });
  },

  /**
   * Get the current breadcrumb for a hierarchical facet, as an array
   * @param  {string} facetName Hierarchical facet name
   * @return {array.<string>} the path as an array of string
   */
  getHierarchicalFacetBreadcrumb: function (facetName) {
    if (!this.isHierarchicalFacet(facetName)) {
      return [];
    }

    var refinement = this.getHierarchicalRefinement(facetName)[0];
    if (!refinement) return [];

    var separator = this._getHierarchicalFacetSeparator(
      this.getHierarchicalFacetByName(facetName)
    );
    var path = refinement.split(separator);
    return path.map(function (part) {
      return part.trim();
    });
  },

  toString: function () {
    return JSON.stringify(this, null, 2);
  },
};

/**
 * Callback used for clearRefinement method
 * @callback SearchParameters.clearCallback
 * @param {OperatorList|FacetList} value the value of the filter
 * @param {string} key the current attribute name
 * @param {string} type `numeric`, `disjunctiveFacet`, `conjunctiveFacet`, `hierarchicalFacet` or `exclude`
 * depending on the type of facet
 * @return {boolean} `true` if the element should be removed. `false` otherwise.
 */

/**
 * @typedef SearchResults.Facet
 * @type {object}
 * @property {string} name name of the attribute in the record
 * @property {object} data the faceting data: value, number of entries
 * @property {object} stats undefined unless facet_stats is retrieved from algolia
 */

/**
 * @typedef SearchResults.HierarchicalFacet
 * @type {object}
 * @property {string} name name of the current value given the hierarchical level, trimmed.
 * If root node, you get the facet name
 * @property {number} count number of objects matching this hierarchical value
 * @property {string} path the current hierarchical value full path
 * @property {boolean} isRefined `true` if the current value was refined, `false` otherwise
 * @property {HierarchicalFacet[]} data sub values for the current level
 */

/**
 * @typedef SearchResults.FacetValue
 * @type {object}
 * @property {string} name the facet value itself
 * @property {number} count times this facet appears in the results
 * @property {boolean} isRefined is the facet currently selected
 * @property {boolean} isExcluded is the facet currently excluded (only for conjunctive facets)
 */

/**
 * @typedef Refinement
 * @type {object}
 * @property {string} type the type of filter used:
 * `numeric`, `facet`, `exclude`, `disjunctive`, `hierarchical`
 * @property {string} attributeName name of the attribute used for filtering
 * @property {string} name the value of the filter
 * @property {number} numericValue the value as a number. Only for numeric filters.
 * @property {string} operator the operator used. Only for numeric filters.
 * @property {number} count the number of computed hits for this filter. Only on facets.
 * @property {boolean} exhaustive if the count is exhaustive
 */

/**
 * Turn an array of attributes in an object of attributes with their position in the array as value
 * @param {string[]} attributes the list of attributes in the record
 * @return {object} the list of attributes indexed by attribute name
 */
function getIndices(attributes) {
  var indices = {};

  attributes.forEach(function (val, idx) {
    indices[val] = idx;
  });

  return indices;
}

function findHierarchicalEntry(state, self, hierarchicalFacet, attribute) {
  var position = state.hierarchicalFacets.indexOf(hierarchicalFacet);
  var attributeIndex = (self.hierarchicalFacets[position] || []).findIndex(
    function (f) {
      return f.attribute === attribute;
    }
  );
  return attributeIndex === -1
    ? null
    : self.hierarchicalFacets[position][attributeIndex];
}

function createFacet(name, data, exhaustive, facetStats) {
  var facet = { name: name, data: data, exhaustive: exhaustive };
  if (facetStats && facetStats[name]) {
    facet.stats = facetStats[name];
  }
  return facet;
}

/**
 * @typedef {Object} HierarchicalFacet
 * @property {string} name
 * @property {string[]} attributes
 */

/**
 * Constructor for SearchResults
 * @class
 * @classdesc SearchResults contains the results of a query to Algolia using the
 * {@link AlgoliaSearchHelper}.
 * @param {SearchParameters} state state that led to the response
 * @param {array.<object>} results the results from algolia client
 * @param {object} options options to control results content
 * @example <caption>SearchResults of the first query in
 * <a href="http://demos.algolia.com/instant-search-demo">the instant search demo</a></caption>
{
   "hitsPerPage": 10,
   "processingTimeMS": 2,
   "facets": [
      {
         "name": "type",
         "data": {
            "HardGood": 6627,
            "BlackTie": 550,
            "Music": 665,
            "Software": 131,
            "Game": 456,
            "Movie": 1571
         },
         "exhaustive": false
      },
      {
         "exhaustive": false,
         "data": {
            "Free shipping": 5507
         },
         "name": "shipping"
      }
  ],
   "hits": [
      {
         "thumbnailImage": "http://img.bbystatic.com/BestBuy_US/images/products/1688/1688832_54x108_s.gif",
         "_highlightResult": {
            "shortDescription": {
               "matchLevel": "none",
               "value": "Safeguard your PC, Mac, Android and iOS devices with comprehensive Internet protection",
               "matchedWords": []
            },
            "category": {
               "matchLevel": "none",
               "value": "Computer Security Software",
               "matchedWords": []
            },
            "manufacturer": {
               "matchedWords": [],
               "value": "Webroot",
               "matchLevel": "none"
            },
            "name": {
               "value": "Webroot SecureAnywhere Internet Security (3-Device) (1-Year Subscription) - Mac/Windows",
               "matchedWords": [],
               "matchLevel": "none"
            }
         },
         "image": "http://img.bbystatic.com/BestBuy_US/images/products/1688/1688832_105x210_sc.jpg",
         "shipping": "Free shipping",
         "bestSellingRank": 4,
         "shortDescription": "Safeguard your PC, Mac, Android and iOS devices with comprehensive Internet protection",
         "url": "http://www.bestbuy.com/site/webroot-secureanywhere-internet-security-3-devi…d=1219060687969&skuId=1688832&cmp=RMX&ky=2d3GfEmNIzjA0vkzveHdZEBgpPCyMnLTJ",
         "name": "Webroot SecureAnywhere Internet Security (3-Device) (1-Year Subscription) - Mac/Windows",
         "category": "Computer Security Software",
         "salePrice_range": "1 - 50",
         "objectID": "1688832",
         "type": "Software",
         "customerReviewCount": 5980,
         "salePrice": 49.99,
         "manufacturer": "Webroot"
      },
      ....
  ],
   "nbHits": 10000,
   "disjunctiveFacets": [
      {
         "exhaustive": false,
         "data": {
            "5": 183,
            "12": 112,
            "7": 149,
            ...
         },
         "name": "customerReviewCount",
         "stats": {
            "max": 7461,
            "avg": 157.939,
            "min": 1
         }
      },
      {
         "data": {
            "Printer Ink": 142,
            "Wireless Speakers": 60,
            "Point & Shoot Cameras": 48,
            ...
         },
         "name": "category",
         "exhaustive": false
      },
      {
         "exhaustive": false,
         "data": {
            "> 5000": 2,
            "1 - 50": 6524,
            "501 - 2000": 566,
            "201 - 500": 1501,
            "101 - 200": 1360,
            "2001 - 5000": 47
         },
         "name": "salePrice_range"
      },
      {
         "data": {
            "Dynex™": 202,
            "Insignia™": 230,
            "PNY": 72,
            ...
         },
         "name": "manufacturer",
         "exhaustive": false
      }
  ],
   "query": "",
   "nbPages": 100,
   "page": 0,
   "index": "bestbuy"
}
 **/
function SearchResults(state, results, options) {
  var mainSubResponse = results[0] || {};

  this._rawResults = results;

  // eslint-disable-next-line consistent-this
  var self = this;

  // https://www.algolia.com/doc/api-reference/api-methods/search/#response
  // Make every key of the result options reachable from the instance
  [mainSubResponse, options || {}].forEach(function (source) {
    Object.keys(source).forEach(function (key) {
      self[key] = source[key];
    });
  });

  /**
   * query used to generate the results
   * @name query
   * @member {string}
   * @memberof SearchResults
   * @instance
   */
  /**
   * The query as parsed by the engine given all the rules.
   * @name parsedQuery
   * @member {string}
   * @memberof SearchResults
   * @instance
   */
  /**
   * all the records that match the search parameters. Each record is
   * augmented with a new attribute `_highlightResult`
   * which is an object keyed by attribute and with the following properties:
   * - `value` : the value of the facet highlighted (html)
   * - `matchLevel`: `full`, `partial` or `none`, depending on how the query terms match
   * @name hits
   * @member {object[]}
   * @memberof SearchResults
   * @instance
   */
  /**
   * index where the results come from
   * @name index
   * @member {string}
   * @memberof SearchResults
   * @instance
   */
  /**
   * number of hits per page requested
   * @name hitsPerPage
   * @member {number}
   * @memberof SearchResults
   * @instance
   */
  /**
   * total number of hits of this query on the index
   * @name nbHits
   * @member {number}
   * @memberof SearchResults
   * @instance
   */
  /**
   * total number of pages with respect to the number of hits per page and the total number of hits
   * @name nbPages
   * @member {number}
   * @memberof SearchResults
   * @instance
   */
  /**
   * current page
   * @name page
   * @member {number}
   * @memberof SearchResults
   * @instance
   */
  /**
   * The position if the position was guessed by IP.
   * @name aroundLatLng
   * @member {string}
   * @memberof SearchResults
   * @instance
   * @example "48.8637,2.3615",
   */
  /**
   * The radius computed by Algolia.
   * @name automaticRadius
   * @member {string}
   * @memberof SearchResults
   * @instance
   * @example "126792922",
   */
  /**
   * String identifying the server used to serve this request.
   *
   * getRankingInfo needs to be set to `true` for this to be returned
   *
   * @name serverUsed
   * @member {string}
   * @memberof SearchResults
   * @instance
   * @example "c7-use-2.algolia.net",
   */
  /**
   * True if the counts of the facets is exhaustive
   * @name exhaustiveFacetsCount
   * @member {boolean}
   * @memberof SearchResults
   * @instance
   */
  /**
   * True if the number of hits is exhaustive
   * @name exhaustiveNbHits
   * @member {boolean}
   * @memberof SearchResults
   * @instance
   */
  /**
   * Contains the userData if they are set by a [query rule](https://www.algolia.com/doc/guides/query-rules/query-rules-overview/).
   * @name userData
   * @member {object[]}
   * @memberof SearchResults
   * @instance
   */
  /**
   * queryID is the unique identifier of the query used to generate the current search results.
   * This value is only available if the `clickAnalytics` search parameter is set to `true`.
   * @name queryID
   * @member {string}
   * @memberof SearchResults
   * @instance
   */

  /**
   * sum of the processing time of all the queries
   * @name processingTimeMS
   * @member {number}
   * @memberof SearchResults
   * @instance
   */
  this.processingTimeMS = results.reduce(function (sum, result) {
    return result.processingTimeMS === undefined
      ? sum
      : sum + result.processingTimeMS;
  }, 0);

  /**
   * disjunctive facets results
   * @member {SearchResults.Facet[]}
   */
  this.disjunctiveFacets = [];
  /**
   * disjunctive facets results
   * @member {SearchResults.HierarchicalFacet[]}
   */
  this.hierarchicalFacets = state.hierarchicalFacets.map(
    function initFutureTree() {
      return [];
    }
  );
  /**
   * other facets results
   * @member {SearchResults.Facet[]}
   */
  this.facets = [];

  var disjunctiveFacets = state.getRefinedDisjunctiveFacets();

  var facetsIndices = getIndices(state.facets);
  var disjunctiveFacetsIndices = getIndices(state.disjunctiveFacets);
  var nextDisjunctiveResult = 1;

  // Since we send request only for disjunctive facets that have been refined,
  // we get the facets information from the first, general, response.

  var mainFacets = mainSubResponse.facets || {};
  var exhaustiveFacetsCount = mainSubResponse.exhaustiveFacetsCount;
  var facetsStats = mainSubResponse.facets_stats;

  Object.keys(mainFacets).forEach(function (facetKey) {
    var facetValueObject = mainFacets[facetKey];

    var hierarchicalFacet = state.hierarchicalFacets.find(function (f) {
      return (f.attributes || []).indexOf(facetKey) > -1;
    });

    if (hierarchicalFacet) {
      // Place the hierarchicalFacet data at the correct index depending on
      // the attributes order that was defined at the helper initialization
      self.hierarchicalFacets[
        state.hierarchicalFacets.findIndex(function (f) {
          return f.name === hierarchicalFacet.name;
        })
      ][hierarchicalFacet.attributes.indexOf(facetKey)] = {
        attribute: facetKey,
        data: facetValueObject,
        exhaustive: exhaustiveFacetsCount,
      };
      return;
    }

    if (state.isDisjunctiveFacet(facetKey)) {
      self.disjunctiveFacets[disjunctiveFacetsIndices[facetKey]] = createFacet(
        facetKey,
        facetValueObject,
        exhaustiveFacetsCount,
        facetsStats
      );
    }
    if (state.isConjunctiveFacet(facetKey)) {
      self.facets[facetsIndices[facetKey]] = createFacet(
        facetKey,
        facetValueObject,
        exhaustiveFacetsCount,
        facetsStats
      );
    }
  });

  // Make sure we do not keep holes within the hierarchical facets
  this.hierarchicalFacets = compact(this.hierarchicalFacets);

  // aggregate the refined disjunctive facets
  disjunctiveFacets.forEach(function (disjunctiveFacet) {
    var result = results[nextDisjunctiveResult];
    var facets = (result && result.facets) || {};
    var hierarchicalFacet = state.getHierarchicalFacetByName(disjunctiveFacet);

    if (hierarchicalFacet) {
      Object.keys(facets).forEach(function (dfacet) {
        // previous refinements and no results so not able to find it
        var hierarchicalFacetEntry = findHierarchicalEntry(
          state,
          self,
          hierarchicalFacet,
          dfacet
        );
        if (hierarchicalFacetEntry) {
          hierarchicalFacetEntry.data = mergeNumericMax(
            hierarchicalFacetEntry.data,
            facets[dfacet]
          );
        }
      });
      nextDisjunctiveResult++;
      return;
    }

    // There should be only item in facets.
    Object.keys(facets).forEach(function (dfacet) {
      var disjunctiveFacet = createFacet(
        dfacet,
        mergeNumericMax(mainFacets[dfacet] || {}, facets[dfacet]),
        result.exhaustiveFacetsCount,
        result.facets_stats
      );
      self.disjunctiveFacets[disjunctiveFacetsIndices[dfacet]] =
        disjunctiveFacet;

      if (state.disjunctiveFacetsRefinements[dfacet]) {
        state.disjunctiveFacetsRefinements[dfacet].forEach(
          function (refinementValue) {
            // add the disjunctive refinements if it is no more retrieved
            // (facet data is keyed by the unescaped value, e.g. `-5` for `\-5`)
            var facetValue = unescapeFacetValue(refinementValue);
            if (!disjunctiveFacet.data[facetValue]) {
              disjunctiveFacet.data[facetValue] = 0;
            }
          }
        );
      }
    });
    nextDisjunctiveResult++;
  });

  // if we have some parent level values for hierarchical facets, merge them
  state.getRefinedHierarchicalFacets().forEach(function (refinedFacet) {
    var hierarchicalFacet = state.getHierarchicalFacetByName(refinedFacet);
    var separator = state._getHierarchicalFacetSeparator(hierarchicalFacet);

    var currentRefinement = state.getHierarchicalRefinement(refinedFacet);
    // if we are already at a root refinement (or no refinement at all), there is no
    // root level values request
    if (
      !currentRefinement.length ||
      currentRefinement[0].split(separator).length < 2
    ) {
      return;
    }

    results.slice(nextDisjunctiveResult).forEach(function (result) {
      var facets = (result && result.facets) || {};

      Object.keys(facets).forEach(function (dfacet) {
        var hierarchicalFacetEntry = findHierarchicalEntry(
          state,
          self,
          hierarchicalFacet,
          dfacet
        );
        if (hierarchicalFacetEntry) {
          hierarchicalFacetEntry.data = defaultsPure(
            facets[dfacet],
            hierarchicalFacetEntry.data
          );
        }
      });

      nextDisjunctiveResult++;
    });
  });

  // add the excludes
  Object.keys(state.facetsExcludes).forEach(function (facetName) {
    var facet = createFacet(
      facetName,
      mainFacets[facetName],
      exhaustiveFacetsCount
    );
    state.facetsExcludes[facetName].forEach(function (facetValue) {
      facet.data = facet.data || {};
      facet.data[facetValue] = 0;
    });
    self.facets[facetsIndices[facetName]] = facet;
  });

  /**
   * @type {Array}
   */
  this.hierarchicalFacets = this.hierarchicalFacets.map(generateTrees(state));

  /**
   * @type {Array}
   */
  this.facets = compact(this.facets);
  /**
   * @type {Array}
   */
  this.disjunctiveFacets = compact(this.disjunctiveFacets);

  this._state = state;
}

/**
 * Get the facet values of a specified attribute from a SearchResults object.
 * @private
 * @param {SearchResults} results the search results to search in
 * @param {string} attribute name of the faceted attribute to search for
 * @return {array|object} facet values. For the hierarchical facets it is an object.
 */
function extractFacetValues(state, facet, attribute, isConjunctive) {
  return Object.keys(facet.data).map(function (name) {
    var value = escapeFacetValue(name);
    var result = {
      name: name,
      escapedValue: value,
      count: facet.data[name],
      isRefined: isConjunctive
        ? state.isFacetRefined(attribute, value)
        : state.isDisjunctiveFacetRefined(attribute, value),
    };
    if (isConjunctive) {
      result.isExcluded = state.isExcludeRefined(attribute, name);
    }
    return result;
  });
}

function extractNormalizedFacetValues(results, attribute) {
  var state = results._state;

  function predicate(facet) {
    return facet.name === attribute;
  }

  if (state.isConjunctiveFacet(attribute)) {
    var facet = results.facets.find(predicate);
    if (!facet) return [];

    return extractFacetValues(state, facet, attribute, true);
  } else if (state.isDisjunctiveFacet(attribute)) {
    var disjunctiveFacet = results.disjunctiveFacets.find(predicate);
    if (!disjunctiveFacet) return [];

    return extractFacetValues(state, disjunctiveFacet, attribute, false);
  } else if (state.isHierarchicalFacet(attribute)) {
    var hierarchicalFacetValues = results.hierarchicalFacets.find(predicate);
    if (!hierarchicalFacetValues) return;

    var hierarchicalFacet = state.getHierarchicalFacetByName(attribute);
    var separator = state._getHierarchicalFacetSeparator(hierarchicalFacet);
    var rootPath = hierarchicalFacet.rootPath;
    var currentRefinement = unescapeFacetValue(
      state.getHierarchicalRefinement(attribute)[0] || ''
    );

    if (currentRefinement.indexOf(rootPath) === 0) {
      currentRefinement = currentRefinement.replace(rootPath + separator, '');
    }

    var currentRefinementSplit = currentRefinement.split(separator);
    currentRefinementSplit.unshift(attribute);

    setIsRefined(hierarchicalFacetValues, currentRefinementSplit, 0);

    return hierarchicalFacetValues;
  }

  return undefined;
}

/**
 * Set the isRefined of a hierarchical facet result based on the current state.
 * @param {SearchResults.HierarchicalFacet} item Hierarchical facet to fix
 * @param {string[]} currentRefinement array of parts of the current hierarchical refinement
 * @param {number} depth recursion depth in the currentRefinement
 * @return {undefined} function mutates the item
 */
function setIsRefined(item, currentRefinement, depth) {
  item.isRefined =
    item.name === (currentRefinement[depth] && currentRefinement[depth].trim());
  if (item.data) {
    item.data.forEach(function (child) {
      setIsRefined(child, currentRefinement, depth + 1);
    });
  }
}

/**
 * Sort nodes of a hierarchical or disjunctive facet results
 * @private
 * @param {function} sortFn sort function to apply
 * @param {HierarchicalFacet|Array} node node upon which we want to apply the sort
 * @param {string[]} names attribute names
 * @param {number} [level=0] current index in the names array
 * @return {HierarchicalFacet|Array} sorted node
 */
function recSort(sortFn, node, names, level) {
  level = level || 0;

  if (Array.isArray(node)) {
    return sortFn(node, names[level]);
  }

  if (!node.data || node.data.length === 0) {
    return node;
  }

  var children = node.data.map(function (childNode) {
    return recSort(sortFn, childNode, names, level + 1);
  });
  var sortedChildren = sortFn(children, names[level]);
  var newNode = defaultsPure({ data: sortedChildren }, node);
  return newNode;
}

SearchResults.DEFAULT_SORT = ['isRefined:desc', 'count:desc', 'name:asc'];

/**
 * @typedef FacetOrdering
 * @type {Object}
 * @property {string[]} [order]
 * @property {'count' | 'alpha' | 'hidden'} [sortRemainingBy]
 */

/**
 * Sorts facet arrays via their facet ordering
 * @param {Array} facetValues the values
 * @param {FacetOrdering} facetOrdering the ordering
 * @returns {Array} the sorted facet values
 */
function sortViaFacetOrdering(facetValues, facetOrdering) {
  var orderedFacets = [];
  var remainingFacets = [];
  var hide = facetOrdering.hide || [];
  var order = facetOrdering.order || [];
  var orderIndices = Object.create(null);
  order.forEach(function (name, index) {
    orderIndices[name] = index;
  });

  facetValues.forEach(function (item) {
    // hierarchical facets get sorted using their raw name
    var name = item.path || item.name;
    if (hide.indexOf(name) > -1) return;
    var orderIndex = orderIndices[name];
    if (orderIndex === undefined) {
      remainingFacets.push(item);
    } else {
      orderedFacets[orderIndex] = item;
    }
  });

  orderedFacets = compact(orderedFacets);

  var sortRemainingBy = facetOrdering.sortRemainingBy;
  if (sortRemainingBy === 'hidden') {
    return orderedFacets;
  }
  var ordering =
    sortRemainingBy === 'alpha'
      ? [
          ['path', 'name'],
          ['asc', 'asc'],
        ]
      : [['count'], ['desc']];

  return orderedFacets.concat(
    orderBy(remainingFacets, ordering[0], ordering[1])
  );
}

/**
 * @param {SearchResults} results the search results class
 * @param {string} attribute the attribute to retrieve ordering of
 * @returns {FacetOrdering | undefined} the facet ordering
 */
function getFacetOrdering(results, attribute) {
  return (
    results.renderingContent &&
    results.renderingContent.facetOrdering &&
    results.renderingContent.facetOrdering.values &&
    results.renderingContent.facetOrdering.values[attribute]
  );
}

/**
 * Get a the list of values for a given facet attribute. Those values are sorted
 * refinement first, descending count (bigger value on top), and name ascending
 * (alphabetical order). The sort formula can overridden using either string based
 * predicates or a function.
 *
 * This method will return all the values returned by the Algolia engine plus all
 * the values already refined. This means that it can happen that the
 * `maxValuesPerFacet` [configuration](https://www.algolia.com/doc/rest-api/search#param-maxValuesPerFacet)
 * might not be respected if you have facet values that are already refined.
 * @param {string} attribute attribute name
 * @param {object} opts configuration options.
 * @param {boolean} [opts.facetOrdering]
 * Force the use of facetOrdering from the result if a sortBy is present. If
 * sortBy isn't present, facetOrdering will be used automatically.
 * @param {Array.<string> | function} opts.sortBy
 * When using strings, it consists of
 * the name of the [FacetValue](#SearchResults.FacetValue) or the
 * [HierarchicalFacet](#SearchResults.HierarchicalFacet) attributes with the
 * order (`asc` or `desc`). For example to order the value by count, the
 * argument would be `['count:asc']`.
 *
 * If only the attribute name is specified, the ordering defaults to the one
 * specified in the default value for this attribute.
 *
 * When not specified, the order is
 * ascending.  This parameter can also be a function which takes two facet
 * values and should return a number, 0 if equal, 1 if the first argument is
 * bigger or -1 otherwise.
 *
 * The default value for this attribute `['isRefined:desc', 'count:desc', 'name:asc']`
 * @return {FacetValue[]|HierarchicalFacet|undefined} depending on the type of facet of
 * the attribute requested (hierarchical, disjunctive or conjunctive)
 * @example
 * helper.on('result', function(event){
 *   //get values ordered only by name ascending using the string predicate
 *   event.results.getFacetValues('city', {sortBy: ['name:asc']});
 *   //get values  ordered only by count ascending using a function
 *   event.results.getFacetValues('city', {
 *     // this is equivalent to ['count:asc']
 *     sortBy: function(a, b) {
 *       if (a.count === b.count) return 0;
 *       if (a.count > b.count)   return 1;
 *       if (b.count > a.count)   return -1;
 *     }
 *   });
 * });
 */
SearchResults.prototype.getFacetValues = function (attribute, opts) {
  var facetValues = extractNormalizedFacetValues(this, attribute);
  if (!facetValues) {
    return undefined;
  }

  var options = defaultsPure(opts, {
    sortBy: SearchResults.DEFAULT_SORT,
    // if no sortBy is given, attempt to sort based on facetOrdering
    // if it is given, we still allow to sort via facet ordering first
    facetOrdering: !(opts && opts.sortBy),
  });

  // eslint-disable-next-line consistent-this
  var results = this;
  var attributes;
  if (Array.isArray(facetValues)) {
    attributes = [attribute];
  } else {
    var config = results._state.getHierarchicalFacetByName(facetValues.name);
    attributes = config.attributes;
  }

  return recSort(
    function (data, facetName) {
      var facetOrdering = getFacetOrdering(results, facetName);
      if (options.facetOrdering) {
        if (facetOrdering) {
          return sortViaFacetOrdering(data, facetOrdering);
        }
      }

      if (Array.isArray(options.sortBy)) {
        var order = formatSort(options.sortBy, SearchResults.DEFAULT_SORT);
        var items = orderBy(data, order[0], order[1]);

        var hide =
          facetOrdering && facetOrdering.hide ? facetOrdering.hide : [];
        if (hide.length > 0) {
          return items.filter(function (item) {
            // hierarchical facets get sorted using their raw name
            var name = item.path || item.name;
            return hide.indexOf(name) === -1;
          });
        }

        return items;
      } else if (typeof options.sortBy === 'function') {
        return data.sort(options.sortBy);
      }
      throw new Error(
        'options.sortBy is optional but if defined it must be ' +
          'either an array of string (predicates) or a sorting function'
      );
    },
    facetValues,
    attributes
  );
};

/**
 * Returns the facet stats if attribute is defined and the facet contains some.
 * Otherwise returns undefined.
 * @param {string} attribute name of the faceted attribute
 * @return {object} The stats of the facet
 */
SearchResults.prototype.getFacetStats = function (attribute) {
  var facetList = this._state.isConjunctiveFacet(attribute)
    ? this.facets
    : this._state.isDisjunctiveFacet(attribute)
      ? this.disjunctiveFacets
      : null;
  return facetList ? getFacetStatsIfAvailable(facetList, attribute) : undefined;
};

/**
 * @typedef {Object} FacetListItem
 * @property {string} name
 */

/**
 * @param {FacetListItem[]} facetList (has more items, but enough for here)
 * @param {string} facetName The attribute to look for
 * @return {object|undefined} The stats of the facet
 */
function getFacetStatsIfAvailable(facetList, facetName) {
  var data = facetList.find(function (facet) {
    return facet.name === facetName;
  });
  return data && data.stats;
}

module.exports = {
  compact: compact,
  defaultsPure: defaultsPure,
  escapeFacetValue: escapeFacetValue,
  unescapeFacetValue: unescapeFacetValue,
  formatSort: formatSort,
  inherits: inherits,
  intersection: intersection,
  merge: merge,
  mergeNumericMax: mergeNumericMax,
  objectHasKeys: objectHasKeys,
  omit: omit,
  orderBy: orderBy,
  valToNumber: valToNumber,
  isValidUserToken: isValidUserToken,
  sortAndMergeRecommendations: sortAndMergeRecommendations,
  addRefinement: addRefinement,
  removeRefinement: removeRefinement,
  toggleRefinement: toggleRefinement,
  clearRefinement: clearRefinement,
  isRefined: isRefined,
  generateTrees: generateTrees,
  EventEmitter: EventEmitter,
  DerivedHelper: DerivedHelper,
  RecommendParameters: RecommendParameters,
  RecommendResults: RecommendResults,
  getQueries: getQueries,
  getCompositionQueries: getCompositionQueries,
  getHitsSearchParams: getHitsSearchParams,
  getCompositionHitsSearchParams: getCompositionHitsSearchParams,
  getDisjunctiveFacetSearchParams: getDisjunctiveFacetSearchParams,
  getNumericFilters: getNumericFilters,
  getTagFilters: getTagFilters,
  getFacetFilters: getFacetFilters,
  getHitsHierarchicalFacetsAttributes: getHitsHierarchicalFacetsAttributes,
  getDisjunctiveHierarchicalFacetAttribute:
    getDisjunctiveHierarchicalFacetAttribute,
  getSearchForFacetQuery: getSearchForFacetQuery,
  SearchParameters: SearchParameters,
  SearchResults: SearchResults,
};
