// Keyboard and mouse, read once a frame. Movement is WASD or the arrow keys;
// the mouse aims the ship and its button (or Space) fires. P pauses, M mutes,
// R restarts instantly from the game-over screen, Enter/Space confirms.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

/**
 * The input for one game: movement() returns a unit vector (or 0, 0), aim() the
 * mouse position in canvas pixels, firing() whether the trigger is held, and
 * takeActions() the one-shot actions pressed since the last call.
 */
export function createInput(canvas) {
  const keys = new Set();
  const actions = { bits: 0 };
  let mouse = { x: 640, y: 360, down: false };
  let spaceDown = false;

  const onKeyDown = (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions.bits |= ACTION_CONFIRM;
      spaceDown = true;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') actions.bits |= ACTION_PAUSE;
    else if (event.code === 'KeyR') actions.bits |= ACTION_RESTART;
    else if (event.code === 'KeyM') actions.bits |= ACTION_MUTE;
    if (MOVE_KEYS[event.code] !== undefined || event.code === 'Space') event.preventDefault();
  };
  const onKeyUp = (event) => {
    keys.delete(event.code);
    if (event.code === 'Space') spaceDown = false;
  };
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  const onMouseDown = (event) => {
    if (event.button === 0) {
      mouse.down = true;
      actions.bits |= ACTION_CONFIRM;
    }
  };
  const onMouseUp = (event) => {
    if (event.button === 0) mouse.down = false;
  };
  const onBlur = () => {
    keys.clear();
    mouse.down = false;
    spaceDown = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    movement() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = MOVE_KEYS[code];
        if (dir !== undefined) {
          x += dir[0];
          y += dir[1];
        }
      }
      const len = Math.hypot(x, y);
      return len === 0 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
    },
    aim() {
      return { x: mouse.x, y: mouse.y };
    },
    firing() {
      return mouse.down || spaceDown;
    },
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
  };
}
