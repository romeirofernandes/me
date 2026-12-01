import { buttonVariants } from "../src/components/ui/Button.jsx";
import { createScene, DEFAULT_PARAMS } from "./fighter/scene.js";
import { mountJoystick } from "../field/joystick.js";
import { stations } from "./stations.js";
import { themeForHour } from "../src/lib/daylight.js";
import { landingRange } from "./fighter/approach.js";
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
const solo = createScene(params, placeStations);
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
        element,
        world,
        start() {
          if (scene === solo) {
            savedHold = hold;
            arena = createScene({ ...params, intro: false, view: "chase", trails: false });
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
  hint(joystick.touch.matches ? "Drag to fly · tap to roll" : "Point to steer · Space to change view");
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
  if (rooms?.active) {
    if (!panel.open) rooms.fire();
    return;
  }
  if (!hold && !panel.open && scene.mode === "flight") scene.fire();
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
  if (e.pointerType === "touch" || hold || scene.mode !== "flight") return;
  destination = null;
  const r = world.getBoundingClientRect();
  if (rooms?.active) {
    const axis = (v) => (Math.abs(v) < 0.1 ? 0 : clamp(v * 1.5, -1, 1));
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
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  if (
    e.target instanceof HTMLElement &&
    (e.target.matches("input,textarea,select") || e.target.isContentEditable)
  )
    return;
  if (e.code === "KeyJ") {
    e.preventDefault();
    if (!e.repeat && !panel.open) $("rooms").click();
    return;
  }
  if (rooms?.active && ["KeyP", "KeyM", "KeyI", "KeyT", "KeyE"].includes(e.code)) return;
  if (e.code === "KeyI") {
    if (!e.repeat) showPilot();
    return;
  }
  const shortcuts = { KeyH: "portfolio", KeyM: "chart" };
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
function openPanel(title) {
  reset();
  panel.classList.remove("field-notes","record-panel");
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
  map.setAttribute("aria-label", "Island chart. The gold triangle marks your position; numbered runways match the destinations below.");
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
  const marker = scene.groundPosition || scene.position;
  pen.translate(xy(marker.x), xy(marker.y));
  pen.rotate(marker.yaw);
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
  const manual = element("button", "Controls", $("panel-body"));
  manual.onclick = () => {
    openPanel("Flight controls");
    element(
      "p",
      "Fly · Pointer, stick or WASD\nBoost · Shift or hold\nView · Space\nLand / exit / board / read · E\nWalk · WASD or arrows\nTake off · T\nRoll · R   Fire · F   Pause · P\nRoom · J   Map · M   Pilot · I   Home · H",
      $("panel-body"),
    );
  };
};

function nearestField() {
  return stations.reduce((best, field) => (distance(field) < distance(best) ? field : best));
}
function routeTo(station) {
  destination = station;
  reset();
  setHold(false);
  hint("Course set · " + station.name);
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
    $("fire").hidden=$("boost").hidden=$("view").hidden=false;
    $("fire").disabled=!!arena.position.wrecking;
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
  if (panel.open && !rooms?.active && !dirty) return;
  const input = panel.open ? { turn: 0, climb: 0, boost: 0 } : controls();
  let flight;
  if (rooms?.active) {
    if (pointerStick && !input.turn && !input.climb) Object.assign(input, pointerStick);
    if (pointerBoost && performance.now() - pointerBoost >= 200) input.boost = 1;
    flight = rooms.update(dt, input);
    if (!flight) return;
    scene.arenaFrame(flight, dt);
    if (heldFire && !panel.open) rooms.fire();
  } else if (!hold && !panel.open) {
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
