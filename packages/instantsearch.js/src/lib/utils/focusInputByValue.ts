/**
 * Focuses the first input in `containerNode` whose `value` is `value`.
 *
 * The JS widgets remount custom `item` templates when their item changes, and
 * Preact doesn't keep the focus on the control that was clicked when it
 * re-renders (https://github.com/preactjs/preact/issues/3242). Calling this
 * after rendering lets keyboard users keep navigating from the input they
 * refined with.
 */
export function focusInputByValue(containerNode: HTMLElement, value: string) {
  const inputs = containerNode.getElementsByTagName('input');

  for (let i = 0; i < inputs.length; i++) {
    if (inputs[i].value === value) {
      inputs[i].focus();
      return;
    }
  }
}
