import { mountJoystick } from "../field/joystick.js";
import { stations } from "./stations.js";
import { initialFlight, advance, clamp, range, SIZE } from "./flight.js";
import { makeTerrain } from "./terrain.js";
import { renderer } from "./render.js";

const $ = (id) => document.getElementById(id);
const s = initialFlight(),
  terrain = makeTerrain(),
  scene = renderer($("world"), terrain);
const views = ["overhead", "chase", "cockpit"];
let view = 1,
  hold = matchMedia("(prefers-reduced-motion: reduce)").matches;
let local = stations[0],
  lastHud = -1,
  dirty = true;
let turn = 0,
  climb = 0,
  pressed = null,
  touchBoost = false;
let padRoll = false,
  padView = false,
  padBlocked = false;
const keys = new Set(),
  panel = $("panel"),
  world = $("world");

function roll() {
  if (!hold && !panel.open && !s.rollTime) s.rollTime = 1;
}
const joystick = mountJoystick($("stick"), s, roll);
function hint() {
  $("help").textContent = joystick.touch.matches
    ? "Drag to fly · tap stick to roll"
    : "WASD / arrows to fly · click to roll · hold to boost";
}
hint();
joystick.touch.addEventListener("change", hint);
function toggleView() {
  view = (view + 1) % views.length;
  $("view-name").textContent = views[view];
  dirty = true;
}
function setHold(next) {
  hold = next;
  $("hold").firstChild.textContent = next ? "Resume " : "Hold ";
  $("hold").setAttribute("aria-pressed", String(next));
  dirty = true;
}
setHold(hold);
$("hold").onclick = () => setHold(!hold);
$("view").onclick = toggleView;

function reset() {
  keys.clear();
  turn = climb = 0;
  pressed = null;
  touchBoost = false;
  joystick.reset();
}
window.addEventListener("blur", reset);
world.onpointermove = (e) => {
  if (e.pointerType === "touch") return;
  const r = world.getBoundingClientRect();
  const axis = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.12) / 0.75, 0, 1);
  turn = axis(((e.clientX - r.left) / r.width) * 2 - 1);
  climb = axis(1 - ((e.clientY - r.top) / r.height) * 2);
};
world.onpointerdown = (e) => {
  if (e.button !== 0 || e.pointerType === "touch") return;
  world.focus({ preventScroll: true });
  world.setPointerCapture(e.pointerId);
  pressed = performance.now();
};
world.onpointerup = () => {
  if (pressed !== null && performance.now() - pressed < 260) roll();
  pressed = null;
};
world.onpointerleave = () => {
  turn = climb = 0;
};
world.onlostpointercapture = world.onpointercancel = () => {
  pressed = null;
};
$("boost").onpointerdown = (e) => {
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  touchBoost = true;
};
$("boost").onpointerup =
  $("boost").onpointercancel =
  $("boost").onlostpointercapture =
    () => {
      touchBoost = false;
    };
const flying = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyA",
  "KeyD",
  "KeyW",
  "KeyS",
  "ShiftLeft",
  "ShiftRight",
]);
window.onkeydown = (e) => {
  if (panel.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === "Space" && e.target.closest("button,a")) return;
  if (flying.has(e.code)) {
    e.preventDefault();
    keys.add(e.code);
    turn = climb = 0;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) toggleView();
  }
  if (e.code === "KeyP" && !e.repeat) setHold(!hold);
};
window.onkeyup = (e) => keys.delete(e.code);

