/**
 * Shared touch-input state for explorer modes. The DOM joystick writes
 * normalized move axes here; ExplorerRig reads them inside the render
 * loop. Kept framework-free so both sides stay decoupled.
 */
export const explorerTouch = {
  /** -1 (left) .. 1 (right) */
  moveX: 0,
  /** -1 (down) .. 1 (up/forward) */
  moveY: 0,
};
