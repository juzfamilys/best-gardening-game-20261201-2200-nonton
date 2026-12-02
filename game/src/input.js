// Keyboard and pointer input. Clicks are queued with their logical garden
// coordinates, one-shot presses (start, pause, mute, tool shortcuts) are queued
// as events and taken once by the loop, so a press between two frames is never
// lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const TOOL_KEYS = new Map([
  ['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['Digit4', 3],
  ['Digit5', 4], ['Digit6', 5], ['Digit7', 6],
  ['Numpad1', 0], ['Numpad2', 1], ['Numpad3', 2], ['Numpad4', 3],
  ['Numpad5', 4], ['Numpad6', 5], ['Numpad7', 6],
]);

/**
 * `toLogical(clientX, clientY)` converts a pointer event's client coordinates
 * into the game's 1280x720 logical space.
 */
export function createInput(canvas, toLogical) {
  let actions = 0;
  let clicks = [];
  let toolPresses = [];
  let mouse = { x: -100, y: -100, inside: false };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (TOOL_KEYS.has(event.code)) {
      if (!event.repeat) toolPresses.push(TOOL_KEYS.get(event.code));
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    mouse = { ...toLogical(event.clientX, event.clientY), inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -100, y: -100, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const at = toLogical(event.clientX, event.clientY);
    mouse = { ...at, inside: true };
    clicks.push(at);
  });

  return {
    /** Current pointer position in logical pixels. */
    mouse() {
      return mouse;
    },
    /** Click points since the last call, in logical pixels. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    /** Toolbelt shortcuts pressed since the last call, as row indexes. */
    takeToolPresses() {
      const taken = toolPresses;
      toolPresses = [];
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
