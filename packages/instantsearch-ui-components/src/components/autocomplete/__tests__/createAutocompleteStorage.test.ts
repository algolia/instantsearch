/**
 * @jest-environment jsdom
 */

import { createStorage } from '../createAutocompleteStorage';

describe('createStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores queries as typed', () => {
    const storage = createStorage({ limit: 5 });

    storage.onAdd('Algolia');

    expect(window.localStorage.getItem('autocomplete-recent-searches')).toBe(
      '["Algolia"]'
    );
    expect(storage.getSnapshot().getAll()).toEqual(['Algolia']);
  });

  it('matches queries case-insensitively', () => {
    const storage = createStorage({ limit: 5 });

    storage.onAdd('React');
    storage.onAdd('Algolia');

    expect(storage.getSnapshot().getAll('alg')).toEqual(['Algolia']);
    expect(storage.getSnapshot().getAll('ALGOLIA')).toEqual(['Algolia']);
    expect(storage.getSnapshot().getAll('Act')).toEqual(['React']);
  });

  it('keeps the most recent queries within the limit', () => {
    const storage = createStorage({ limit: 2 });

    storage.onAdd('one');
    storage.onAdd('two');
    storage.onAdd('three');

    expect(storage.getSnapshot().getAll()).toEqual(['three', 'two']);
  });

  it('ignores malformed or non-string stored data', () => {
    const storage = createStorage({ limit: 5 });

    window.localStorage.setItem(
      'autocomplete-recent-searches',
      '{not valid json'
    );
    expect(storage.getSnapshot().getAll()).toEqual([]);

    window.localStorage.setItem(
      'autocomplete-recent-searches',
      JSON.stringify({ query: 'not-an-array' })
    );
    expect(storage.getSnapshot().getAll()).toEqual([]);

    window.localStorage.setItem(
      'autocomplete-recent-searches',
      JSON.stringify(['Algolia', 1, null, 'React'])
    );
    expect(storage.getSnapshot().getAll()).toEqual(['Algolia', 'React']);

    storage.onAdd('Search');
    expect(storage.getSnapshot().getAll()).toEqual([
      'Search',
      'Algolia',
      'React',
    ]);
  });

  it('replaces a saved query when its casing differs', () => {
    const storage = createStorage({ limit: 5 });

    storage.onAdd('Vscan');
    storage.onAdd('vscan');

    expect(window.localStorage.getItem('autocomplete-recent-searches')).toBe(
      '["vscan"]'
    );
    expect(storage.getSnapshot().getAll()).toEqual(['vscan']);
  });
});
