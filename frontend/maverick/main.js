import { buttonVariants } from "../src/components/ui/Button.jsx";
import { createScene, DEFAULT_PARAMS } from "./fighter/scene.js";
import { mountJoystick } from "../field/joystick.js";
import { stations } from "./stations.js";
import { themeForHour } from "../src/lib/daylight.js";
import { mountFlightMap } from "./map.js";
import { landingRange } from "./fighter/approach.js";
import { flightAudio } from "./audio.js";
import { placeStations } from "./landmarks.js";
import { joinPresence } from "../src/lib/presence.js";

const $ = (id) => document.getElementById(id);
const flightButton = buttonVariants({ variant: "secondary", size: "sm" });
for (const control of document.querySelectorAll("button, .back")) {
  const style = control.matches(".back, nav button, .call, #room-copy")
    ? buttonVariants({ variant: control.matches("#portfolio, .call") ? "primary" : "secondary", size: "md" })
    : flightButton;
  control.classList.add(...style.split(" "));
}
// Keyboard users still get focus rings, but only once they press Tab.
addEventListener("keydown", (e) => {
  if (e.key === "Tab") document.documentElement.dataset.tabbing = "";
}, true);
addEventListener("pointerdown", () => delete document.documentElement.dataset.tabbing, true);
const world = $("world"),
  panel = $("panel"),
  ctx = world.getContext("2d", { alpha: false });
let hold = matchMedia("(prefers-reduced-motion: reduce)").matches;
const params = { ...DEFAULT_PARAMS, intro: !hold, timeOfDay: themeForHour(new Date().getHours()) };
const { play: sound, setEngine } = flightAudio($("sound"));
const solo = createScene(params, placeStations, sound);
let scene = solo,
  rooms,
  mounting,
  arena,
  savedHold,
  pointerStick,
  pointerBoost = 0;
let heldFire = false;
function clearRoomStick() {
  pointerStick = null;
  pointerBoost = 0;
  heldFire = false;
}
async function loadRooms() {
  mounting ??= import("./room/ui.js")
    .then(({ mountRooms }) =>
      mountRooms({
        panel,
        openPanel,
        closePanel,
        element,
        world,
        start() {
          if (scene === solo) {
            savedHold = hold;
            arena = createScene({ ...params, intro: false, view: "chase", trails: false }, undefined, sound);
            scene = arena;
            reset();
            setHold(false);
            layout();
          }
          document.body.classList.add("in-room");
          $("hold").hidden = $("chart").hidden = true;
          $("help").classList.add("quiet");
        },
        stop() {
          reset();
          clearRoomStick();
          scene = solo;
          arena = null;
          solo.setParams(params);
          document.body.classList.remove("in-room");
          $("hold").hidden = $("chart").hidden = false;
          setHold(savedHold);
          layout();
          updateGroundControls();
          image = new ImageData(solo.render(), world.width, world.height);
          ctx.putImageData(image, 0, 0);
        },
        trace: (from, to) => arena?.trace(from, to),
      }),
    )
    .catch((err) => {
      mounting = null;
      throw err;
    });
  rooms = await mounting;
  return rooms;
}
$("rooms").onclick = async () => {
  try {
    (await loadRooms()).open();
  } catch {
    hint("Could not load multiplayer. Try again.");
  }
};
const joystick = mountJoystick($("stick"), scene.position, roll, { quickTap: true });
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
    scene.setParams(scene===solo?params:{...params,intro:false,view:"chase",trails:false});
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
  if (rooms?.active) return;
  if (scene.mode === "walking" || scene.mode === "exiting") {
    hint(joystick.touch.matches ? "Drag to walk · return to the jet to board" : "WASD to walk · E beside the jet to board");
    return;
  }
  if (scene.mode !== "flight") return;
  hint(joystick.touch.matches ? "Drag to fly · tap the stick to roll" : "Point to steer · Space to change view");
}
function canChangeView() {
  return scene.mode === "flight" || scene.mode === "landing" || scene.mode === "departing";
}
function toggleView() {
  if (!canChangeView() || (rooms?.active && arena?.position.wrecking)) return;
  scene.toggleView(hold);
  dirty = true;
  hint(({ top: "Overhead", chase: "Chase", cockpit: "Cockpit" })[scene.view] + " view");
}
function setHold(on) {
  hold = on;
  $("fire").disabled = on || scene.mode !== "flight";
  $("hold").querySelector("span").textContent = hold ? "Resume" : "Pause";
  $("hold").setAttribute("aria-pressed", String(on));
  dirty = true;
}
function roll() {
  if (rooms?.active) {
    if (panel.hidden) rooms.roll();
    return;
  }
  if (!hold && panel.hidden && scene.mode === "flight") scene.roll();
}
function reset() {
  clearRoomStick();
  keys.clear();
  touchBoost = false;
  scene.pointerLeave();
  scene.setKeys(0, 0, false);
  joystick.reset();
}
setHold(hold);
viewHint();
function fire() {
  if (rooms?.active) {
    if (panel.hidden) rooms.fire();
    return;
  }
  if (!hold && panel.hidden && scene.mode === "flight") scene.fire();
}
$("fire").onclick = fire;
$("fire").onpointerdown = (e) => {
  if (rooms?.active) {
    e.currentTarget.setPointerCapture(e.pointerId);
    heldFire = true;
    fire();
  }
};
$("fire").onpointerup =
  $("fire").onpointercancel =
  $("fire").onlostpointercapture =
    () => {
      heldFire = false;
    };
