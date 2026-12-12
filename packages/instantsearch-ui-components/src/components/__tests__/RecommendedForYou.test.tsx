/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx createElement */
import { render } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { createElement, Fragment } from 'preact';

import { createRecommendedForYouComponent } from '../RecommendedForYou';

import type { RecordWithObjectID } from '../../types';
import type { RecommendedForYouProps } from '../RecommendedForYou';

const RecommendedForYou = createRecommendedForYouComponent({
  createElement,
  Fragment,
});

const ItemComponent: RecommendedForYouProps<RecordWithObjectID>['itemComponent'] =
  ({ item }) => <div>{item.objectID}</div>;

describe('RecommendedForYou', () => {
  test('renders items with default layout and header', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[
          {
            objectID: '1',
            __position: 1,
          },
          {
            objectID: '2',
            __position: 2,
          },
        ]}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou"
        >
          <h3
            class="ais-RecommendedForYou-title"
          >
            Recommended for you
          </h3>
          <div
            class="ais-RecommendedForYou-container"
          >
            <ol
              class="ais-RecommendedForYou-list"
            >
              <li
                class="ais-RecommendedForYou-item"
              >
                <div>
                  1
                </div>
              </li>
              <li
                class="ais-RecommendedForYou-item"
              >
                <div>
                  2
                </div>
              </li>
            </ol>
          </div>
        </section>
      </div>
    `);
  });

  test('renders default empty component', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[]}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou ais-RecommendedForYou--empty"
        >
          No results
        </section>
      </div>
    `);
  });

  test('renders custom header', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        headerComponent={({ classNames }) => (
          <div className={classNames.title}>My custom header</div>
        )}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou"
        >
          <div
            class="ais-RecommendedForYou-title"
          >
            My custom header
          </div>
          <div
            class="ais-RecommendedForYou-container"
          >
            <ol
              class="ais-RecommendedForYou-list"
            >
              <li
                class="ais-RecommendedForYou-item"
              >
                <div>
                  1
                </div>
              </li>
            </ol>
          </div>
        </section>
      </div>
    `);
  });

  test('renders custom layout', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        itemComponent={ItemComponent}
        layout={(props) => (
          <div className={props.classNames.container}>
            <ol className={props.classNames.list}>
              {props.items.map((item) => (
                <li key={item.objectID} className={props.classNames.item}>
                  <props.itemComponent
                    item={item}
                    onClick={jest.fn()}
                    onAuxClick={jest.fn()}
                    sendEvent={jest.fn()}
                  />
                </li>
              ))}
            </ol>
          </div>
        )}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou"
        >
          <h3
            class="ais-RecommendedForYou-title"
          >
            Recommended for you
          </h3>
          <div
            class="ais-RecommendedForYou-container"
          >
            <ol
              class="ais-RecommendedForYou-list"
            >
              <li
                class="ais-RecommendedForYou-item"
              >
                <div>
                  1
                </div>
              </li>
            </ol>
          </div>
        </section>
      </div>
    `);
  });

  test('renders custom empty component', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[]}
        emptyComponent={() => <Fragment>My custom empty component</Fragment>}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou ais-RecommendedForYou--empty"
        >
          My custom empty component
        </section>
      </div>
    `);
  });

  test('sends a `click` event when clicking on an item', () => {
    const sendEvent = jest.fn();
    const items = [{ objectID: '1', __position: 1 }];

    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={items}
        itemComponent={ItemComponent}
        sendEvent={sendEvent}
      />
    );

    userEvent.click(
      container.querySelectorAll('.ais-RecommendedForYou-item')[0]
    );

    expect(sendEvent).toHaveBeenCalledTimes(1);
    expect(sendEvent).toHaveBeenNthCalledWith(
      1,
      'click:internal',
      items[0],
      'Item Clicked'
    );
  });

  test('accepts custom title translation', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        translations={{ title: 'My custom title' }}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou"
        >
          <h3
            class="ais-RecommendedForYou-title"
          >
            My custom title
          </h3>
          <div
            class="ais-RecommendedForYou-container"
          >
            <ol
              class="ais-RecommendedForYou-list"
            >
              <li
                class="ais-RecommendedForYou-item"
              >
                <div>
                  1
                </div>
              </li>
            </ol>
          </div>
        </section>
      </div>
    `);
  });

  test('keeps a custom `className` on the root element with items', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        className="custom"
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container.querySelector('.ais-RecommendedForYou')).toHaveClass(
      'custom'
    );
  });

  test('keeps the default layout mounted across renders', () => {
    const { container, rerender } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        sendEvent={jest.fn()}
      />
    );
    const list = container.querySelector('.ais-RecommendedForYou-list');

    rerender(
      <RecommendedForYou
        status="idle"
        items={[
          { objectID: '1', __position: 1 },
          { objectID: '2', __position: 2 },
        ]}
        sendEvent={jest.fn()}
      />
    );

    expect(container.querySelector('.ais-RecommendedForYou-list')).toBe(list);
  });

  test('forwards `div` props to the root element', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        hidden={true}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(
      container.querySelector<HTMLDivElement>('.ais-RecommendedForYou')!.hidden
    ).toBe(true);
  });

  test('accepts custom class names', () => {
    const { container } = render(
      <RecommendedForYou
        status="idle"
        items={[{ objectID: '1', __position: 1 }]}
        classNames={{
          root: 'ROOT',
          title: 'TITLE',
          container: 'CONTAINER',
          list: 'LIST',
          item: 'ITEM',
        }}
        itemComponent={ItemComponent}
        sendEvent={jest.fn()}
      />
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <section
          class="ais-RecommendedForYou ROOT"
        >
          <h3
            class="ais-RecommendedForYou-title TITLE"
          >
            Recommended for you
          </h3>
          <div
            class="ais-RecommendedForYou-container CONTAINER"
          >
            <ol
              class="ais-RecommendedForYou-list LIST"
            >
              <li
                class="ais-RecommendedForYou-item ITEM"
              >
                <div>
                  1
                </div>
              </li>
            </ol>
          </div>
        </section>
      </div>
    `);
  });
});
