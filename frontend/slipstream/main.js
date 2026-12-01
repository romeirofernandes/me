import { buttonVariants } from "../src/components/ui/Button.jsx";
import { createScene, DEFAULT_PARAMS } from "./fighter/scene.js";
import { mountJoystick } from "../field/joystick.js";
import { profile } from "../src/content/profile.js";
import { stations } from "./stations.js";
import { themeForHour } from "../src/lib/daylight.js";
import { placeStations } from "./landmarks.js";

const $ = (id) => document.getElementById(id);
const flightButton = buttonVariants({ variant: "secondary", size: "sm" });
for (const control of document.querySelectorAll("button, .back")) {
  const style = control.matches(".back, nav button")
    ? buttonVariants({ variant: control.id === "portfolio" ? "primary" : "secondary", size: "md" })
    : flightButton;
  control.classList.add(...style.split(" "));
}
const world = $("world"),
  panel = $("panel"),
  ctx = world.getContext("2d", { alpha: false });
let hold = matchMedia("(prefers-reduced-motion: reduce)").matches;
const params = { ...DEFAULT_PARAMS, intro: !hold, timeOfDay: themeForHour(new Date().getHours()) };
const scene = createScene(params, placeStations);
const joystick = mountJoystick($("stick"), scene.position, roll);
const keys = new Set();
let dirty = true,
  destination = null,
  airfield = null,
  touchBoost = false,
  padView = false,
  padRoll = false,
  padFire = false,
  padBlocked = false;
let image,
  hintTimer,
  last = performance.now();
// Use local wall time, including when a sleeping tab returns in a different time zone.
let clockTimer;
function syncDaylight() {
  clearTimeout(clockTimer);
  const now = new Date();
  const hour = now.getHours();
  const light = themeForHour(hour);
  const period = light === "day" ? (hour < 12 ? "morning" : "afternoon") : light;
  document.documentElement.dataset.period = period;
  document.documentElement.dataset.theme = light;
  const sky = getComputedStyle(document.documentElement).getPropertyValue("--sky").trim();
  document.querySelector('meta[name="theme-color"]').content = sky;
  if (light !== params.timeOfDay) {
    params.timeOfDay = light;
    scene.setParams(params);
    dirty = true;
  }
  clockTimer = setTimeout(syncDaylight, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
}
syncDaylight();
window.addEventListener("pageshow", syncDaylight);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) syncDaylight();
});
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const offset = (d) => d - scene.worldSize * Math.round(d / scene.worldSize);
function distance(station) {
  return Math.hypot(
    offset(station.x - scene.position.x),
    offset(station.y - scene.position.y),
  );
}
function hint(message) {
  const el = $("help");
  clearTimeout(hintTimer);
  el.textContent = message;
  el.classList.remove("quiet");
  hintTimer = setTimeout(() => el.classList.add("quiet"), 7000);
}
function viewHint() {
  const next = { top: "chase", chase: "cockpit", cockpit: "overhead" }[
    scene.view
  ];
  hint(
    joystick.touch.matches
      ? "Drag to fly · tap stick to roll · View for " + next
      : "Move to steer · click to roll · hold to boost · F to fire · Space for " + next,
  );
}
function toggleView() {
  if (scene.mode !== "flight") return;
  scene.toggleView(hold);
  dirty = true;
  viewHint();
}
function setHold(on) {
  hold = on;
  $("fire").disabled = on || scene.mode !== "flight";
  $("hold").querySelector("span").textContent = hold ? "Resume" : "Pause";
  $("hold").setAttribute("aria-pressed", String(on));
  dirty = true;
}
function roll() {
  if (!hold && !panel.open && scene.mode === "flight") scene.roll();
}
function reset() {
  keys.clear();
  touchBoost = false;
  scene.pointerLeave();
  scene.setKeys(0, 0, false);
  joystick.reset();
}
setHold(hold);
viewHint();
function fire() {
  if (!hold && !panel.open && scene.mode === "flight") scene.fire();
}
$("fire").onclick = fire;
$("view").onclick = toggleView;
$("hold").onclick = () => {
  setHold(!hold);
  world.focus({ preventScroll: true });
};
joystick.touch.addEventListener("change", viewHint);
window.addEventListener("blur", reset);
world.onpointermove = (e) => {
  if (e.pointerType === "touch" || hold || scene.mode !== "flight") return;
  destination = null;
  const r = world.getBoundingClientRect();
  scene.pointerMove(
    ((e.clientX - r.left) * scene.width) / r.width,
    ((e.clientY - r.top) * scene.height) / r.height,
  );
};
world.onpointerdown = (e) => {
  if (e.pointerType === "touch" || e.button !== 0 || hold || scene.mode !== "flight") return;
  world.focus({ preventScroll: true });
  world.setPointerCapture(e.pointerId);
  scene.press();
};
world.onpointerup = (e) => {
  if (e.pointerType !== "touch") scene.release();
};
world.onpointercancel = world.onpointerleave = () => scene.pointerLeave();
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
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  const shortcuts = { KeyH: "portfolio", KeyM: "chart", KeyI: "pilot" };
  if (shortcuts[e.code]) {
    e.preventDefault();
    if (!e.repeat) $(shortcuts[e.code]).click();
    return;
  }
  if (panel.open) {
    const number = /^Digit([1-5])$/.exec(e.code);
    if (number && panel.querySelector(".flight-chart")) {
      panel.querySelectorAll(".routes button")[Number(number[1]) - 1]?.click();
      return;
    }
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      const pages = panel.querySelectorAll(".pages button");
      if (pages.length) {
        e.preventDefault();
        pages[e.code === "ArrowLeft" ? 0 : 1].click();
      }
    }
    return;
  }
  if (e.code === "Space" && e.target.closest("button,a")) return;
  if (flying.has(e.code)) {
    e.preventDefault();
    keys.add(e.code);
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) toggleView();
  }
  if (e.code === "KeyE" && !e.repeat) $("interact").click();
  if (e.code === "KeyT" && !e.repeat && !$("depart").hidden) $("depart").click();
  if (e.code === "KeyF") fire();
  if (e.code === "KeyR" && !e.repeat) roll();
  if (e.code === "KeyP" && !e.repeat) setHold(!hold);
};
window.onkeyup = (e) => keys.delete(e.code);