$("view").onclick = toggleView;
$("hold").onclick = () => {
  setHold(!hold);
  world.focus({ preventScroll: true });
};
joystick.touch.addEventListener("change", viewHint);
window.addEventListener("blur", reset);
world.onpointermove = (e) => {
  if (!panel.hidden || e.pointerType === "touch" || hold || scene.mode !== "flight") return;
  if (destination && !rooms?.active) return;
  const r = world.getBoundingClientRect();
  if (rooms?.active) {
    const axis = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.055) / 0.76, 0, 1);
    pointerStick = {
      turn: axis((2 * (e.clientX - r.left)) / r.width - 1),
      climb: axis(1 - (2 * (e.clientY - r.top)) / r.height),
    };
    return;
  }
  scene.pointerMove(
    ((e.clientX - r.left) * scene.width) / r.width,
    ((e.clientY - r.top) * scene.height) / r.height,
  );
};
world.onpointerdown = (e) => {
  if (!panel.hidden) { closePanel(); return; }
  destination = null;
  if (e.pointerType === "touch" || e.button !== 0 || hold || scene.mode !== "flight") return;
  world.focus({ preventScroll: true });
  world.setPointerCapture(e.pointerId);
  if (rooms?.active) {
    pointerBoost = performance.now();
    return;
  }
  scene.press();
};
world.onpointerup = (e) => {
  if (rooms?.active) {
    if (pointerBoost && performance.now() - pointerBoost < 200) roll();
    pointerBoost = 0;
    return;
  }
  if (e.pointerType !== "touch") scene.release();
};
world.onpointercancel = world.onpointerleave = () => {
  pointerStick = null;
  pointerBoost = false;
  scene.pointerLeave();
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
  if (e.code === "Escape") {
    if (!panel.hidden) closePanel();
    else flightMap.collapse();
    return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  if (
    e.target instanceof HTMLElement &&
    (e.target.matches("input,textarea,select") || e.target.isContentEditable)
  )
    return;
  if (e.code === "KeyJ") {
    e.preventDefault();
    if (!e.repeat && panel.hidden) $("rooms").click();
    return;
  }
  if (rooms?.active && e.code === "KeyC") {
    e.preventDefault();
    if (!e.repeat) rooms.copy();
    return;
  }
  if (rooms?.active && ["KeyP", "KeyM", "KeyI", "KeyT", "KeyE"].includes(e.code)) return;
  if (e.code === "KeyI") {
    if (!e.repeat) showPilot();
    return;
  }
  const shortcuts = { KeyH: "portfolio", KeyM: "chart", KeyV: "sound" };
  if (shortcuts[e.code]) {
    e.preventDefault();
    if (!e.repeat) $(shortcuts[e.code]).click();
    return;
  }
  if (!rooms?.active && panel.hidden && flightMap.shortcut(e.code)) {
    e.preventDefault();
    return;
  }
  if (!panel.hidden) {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      const pages = panel.querySelectorAll(".pages > button");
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
    pointerStick = null;
    keys.add(e.code);
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) toggleView();
  }
  if (e.code === "KeyE" && !e.repeat && !$("interact").hidden) $("interact").click();
  if (e.code === "KeyT" && !e.repeat && !$("depart").hidden) $("depart").click();
  if (e.code === "KeyF") {
    if (rooms?.active) heldFire = true;
    fire();
  }
  if (e.code === "KeyR" && !e.repeat) roll();
  if (e.code === "KeyP" && !e.repeat) setHold(!hold);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "KeyF") heldFire = false;
};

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
        if (btn(2) && (!padFire || rooms?.active)) fire();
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
function openPanel(title, eyebrow = "") {
  reset();
  panel.classList.remove("field-notes","record-panel");
  $("panel-title").textContent = title;
  $("panel-eyebrow").textContent = eyebrow;
  $("panel-eyebrow").hidden = !eyebrow;
  $("panel-body").replaceChildren();
  flightMap.collapse();
  panel.hidden = false;
  panel.focus({ preventScroll: true });
}
function closePanel() {
  if (panel.hidden) return;
  panel.hidden = true;
  panel.dispatchEvent(new Event("close"));
  dirty = true;
  world.focus({ preventScroll: true });
}
$("close").onclick = closePanel;
function element(tag, text, parent, variant = "secondary") {
  const el = document.createElement(tag);
  if (tag === "button" || tag === "a") el.className = buttonVariants({ variant, size: "md" });
  el.textContent = text;
  parent.append(el);
  return el;
}
const pageByStation = new Map();
function showPilot(){listen(stations.find(station=>station.band==="About me"))}

