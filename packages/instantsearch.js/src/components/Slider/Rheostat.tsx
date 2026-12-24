/**
 * This is a fork of Rheostat for Preact X, trimmed to the horizontal,
 * two-handle slider used by InstantSearch.
 *
 * @see https://github.com/airbnb/rheostat
 */

/** @jsx h */

import { h, Component, createRef } from 'preact';

import type { ComponentChildren, ComponentType, JSX } from 'preact';

type BoundingBox = { left: number; width: number };

const KEYS = {
  DOWN: 40,
  END: 35,
  ESC: 27,
  HOME: 36,
  LEFT: 37,
  PAGE_DOWN: 34,
  PAGE_UP: 33,
  RIGHT: 39,
  UP: 38,
} as const;
const PERCENT_EMPTY = 0;
const PERCENT_FULL = 100;

function getPosition(value: number, min: number, max: number) {
  return ((value - min) / (max - min)) * 100;
}

function getValue(pos: number, min: number, max: number) {
  if (pos === 0) return min;
  if (pos === 100) return max;

  return Math.round((max - min) * (pos / 100) + min);
}

function getHandleFor(ev: Event) {
  return Number(
    (ev.currentTarget as HTMLElement).getAttribute('data-handle-key')
  );
}

function killEvent(ev: Event) {
  ev.stopPropagation();
  ev.preventDefault();
}

type Style = {
  position?: 'absolute';
  top?: number | string;
  left?: number | string;
  height?: string;
  width?: string;
};

export type PitProps = {
  children: number | string;
  style: Style;
};

export type HandleProps = {
  'aria-valuemax'?: number;
  'aria-valuemin'?: number;
  'aria-valuenow'?: number;
  'aria-disabled': boolean;
  'data-handle-key': number;
  className: 'rheostat-handle';
  key: string;
  onClick: (e: MouseEvent) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  onMouseDown?: (e: MouseEvent) => void;
  onTouchStart?: (e: TouchEvent) => void;
  role: 'slider';
  style: JSX.HTMLAttributes['style'];
  tabIndex: number;
};

type Props = {
  children?: ComponentChildren;
  className?: string;
  disabled?: boolean;
  handle?: ComponentType<HandleProps>;
  max?: number;
  min?: number;
  onClick?: (() => void) | null;
  onChange?: ((state: PublicState) => void) | null;
  onKeyPress?: (() => void) | null;
  onSliderDragEnd?: (() => void) | null;
  onSliderDragMove?: (() => void) | null;
  onSliderDragStart?: (() => void) | null;
  onValuesUpdated?: ((state: PublicState) => void) | null;
  orientation?: 'horizontal' | 'vertical';
  pitComponent?: ComponentType<PitProps> | null;
  pitPoints?: number[];
  progressBar?: ComponentType<JSX.HTMLAttributes> | string;
  snap?: boolean;
  snapPoints?: number[];
  values?: [number, number];
};

type Bounds = [number, number];
type PublicState = { max?: number; min?: number; values: Bounds };

type State = {
  handlePos: Bounds;
  handleDimensions: number;
  sliderBox: Partial<BoundingBox>;
  slidingIndex: number | null;
  values: Bounds;
};

class Rheostat extends Component<Props, State> {
  public static defaultProps = {
    className: '',
    children: null,
    disabled: false,
    handle: null,
    max: PERCENT_FULL,
    min: PERCENT_EMPTY,
    onClick: null,
    onChange: null,
    onKeyPress: null,
    onSliderDragEnd: null,
    onSliderDragMove: null,
    onSliderDragStart: null,
    onValuesUpdated: null,
    orientation: 'horizontal',
    pitComponent: null,
    pitPoints: [],
    progressBar: 'div',
    snap: false,
    snapPoints: [],
    values: [PERCENT_EMPTY],
  };

  public state: State = {
    handlePos: this.props.values!.map((value) =>
      getPosition(value, this.props.min!, this.props.max!)
    ) as Bounds,
    handleDimensions: 0,
    sliderBox: {},
    slidingIndex: null,
    values: this.props.values!,
  };

  private rheostat = createRef<HTMLDivElement>();