function controls() {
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
        if (btn(2) && !padFire) fire();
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
      Number(touchBoost || down("ShiftLeft", "ShiftRight")),
    ),
  };
}
function openPanel(title) {
  reset();
  panel.classList.remove("field-notes");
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
  if (tag === "button" || tag === "a") el.className = flightButton;
  el.textContent = text;
  parent.append(el);
  return el;
}
const pageByStation = new Map();
$("pilot-name").textContent = profile.name;
$("pilot-portrait").src = profile.avatar;
$("pilot").onclick = () => listen(stations.find((station) => station.band === "About me"));

function listen(station) {
  openPanel(station.band + " · " + station.name);
  panel.classList.toggle("field-notes", scene.atDesk && station === airfield);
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
  const map = element("button", "Flight map", root);
  map.onclick = () => $("chart").click();
}
$("chart").onclick = () => {
  openPanel("Flight map");
  const map = element("canvas", "", $("panel-body"));
  map.width = map.height = 168;
  map.className = "flight-chart";
  map.setAttribute("aria-label", "Island chart. The gold triangle marks your jet; numbered runways match the destinations below.");
  const pen = map.getContext("2d");
  const size = scene.worldSize;
  const xy = value => ((value % size + size) % size) / size * map.width;
  const shades = ["#193847", "#254b58", "#416672", "#65888b", "#ada889", "#aaa086", "#647e68", "#526e60", "#718b70"];
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    pen.fillStyle = shades[scene.terrainAt(x * size / map.width, y * size / map.height)] || "#849080";
    pen.fillRect(x, y, 1, 1);
  }
  pen.font = "bold 9px monospace";
  stations.forEach((station, i) => {
    const x = xy(station.x), y = xy(station.y);
    pen.fillStyle = "#172732";
    pen.fillRect(x - 4, y - 6, 9, 11);
    pen.fillStyle = "#fff";
    pen.fillText(String(i + 1), x - 2, y + 3);
  });
  pen.save();
  pen.translate(xy(scene.position.x), xy(scene.position.y));
  pen.rotate(scene.position.yaw);
  pen.fillStyle = "#ffcb67";
  pen.beginPath(); pen.moveTo(0,-5); pen.lineTo(3,4); pen.lineTo(-3,4); pen.closePath(); pen.fill();
  pen.restore();
  for (const [i, station] of stations.entries()) {
    const row = element("div", "", $("panel-body"));
    row.className = "routes";
    const entry = element("div", "", row);
    element("small", (i + 1) + " · " + station.name, entry);
    element("strong", station.band, entry);
    const fly = element("button", "Set course", row);
    fly.setAttribute("aria-keyshortcuts", String(i + 1));
    fly.disabled = scene.mode !== "flight";
    fly.setAttribute("aria-label", "Fly to " + station.name);
    fly.onclick = () => {
      panel.close();
      routeTo(station);
    };
  }
  const manual = element("button", "Flight controls", $("panel-body"));
  manual.onclick = () => {
    openPanel("Flight controls");
    element(
      "p",
      "Move to steer · click to roll · hold to boost.\n\nWASD or arrows fly. In chase and cockpit, down climbs and up dives. I opens the pilot bio, M opens the map and H returns to the portfolio. Tab and Enter select a control. Left and right turn pages, and Esc closes the panel. E approaches the nearest runway, steps out, reads a desk, or boards the jet. Walk with WASD or arrows. T takes off from the parked jet. Hold the dive control to crash; E recovers at an airfield. R rolls, F fires, Shift boosts, Space changes view and P pauses.\n\nOn touch, drag the joystick to fly or tap its centre to roll. On a controller, use the left stick, A to roll, X to fire, RT for thrust and Y to change view.",
      $("panel-body"),
    );
  };
};