function listen(station) {
  openPanel(station.name, station.band);
  panel.classList.toggle("field-notes", scene.atDesk && station === airfield);
  const root = $("panel-body"),
    pages = station.pages;
  const page = element("article", "", root);
  page.className = "page";
  const nav = element("div", "", root);
  nav.className = "pages";
  nav.hidden = pages.length < 2;
  const prev = element("button", "←", nav),
    dots = element("div", "", nav),
    next = element("button", "→", nav);
  prev.setAttribute("aria-label", "Previous");
  next.setAttribute("aria-label", "Next");
  dots.className = "dots";
  const marks = pages.map((p, i) => {
    const dot = document.createElement("button");
    dot.setAttribute("aria-label", p.title + " · " + (i + 1) + " of " + pages.length);
    dot.onclick = () => show(i);
    dots.append(dot);
    return dot;
  });
  function show(n) {
    n = (n + pages.length) % pages.length;
    pageByStation.set(station, n);
    const p = pages[n];
    page.replaceChildren();
    if (p.image) {
      const figure = element("figure", "", page),
        img = document.createElement("img");
      img.src = p.image;
      img.alt = p.title;
      img.decoding = "async";
      img.onload = () => figure.classList.add("loaded");
      figure.append(img);
    }
    const head = element("div", "", page);
    head.className = "page-head";
    if (p.logo?.src) {
      const logo = document.createElement("img");
      logo.src = p.logo.src;
      logo.alt = "";
      logo.className = "logo" + (p.logo.padded ? " padded" : "");
      if (p.logo.tone) logo.style.background = p.logo.tone;
      head.append(logo);
    }
    const heading = element("div", "", head);
    element("h3", p.title, heading);
    if (p.meta) element("small", p.meta, heading);
    element("p", p.text, page);
    if (p.tags?.length) {
      const tags = element("ul", "", page);
      tags.className = "tags";
      for (const tag of p.tags) element("li", tag, tags);
    }
    if (p.link) {
      const link = element("a", "Open ↗", page, "primary");
      link.href = p.link;
      link.target = p.link.startsWith("mailto:") ? "_self" : "_blank";
      link.rel = "noopener";
    }
    // Warm the neighbouring photos so paging feels instant.
    for (const d of [1, -1]) {
      const near = pages[(n + d + pages.length) % pages.length];
      if (near.image) new Image().src = near.image;
    }
    marks.forEach((m, i) => m.setAttribute("aria-current", String(i === n)));
    prev.onclick = () => show(n - 1);
    next.onclick = () => show(n + 1);
    root.scrollTop = 0;
  }
  show(pageByStation.get(station) || 0);
}
const flightMap = mountFlightMap(solo, stations, station => {
  if (!panel.hidden) closePanel();
  routeTo(station);
  world.focus({ preventScroll: true });
});

