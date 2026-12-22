'use strict';

function isNullPrototypeObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === null
  );
}

/**
 * Copy the own enumerable properties of an object into a null-prototype object.
 * Keys such as "__proto__", "constructor" or "toString" are stored as ordinary
 * own properties and never resolve to inherited values.
 *
 * Values that already are null-prototype objects are returned as-is.
 *
 * @param {object} source
 * @return {object} a null-prototype object
 */
function copyToNullObject(source) {
  if (!source || typeof source !== 'object') {
    return Object.create(null);
  }

  if (isNullPrototypeObject(source)) {
    return source;
  }

  var target = Object.create(null);

  Object.keys(source).forEach(function (key) {
    target[key] = source[key];
  });

  return target;
}

/**
 * Copy an object whose values are objects into a deeply (one level of values)
 * null-prototype object. Used for maps such as `numericRefinements` and
 * response facets (facet name -> values, attribute -> operators).
 *
 * Values that already are null-prototype objects (including their object
 * values) are returned as-is.
 *
 * @param {object} source
 * @return {object} a null-prototype object with null-prototype values
 */
function copyNestedToNullObject(source) {
  if (!source || typeof source !== 'object') {
    return Object.create(null);
  }

  var keys = Object.keys(source);

  if (
    isNullPrototypeObject(source) &&
    keys.every(function (key) {
      var value = source[key];
      return (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value) ||
        isNullPrototypeObject(value)
      );
    })
  ) {
    return source;
  }

  var target = Object.create(null);

  keys.forEach(function (key) {
    var value = source[key];
    target[key] =
      value && typeof value === 'object' && !Array.isArray(value)
        ? copyToNullObject(value)
        : value;
  });

  return target;
}

module.exports = {
  copyToNullObject: copyToNullObject,
  copyNestedToNullObject: copyNestedToNullObject,
};