  public componentWillReceiveProps = (nextProps: Required<Props>) => {
    const { disabled, min, max } = this.props;
    const { values, slidingIndex } = this.state;

    const minMaxChanged = nextProps.min !== min || nextProps.max !== max;
    const valuesChanged =
      values.length !== nextProps.values.length ||
      values.some((value, idx) => nextProps.values[idx] !== value);

    if (minMaxChanged || valuesChanged) this.updateNewValues(nextProps);

    if (nextProps.disabled && !disabled && slidingIndex !== null) {
      this.endSlide();
    }
  };

  private getPublicState = () => ({
    min: this.props.min,
    max: this.props.max,
    values: this.state.values,
  });

  private getSliderBoundingBox = (): BoundingBox => {
    const node = this.rheostat.current!;
    const rect = node.getBoundingClientRect();

    return {
      left: rect.left,
      width: rect.width || node.clientWidth,
    };
  };

  private getProgressStyle = (idx: number): Style => {
    const { handlePos } = this.state;
    const value = handlePos[idx];

    if (idx === 0) {
      return { left: 0, width: `${value}%` };
    }

    const prevValue = handlePos[idx - 1];
    return { left: `${prevValue}%`, width: `${value - prevValue}%` };
  };

  private getMinValue = (idx: number) =>
    this.state.values[idx - 1]
      ? Math.max(this.props.min!, this.state.values[idx - 1])
      : this.props.min;

  private getMaxValue = (idx: number) =>
    this.state.values[idx + 1]
      ? Math.min(this.props.max!, this.state.values[idx + 1])
      : this.props.max;

  private getHandleDimensions = (ev: Event, sliderBox: BoundingBox) => {
    const handleNode = (ev.currentTarget as HTMLElement) || null;
    if (!handleNode) return 0;

    return ((handleNode.clientWidth / sliderBox.width) * PERCENT_FULL) / 2;
  };

  private getClosestSnapPoint = (value: number) => {
    if (!this.props.snapPoints!.length) return value;

    return this.props.snapPoints!.reduce((snapTo, snap) =>
      Math.abs(snapTo - value) < Math.abs(snap - value) ? snapTo : snap
    );
  };

  private getSnapPosition = (positionPercent: number) => {
    if (!this.props.snap) return positionPercent;

    const { max, min } = this.props as Required<Props>;
    const value = getValue(positionPercent, min, max);

    return getPosition(this.getClosestSnapPoint(value), min, max);
  };

  private getNextPositionForKey = (idx: number, keyCode: number) => {
    const { handlePos, values } = this.state;
    const { max, min, snapPoints } = this.props as Required<Props>;
    const shouldSnap = Boolean(this.props.snap && snapPoints.length);

    let proposedValue = values[idx];
    let proposedPercentage = handlePos[idx];
    const originalPercentage = proposedPercentage;
    let stepValue = 1;

    if (max >= 100) {
      proposedPercentage = Math.round(proposedPercentage);
    } else {
      stepValue = 100 / (max - min);
    }

    const currentIndex = shouldSnap
      ? snapPoints.indexOf(this.getClosestSnapPoint(values[idx]))
      : null;

    const stepMultiplier: {
      [key: number]: (value: number) => number;
    } = {
      [KEYS.LEFT]: (v) => v * -1,
      [KEYS.RIGHT]: (v) => v,
      [KEYS.UP]: (v) => v,
      [KEYS.DOWN]: (v) => v * -1,
      [KEYS.PAGE_DOWN]: (v) => (v > 1 ? -v : v * -10),
      [KEYS.PAGE_UP]: (v) => (v > 1 ? v : v * 10),
    };

    if (Object.prototype.hasOwnProperty.call(stepMultiplier, keyCode)) {
      proposedPercentage += stepMultiplier[keyCode](stepValue);

      if (shouldSnap) {
        if (currentIndex !== null) {
          if (proposedPercentage > originalPercentage) {
            if (currentIndex < snapPoints.length - 1) {
              proposedValue = snapPoints[currentIndex + 1];
            }
          } else if (currentIndex > 0) {
            proposedValue = snapPoints[currentIndex - 1];
          }
        }
      }
    } else if (keyCode === KEYS.HOME) {
      proposedPercentage = PERCENT_EMPTY;
      if (shouldSnap) proposedValue = snapPoints[0];
    } else if (keyCode === KEYS.END) {
      proposedPercentage = PERCENT_FULL;
      if (shouldSnap) proposedValue = snapPoints[snapPoints.length - 1];
    } else {
      return null;
    }

    return shouldSnap
      ? getPosition(proposedValue, min, max)
      : proposedPercentage;
  };

