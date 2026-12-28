/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
/** @jsx h */

import { h, render } from 'preact';

import Rheostat from '../Rheostat';

import type { HandleProps } from '../Rheostat';

function TestHandle(props: HandleProps) {
  return <div {...props} />;
}

function renderRheostat(props: {
  values: [number, number];
  snap?: boolean;
  snapPoints?: number[];
  onChange?: (state: { values: number[] }) => void;
}) {
  const container = document.createElement('div');
  render(
    <Rheostat handle={TestHandle} min={0} max={100} {...props} />,
    container
  );
  return container;
}

function pressKey(handle: Element, keyCode: number) {
  handle.dispatchEvent(
    new KeyboardEvent('keydown', {
      keyCode,
      bubbles: true,
    } as KeyboardEventInit)
  );
}

describe('Rheostat', () => {
  it('does not snap when snap is false', async () => {
    const onChange = jest.fn();
    const container = renderRheostat({
      values: [60, 100],
      snap: false,
      snapPoints: [0, 50, 100],
      onChange,
    });

    pressKey(
      container.querySelector('[data-handle-key="0"]')!,
      39 // ArrowRight
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onChange).toHaveBeenLastCalledWith({
      min: 0,
      max: 100,
      values: [61, 100],
    });
  });

  it('does not revalidate handles when releasing without snapping', async () => {
    const onChange = jest.fn();
    const container = renderRheostat({
      values: [50, 50],
      snap: false,
      onChange,
    });
    const root = container.querySelector('.rheostat') as HTMLElement;
    const handle = container.querySelector(
      '[data-handle-key="0"]'
    ) as HTMLElement;
    root.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 100,
        bottom: 10,
        width: 100,
        height: 10,
      }) as DOMRect;
    Object.defineProperty(handle, 'clientWidth', {
      value: 10,
      configurable: true,
    });

    handle.dispatchEvent(
      new MouseEvent('mousedown', { clientX: 50, bubbles: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    document.dispatchEvent(
      new MouseEvent('mouseup', { clientX: 50, bubbles: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onChange).toHaveBeenLastCalledWith({
      min: 0,
      max: 100,
      values: [50, 50],
    });
  });

  it('advances from the first snap point with the keyboard', async () => {
    const onChange = jest.fn();
    const container = renderRheostat({
      values: [0, 100],
      snap: true,
      snapPoints: [0, 50, 100],
      onChange,
    });

    pressKey(
      container.querySelector('[data-handle-key="0"]')!,
      39 // ArrowRight
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onChange).toHaveBeenLastCalledWith({
      min: 0,
      max: 100,
      values: [50, 100],
    });
  });
});
