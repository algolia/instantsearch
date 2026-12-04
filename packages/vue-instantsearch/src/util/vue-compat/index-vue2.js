import Vue from 'vue';

const isVue2 = true;
const isVue3 = false;
const Vue2 = Vue;
const version = Vue.version;

export { Vue, Vue2, isVue2, isVue3, version };

const augmentCreateElement =
  (createElement) =>
  (tag, propsWithClassName = {}, ...children) => {
    const { className, ...props } = propsWithClassName;

    if (typeof tag === 'function') {
      return tag(
        Object.assign(props, {
          class: className || props.class,
          children: children.length > 0 ? children : undefined,
        })
      );
    }

    if (typeof tag === 'string') {
      const { on, style, attrs, domProps, nativeOn, key, ...rest } = props;
      return createElement(
        tag,
        {
          class: className || props.class,
          attrs: attrs || rest,
          on,
          nativeOn,
          style,
          domProps,
          key,
        },
        children
      );
    }

    return createElement(
      tag,
      Object.assign(props, { class: className || props.class }),
      children
    );
  };

export function renderCompat(fn) {
  return function (createElement) {
    return fn.call(this, augmentCreateElement(createElement));
  };
}

/**
 * A Fragment for the React-style renderer: a plain function component that
 * returns its children. Vue 2 has no native Fragment, but shared
 * `instantsearch-ui-components` factories only use it to group children.
 */
export const Fragment = (props) => (props && props.children) || [];

/**
 * A `createElement` that understands the React-style markup emitted by
 * `instantsearch-ui-components` factories (`className`, `onClick`/`onKeyDown`
 * handlers, and `ref` as a MutableRef `{ current }`), mapping them onto Vue 2's
 * `h`. This is what lets Vue consume shared, hook-driven components (Carousel,
 * Autocomplete, …) rather than reimplementing their markup.
 */
export function augmentReactCreateElement(createElement) {
  return function reactCreateElement(tag, rawProps, ...rest) {
    const props = rawProps || {};
    const children = flattenChildren(rest);
    const childArg = children.length > 0 ? children : undefined;

    // Plain function components (shared sub-factories, Fragment) render eagerly.
    if (typeof tag === 'function') {
      return tag(
        Object.assign({}, props, {
          class: props.className || props.class,
          children: childArg,
        })
      );
    }

    const data = { attrs: {}, domProps: {}, on: {} };

    Object.keys(props).forEach((name) => {
      const value = props[name];

      if (name === 'className') {
        data.class = value;
      } else if (name === 'class') {
        data.class = data.class || value;
      } else if (name === 'style') {
        data.style = value;
      } else if (name === 'key') {
        data.key = value;
      } else if (name === 'children') {
        // handled via the children argument
      } else if (name === 'htmlFor') {
        // React's `htmlFor` is the `for` attribute (label -> control association).
        data.attrs.for = value;
      } else if (name === 'ref') {
        bindMutableRef(data, value);
      } else if (isEventProp(name, value)) {
        // onKeyDown -> keydown, onClick -> click, onFocus -> focus,
        // onFocusCapture -> !focus (Vue 2's capture modifier)
        const isCapture = isCaptureEventProp(name);
        const eventName = name
          .slice(2, isCapture ? -CAPTURE_SUFFIX.length : undefined)
          .toLowerCase();
        data.on[isCapture ? `!${eventName}` : eventName] = value;

        if (typeof tag !== 'string') {
          // A component takes React-style callbacks as props, not as listeners
          // — and every listener name is lower-cased, so `onToggleMaximize`
          // only ever arrives as a `togglemaximize` listener and a component
          // declaring the prop receives nothing. Offer it as a prop too. The
          // props bag (unlike `attrs`) is read only for declared props, so a
          // callback the child does not declare cannot leak into its `$attrs`
          // and get rendered as an attribute; the listener stays for children
          // built on `$listeners`.
          data.props = data.props || {};
          data.props[name] = value;
        }
      } else if (name === 'value' || name === 'checked') {
        // Controlled form fields from shared TSX (e.g. `<input value={query} />`
        // in AutocompleteSearch). In Vue 2, `attrs.value` sets only the initial
        // attribute and won't stay in sync across rerenders — use `domProps`.
        data.domProps[name] = value;
      } else if (typeof value === 'boolean' && name.indexOf('aria-') === 0) {
        // React renders `aria-expanded={false}` as "false"; Vue 2 drops falsy
        // boolean attrs, so stringify to preserve the accessibility contract.
        data.attrs[name] = String(value);
      } else if (typeof value === 'boolean' && typeof tag === 'string') {
        // Vue 2 only recognizes lowercase boolean attributes, so React's
        // `noValidate` / `autoFocus` would render as `novalidate="true"`.
        // Only native elements: a component's camelCase prop (e.g. the
        // Carousel's `showNavigation`) must keep its name to match.
        data.attrs[name.toLowerCase()] = value;
      } else {
        data.attrs[name] = value;
      }
    });

    bindCallbackRefPatch(data, props.ref);

    return createElement(tag, data, childArg);
  };
}

/**
 * Wraps a render function so it receives a React-style `createElement`, the way
 * `renderCompat` provides the Vue-style one.
 *
 * The render function also gets that Vue-style `createElement` as its second
 * argument. Overridable components handed to a widget as Vue component objects
 * need it: the React-style one maps `onX` props onto Vue's listeners (and
 * lower-cases their names), so a child declaring `onSuggestionClick` as a prop
 * never receives the callback — through the Vue-style one it is a real prop.
 */