  private getNextState = (idx: number, proposedPosition: number) => {
    const { handlePos } = this.state;
    const { max, min } = this.props as Required<Props>;
    const actualPosition = this.validatePosition(idx, proposedPosition);
    const nextHandlePos = handlePos.map((pos, index) =>
      index === idx ? actualPosition : pos
    ) as Bounds;

    return {
      handlePos: nextHandlePos,
      values: nextHandlePos.map((pos) => getValue(pos, min, max)) as Bounds,
    };
  };

  private getClosestHandle = (positionPercent: number) => {
    const { handlePos } = this.state;

    return handlePos.reduce((closestIdx, _node, idx) => {
      const challenger = Math.abs(handlePos[idx] - positionPercent);
      const current = Math.abs(handlePos[closestIdx] - positionPercent);
      return challenger < current ? idx : closestIdx;
    }, 0);
  };

  private setStartSlide = (ev: MouseEvent | TouchEvent) => {
    const sliderBox = this.getSliderBoundingBox();

    this.setState({
      handleDimensions: this.getHandleDimensions(ev, sliderBox),
      sliderBox,
      slidingIndex: getHandleFor(ev),
    });
  };

  private startMouseSlide = (ev: MouseEvent) => {
    this.setStartSlide(ev);

    document.addEventListener('mousemove', this.handleMouseSlide, false);
    document.addEventListener('mouseup', this.endSlide, false);

    killEvent(ev);
  };

  private startTouchSlide = (ev: TouchEvent) => {
    if (ev.changedTouches.length > 1) return;

    this.setStartSlide(ev);

    document.addEventListener('touchmove', this.handleTouchSlide, false);
    document.addEventListener('touchend', this.endSlide, false);

    killEvent(ev);
  };

  private handleMouseSlide = (ev: MouseEvent) => {
    if (this.state.slidingIndex === null) return;
    this.handleSlide(ev.clientX);
    killEvent(ev);
  };

  private handleTouchSlide = (ev: TouchEvent) => {
    if (this.state.slidingIndex === null) return;

    if (ev.changedTouches.length > 1) {
      this.endSlide();
      return;
    }

    this.handleSlide(ev.changedTouches[0].clientX);
    killEvent(ev);
  };

  private handleSlide = (x: number) => {
    const { slidingIndex: idx, sliderBox } = this.state;
    const positionPercent =
      ((x - sliderBox.left!) / sliderBox.width!) * PERCENT_FULL;

    this.slideTo(idx!, positionPercent);

    if (this.canMove(idx!, positionPercent)) {
      if (this.props.onSliderDragMove) this.props.onSliderDragMove();
    }
  };

  private endSlide = () => {
    const idx = this.state.slidingIndex;
    this.setState({ slidingIndex: null });

    document.removeEventListener('mouseup', this.endSlide, false);
    document.removeEventListener('touchend', this.endSlide, false);
    document.removeEventListener('touchmove', this.handleTouchSlide, false);
    document.removeEventListener('mousemove', this.handleMouseSlide, false);

    if (this.props.snap) {
      const positionPercent = this.getSnapPosition(this.state.handlePos[idx!]);
      this.slideTo(idx!, positionPercent, () => this.fireChangeEvent());
    } else {
      this.fireChangeEvent();
    }
  };

  private handleClick = (ev: MouseEvent) => {
    if ((ev.target as HTMLDivElement).getAttribute('data-handle-key')) return;

    const sliderBox = this.getSliderBoundingBox();
    const positionPercent =
      ((ev.clientX - sliderBox.left) / sliderBox.width) * PERCENT_FULL;

    this.slideTo(
      this.getClosestHandle(positionPercent),
      this.getSnapPosition(positionPercent),
      () => this.fireChangeEvent()
    );
  };

  private handleKeydown = (ev: KeyboardEvent) => {
    const idx = getHandleFor(ev);

    if (ev.keyCode === KEYS.ESC) {
      (ev.currentTarget as HTMLElement).blur();
      return;
    }

    const proposedPercentage = this.getNextPositionForKey(idx, ev.keyCode);
    if (proposedPercentage === null) return;

    if (this.canMove(idx, proposedPercentage)) {
      this.slideTo(idx, proposedPercentage, () => this.fireChangeEvent());
    }

    killEvent(ev);
  };

