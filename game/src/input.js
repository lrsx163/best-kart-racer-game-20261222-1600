// Keyboard + touch controls. Arrows/WASD drive, Shift/Space drift, E/Enter item.
export const keys = {};
export const touch = { left: false, right: false, gas: false, brake: false, drift: false, item: false };

export function bindInput(onAction) {
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onAction(e.code);
    keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  document.querySelectorAll('[data-touch]').forEach(btn => {
    const name = btn.dataset.touch;
    const on = e => { e.preventDefault(); touch[name] = true; if (name === 'item') onAction('KeyE'); };
    const off = e => { e.preventDefault(); touch[name] = false; };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  });
}

export function playerInput() {
  return {
    throttle: !!(keys.ArrowUp || keys.KeyW || touch.gas),
    brake: !!(keys.ArrowDown || keys.KeyS || touch.brake),
    steer: ((keys.ArrowRight || keys.KeyD || touch.right) ? 1 : 0) -
           ((keys.ArrowLeft || keys.KeyA || touch.left) ? 1 : 0),
    drift: !!(keys.ShiftLeft || keys.ShiftRight || keys.Space || touch.drift),
  };
}
