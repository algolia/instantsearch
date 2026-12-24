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