  private validatePosition = (idx: number, proposedPosition: number) => {
    const { handlePos, handleDimensions } = this.state;

    return Math.max(
      Math.min(
        proposedPosition,
        handlePos[idx + 1] !== undefined
          ? handlePos[idx + 1] - handleDimensions
          : PERCENT_FULL
      ),
      handlePos[idx - 1] !== undefined
        ? handlePos[idx - 1] + handleDimensions
        : PERCENT_EMPTY
    );
  };

  private validateValues = (proposedValues: Bounds, props: Required<Props>) => {
    const { max, min } = props || this.props;

    return proposedValues.map((value, idx, values) => {
      const realValue = Math.max(Math.min(value, max), min);
      return values.length && realValue < values[idx - 1]
        ? values[idx - 1]
        : realValue;
    }) as Bounds;
  };

  public canMove = (idx: number, proposedPosition: number) => {
    const { handlePos, handleDimensions } = this.state;

    if (proposedPosition < PERCENT_EMPTY) return false;
    if (proposedPosition > PERCENT_FULL) return false;

    const nextHandlePosition =
      handlePos[idx + 1] !== undefined
        ? handlePos[idx + 1] - handleDimensions
        : Infinity;
    if (proposedPosition > nextHandlePosition) return false;

    const prevHandlePosition =
      handlePos[idx - 1] !== undefined
        ? handlePos[idx - 1] + handleDimensions
        : -Infinity;
    if (proposedPosition < prevHandlePosition) return false;

    return true;
  };

  public fireChangeEvent = () => {
    const { onChange } = this.props;
    if (onChange) onChange(this.getPublicState());
  };

  public slideTo = (
    idx: number,
    proposedPosition: number,
    onAfterSet?: () => void
  ) => {
    this.setState(this.getNextState(idx, proposedPosition), () => {
      if (onAfterSet) onAfterSet();
    });
  };

  public updateNewValues = (nextProps: Required<Props>) => {
    if (this.state.slidingIndex !== null) return;

    const { max, min, values } = nextProps;
    const nextValues = this.validateValues(values, nextProps);

    this.setState(
      {
        handlePos: nextValues.map((value) =>
          getPosition(value, min, max)
        ) as Bounds,
        values: nextValues,
      },
      () => this.fireChangeEvent()
    );
  };

  public render = () => {
    const {
      disabled,
      handle: Handle,
      min,
      pitComponent: PitComponent,
      pitPoints,
    } = this.props as Required<Props>;
    const { handlePos, values } = this.state;

    return (
      <div
        className="rheostat rheostat-horizontal "
        ref={this.rheostat}
        onClick={disabled ? undefined : this.handleClick}
        style={{ position: 'relative' }}
      >
        <div className="rheostat-background" />
        {handlePos.map((pos, idx) => (
          <Handle
            aria-valuemax={this.getMaxValue(idx)}
            aria-valuemin={this.getMinValue(idx)}
            aria-valuenow={values[idx]}
            aria-disabled={disabled}
            data-handle-key={idx}
            className="rheostat-handle"
            key={`handle-${idx}`}
            onClick={killEvent}
            onKeyDown={disabled ? undefined : this.handleKeydown}
            onMouseDown={disabled ? undefined : this.startMouseSlide}
            onTouchStart={disabled ? undefined : this.startTouchSlide}
            role="slider"
            style={{ left: `${pos}%`, position: 'absolute' }}
            tabIndex={0}
          />
        ))}

        {handlePos.map((_node, idx, arr) => {
          if (idx === 0 && arr.length > 1) return null;

          return (
            <div
              className="rheostat-progress"
              key={`progress-bar-${idx}`}
              style={this.getProgressStyle(idx)}
            />
          );
        })}

        {PitComponent &&
          pitPoints.map((n) => (
            <PitComponent
              key={`pit-${n}`}
              style={{
                left: `${getPosition(n, min, this.props.max!)}%`,
                position: 'absolute',
              }}
            >
              {n}
            </PitComponent>
          ))}
      </div>
    );
  };
}

export default Rheostat;
