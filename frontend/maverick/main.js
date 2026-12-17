import { paintCoast } from "./coast.js";
import { createScene, DEFAULT_PARAMS } from "./fighter/scene.js";
import { mountJoystick } from "../field/joystick.js";
import { stations } from "./stations.js";
import { themeForHour } from "../src/lib/daylight.js";
import { mountFlightMap } from "./map.js";
import { landingRange } from "./fighter/approach.js";
import { flightAudio } from "./audio.js";
import { placeStations } from "./landmarks.js";
import { styleButtons } from "./buttons.js";
import { followDaylight } from "./daylight.js";
import { createPanel } from "./pages.js";
import { createStickInput } from "./stick-input.js";

const $ = (id) => document.getElementById(id);
styleButtons();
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
let firePointer = null;
function clearRoomStick() {
  pointerStick = null;
  pointerBoost = 0;
  firePointer = null;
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
            arena = createScene({ ...params, intro: false, view: "chase", trails: false },
              (material, size, _x, _y, heights) => paintCoast(material, size, heights), sound);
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
  touchBoost = false;
let image,
  hintTimer,
  last = performance.now();
// Use local wall time, including when a sleeping tab returns in a different time zone.
followDaylight((light) => {
  if (light !== params.timeOfDay) {
    params.timeOfDay = light;
    scene.setParams(scene===solo?params:{...params,intro:false,view:"chase",trails:false});
    dirty = true;
  }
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
  if (on) reset();
  $("fire").disabled = on || scene.mode !== "flight";
  $("hold").querySelector("span").textContent = hold ? "Resume" : "Pause";
  $("hold").setAttribute("aria-pressed", String(on));
  dirty = true;
}
function roll() {
  if (rooms?.active) {
    if (!panel.open) rooms.roll();
    return;
  }
  if (!hold && !panel.open && scene.mode === "flight") scene.roll();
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
  if (hold || panel.open || scene.mode !== "flight") return;
  if (rooms?.active) rooms.fire();
  else scene.fire();
}
const trigger = $("fire");
trigger.onpointerdown = (e) => {
  if (e.button !== 0 || firePointer !== null) return;
  trigger.setPointerCapture(e.pointerId);
  firePointer = e.pointerId;
  fire();
};
trigger.onpointerup = trigger.onpointercancel = trigger.onlostpointercapture = (e) => {
  if (e.pointerId === firePointer) firePointer = null;
};
// Keyboard and assistive clicks have no preceding pointer press.
trigger.onclick = (e) => { if (!e.detail) fire(); };
$("view").onclick = toggleView;
$("hold").onclick = () => {
  setHold(!hold);
  world.focus({ preventScroll: true });
};
joystick.touch.addEventListener("change", viewHint);
window.addEventListener("blur", reset);
world.onpointermove = (e) => {
  if (panel.open || e.pointerType === "touch" || hold || scene.mode !== "flight") return;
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
    if (!panel.open) flightMap.collapse();
    return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  if (
    e.target instanceof HTMLElement &&
    (e.target.matches("input,textarea,select") || e.target.isContentEditable)
  )
    return;
  if (panel.open) {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      const pages = panel.querySelectorAll(".pages > button");
      if (pages.length) {
        e.preventDefault();
        pages[e.code === "ArrowLeft" ? 0 : 1].click();
      }
    }
    return;
  }
  if (e.code === "KeyJ") {
    e.preventDefault();
    if (!e.repeat) $("rooms").click();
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
  if (!rooms?.active && flightMap.shortcut(e.code)) {
    e.preventDefault();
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
  if (e.code === "KeyF" && !e.repeat && !hold && scene.mode === "flight") {
    e.preventDefault();
    keys.add(e.code);
    fire();
  }
  if (e.code === "KeyR" && !e.repeat) roll();
  if (e.code === "KeyP" && !e.repeat) setHold(!hold);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
};
const controls = createStickInput({
  keys,
  joystick,
  boostHeld: () => touchBoost,
  roll,
  toggleView,
  fire,
});

const { openPanel, closePanel, element, listen } = createPanel({
  panel,
  world,
  beforeOpen() {
    reset();
    if (!rooms?.active) setEngine(0);
  },
  collapseMap: () => flightMap.collapse(),
  afterClose: () => {
    dirty = true;
  },
});
function showPilot(){listen(stations.find(station=>station.band==="About me"))}
const flightMap = mountFlightMap(solo, stations, station => {
  if (panel.open) closePanel();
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
  hint(station.name + (joystick.touch.matches ? " · Tap Land on approach" : " · E to land on approach"));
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
// Avoid invalidating styles on every animation frame between mode changes.
function show(control, visible) {
  if (control.hidden === visible) control.hidden = !visible;
}
function updateGroundControls() {
  if (rooms?.active) {
    show($("interact"), false);
    show($("depart"), false);
    show(trigger, true);
    const wrecked = !!arena.position.wrecking;
    if (trigger.disabled !== wrecked) trigger.disabled = wrecked;
    show($("boost"), true);
    show($("view"), true);
    return;
  }
  const mode = scene.mode,
    field = destination || nearestField();
  const label =
    scene.flightReady && distance(field) <= landingRange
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
  show(action, !!label);
  show($("depart"), mode === "parked");
  show(trigger, mode === "flight");
  const disabled = hold || !scene.flightReady;
  if (trigger.disabled !== disabled) trigger.disabled = disabled;
  show($("boost"), mode === "flight");
  show($("view"), canChangeView());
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
  const paused = hold || (!rooms?.active && panel.open);
  if (!rooms?.active) flightMap.update(destination, now);
  if (paused && !dirty) return;

  const input = panel.open || hold ? { turn: 0, climb: 0, boost: 0 } : controls();
  if (firePointer !== null || keys.has("KeyF")) fire();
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
  } else if (!paused) {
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
  setEngine(paused ? 0 : scene.enginePower);
  updateGroundControls();
  const pixels = scene.render();
  image ??= new ImageData(pixels, world.width, world.height);
  ctx.putImageData(image, 0, 0);
  const marker = $("jet-marker");
  const point = scene.jetMarker();
  show(marker, !!point && !scene.canBoard);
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
