// Carousel ids come from a module-level counter, so their value depends on how
// many carousels earlier tests rendered. Renumbering them per test, in order of
// first appearance, keeps snapshots independent of test order while each `id`
// stays paired with its `aria-controls`.
const CAROUSEL_ID = /^ais-Carousel-\d+$/;

let ids = new Map<string, number>();

export function resetCarouselIds() {
  ids = new Map();
}

export const carouselIdSnapshotSerializer: jest.SnapshotSerializerPlugin = {
  test(value) {
    return typeof value === 'string' && CAROUSEL_ID.test(value);
  },
  serialize(value: string) {
    if (!ids.has(value)) {
      ids.set(value, ids.size);
    }

    return `"ais-Carousel-${ids.get(value)}"`;
  },
};