export function renderReactCompat(fn) {
  return function (createElement) {
    return fn.call(
      this,
      augmentReactCreateElement(createElement),
      createElement
    );
  };
}

const CAPTURE_SUFFIX = 'Capture';

function isCaptureEventProp(name) {
  return name.slice(-CAPTURE_SUFFIX.length) === CAPTURE_SUFFIX;
}

function isEventProp(name, value) {
  if (typeof value !== 'function' || name.length < 3) {
    return false;
  }
  // Matches `on` followed by an uppercase letter (e.g. onClick, onKeyDown)
  // without a regex, to keep static analysers happy.
  const thirdCharCode = name.charCodeAt(2);
  return (
    name[0] === 'o' &&
    name[1] === 'n' &&
    thirdCharCode >= 65 &&
    thirdCharCode <= 90
  );
}

function bindMutableRef(data, ref) {
  // Support both MutableRef objects (`{ current }`) and callback refs
  // (`(element) => void`), the two shapes shared components use.
  const isMutableRef = ref && typeof ref === 'object' && 'current' in ref;
  const isCallbackRef = typeof ref === 'function';

  if (!isMutableRef && !isCallbackRef) {
    return;
  }

  const assign = (element) => {
    if (isCallbackRef) {
      ref(element);
    } else {
      ref.current = element;
    }
  };

  // Vue 2 has no function refs, so populate the ref via vnode lifecycle hooks.
  // `vnode.elm` is the underlying DOM node.
  data.hook = data.hook || {};
  const previousInsert = data.hook.insert;
  const previousDestroy = data.hook.destroy;

  data.hook.insert = (vnode) => {
    assign(vnode.elm);
    if (previousInsert) previousInsert(vnode);
  };
  data.hook.destroy = (vnode) => {
    assign(null);
    if (previousDestroy) previousDestroy(vnode);
  };
}

/**
 * Mirrors React's callback-ref semantics on patch. Vue 2 patches elements in
 * place without re-running `insert`, so `postpatch` re-runs the callback with
 * the latest closure (callers rely on that, e.g.
 * `ref={(el) => sync(el, isStalled)}`). When the callback changed or was
 * removed, the previous one is first called with `null`, like React and Vue 3.
 * It is installed on every element because the old ref can only be cleared from
 * the new vnode's hook. MutableRefs keep insert/destroy semantics only.
 */
function bindCallbackRefPatch(data, ref) {
  const callbackRef = typeof ref === 'function' ? ref : undefined;
  // eslint-disable-next-line no-param-reassign
  data.callbackRef = callbackRef;

  data.hook = data.hook || {};
  const previousPostpatch = data.hook.postpatch;
  data.hook.postpatch = (oldVnode, vnode) => {
    const previousRef = oldVnode.data && oldVnode.data.callbackRef;
    if (previousRef && previousRef !== callbackRef) {
      previousRef(null);
    }
    if (callbackRef) {
      callbackRef(vnode.elm);
    }
    if (previousPostpatch) previousPostpatch(oldVnode, vnode);
  };
}

function flattenChildren(nodes) {
  return nodes.reduce((acc, node) => {
    if (Array.isArray(node)) {
      return acc.concat(flattenChildren(node));
    }
    if (node !== undefined && node !== null && node !== false) {
      acc.push(node);
    }
    return acc;
  }, []);
}

export function getDefaultSlot(component) {
  return component.$slots.default;
}

export function getScopedSlot(component, name) {
  return (component.$scopedSlots || {})[name];
}
/**
 * Renders a scoped slot, or returns `undefined` when it has no content (or the
 * component has no such slot), so the caller can render its default content
 * like `<slot>` does. Vue 2.6 already normalizes an empty slot to `undefined`.
 */
export function renderScopedSlot(slot, props) {
  if (!slot) {
    return undefined;
  }
  const nodes = slot(props);
  if (
    nodes === undefined ||
    nodes === null ||
    (Array.isArray(nodes) && nodes.every((node) => node && node.isComment))
  ) {
    return undefined;
  }
  return nodes;
}

// Vue3-only APIs
export const computed = undefined;
export const createApp = undefined;
export const createSSRApp = undefined;
export const createRef = undefined;
export const customRef = undefined;
export const defineAsyncComponent = undefined;
export const defineComponent = undefined;
export const del = undefined;
export const getCurrentInstance = undefined;
export const h = undefined;
export const inject = undefined;
export const isRaw = undefined;
export const isReactive = undefined;
export const isReadonly = undefined;
export const isRef = undefined;
export const markRaw = undefined;
export const nextTick = undefined;
export const onActivated = undefined;
export const onBeforeMount = undefined;
export const onBeforeUnmount = undefined;
export const onBeforeUpdate = undefined;
export const onDeactivated = undefined;
export const onErrorCaptured = undefined;
export const onMounted = undefined;
export const onServerPrefetch = undefined;
export const onUnmounted = undefined;
export const onUpdated = undefined;
export const provide = undefined;
export const proxyRefs = undefined;
export const reactive = undefined;
export const readonly = undefined;
export const ref = undefined;
export const set = undefined;
export const shallowReactive = undefined;
export const shallowReadonly = undefined;
export const shallowRef = undefined;
// Vue 2 observes objects in place, so a reactive value is the original one.
export const toRaw = (value) => value;
export const toRef = undefined;
export const toRefs = undefined;
export const triggerRef = undefined;
export const unref = undefined;
export const useCSSModule = undefined;
export const useCssModule = undefined;
export const warn = undefined;
export const watch = undefined;
export const watchEffect = undefined;
