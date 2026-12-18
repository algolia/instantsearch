'use strict';

function setProperty(target, key, value) {
  if (key === '__proto__') {
    Object.defineProperty(target, key, {
      configurable: true,
      enumerable: true,
      value: value,
      writable: true,
    });
  } else {
    target[key] = value;
  }
}

// NOTE: this behaves like lodash/defaults, but doesn't mutate the target
// it also preserve keys order
module.exports = function defaultsPure() {
  var sources = Array.prototype.slice.call(arguments);
  var useNullPrototype = sources.some(function (source) {
    return (
      source !== null &&
      typeof source === 'object' &&
      Object.getPrototypeOf(source) === null
    );
  });

  return sources.reduceRight(
    function (acc, source) {
      Object.keys(Object(source)).forEach(function (key) {
        if (source[key] === undefined) {
          return;
        }
        if (acc[key] !== undefined) {
          // remove if already added, so that we can add it in correct order
          delete acc[key];
        }
        setProperty(acc, key, source[key]);
      });
      return acc;
    },
    useNullPrototype ? Object.create(null) : {}
  );
};