function nearestField() {
  return stations.reduce((best, field) => (distance(field) < distance(best) ? field : best));
}
function routeTo(station) {
  if (scene.mode !== "flight") return;
  destination = station;
  reset();
  setHold(false);
  hint(station.name + " · E to land on approach");
}
function arrive(station) {
  if (!scene.landAt(station)) return;
  airfield = station;
  destination = null;
  reset();
  setHold(false);
  world.focus({ preventScroll: true });
  hint(joystick.touch.matches ? "Landing · tap View to change camera" : "Landing · Space to change camera");
}
$("interact").onclick = () => {
  if (scene.mode === "flight") arrive(destination || nearestField());
  else if (scene.mode === "crashed") {
    airfield = nearestField();
    scene.recoverAt(airfield);
    setHold(false);
  } else if (scene.atDesk) listen(airfield);
  else {
    scene.groundAction();
    if (scene.mode === "exiting") viewHint();
    if (scene.mode === "boarding") $("help").classList.add("quiet");
    setHold(false);
  }
  dirty = true;
  updateGroundControls();
};
$("depart").onclick = () => {
  reset();
  scene.takeOff();
  hint(joystick.touch.matches ? "Taking off · tap View to change camera" : "Taking off · Space to change camera");
  world.focus({ preventScroll: true });
  setHold(false);
  airfield = null;
  updateGroundControls();
};
function updateGroundControls() {
  if(rooms?.active){
    $("interact").hidden=$("depart").hidden=true;
    $("fire").hidden=true;
    $("boost").hidden=$("view").hidden=false;
    return;
  }
  const mode = scene.mode,
    field = destination || nearestField();
  const label =
    scene.readyToLand && distance(field) <= landingRange
      ? "Land · " + field.name
      : mode === "parked"
        ? "Step out"
        : mode === "crashed"
          ? "Recover"
          : scene.atDesk
            ? "Read " + airfield.band
            : scene.canBoard && mode === "walking"
              ? "Board jet"
              : "";
  const action = $("interact");
  if (action.firstElementChild.textContent !== label) action.firstElementChild.textContent = label;
  action.hidden = !label;
  $("depart").hidden = mode !== "parked";
  $("fire").hidden = mode !== "flight";
  $("fire").disabled = hold || mode !== "flight";
  $("boost").hidden = mode !== "flight";
  $("view").hidden = !canChangeView();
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
  if (document.hidden) return;
  if (!rooms?.active) flightMap.update(destination);

  const input = !panel.hidden ? { turn: 0, climb: 0, boost: 0 } : controls();
  let flight;
  if (rooms?.active) {
    if (pointerStick && !input.turn && !input.climb) Object.assign(input, pointerStick);
    if (pointerBoost && performance.now() - pointerBoost >= 200) input.boost = 1;
    flight = rooms.update(dt, input);
    if (!flight) {
      setEngine(0);
      return;
    }
    scene.arenaFrame(flight, dt);
    if (heldFire && panel.hidden) rooms.fire();
  } else if (!hold) {
    if (input.turn || input.climb) destination = null;
    if (destination) {
      const jet = scene.position;
      const bearing = Math.atan2(offset(destination.x - jet.x), -offset(destination.y - jet.y));
      const orbit = clamp((210 - distance(destination)) / 85, 0, 1.4);
      const error = bearing + orbit - jet.yaw;
      input.turn = clamp(Math.atan2(Math.sin(error), Math.cos(error)) * 2, -1, 1);
    }
    scene.setKeys(input.turn, input.climb, false, input.boost);
    scene.step(dt);
  }
  setEngine(hold ? 0 : scene.enginePower);
  updateGroundControls();
  if (hold && !dirty) return;
  const pixels = scene.render();
  image ??= new ImageData(pixels, world.width, world.height);
  ctx.putImageData(image, 0, 0);
  const marker = $("jet-marker");
  const point = scene.jetMarker();
  marker.hidden = !point || scene.canBoard;
  if (!marker.hidden) {
    const x = clamp(point.x * world.clientWidth, 45, world.clientWidth - 45);
    const y = clamp(point.y * world.clientHeight - 10, 86, world.clientHeight - 110);
    marker.style.left = x + "px";
    marker.style.top = y + "px";
    const angle = Math.atan2(point.y * world.clientHeight - y, point.x * world.clientWidth - x);
    marker.style.setProperty("--bearing", angle + "rad");
  }
  if (flight) rooms.draw(flight, scene);
  dirty = false;
}
document.addEventListener("visibilitychange", () => {
  reset();
  last = performance.now();
});
requestAnimationFrame(frame);

let returning = false;
try {
  returning = !!sessionStorage.getItem("maverick.flight");
} catch {
  /* optional */
}
if (returning || new URL(location.href).searchParams.has("room"))
  loadRooms()
    .then((r) => r.boot())
    .catch(() => hint("Could not load multiplayer."));
// Pilots count toward the live visitor total on the portfolio footer.
joinPresence();
