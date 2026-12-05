// Keyboard and pointer input. One-shot presses (start or restart, pause, brew, clear,
// stir) are queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Letter keys and clicks are delivered straight
// to the handlers the game hands in, because they carry a value with them.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CLEAR = 4;
export const ACTION_STIR = 8;
export const ACTION_BACK = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP']);
const CLEAR = new Set(['Escape']);
const STIR = new Set(['KeyR']);
const BACK = new Set(['Backspace']);

export function createInput(target, handlers) {
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const code = event.code;
    if (code.startsWith('Key') && code.length === 4) {
      const letter = code.slice(3);
      if (!event.repeat) handlers.onLetter(letter);
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CLEAR.has(code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (STIR.has(code)) {
      if (!event.repeat) actions |= ACTION_STIR;
    } else if (BACK.has(code)) {
      if (!event.repeat) actions |= ACTION_BACK;
    } else {
      return;
    }
    event.preventDefault();
  });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    handlers.onClick(event.clientX - rect.left, event.clientY - rect.top);
  });

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { takeActions };
}
