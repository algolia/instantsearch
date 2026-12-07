/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */
import { act, fireEvent, render } from '@testing-library/preact';
import { createElement } from 'preact';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';

import { createStickToBottom } from '../stickToBottom';

import type {
  StickToBottomInstance,
  StickToBottomOptions,
} from '../stickToBottom';

const useStickToBottom = createStickToBottom({
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
});

describe('useStickToBottom', () => {
  let instance: StickToBottomInstance;
  let resize: (contentRect: { width: number; height: number }) => void;

  beforeEach(() => {
    jest.useFakeTimers();
    global.ResizeObserver = class ResizeObserverMock {
      constructor(callback: ResizeObserverCallback) {
        resize = (contentRect) =>
          callback([{ contentRect } as ResizeObserverEntry], this);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as typeof ResizeObserver;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function Harness({ options }: { options?: StickToBottomOptions }) {
    instance = useStickToBottom(options);

    return createElement(
      'div',
      { ref: instance.scrollRef, style: { overflow: 'auto' } },
      createElement('div', { ref: instance.contentRef })
    );
  }

  // Browsers report a hidden element (`display: none` on it or an ancestor)
  // as 0 high and scrolled to the top, and restore its scroll position when
  // it's shown again.
  function mockScrollBox(
    scroll: HTMLElement,
    box: { hidden: boolean; scrollHeight: number }
  ) {
    let scrollTop = 0;
    Object.defineProperties(scroll, {
      clientHeight: { configurable: true, get: () => (box.hidden ? 0 : 100) },
      scrollHeight: {
        configurable: true,
        get: () => (box.hidden ? 0 : box.scrollHeight),
      },
      scrollTop: {
        configurable: true,
        get: () => (box.hidden ? 0 : scrollTop),
        set: (value: number) => {
          if (!box.hidden) {
            scrollTop = Math.round(
              Math.max(0, Math.min(value, box.scrollHeight - 100))
            );
          }
        },
      },
    });
  }

  async function runFrames(count: number): Promise<void> {
    await act(async () => {
      jest.advanceTimersByTime(16);
    });
    if (count > 1) {
      await runFrames(count - 1);
    }
  }

  test('releases the scroll guard when content grows after returning to the bottom', () => {
    const { container } = render(createElement(Harness, null));
    const scroll = container.firstElementChild as HTMLDivElement;
    let scrollHeight = 500;

    Object.defineProperties(scroll, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: {
        configurable: true,
        get: () => scrollHeight,
      },
    });
    scroll.scrollTop = 400;

    fireEvent.wheel(scroll, { deltaY: -120 });
    expect(instance.state.isAtBottom).toBe(false);

    scroll.scrollTop = 280;
    fireEvent.scroll(scroll);
    scroll.scrollTop = 400;
    fireEvent.scroll(scroll);

    scrollHeight = 640;

    act(() => {
      jest.advanceTimersByTime(2);
    });

    expect(instance.state.escapedFromLock).toBe(false);
    expect(instance.state.isAtBottom).toBe(true);
  });

  describe('when the chat is hidden and shown again', () => {
    test('keeps a reader who scrolled up where they were', async () => {
      const { container } = render(createElement(Harness, null));
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);
      scroll.scrollTop = 400;
      act(() => resize({ width: 300, height: 500 }));

      fireEvent.wheel(scroll, { deltaY: -120 });
      scroll.scrollTop = 200;
      fireEvent.scroll(scroll);
      await runFrames(2);
      expect(instance.state.isAtBottom).toBe(false);

      box.hidden = true;
      act(() => resize({ width: 0, height: 0 }));

      expect(instance.state.isAtBottom).toBe(false);
      expect(instance.state.escapedFromLock).toBe(true);

      box.hidden = false;
      act(() => resize({ width: 300, height: 500 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(200);
      expect(instance.state.isAtBottom).toBe(false);
    });

    test('keeps following the conversation when it was at the bottom', async () => {
      const { container } = render(createElement(Harness, null));
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);
      scroll.scrollTop = 400;
      act(() => resize({ width: 300, height: 500 }));
      await runFrames(2);

      box.hidden = true;
      act(() => resize({ width: 0, height: 0 }));
      box.scrollHeight = 640;

      box.hidden = false;
      act(() => resize({ width: 300, height: 640 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(539);
      expect(instance.state.isAtBottom).toBe(true);
    });
  });

  describe('when the reader scrolls up while a reply streams', () => {
    async function renderAtBottom() {
      const { container } = render(createElement(Harness, null));
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);
      scroll.scrollTop = 400;
      act(() => resize({ width: 300, height: 500 }));
      await runFrames(2);
      return { scroll, box };
    }

    // The browser scrolls a page up, then the next streamed line arrives.
    async function scrollUpWhileStreaming(
      scroll: HTMLElement,
      box: { scrollHeight: number }
    ) {
      scroll.scrollTop = 300;
      fireEvent.scroll(scroll);
      box.scrollHeight = 560;
      act(() => resize({ width: 300, height: 560 }));
      await runFrames(60);
    }

    test.each([
      ['PageUp', { key: 'PageUp' }],
      ['ArrowUp', { key: 'ArrowUp' }],
      ['Home', { key: 'Home' }],
      ['Shift+Space', { key: ' ', shiftKey: true }],
    ])('stays where %s scrolled it', async (_name, keyInit) => {
      const { scroll, box } = await renderAtBottom();

      fireEvent.keyDown(scroll, keyInit);
      await scrollUpWhileStreaming(scroll, box);

      expect(scroll.scrollTop).toBe(300);
      expect(instance.state.isAtBottom).toBe(false);
    });

    test('stays where the wheel scrolled it', async () => {
      const { scroll, box } = await renderAtBottom();
      // Like the chat's styles, which only scroll the history vertically.
      scroll.style.overflow = '';
      scroll.style.overflowY = 'auto';
      scroll.style.overflowX = 'hidden';

      fireEvent.wheel(scroll.firstElementChild!, { deltaY: -120 });
      await scrollUpWhileStreaming(scroll, box);

      expect(scroll.scrollTop).toBe(300);
      expect(instance.state.isAtBottom).toBe(false);
    });

    test.each([
      [
        'the wheel',
        (target: Element) => fireEvent.wheel(target, { deltaY: -120 }),
      ],
      [
        'ArrowUp',
        (target: Element) => fireEvent.keyDown(target, { key: 'ArrowUp' }),
      ],
    ])(
      'stays where %s scrolled it from an element that only scrolls sideways',
      async (_name, scrollUp) => {
        const { scroll, box } = await renderAtBottom();
        // Browsers compute `overflow-y` to `auto` for `overflow-x: auto`.
        const codeBlock = document.createElement('pre');
        codeBlock.style.overflowX = 'auto';
        codeBlock.style.overflowY = 'auto';
        Object.defineProperties(codeBlock, {
          clientHeight: { configurable: true, value: 40 },
          scrollHeight: { configurable: true, value: 40 },
        });
        scroll.firstElementChild!.append(codeBlock);

        scrollUp(codeBlock);
        await scrollUpWhileStreaming(scroll, box);

        expect(scroll.scrollTop).toBe(300);
        expect(instance.state.isAtBottom).toBe(false);
      }
    );

    test('keeps following when an element inside scrolls up on its own', async () => {
      const { scroll } = await renderAtBottom();
      const list = document.createElement('div');
      list.style.overflowY = 'auto';
      Object.defineProperties(list, {
        clientHeight: { configurable: true, value: 50 },
        scrollHeight: { configurable: true, value: 200 },
      });
      scroll.firstElementChild!.append(list);

      fireEvent.wheel(list, { deltaY: -120 });
      fireEvent.keyDown(list, { key: 'ArrowUp' });

      expect(instance.state.isAtBottom).toBe(true);
    });

    test('keeps following for keys that do not scroll it up', async () => {
      const { scroll } = await renderAtBottom();
      const field = document.createElement('input');
      const widget = document.createElement('div');
      widget.addEventListener('keydown', (event) => event.preventDefault());
      const button = document.createElement('button');
      scroll.firstElementChild!.append(field, widget, button);

      fireEvent.keyDown(scroll, { key: 'PageDown' });
      expect(instance.state.isAtBottom).toBe(true);
      fireEvent.keyDown(field, { key: 'ArrowUp' });
      expect(instance.state.isAtBottom).toBe(true);
      fireEvent.keyDown(widget, { key: 'PageUp' });
      expect(instance.state.isAtBottom).toBe(true);
      // Space activates a focused button instead of scrolling.
      fireEvent.keyDown(button, { key: ' ', shiftKey: true });
      expect(instance.state.isAtBottom).toBe(true);
    });
  });

  describe('when autoScroll is false', () => {
    async function renderAtBottom() {
      const { container } = render(
        createElement(Harness, { options: { autoScroll: false } })
      );
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);
      act(() => resize({ width: 300, height: 500 }));
      await runFrames(60);
      return { scroll, box };
    }

    test('starts at the latest message, then stays put as content grows', async () => {
      const { scroll, box } = await renderAtBottom();
      expect(scroll.scrollTop).toBe(399);

      box.scrollHeight = 600;
      act(() => resize({ width: 300, height: 600 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(399);
      expect(instance.state.isAtBottom).toBe(false);
    });

    test('still scrolls when asked explicitly', async () => {
      const { scroll, box } = await renderAtBottom();

      box.scrollHeight = 600;
      act(() => resize({ width: 300, height: 600 }));
      await runFrames(60);

      act(() => {
        instance.scrollToBottom();
      });
      await runFrames(60);

      expect(scroll.scrollTop).toBe(499);
      expect(instance.state.isAtBottom).toBe(true);
    });

    test('ignores automatic preserveScrollPosition calls', async () => {
      const { scroll, box } = await renderAtBottom();

      box.scrollHeight = 600;
      act(() => resize({ width: 300, height: 600 }));
      await runFrames(60);

      act(() => {
        instance.scrollToBottom({ preserveScrollPosition: true });
      });
      await runFrames(60);

      expect(scroll.scrollTop).toBe(399);
    });

    test('lets an explicit scroll finish when content grows mid-flight', async () => {
      const { scroll, box } = await renderAtBottom();

      box.scrollHeight = 600;
      act(() => resize({ width: 300, height: 600 }));
      await runFrames(60);
      expect(scroll.scrollTop).toBe(399);

      // Sending a message starts a scroll, and the reply streams in while it
      // is still on its way down.
      act(() => {
        instance.scrollToBottom();
      });
      await runFrames(2);

      box.scrollHeight = 800;
      act(() => resize({ width: 300, height: 800 }));
      await runFrames(120);

      expect(scroll.scrollTop).toBe(699);
      expect(instance.state.isAtBottom).toBe(true);
    });

    test('stays at the top when the initial scroll is turned off as well', async () => {
      const { container } = render(
        createElement(Harness, {
          options: { autoScroll: false, initial: false },
        })
      );
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);

      act(() => resize({ width: 300, height: 500 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(0);
      expect(instance.state.isAtBottom).toBe(false);

      box.scrollHeight = 600;
      act(() => resize({ width: 300, height: 600 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(0);
      expect(instance.state.isAtBottom).toBe(false);

      act(() => {
        instance.scrollToBottom();
      });
      await runFrames(120);

      expect(scroll.scrollTop).toBe(499);
      expect(instance.state.isAtBottom).toBe(true);
    });

    test('keeps protecting a scroll that starts in the cleanup frame of the one before it', async () => {
      const { scroll, box } = await renderAtBottom();

      box.scrollHeight = 600;
      act(() => resize({ width: 300, height: 600 }));
      await runFrames(60);
      expect(scroll.scrollTop).toBe(399);

      // Sending again the moment the first scroll resolves: that resolution is
      // the tick which queued the first scroll's cleanup frame, so the cleanup
      // runs against the scroll that has just started.
      let secondScroll = false;
      act(() => {
        Promise.resolve(instance.scrollToBottom()).then(() => {
          if (!secondScroll) {
            secondScroll = true;
            // The reply that landed with the first scroll has some height of
            // its own, so the second scroll still has ground to cover.
            box.scrollHeight = 700;
            instance.scrollToBottom();
          }
        });
      });

      for (let frame = 0; frame < 200 && !secondScroll; frame++) {
        await runFrames(1);
      }
      expect(secondScroll).toBe(true);

      // That cleanup frame.
      await runFrames(2);
      expect(instance.state.explicitScrolling).toBe(true);

      box.scrollHeight = 1000;
      act(() => resize({ width: 300, height: 1000 }));
      await runFrames(120);

      expect(scroll.scrollTop).toBe(899);
      expect(instance.state.isAtBottom).toBe(true);
    });
  });

  describe('when a scroll replaces one that is still running', () => {
    // A scroll that keeps the bottom for a duration — the resize scroll holds
    // for 350ms after it arrives — is replaced by a send while it runs. The
    // older scroll has nothing left to travel, so it only stops on its own once
    // its duration is over.
    async function supersededHold() {
      const { container, rerender } = render(createElement(Harness, null));
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);
      act(() => resize({ width: 300, height: 500 }));
      await runFrames(60);
      expect(scroll.scrollTop).toBe(399);

      act(() => {
        instance.scrollToBottom({ duration: 400 });
      });
      await runFrames(1);
      act(() => {
        instance.scrollToBottom();
      });
      await runFrames(200);

      return { scroll, box, rerender };
    }

    test('releases the scroll state when the older one keeps the bottom', async () => {
      const { scroll, box, rerender } = await supersededHold();

      expect(scroll.scrollTop).toBe(399);
      expect(instance.state.explicitScrolling).toBe(false);
      expect(instance.state.velocity).toBe(0);
      expect(instance.state.lastTick).toBeUndefined();

      // Turning auto-scroll off afterwards: the growth that follows now leaves
      // the reader where they are, and the scroll-to-bottom affordance comes
      // back.
      rerender(createElement(Harness, { options: { autoScroll: false } }));
      box.scrollHeight = 700;
      act(() => resize({ width: 300, height: 700 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(399);
      expect(instance.state.isAtBottom).toBe(false);
    });

    test('eases the next scroll from a standstill', async () => {
      const { scroll } = await supersededHold();

      // The reader scrolls up to re-read, then asks for the latest message.
      fireEvent.wheel(scroll, { deltaY: -120 });
      scroll.scrollTop = 0;
      fireEvent.scroll(scroll);
      await runFrames(2);
      expect(instance.state.isAtBottom).toBe(false);

      act(() => {
        instance.scrollToBottom();
      });
      await runFrames(1);

      // A frame of the spring, not the whole distance: the timing of the
      // superseded scroll must not carry over into this one.
      expect(scroll.scrollTop).toBeLessThan(60);

      await runFrames(200);
      expect(scroll.scrollTop).toBe(399);
    });
  });

  describe('when a resize joins a scroll that is already running', () => {
    test('releases the scroll state when that scroll ends', async () => {
      const { container, rerender } = render(createElement(Harness, null));
      const scroll = container.firstElementChild as HTMLDivElement;
      const box = { hidden: false, scrollHeight: 500 };
      mockScrollBox(scroll, box);
      act(() => resize({ width: 300, height: 500 }));
      await runFrames(60);
      expect(scroll.scrollTop).toBe(399);

      // A send starts a scroll, and the next streamed chunk's resize joins it
      // rather than starting one of its own.
      box.scrollHeight = 700;
      act(() => {
        instance.scrollToBottom();
      });
      await runFrames(1);
      act(() => {
        instance.scrollToBottom({ wait: true });
      });

      await runFrames(120);

      expect(scroll.scrollTop).toBe(599);
      expect(instance.state.explicitScrolling).toBe(false);
      expect(instance.state.velocity).toBe(0);
      expect(instance.state.lastTick).toBeUndefined();

      // Turning auto-scroll off afterwards: the growth that follows now releases
      // the bottom, so the scroll-to-bottom affordance comes back.
      rerender(createElement(Harness, { options: { autoScroll: false } }));
      box.scrollHeight = 900;
      act(() => resize({ width: 300, height: 900 }));
      await runFrames(60);

      expect(scroll.scrollTop).toBe(599);
      expect(instance.state.isAtBottom).toBe(false);
    });
  });
});
