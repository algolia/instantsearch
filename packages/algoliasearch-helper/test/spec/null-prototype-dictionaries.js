'use strict';

var defaultsPure = require('../../src/functions/defaultsPure');
var omit = require('../../src/functions/omit');
var SearchParameters = require('../../src/SearchParameters');
var RefinementList = require('../../src/SearchParameters/RefinementList');
var SearchResults = require('../../src/SearchResults');

function expectNullPrototypeObject(value) {
  expect(value).toBeDefined();
  expect(Object.getPrototypeOf(value)).toBe(null);
}

function expectStateDictionariesAreNullPrototype(state) {
  expectNullPrototypeObject(state.facetsRefinements);
  expectNullPrototypeObject(state.facetsExcludes);
  expectNullPrototypeObject(state.disjunctiveFacetsRefinements);
  expectNullPrototypeObject(state.hierarchicalFacetsRefinements);
  expectNullPrototypeObject(state.numericRefinements);
  Object.keys(state.numericRefinements).forEach(function (attribute) {
    expectNullPrototypeObject(state.numericRefinements[attribute]);
  });
}

function expectResultDictionariesAreNullPrototype(results) {
  results.facets.forEach(function (facet) {
    expectNullPrototypeObject(facet.data);
  });
  results.disjunctiveFacets.forEach(function (facet) {
    expectNullPrototypeObject(facet.data);
  });
}

var stateInput = {
  facets: ['brand'],
  disjunctiveFacets: ['category'],
  hierarchicalFacets: [{ name: 'hierarchy', attributes: ['hierarchy.lvl0'] }],
  facetsRefinements: { brand: ['acme'] },
  facetsExcludes: { brand: ['other'] },
  disjunctiveFacetsRefinements: { category: ['shoes'] },
  hierarchicalFacetsRefinements: { hierarchy: ['A'] },
  numericRefinements: { price: { '>=': [10] } },
};

test('SearchParameters state dictionaries are null-prototype objects', function () {
  var state = new SearchParameters(stateInput);

  expectStateDictionariesAreNullPrototype(state);
});

test('SearchParameters returned by refinements keep null-prototype dictionaries', function () {
  var state = new SearchParameters(stateInput);

  [
    state.addFacetRefinement('brand', 'next'),
    state.addExcludeRefinement('brand', 'next'),
    state.addDisjunctiveFacetRefinement('category', 'boots'),
    state
      .removeHierarchicalFacetRefinement('hierarchy')
      .addHierarchicalFacetRefinement('hierarchy', 'A > B'),
    state.addNumericRefinement('price', '>=', 20),
    state.removeFacetRefinement('brand', 'acme'),
    state.clearRefinements('brand'),
    state.clearRefinements(),
    state.setQueryParameters({ query: 'test' }),
  ].forEach(expectStateDictionariesAreNullPrototype);
});

test('SearchResults facet data dictionaries are null-prototype objects', function () {
  var state = new SearchParameters(stateInput);
  var results = new SearchResults(state, [
    {
      hits: [],
      facets: {
        brand: { acme: 2, other: 1 },
        category: { shoes: 3 },
        'hierarchy.lvl0': { A: 1 },
      },
      exhaustiveFacetsCount: true,
    },
    {
      facets: { category: { boots: 4 } },
      exhaustiveFacetsCount: true,
    },
  ]);

  expectResultDictionariesAreNullPrototype(results);
});

test('SearchResults excludes data dictionaries are null-prototype objects', function () {
  var state = new SearchParameters({
    facets: ['brand'],
    facetsExcludes: { brand: ['other'] },
  });
  var results = new SearchResults(state, [{}]);

  expectResultDictionariesAreNullPrototype(results);
});

test('SearchResults response facet values are copied into null-prototype dictionaries', function () {
  var state = new SearchParameters({ facets: ['brand'] });
  var facets = JSON.parse('{"brand":{"__proto__":2,"acme":1}}');
  var results = new SearchResults(state, [
    { hits: [], facets: facets, exhaustiveFacetsCount: true },
  ]);

  expectResultDictionariesAreNullPrototype(results);
  expect(
    Object.prototype.hasOwnProperty.call(results.facets[0].data, '__proto__')
  ).toBe(true);
  expect(results.facets[0].data.__proto__).toBe(2);
  expect({}.acme).toBeUndefined();
});

test('SearchResults does not pollute Object.prototype from facetsExcludes', function () {
  var saved = JSON.parse(
    '{"facetsExcludes":{"__proto__":["isAdmin"],"constructor":["pollutedConstructor"],"toString":["pollutedToString"]}}'
  );
  var state = new SearchParameters(saved);
  var originalToString = Object.prototype.toString;

  new SearchResults(state, [{}]);

  expect(
    Object.prototype.hasOwnProperty.call(Object.prototype, 'isAdmin')
  ).toBe(false);
  expect({}.isAdmin).toBeUndefined();
  expect(Object.pollutedConstructor).toBeUndefined();
  expect(Object.prototype.toString).toBe(originalToString);
  expect(
    Object.prototype.hasOwnProperty.call(Object.prototype, 'pollutedToString')
  ).toBe(false);
});

