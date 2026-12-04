import { createStableWidgetParams } from '../widgetParams';

describe('createStableWidgetParams', () => {
  const { isEqualWidgetParams, snapshotWidgetParams } =
    createStableWidgetParams();

  it('compares plain objects and arrays by content', () => {
    const fetch = () => {};

    expect(
      isEqualWidgetParams(
        { transport: { fetch, headers: { a: '1' } }, items: [1, 2] },
        { transport: { fetch, headers: { a: '1' } }, items: [1, 2] }
      )
    ).toBe(true);
    expect(
      isEqualWidgetParams(
        { transport: { headers: { a: '1' } } },
        { transport: { headers: { a: '2' } } }
      )
    ).toBe(false);
    expect(isEqualWidgetParams({ a: 1 }, { a: 1, b: undefined })).toBe(false);
  });

  it('compares everything else by reference', () => {
    expect(isEqualWidgetParams({ fetch: () => {} }, { fetch: () => {} })).toBe(
      false
    );
  });

  it('snapshots plain objects so in-place mutations are detected', () => {
    const params = { transport: { headers: { a: '1' } } };
    const snapshot = snapshotWidgetParams(params);

    params.transport.headers.a = '2';

    expect(isEqualWidgetParams(snapshot, params)).toBe(false);
  });

  it('compares and snapshots `isReferencePath` paths by reference', () => {
    const helpers = createStableWidgetParams(
      (path) => path.length === 1 && path[0] === 'component'
    );
    const component = { render() {} };

    expect(
      helpers.isEqualWidgetParams(
        { component },
        { component: { ...component } }
      )
    ).toBe(false);
    expect(helpers.snapshotWidgetParams({ component }).component).toBe(
      component
    );
  });
});
