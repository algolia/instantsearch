function isPlainObject(value) {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Like React's `useStableValue`: plain objects and arrays by content, the rest
 * by reference. Pass to `createWidgetMixin` so inline object props don't
 * re-create the widget on every parent render.
 *
 * `isReferencePath(path)` forces a path to be compared (and snapshotted) by
 * reference.
 */
export function createStableWidgetParams(isReferencePath = () => false) {
  function isEqualAt(first, second, path) {
    if (first === second) {
      return true;
    }
    if (isReferencePath(path)) {
      return false;
    }
    if (Array.isArray(first) && Array.isArray(second)) {
      return (
        first.length === second.length &&
        first.every((item, index) =>
          isEqualAt(item, second[index], path.concat(String(index)))
        )
      );
    }
    if (isPlainObject(first) && isPlainObject(second)) {
      const keys = Object.keys(first);
      return (
        keys.length === Object.keys(second).length &&
        keys.every(
          (key) =>
            Object.prototype.hasOwnProperty.call(second, key) &&
            isEqualAt(first[key], second[key], path.concat(key))
        )
      );
    }
    return false;
  }

  function snapshotAt(value, path) {
    if (isReferencePath(path)) {
      return value;
    }
    if (Array.isArray(value)) {
      return value.map((item, index) =>
        snapshotAt(item, path.concat(String(index)))
      );
    }
    if (isPlainObject(value)) {
      return Object.keys(value).reduce((copy, key) => {
        copy[key] = snapshotAt(value[key], path.concat(key));
        return copy;
      }, {});
    }
    return value;
  }

  return {
    isEqualWidgetParams: (first, second) => isEqualAt(first, second, []),
    // Copies plain objects and arrays so in-place mutations are detected.
    snapshotWidgetParams: (value) => snapshotAt(value, []),
  };
}