test('SearchResults does not pollute Object.prototype for an excluded __proto__ value', function () {
  var state = new SearchParameters({
    facets: ['brand'],
    facetsExcludes: { brand: ['__proto__'] },
  });
  var results = new SearchResults(state, [{}]);

  expectResultDictionariesAreNullPrototype(results);
  expect(
    Object.prototype.hasOwnProperty.call(results.facets[0].data, '__proto__')
  ).toBe(true);
  expect(results.facets[0].data.__proto__).toBe(0);
  expect({}.__proto__).toBe(Object.prototype);
});

test('SearchParameters._parseNumbers builds null-prototype numeric refinements', function () {
  var parsed = SearchParameters._parseNumbers({
    numericRefinements: {
      price: {
        '>=': ['10'],
      },
    },
  });

  expectNullPrototypeObject(parsed.numericRefinements);
  expectNullPrototypeObject(parsed.numericRefinements.price);
  expect(parsed.numericRefinements.price['>=']).toEqual([10]);
});

test('SearchParameters ignores unsafe top-level parameters', function () {
  var saved = JSON.parse(
    '{"__proto__":{"injected":123},"constructor":{"shadow":true},"prototype":{"polluted":true},"query":"ok"}'
  );
  var state = new SearchParameters(saved);

  expect(state.query).toBe('ok');
  expect(Object.getPrototypeOf(state)).toBe(SearchParameters.prototype);
  expect(typeof state.getQueryParams).toBe('function');
  expect(state.constructor).toBe(SearchParameters);
  expect(state.injected).toBeUndefined();
  expect(Object.prototype.hasOwnProperty.call(state, 'constructor')).toBe(
    false
  );
  expect(state.setQueryParameters({ query: 'next' }).query).toBe('next');
  expect({}.injected).toBeUndefined();
  expect({}.polluted).toBeUndefined();
});

test('adding numeric refinements does not mutate inherited Object.prototype properties', function () {
  var originalToString = Object.prototype.toString;
  var originalHasOwnProperty = Object.prototype.hasOwnProperty;
  var state = new SearchParameters(
    JSON.parse(
      '{"numericRefinements":{"toString":{">=":[1]},"hasOwnProperty":{"=":[2]}}}'
    )
  );

  var next = state.addNumericRefinement('toString', '>=', 3);

  expect(Object.prototype.toString).toBe(originalToString);
  expect(Object.prototype.hasOwnProperty).toBe(originalHasOwnProperty);
  expect(Object.keys(Object.prototype.toString)).toEqual([]);
  expect(Object.keys(Object.prototype.hasOwnProperty)).toEqual([]);
  expectNullPrototypeObject(next.numericRefinements);
  expectNullPrototypeObject(next.numericRefinements.toString);
  expect(next.numericRefinements.toString['>=']).toEqual([1, 3]);
  expect(next.numericRefinements.hasOwnProperty['=']).toEqual([2]);
});

test('refinement lists preserve __proto__ attributes as own keys', function () {
  var list = RefinementList.addRefinement(
    Object.create(null),
    '__proto__',
    'x'
  );

  expectNullPrototypeObject(list);
  expect(Object.prototype.hasOwnProperty.call(list, '__proto__')).toBe(true);
  expect(list['__proto__']).toEqual(['x']);

  var cleared = RefinementList.clearRefinement(list);
  expectNullPrototypeObject(cleared);
  expect(Object.keys(cleared)).toEqual([]);

  var state = new SearchParameters(JSON.parse('{"facets":["__proto__"]}'));
  var next = state.addFacetRefinement('__proto__', 'x');
  expectNullPrototypeObject(next.facetsRefinements);
  expect(
    Object.prototype.hasOwnProperty.call(next.facetsRefinements, '__proto__')
  ).toBe(true);
  expect(next.facetsRefinements['__proto__']).toEqual(['x']);
});

