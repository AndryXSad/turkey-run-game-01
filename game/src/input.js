// Turkey Run: keyboard + mouse input, gathered into one small queue of
// intents the game loop consumes. Nothing here knows about game state.

export function createInput(canvas) {
  const queue = [];
  const held = new Set();

  function push(action) {
    queue.push(action);
  }

  function onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'KeyR', 'KeyP', 'KeyM', 'Enter'].includes(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    held.add(code);
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') push('jump');
    if (code === 'ArrowDown' || code === 'KeyS') push('slide');
    if (code === 'KeyR') push('restart');
    if (code === 'KeyP') push('pause');
    if (code === 'KeyM') push('mute');
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    push({ type: 'tap', x, y });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // Drain everything queued since the last frame, in order.
    drain() {
      return queue.splice(0, queue.length);
    },
    isSliding() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
  };
}
