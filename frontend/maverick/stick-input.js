// Reads where the player is steering each frame: a game controller (stick, d-pad, trigger and
// edge-triggered roll / view / fire buttons), the on-screen joystick, and the arrow / WASD /
// Shift keys, as turn and climb (−1..1) and boost (0..1).

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createStickInput({ keys, joystick, boostHeld, inRoom, roll, toggleView, fire }) {
  let padBlocked = false,
    padView = false,
    padRoll = false,
    padFire = false;
  return function controls() {
    let stickX = 0,
      stickY = 0,
      thrust = 0;
    // Browsers can deny gamepad access inside a frame. Pointer and joystick
    // input still work there. Edge-trigger the buttons, so one press is one roll.
    if (!padBlocked && navigator.getGamepads) {
      try {
        const pad = Array.from(navigator.getGamepads()).find((p) => p?.connected);
        if (pad) {
          const axis = (v) =>
            Math.abs(v) > 0.16 ? (Math.sign(v) * (Math.abs(v) - 0.16)) / 0.84 : 0;
          const btn = (i) => Number(pad.buttons[i]?.value || 0);
          stickX = axis(pad.axes[0] || 0) + btn(15) - btn(14);
          stickY = -axis(pad.axes[1] || 0) + btn(12) - btn(13);
          thrust = btn(7);
          if (btn(0) && !padRoll) roll();
          if (btn(3) && !padView) toggleView();
          if (btn(2) && (!padFire || inRoom())) fire();
          padFire = !!btn(2);
          padRoll = !!btn(0);
          padView = !!btn(3);
        } else {
          padView = padRoll = padFire = false;
        }
      } catch {
        padBlocked = true;
      }
    }
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    return {
      turn: clamp(
        joystick.stick.x ||
          stickX ||
          down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
        -1,
        1,
      ),
      climb: clamp(
        joystick.stick.y ||
          stickY ||
          down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"),
        -1,
        1,
      ),
      boost: Math.max(
        thrust,
        Number(boostHeld() || down("ShiftLeft", "ShiftRight")),
      ),
    };
  };
}