test('defaultsPure and omit keep __proto__ as an own key without pollution', function () {
  var payload = JSON.parse('{"__proto__":{"polluted":true},"brand":["acme"]}');

  var defaulted = defaultsPure({}, payload);
  expect(Object.getPrototypeOf(defaulted)).toBe(Object.prototype);
  expect(Object.prototype.hasOwnProperty.call(defaulted, '__proto__')).toBe(
    true
  );
  expect(defaulted['__proto__']).toEqual({ polluted: true });
  expect({}.polluted).toBeUndefined();

  var omitted = omit(payload, ['brand']);
  expect(Object.getPrototypeOf(omitted)).toBe(Object.prototype);
  expect(Object.prototype.hasOwnProperty.call(omitted, '__proto__')).toBe(true);
  expect(omitted['__proto__']).toEqual({ polluted: true });
  expect(omitted.brand).toBeUndefined();
  expect({}.polluted).toBeUndefined();

  var nullPrototypeSource = Object.create(null);
  nullPrototypeSource['__proto__'] = ['x'];
  nullPrototypeSource.brand = ['acme'];

  var nullPrototypeDefaulted = defaultsPure(
    nullPrototypeSource,
    Object.create(null)
  );
  expectNullPrototypeObject(nullPrototypeDefaulted);
  expect(nullPrototypeDefaulted['__proto__']).toEqual(['x']);

  var nullPrototypeOmitted = omit(nullPrototypeSource, ['brand']);
  expectNullPrototypeObject(nullPrototypeOmitted);
  expect(nullPrototypeOmitted['__proto__']).toEqual(['x']);
});

test('SearchResults does not leak Object.prototype as facet stats', function () {
  var state = new SearchParameters(JSON.parse('{"facets":["__proto__"]}'));
  var responseFacets = JSON.parse('{"__proto__":{"acme":1}}');
  var results = new SearchResults(state, [
    {
      hits: [],
      facets: responseFacets,
      facets_stats: {},
      exhaustiveFacetsCount: true,
    },
  ]);

  expect(results.facets).toHaveLength(1);
  expectNullPrototypeObject(results.facets[0].data);
  expect(results.facets[0].stats).toBeUndefined();
});

test('SearchResults keeps response facet data safe when adding excludes', function () {
  var state = new SearchParameters(
    JSON.parse('{"facets":["brand"],"facetsExcludes":{"brand":["__proto__"]}}')
  );
  var results = new SearchResults(state, [
    {
      hits: [],
      facets: { brand: { acme: 1 } },
      exhaustiveFacetsCount: true,
    },
  ]);

  expectNullPrototypeObject(results.facets[0].data);
  expect(results.facets[0].data.acme).toBe(1);
  expect(
    Object.prototype.hasOwnProperty.call(results.facets[0].data, '__proto__')
  ).toBe(true);
  expect(results.facets[0].data['__proto__']).toBe(0);
});

test('setQueryParameters ignores unsafe top-level parameters', function () {
  var state = new SearchParameters({ query: 'original' });
  var next = state.setQueryParameters(
    JSON.parse(
      '{"__proto__":{"page":"42"},"constructor":{"page":"43"},"prototype":{"page":"44"}}'
    )
  );

  expect(next.query).toBe('original');
  expect(next.page).toBe(state.page);
  expect(next.page).not.toBe(42);
  expect(Object.getPrototypeOf(next)).toBe(SearchParameters.prototype);
  expect(typeof next.getQueryParams).toBe('function');
  expect(state.setQueryParameter('__proto__', { page: '45' })).toBe(state);
  expect(state.setQueryParameter('constructor', { page: '46' })).toBe(state);
  expect({}.page).toBeUndefined();
});

test('adding numeric refinements preserves __proto__ and constructor keys', function () {
  var state = new SearchParameters(
    JSON.parse(
      '{"numericRefinements":{"__proto__":{">=":[1]},"constructor":{"=":[2]},"price":{"__proto__":[3],"constructor":[4],">=":[5]}}}'
    )
  );

  var withProto = state.addNumericRefinement('__proto__', '>=', 2);
  expectNullPrototypeObject(withProto.numericRefinements);
  expect(
    Object.prototype.hasOwnProperty.call(
      withProto.numericRefinements,
      '__proto__'
    )
  ).toBe(true);
  expect(withProto.numericRefinements['__proto__']['>=']).toEqual([1, 2]);
  expect(
    Object.prototype.hasOwnProperty.call(
      withProto.numericRefinements,
      'constructor'
    )
  ).toBe(true);
  expect(withProto.numericRefinements.constructor['=']).toEqual([2]);

  var withPrice = state.addNumericRefinement('price', '>=', 6);
  expect(withPrice.numericRefinements['__proto__']['>=']).toEqual([1]);
  expect(withPrice.numericRefinements.constructor['=']).toEqual([2]);
  expect(
    Object.prototype.hasOwnProperty.call(
      withPrice.numericRefinements.price,
      '__proto__'
    )
  ).toBe(true);
  expect(withPrice.numericRefinements.price['__proto__']).toEqual([3]);
  expect(withPrice.numericRefinements.price.constructor).toEqual([4]);
  expect(withPrice.numericRefinements.price['>=']).toEqual([5, 6]);

  var withConstructor = state.addNumericRefinement('constructor', '=', 3);
  expect(withConstructor.numericRefinements.constructor['=']).toEqual([2, 3]);
  expect(withConstructor.numericRefinements['__proto__']['>=']).toEqual([1]);
});
