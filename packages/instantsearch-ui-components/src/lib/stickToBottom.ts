/* !---------------------------------------------------------------------------------------------
 *  Copyright (c) StackBlitz. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import type { Hooks } from '../types';

export interface StickToBottomState {
  scrollTop: number;
  lastScrollTop?: number;
  ignoreScrollToTop?: number;
  targetScrollTop: number;
  calculatedTargetScrollTop: number;
  scrollDifference: number;
  resizeDifference: number;

  animation?: {
    behavior: 'instant' | Required<SpringAnimation>;
    ignoreEscapes: boolean;
    promise: Promise<boolean>;

    /**
     * The `scrollToBottom()` call driving this animation. A call that gets
     * superseded needs to know whether the animation is its own to clear.
     */
    scrollId: number;
  };
  lastTick?: number;
  velocity: number;
  accumulated: number;

  /**
   * Whether a `scrollToBottom()` call that wasn't automatic (sending a
   * message, clicking the scroll-to-bottom button) is still running. Content
   * growth must not cancel it when `autoScroll` is off.
   */
  explicitScrolling: boolean;

  /**
   * Id of the newest `scrollToBottom()` call that started a scroll of its own.
   * Only that call's release frame may clear the scroll state.
   */
  latestScrollId: number;

  escapedFromLock: boolean;
  isAtBottom: boolean;
  isNearBottom: boolean;

  resizeObserver?: ResizeObserver;
}

const DEFAULT_SPRING_ANIMATION = {
  /**
   * A value from 0 to 1, on how much to damp the animation.
   * 0 means no damping, 1 means full damping.
   *
   * @default 0.7
   */
  damping: 0.7,

  /**
   * The stiffness of how fast/slow the animation gets up to speed.
   *
   * @default 0.05
   */
  stiffness: 0.05,

  /**
   * The inertial mass associated with the animation.
   * Higher numbers make the animation slower.
   *
   * @default 1.25
   */
  mass: 1.25,
};

export type SpringAnimation = Partial<typeof DEFAULT_SPRING_ANIMATION>;

export type Animation = ScrollBehavior | SpringAnimation;

export interface ScrollElements {
  scrollElement: HTMLElement;
  contentElement: HTMLElement;
}

export type GetTargetScrollTop = (
  targetScrollTop: number,
  context: ScrollElements
) => number;

export interface StickToBottomOptions extends SpringAnimation {
  resize?: Animation;
  initial?: Animation | boolean;
  targetScrollTop?: GetTargetScrollTop;

  /**
   * Whether to follow content that grows below the scroll viewport.
   *
   * When `false`, content that grows after the initial layout stays where it
   * is: the reader is not dragged to the bottom while a reply streams in.
   * Explicit calls to `scrollToBottom()` (sending a message, the
   * scroll-to-bottom button) still scroll.
   *
   * @default true
   */
  autoScroll?: boolean;
}

export type ScrollToBottomOptions =
  | ScrollBehavior
  | {
      animation?: Animation;

      /**
       * Whether to wait for any existing scrolls to finish before
       * performing this one. Or if a millisecond is passed,
       * it will wait for that duration before performing the scroll.
       *
       * @default false
       */
      wait?: boolean | number;

      /**
       * Whether to prevent the user from escaping the scroll,
       * by scrolling up with their mouse.
       */
      ignoreEscapes?: boolean;

      /**
       * Only scroll to the bottom if we're already at the bottom.
       *
       * @default false
       */
      preserveScrollPosition?: boolean;

      /**
       * The extra duration in ms that this scroll event should persist for.
       * (in addition to the time that it takes to get to the bottom)
       *
       * Not to be confused with the duration of the animation -
       * for that you should adjust the animation option.
       *
       * @default 0
       */
      duration?: number | Promise<void>;
    };

export type ScrollToBottom = (
  scrollOptions?: ScrollToBottomOptions
) => Promise<boolean> | boolean;
export type StopScroll = () => void;

const STICK_TO_BOTTOM_OFFSET_PX = 70;
const SIXTY_FPS_INTERVAL_MS = 1000 / 60;
const RETAIN_ANIMATION_DURATION_MS = 350;

let mouseDown = false;

if (typeof window !== 'undefined') {
  window.document?.addEventListener('mousedown', () => {
    mouseDown = true;
  });

  window.document?.addEventListener('mouseup', () => {
    mouseDown = false;
  });

  window.document?.addEventListener('click', () => {
    mouseDown = false;
  });
}

