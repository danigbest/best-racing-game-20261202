// Senja Grand Prix — keyboard input.
// One job: track which driving keys are held, and expose one-shot presses.

const KEYMAP = {
  ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  Space: "brake",
};

export function createInput() {
  const held = { up: false, down: false, left: false, right: false, brake: false };
  const pressed = new Set();
  let anyKeyHandler = null;

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (action) {
      if (!held[action]) pressed.add(action);
      held[action] = true;
      event.preventDefault();
    }
    if (event.code === "Enter" || event.code === "Space") pressed.add("confirm");
    if (event.code === "KeyM") pressed.add("mute");
    if (event.code === "KeyR") pressed.add("restart");
    if (event.code === "KeyP") pressed.add("pause");
    if (anyKeyHandler) anyKeyHandler(event.code);
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) held[action] = false;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  return {
    held,
    wasPressed(action) {
      return pressed.has(action);
    },
    consume(action) {
      const had = pressed.has(action);
      if (had) pressed.delete(action);
      return had;
    },
    clearPresses() {
      pressed.clear();
    },
    onAnyKey(handler) {
      anyKeyHandler = handler;
    },
  };
}
