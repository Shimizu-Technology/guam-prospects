/**
 * A double tap counts once. The first tap often opens, closes or moves something, and the second would land on whatever
 * slid under the finger. So a press in the same place right after another does nothing, unless it's in a box they type in.
 */
const SOON = 500;
const NEAR = 28;

const writes = (target: EventTarget | null) => target instanceof Element && target.closest("textarea, input:not([type=radio], [type=checkbox])") !== null;

export function oncePressed(): () => void {
  let last = { at: -SOON, x: 0, y: 0 };
  let skip = false;
  const onDown = (e: PointerEvent) => {
    skip = e.timeStamp - last.at < SOON && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR;
  };
  /** A press made by a key has no detail, and the one a label passes to its own radio comes with no new pointer down. */
  const onPress = (e: MouseEvent) => {
    if (!e.isTrusted || (e.type === "click" && e.detail === 0)) return;
    if (skip) {
      e.preventDefault();
      e.stopImmediatePropagation();
    } else if (e.type === "click" && !writes(e.target)) last = { at: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("mousedown", onPress, true);
  document.addEventListener("click", onPress, true);
  return () => {
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("mousedown", onPress, true);
    document.removeEventListener("click", onPress, true);
  };
}