function nearestField() {
  return stations.reduce((best, field) => distance(field) < distance(best) ? field : best);
}
function routeTo(station) {
  destination = station;
  reset();
  setHold(false);
  hint("Approaching " + station.name + " · steer to cancel");
}
function arrive(station) {
  destination = null;
  airfield = station;
  reset();
  scene.landAt(station);
}
$("interact").onclick = () => {
  if (scene.mode === "flight") routeTo(nearestField());
  else if (scene.mode === "crashed") {
    airfield = nearestField();
    scene.recoverAt(airfield);
    setHold(false);
  } else if (scene.atDesk) listen(airfield);
  else scene.groundAction();
  dirty = true;
  updateGroundControls();
};
$("depart").onclick = () => {
  reset();
  scene.takeOff();
  setHold(false);
  airfield = null;
  updateGroundControls();
  viewHint();
};
function updateGroundControls() {
  const mode = scene.mode;
  const label = mode === "crashed" ? "Recover at airfield" : mode === "parked" ? "Step out" :
    mode === "walking" ? (scene.atDesk ? "Read " + airfield.band : "Board jet") : "Land";
  const status = mode === "crashed" ? "Crash landing" : mode === "landing" ? "Landing at " + airfield.name :
    mode === "parked" ? airfield.name + " · " + airfield.band :
    mode === "walking" ? airfield.name + " · Walk east to the " + airfield.band.toLowerCase() + " desk" :
    destination ? "Approach · " + destination.name : "";
  if ($("ground-status").textContent !== status) $("ground-status").textContent = status;
  const action = $("interact");
  if (action.firstElementChild.textContent !== label) action.firstElementChild.textContent = label;
  action.hidden = mode === "landing" || (mode === "walking" && !scene.atDesk && !scene.canBoard);
  $("depart").hidden = mode !== "parked";
  $("fire").disabled = hold || mode !== "flight";
  $("boost").disabled = $("view").disabled = mode !== "flight";
}
function layout() {
  const w = world.clientWidth,
    h = world.clientHeight;
  const px = clamp(Math.round(Math.sqrt((w * h) / 100000)), 2, 12);
  world.width = Math.ceil(w / px);
  world.height = Math.ceil(h / px);
  scene.resize(world.width, world.height);
  image = null;
  dirty = true;
}
new ResizeObserver(layout).observe(world);
layout();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (document.hidden || panel.open) return;
  const input = controls();
  if (!hold) {
    if (input.turn || input.climb) destination = null;
    if (destination && distance(destination) < 85) {
      arrive(destination);
    } else {
      if (destination) {
        const jet = scene.position;
        const bearing = Math.atan2(
          offset(destination.x - jet.x),
          -offset(destination.y - jet.y),
        );
        const error = bearing - jet.yaw;
        input.turn = clamp(
          Math.atan2(Math.sin(error), Math.cos(error)) * 2,
          -1,
          1,
        );
      }
      scene.setKeys(input.turn, input.climb, false, input.boost);
      scene.step(dt);
    }
  }
  updateGroundControls();
  if (hold && !dirty) return;
  const pixels = scene.render();
  image ??= new ImageData(pixels, world.width, world.height);
  ctx.putImageData(image, 0, 0);
  const desk = scene.deskOnScreen();
  const sign = $("desk-sign");
  sign.hidden = !desk;
  if (desk) {
    sign.style.left = (desk.x * 100) + "%";
    sign.style.top = (desk.y * 100) + "%";
    const page = airfield.pages[pageByStation.get(airfield) || 0];
    if (sign.lastElementChild.textContent !== page.title) {
      sign.firstElementChild.textContent = airfield.band;
      sign.lastElementChild.textContent = page.title;
    }
  }
  dirty = false;
}
document.addEventListener("visibilitychange", () => {
  reset();
  last = performance.now();
});
requestAnimationFrame(frame);
