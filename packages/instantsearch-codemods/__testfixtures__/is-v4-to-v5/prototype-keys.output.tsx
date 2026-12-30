import { useHits } from 'react-instantsearch';

class Example {
  private value: string;

  constructor(value: string) {
    this.value = value;
  }

  toString() {
    return this.value;
  }

  valueOf() {
    return 1;
  }

  hasOwnProperty(key: string) {
    return Object.prototype.hasOwnProperty.call(this, key);
  }

  toLocaleString() {
    return this.value;
  }
}

const object = {
  __proto__: null,
  constructor: Example,
  toString: () => 'value',
};

useHits({ // TODO(instantsearch v5): `escapeHTML` is removed: highlighted values are not escaped by the connectors anymore, and the `Highlight`/`Snippet` components escape their own output.
escapeHTML: false });
