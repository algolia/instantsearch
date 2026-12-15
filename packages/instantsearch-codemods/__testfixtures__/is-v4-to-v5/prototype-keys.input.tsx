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

useHits({ escapeHTML: false });