function controls(now) {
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
        padRoll = !!btn(0);
        padView = !!btn(3);
      } else {
        padView = padRoll = false;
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
        down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft") ||
        turn,
      -1,
      1,
    ),
    climb: clamp(
      joystick.stick.y ||
        stickY ||
        down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown") ||
        climb,
      -1,
      1,
    ),
    boost: Math.max(
      thrust,
      Number(
        touchBoost ||
          down("ShiftLeft", "ShiftRight") ||
          (pressed !== null && now - pressed > 240),
      ),
    ),
  };
}
function openPanel(label, title) {
  reset();
  $("panel-label").textContent = label;
  $("panel-title").textContent = title;
  $("panel-body").replaceChildren();
  if (!panel.open) panel.showModal();
}
$("close").onclick = () => panel.close();
panel.onclose = () => {
  dirty = true;
  world.focus({ preventScroll: true });
};
panel.onclick = (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      panel.close();
  }
};
function element(tag, text, parent) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
const pageByStation = new Map();
function listen(station) {
  openPanel(station.frequency + " MHz · " + station.band, station.name);
  const root = $("panel-body"),
    pages = station.pages;
  const title = element("h3", "", root),
    copy = element("p", "", root),
    link = element("a", "Open ↗", root);
  const nav = element("div", "", root);
  nav.className = "pages";
  const prev = element("button", "← Prev", nav),
    count = element("span", "", nav),
    next = element("button", "Next →", nav);
  function show(n) {
    n = (n + pages.length) % pages.length;
    pageByStation.set(station, n);
    const p = pages[n];
    title.textContent = p.title;
    copy.textContent = p.text;
    link.hidden = !p.link;
    if (p.link) {
      link.href = p.link;
      link.target = p.link.startsWith("mailto:") ? "_self" : "_blank";
      link.rel = "noopener";
    }
    count.textContent = n + 1 + " / " + pages.length;
    prev.onclick = () => show(n - 1);
    next.onclick = () => show(n + 1);
  }
  show(pageByStation.get(station) || 0);
}
$("listen").onclick = () => listen(local);
$("beacon").onclick = () => listen(s.target || local);
$("chart").onclick = () => {
  openPanel("Navigation", "Flight chart");
  element(
    "p",
    "Choose a station to fly there. Steer to take over.",
    $("panel-body"),
  );
  for (const station of stations) {
    const b = element("button", "", $("panel-body"));
    b.className = "routes";
    element("strong", station.name, b);
    element("small", station.band + " ↗", b);
    b.onclick = () => {
      s.target = station;
      panel.close();
      setHold(false);
      lastHud = -1;
    };
  }
};
$("manual").onclick = () => {
  openPanel("RF–02", "Flight controls");
  element(
    "p",
    "Move the pointer or use WASD / arrows to turn, climb and dive. Click to roll. Hold the mouse button or Shift to boost.\n\nOn touch, drag the joystick to fly, tap its centre to roll and hold Boost for thrust.\n\nSpace changes camera. P holds your position. Pick an island on the flight chart for an automatic approach. Open the local frequency to read its transmissions.\n\nController: left stick or D-pad to fly, A / ✕ to roll, RT / R2 to boost, Y / △ to change camera.",
    $("panel-body"),
  );
};

const radar = $("radar").getContext("2d");
function hud() {
  local = stations.reduce((best, p) =>
    range(s, p) < range(s, best) ? p : best,
  );
  $("station-name").textContent = local.name;
  $("signal").textContent = local.frequency + " MHz · local radio";
  $("band").textContent = local.band;
  $("heading").textContent =
    String(((Math.round((s.yaw * 180) / Math.PI) % 360) + 360) % 360).padStart(
      3,
      "0",
    ) + "°";
  $("alt").textContent = Math.round(s.y) + " m";
  $("speed").textContent = Math.round(s.speed * 1.944) + " kt";
  radar.save();
  radar.translate(0, 82);
  radar.scale(1, -1);
  radar.drawImage(terrain.map, 0, 0, 100, 82);
  radar.restore();
  for (const p of stations) {
    radar.fillStyle = p === s.target ? "#ffb654" : "#fff0c9";
    radar.fillRect((p.x / SIZE) * 100 - 1, 82 - (p.z / SIZE) * 82 - 1, 3, 3);
  }
  radar.save();
  radar.translate((s.x / SIZE) * 100, 82 - (s.z / SIZE) * 82);
  radar.rotate(s.yaw);
  radar.beginPath();
  radar.moveTo(0, -5);
  radar.lineTo(3, 4);
  radar.lineTo(0, 2);
  radar.lineTo(-3, 4);
  radar.closePath();
  radar.fillStyle = "#ffb15f";
  radar.fill();
  radar.strokeStyle = "#32494e";
  radar.stroke();
  radar.restore();
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (document.hidden || panel.open) return;
  const input = controls(now);
  if (!hold) {
    if (advance(s, dt, input, terrain.elevation)) {
      setHold(true);
      hud();
      listen(local);
    }
  }
  if (hold && !dirty) return;
  if (now - lastHud > 180 || lastHud === -1 || dirty) {
    hud();
    lastHud = now;
  }
  const station = s.target || local,
    p = scene.draw(s, views[view], station);
  const beacon = $("beacon");
  beacon.hidden = !p || p.x < 0.09 || p.x > 0.9 || p.y < 0.16 || p.y > 0.9;
  if (!beacon.hidden) {
    $("beacon-name").textContent =
      station.name + " · " + Math.round(range(s, station)) + " m";
    beacon.style.left = p.x * 100 + "%";
    beacon.style.top = p.y * 100 + "%";
  }
  dirty = false;
}
let last = performance.now();
new ResizeObserver(() => {
  scene.resize();
  dirty = true;
}).observe(world);
document.addEventListener("visibilitychange", () => {
  reset();
  last = performance.now();
});
scene.resize();
requestAnimationFrame(frame);
