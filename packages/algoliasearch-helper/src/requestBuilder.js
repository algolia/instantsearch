'use strict';

var functions = require('./functions');

module.exports = {
  _getQueries: functions.getQueries,
  _getCompositionQueries: functions.getCompositionQueries,
  _getHitsSearchParams: functions.getHitsSearchParams,
  _getCompositionHitsSearchParams: functions.getCompositionHitsSearchParams,
  _getDisjunctiveFacetSearchParams: functions.getDisjunctiveFacetSearchParams,
  _getNumericFilters: functions.getNumericFilters,
  _getTagFilters: functions.getTagFilters,
  _getFacetFilters: functions.getFacetFilters,
  _getHitsHierarchicalFacetsAttributes:
    functions.getHitsHierarchicalFacetsAttributes,
  _getDisjunctiveHierarchicalFacetAttribute:
    functions.getDisjunctiveHierarchicalFacetAttribute,
  getSearchForFacetQuery: functions.getSearchForFacetQuery,
};