export interface StickToBottomInstance {
  contentRef: { current: HTMLDivElement | null };
  scrollRef: { current: HTMLDivElement | null };
  scrollToBottom: ScrollToBottom;
  stopScroll: StopScroll;
  isAtBottom: boolean;
  isNearBottom: boolean;
  escapedFromLock: boolean;
  state: StickToBottomState;
}

type CreateStickToBottomParams = Pick<
  Hooks,
  'useCallback' | 'useEffect' | 'useMemo' | 'useRef' | 'useState'
>;

export function createStickToBottom({
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
}: CreateStickToBottomParams) {
  return function useStickToBottom(
    options: StickToBottomOptions = {}
  ): StickToBottomInstance {
    const [escapedFromLock, updateEscapedFromLock] = useState(false);
    const [isAtBottom, updateIsAtBottom] = useState(options.initial !== false);
    const [isNearBottom, setIsNearBottom] = useState(false);

    const optionsRef = useRef<StickToBottomOptions>(null!);
    optionsRef.current = options;

    // Create refs early so they can be used in other hooks
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);

    const isSelecting = useCallback(() => {
      if (!mouseDown) {
        return false;
      }

      if (typeof window === 'undefined') {
        return false;
      }

      const selection = window.getSelection();
      if (!selection || !selection.rangeCount) {
        return false;
      }

      const range = selection.getRangeAt(0);
      return (
        range.commonAncestorContainer.contains(scrollRef.current) ||
        scrollRef.current?.contains(range.commonAncestorContainer)
      );
    }, []);

    // biome-ignore lint/correctness/useExhaustiveDependencies: state is intentionally stable
    const state = useMemo<StickToBottomState>(() => {
      let lastCalculation:
        | { targetScrollTop: number; calculatedScrollTop: number }
        | undefined;

      return {
        escapedFromLock,
        isAtBottom,
        resizeDifference: 0,
        accumulated: 0,
        velocity: 0,
        explicitScrolling: false,
        latestScrollId: 0,

        get scrollTop() {
          return scrollRef.current?.scrollTop ?? 0;
        },
        set scrollTop(scrollTop: number) {
          if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollTop;
            state.ignoreScrollToTop = scrollRef.current.scrollTop;
          }
        },

        get targetScrollTop() {
          if (!scrollRef.current || !contentRef.current) {
            return 0;
          }

          return (
            scrollRef.current.scrollHeight - 1 - scrollRef.current.clientHeight
          );
        },
        get calculatedTargetScrollTop() {
          if (!scrollRef.current || !contentRef.current) {
            return 0;
          }

          const { targetScrollTop } = this;

          if (!optionsRef.current.targetScrollTop) {
            return targetScrollTop;
          }

          if (lastCalculation?.targetScrollTop === targetScrollTop) {
            return lastCalculation.calculatedScrollTop;
          }

          const calculatedScrollTop = Math.max(
            Math.min(
              optionsRef.current.targetScrollTop(targetScrollTop, {
                scrollElement: scrollRef.current,
                contentElement: contentRef.current,
              }),
              targetScrollTop
            ),
            0
          );

          lastCalculation = { targetScrollTop, calculatedScrollTop };

          requestAnimationFrame(() => {
            lastCalculation = undefined;
          });

          return calculatedScrollTop;
        },

        get scrollDifference() {
          return this.calculatedTargetScrollTop - this.scrollTop;
        },

        get isNearBottom() {
          return this.scrollDifference <= STICK_TO_BOTTOM_OFFSET_PX;
        },
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const setIsAtBottom = useCallback(
      (value: boolean) => {
        state.isAtBottom = value;
        updateIsAtBottom(value);
      },
      [state]
    );

    const setEscapedFromLock = useCallback(
      (value: boolean) => {
        state.escapedFromLock = value;
        updateEscapedFromLock(value);
      },
      [state]
    );

    const scrollToBottom = useCallback<ScrollToBottom>(
      (scrollOptions = {}) => {
        if (typeof scrollOptions === 'string') {
          scrollOptions = { animation: scrollOptions };
        }

        // Automatic calls (content growth, streaming updates) pass
        // `preserveScrollPosition`. When auto-scroll is off they must not move
        // the reader; explicit calls, and the one initial scroll the resize
        // observer lets through, still do.
        if (
          optionsRef.current.autoScroll === false &&
          scrollOptions.preserveScrollPosition
        ) {
          return false;
        }

        // Set once this call starts its own scroll, below: it makes the release
        // frame further down this call's, and not a stale one from a scroll
        // that already resolved. A call that joins the animation already
        // running never claims it, because it registers no release frame.
        let scrollId = 0;

        if (!scrollOptions.preserveScrollPosition) {
          setIsAtBottom(true);
          state.explicitScrolling = true;
        }

        const waitElapsed = Date.now() + (Number(scrollOptions.wait) || 0);
        const behavior = mergeAnimations(
          optionsRef.current,
          scrollOptions.animation
        );
        const { ignoreEscapes = false } = scrollOptions;

        let durationElapsed: number;
        let startTarget = state.calculatedTargetScrollTop;

        if (scrollOptions.duration instanceof Promise) {
          scrollOptions.duration.then(
            () => {
              durationElapsed = Date.now();
            },
            () => {
              durationElapsed = Date.now();
            }
          );
        } else {
          durationElapsed = waitElapsed + (scrollOptions.duration ?? 0);
        }

        const next = (): Promise<boolean> => {
          const promise = new Promise(requestAnimationFrame).then(() => {
            // A newer call has taken the scroll, so this one stops driving it —
            // and takes the animation it installed with it. Left behind, that
            // record of a scroll which no longer runs is what the next call
            // joins, and nothing would move again. The newer call owns the
            // timing from here, so nothing is released here.
            if (scrollId !== state.latestScrollId) {
              if (state.animation?.scrollId === scrollId) {
                state.animation = undefined;
              }

              return state.isAtBottom;
            }

            if (!state.isAtBottom) {
              state.animation = undefined;

              return false;
            }

            const { scrollTop } = state;
            const tick = performance.now();
            const tickDelta =
              (tick - (state.lastTick ?? tick)) / SIXTY_FPS_INTERVAL_MS;
            state.animation ||= {
              behavior,
              promise,
              ignoreEscapes,
              scrollId,
            };

            if (state.animation.behavior === behavior) {
              state.lastTick = tick;
            }

            if (isSelecting()) {
              return next();
            }

            if (waitElapsed > Date.now()) {
              return next();
            }

            if (
              scrollTop < Math.min(startTarget, state.calculatedTargetScrollTop)
            ) {
              if (state.animation?.behavior === behavior) {
                if (behavior === 'instant') {
                  state.scrollTop = state.calculatedTargetScrollTop;
                  return next();
                }

                state.velocity =
                  (behavior.damping * state.velocity +
                    behavior.stiffness * state.scrollDifference) /
                  behavior.mass;
                state.accumulated += state.velocity * tickDelta;
                state.scrollTop += state.accumulated;

                if (state.scrollTop !== scrollTop) {
                  state.accumulated = 0;
                }
              }

              return next();
            }

            if (durationElapsed > Date.now()) {
              startTarget = state.calculatedTargetScrollTop;

              return next();
            }

            state.animation = undefined;

            /**
             * If we're still below the target, then queue
             * up another scroll to the bottom with the last
             * requested animatino.
             */
            if (state.scrollTop < state.calculatedTargetScrollTop) {
              return scrollToBottom({
                animation: mergeAnimations(
                  optionsRef.current,
                  optionsRef.current.resize
                ),
                ignoreEscapes,
                duration:
                  Math.max(0, durationElapsed - Date.now()) || undefined,
              });
            }

            return state.isAtBottom;
          });

          return promise.then((result) => {
            requestAnimationFrame(() => {
              // A scroll started in this frame keeps its own velocity and its
              // protection against content growth, so only the newest call
              // clears anything.
              if (!state.animation && scrollId === state.latestScrollId) {
                state.lastTick = undefined;
                state.velocity = 0;
                state.explicitScrolling = false;
              }
            });

            return result;
          });
        };

        if (scrollOptions.wait !== true) {
          state.animation = undefined;
        }

        if (state.animation?.behavior === behavior) {
          // The request that started this animation still owns the release
          // frame, so joining it takes nothing.
          return state.animation.promise;
        }

        scrollId = ++state.latestScrollId;

        return next();
      },
      [setIsAtBottom, isSelecting, state]
    );

    const stopScroll = useCallback((): void => {
      setEscapedFromLock(true);
      setIsAtBottom(false);
    }, [setEscapedFromLock, setIsAtBottom]);

    const handleScroll = useCallback(
      ({ target }: Event) => {
        if (target !== scrollRef.current) {
          return;
        }

        const { scrollTop, ignoreScrollToTop } = state;
        let { lastScrollTop = scrollTop } = state;
        const isNearBottom = state.isNearBottom;

        state.lastScrollTop = scrollTop;
        state.ignoreScrollToTop = undefined;

        if (ignoreScrollToTop && ignoreScrollToTop > scrollTop) {
          /**
           * When the user scrolls up while the animation plays, the `scrollTop` may
           * not come in separate events; if this happens, to make sure `isScrollingUp`
           * is correct, set the lastScrollTop to the ignored event.
           */
          lastScrollTop = ignoreScrollToTop;
        }

        setIsNearBottom(isNearBottom);

        /**
         * Scroll events may come before a ResizeObserver event,
         * so in order to ignore resize events correctly we use a
         * timeout.
         *
         * @see https://github.com/WICG/resize-observer/issues/25#issuecomment-248757228
         */
        setTimeout(() => {
          /**
           * When theres a resize difference ignore the resize event.
           */
          if (state.resizeDifference || scrollTop === ignoreScrollToTop) {
            return;
          }

          if (isSelecting()) {
            setEscapedFromLock(true);
            setIsAtBottom(false);
            return;
          }

          const isScrollingDown = scrollTop > lastScrollTop;
          const isScrollingUp = scrollTop < lastScrollTop;

          if (state.animation?.ignoreEscapes) {
            state.scrollTop = lastScrollTop;
            return;
          }

          if (isScrollingUp) {
            setEscapedFromLock(true);
            setIsAtBottom(false);
          }

          if (isScrollingDown) {
            setEscapedFromLock(false);
          }

          if (!state.escapedFromLock && isNearBottom) {
            setIsAtBottom(true);
          }
        }, 1);
      },
      [setEscapedFromLock, setIsAtBottom, isSelecting, state]
    );

    /**
     * The browser may cancel the scrolling from the mouse wheel or the
     * keyboard if we update it from the animation in meantime, and while
     * content streams in, its scroll events are taken for resizes.
     * To prevent this, always escape before the browser scrolls up.
     */
    const escapeScrollingUp = useCallback(
      (target: EventTarget | null) => {
        // The closest ancestor that scrolls vertically takes the scroll.
        // `overflowY` because the chat only lets the history scroll
        // vertically, so its `overflow` reads `hidden auto`. An element that
        // only scrolls sideways, like a code block, computes `overflowY` to
        // `auto` too, so its content also has to be taller than it.
        let element = target as HTMLElement | null;
        while (element && element !== scrollRef.current) {
          const { overflowY } = getComputedStyle(element);
          if (
            (overflowY === 'scroll' || overflowY === 'auto') &&
            element.scrollHeight > element.clientHeight
          ) {
            return;
          }

          element = element.parentElement;
        }

        if (
          element &&
          element.scrollHeight > element.clientHeight &&
          !state.animation?.ignoreEscapes
        ) {
          setEscapedFromLock(true);
          setIsAtBottom(false);
        }
      },
      [setEscapedFromLock, setIsAtBottom, state]
    );

    const handleWheel = useCallback(
      ({ target, deltaY }: WheelEvent) => {
        if (deltaY < 0) {
          escapeScrollingUp(target);
        }
      },
      [escapeScrollingUp]
    );

    const handleKeyDown = useCallback(
      (event: KeyboardEvent) => {
        // The path, rather than `target`, also finds the history inside a
        // shadow root.
        const path = event.composedPath();
        const target = path[0] as HTMLElement;
        // Text fields move the caret with these keys, and a key another
        // handler took doesn't scroll.
        if (
          !scrollRef.current ||
          !path.includes(scrollRef.current) ||
          event.defaultPrevented ||
          target.isContentEditable ||
          /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)
        ) {
          return;
        }

        if (
          ['ArrowUp', 'PageUp', 'Home'].includes(event.key) ||
          // Space activates a focused button or disclosure instead.
          (event.key === ' ' &&
            event.shiftKey &&
            !target.matches('button, summary'))
        ) {
          escapeScrollingUp(target);
        }
      },
      [escapeScrollingUp]
    );

    // Attach scroll, wheel and keyboard event listeners
    useEffect(() => {
      const scroll = scrollRef.current;
      if (!scroll) {
        return undefined;
      }

      // On the document, so the page's own key handlers have run, including
      // React's, which are delegated to its root.
      const { ownerDocument } = scroll;
      scroll.addEventListener('scroll', handleScroll, { passive: true });
      scroll.addEventListener('wheel', handleWheel, { passive: true });
      ownerDocument.addEventListener('keydown', handleKeyDown);

      return () => {
        scroll.removeEventListener('scroll', handleScroll);
        scroll.removeEventListener('wheel', handleWheel);
        ownerDocument.removeEventListener('keydown', handleKeyDown);
      };
    }, [handleScroll, handleWheel, handleKeyDown]);

    // Attach ResizeObserver to content element
    useEffect(() => {
      const content = contentRef.current;
      if (!content) {
        return undefined;
      }

      let previousHeight: number | undefined;

      const resizeObserver = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;

        /**
         * Hiding the content (`display: none` on it or an ancestor) reports a
         * 0×0 box. That isn't a resize: handling it as a shrink re-pins a
         * reader who scrolled up, and scrolls them back down once it's shown
         * again. The browser keeps the scroll position in the meantime.
         */
        if (width === 0 && height === 0) {
          return;
        }

        const difference = height - (previousHeight ?? height);

        state.resizeDifference = difference;

        /**
         * Sometimes the browser can overscroll past the target,
         * so check for this and adjust appropriately.
         */
        if (state.scrollTop > state.targetScrollTop) {
          state.scrollTop = state.targetScrollTop;
        }

        setIsNearBottom(state.isNearBottom);

        if (difference >= 0) {
          const autoScroll = optionsRef.current.autoScroll !== false;

          if (!autoScroll && previousHeight !== undefined) {
            /**
             * Auto-scroll is off: content that grows after the initial layout
             * stays below the viewport. Don't interrupt an explicit scroll
             * (send, scroll-to-bottom button) that is still running; otherwise
             * expose the scroll-to-bottom affordance.
             */
            if (!state.explicitScrolling) {
              setEscapedFromLock(true);
              setIsAtBottom(false);
            }
          } else {
            /**
             * If it's a positive resize, scroll to the bottom when we're
             * already at the bottom. With auto-scroll off, the first layout is
             * the only automatic scroll the reader gets, so it goes through
             * even though nothing has scrolled yet — unless `initial` is off
             * too: that leaves `isAtBottom` false, which is exactly the gate
             * `preserveScrollPosition` respects.
             */
            const animation = mergeAnimations(
              optionsRef.current,
              previousHeight
                ? optionsRef.current.resize
                : optionsRef.current.initial
            );
            const forceToBottom =
              !autoScroll && optionsRef.current.initial !== false;

            scrollToBottom({
              animation,
              wait: true,
              preserveScrollPosition: !forceToBottom,
              duration:
                animation === 'instant'
                  ? undefined
                  : RETAIN_ANIMATION_DURATION_MS,
            });
          }
        } else if (state.isNearBottom) {
          /**
           * Else if it's a negative resize, check if we're near the bottom
           * if we are want to un-escape from the lock, because the resize
           * could have caused the container to be at the bottom.
           */
          setEscapedFromLock(false);
          setIsAtBottom(true);
        }

        previousHeight = height;

        /**
         * Reset the resize difference after the scroll event
         * has fired. Requires a rAF to wait for the scroll event,
         * and a setTimeout to wait for the other timeout we have in
         * resizeObserver in case the scroll event happens after the
         * resize event.
         */
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (state.resizeDifference === difference) {
              state.resizeDifference = 0;
            }
          }, 1);
        });
      });

      resizeObserver.observe(content);
      state.resizeObserver = resizeObserver;

      return () => {
        resizeObserver.disconnect();
        state.resizeObserver = undefined;
      };
    }, [
      state,
      setIsNearBottom,
      setEscapedFromLock,
      setIsAtBottom,
      scrollToBottom,
    ]);

    return {
      contentRef,
      scrollRef,
      scrollToBottom,
      stopScroll,
      isAtBottom: isAtBottom || isNearBottom,
      isNearBottom,
      escapedFromLock,
      state,
    };
  };
}

const animationCache = new Map<string, Readonly<Required<SpringAnimation>>>();

function mergeAnimations(
  ...animations: Array<Animation | boolean | undefined>
) {
  const result = { ...DEFAULT_SPRING_ANIMATION };
  let instant = false;

  animations.forEach((animation) => {
    if (animation === 'instant') {
      instant = true;
      return;
    }

    if (typeof animation !== 'object') {
      return;
    }

    instant = false;

    result.damping = animation.damping ?? result.damping;
    result.stiffness = animation.stiffness ?? result.stiffness;
    result.mass = animation.mass ?? result.mass;
  });

  const key = JSON.stringify(result);

  if (!animationCache.has(key)) {
    animationCache.set(key, Object.freeze(result));
  }

  return instant ? 'instant' : animationCache.get(key)!;
}
