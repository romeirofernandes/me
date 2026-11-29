import {chart,flyRoute} from "./navigation.js";
import {insideHouse,resolveBody,houses} from "./places.js";
import { travel } from "./planet.js";
import { mooring, row } from "./rowing.js";
import { projects } from "../src/content/projects.js";
import { experience } from "../src/content/experience.js";
import { achievements } from "../src/content/achievements.js";
import { profile } from "../src/content/profile.js";
import { ground, launch, balloonStep } from "./island.js";
import { createWorld } from "./render.js";

const $ = (s) => document.querySelector(s);
let canvas = $("canvas");
const keys = new Set();
const sites = [
  {
    x: 4,
    z: -13,
    name: "Trailhead",
    text: "West to the balloon meadow. East to the koi pond. Follow the flower beds north to the shore post and rowboat.",
  },
  {
    x: 6,
    z: 61,
    kind: "mailbox",
    name: "Shore post",
    text: "Write to " + profile.name + " in " + profile.location + ".",
    url: "mailto:" + profile.email,
  },
  {
    x: -43,
    z: 26,
    kind: "dial",
    name: "Sundial",
    text: "A little brass dial set into the stone.",
  },
];
const collections={projects:projects.map(p=>({name:p.name,text:p.description,url:p.live})),experience:experience.map(p=>({name:p.company,text:p.position+" · "+p.period+". "+p.description[0]})),achievements:achievements.map(p=>({name:p.project,text:p.place+" · "+p.name+". "+p.summary}))};
const s = { pages:{projects:0,experience:0,achievements:0},food:[],cruise:6,route:null,
  x: 0,
  z: -15,
  y: ground(0, -15),
  yaw: 0,
  pitch: 0,
  first: false,
  zoom: 0,
  facing: 0,
  riding: false,
  rowing: false,
  swimming: false,
  grounded: true,
  boat: { ...mooring, heading: 0, speed: 0, spin: 0, phase: 0 },
  vx: 0,
  vy: 0,
  vz: 0,
  balloon: { ...launch, y: ground(launch.x, launch.z), vy: 0, temp: 354 },
};
const updateMap=chart(s);
let draw;
try {
  draw = createWorld(canvas, sites,collections);
} catch (error) {
  console.warn("Field Station switched to its Canvas renderer", error);
  const replacement = canvas.cloneNode();
  canvas.replaceWith(replacement);
  canvas = replacement;
  draw = () => {};
  import("./canvas-fallback.js").then(({ render }) => {
    draw = (s, t, hour) => render(canvas, s, sites, t, hour);
  });
  function resize() {
    canvas.width = Math.ceil(canvas.clientWidth / 2);
    canvas.height = Math.ceil(canvas.clientHeight / 2);
  }
  resize();
  window.addEventListener("resize", resize);
}
let timeOverride = null,
  action = null;
const view = $("#view"),
  act = $("#action"),
  visit = $("#visit");
view.onclick = () => {
  view.blur();
  s.first = !s.first;
  view.textContent = (s.first ? "Third" : "First") + " person · V";
};
function globeView() {
  s.first = false;
  view.textContent = "First person · V";
  s.zoom = s.zoom > 12 ? 0 : 85;
}
$("#globe").onclick = globeView;
canvas.addEventListener(
  "wheel",
  (e) => {
    if (!s.first) {
      e.preventDefault();
      s.zoom = limit(s.zoom + e.deltaY * 0.045, 0, 95);
    }
  },
  { passive: false },
);
act.onclick = () => {
  action?.();
  act.blur();
};
visit.target = "_blank";
visit.rel = "noopener";
function clear() {
  keys.clear();
  drag = null;
  steerX = steerY = turnRate = tiltRate = 0;
  goalYaw = s.yaw;
  goalPitch = s.pitch;
}
let drag = null;
window.addEventListener("blur", clear);
window.addEventListener("keydown", (e) => {
  if(e.target.closest?.("select,input,summary"))return;
  if (e.target.closest?.("button,a") && ["Space", "Enter"].includes(e.code))
    return;
  if (
    ["Space", "ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(
      e.code,
    )
  )
    e.preventDefault();
  if (e.code === "Space" && !e.repeat) jump();
  keys.add(e.code);
  if (!e.repeat && e.code === "KeyG") globeView();
  if (!e.repeat && e.code === "KeyV") view.click();
  if (!e.repeat && e.code === "KeyE") action?.();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
let goalYaw = s.yaw,
  goalPitch = s.pitch,
  steerX = 0,
  steerY = 0,
  turnRate = 0,
  tiltRate = 0;
const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function jump() {
  if (s.grounded && !s.swimming && !s.riding && !s.rowing) {
    s.vy = 8.1;
    s.grounded = false;
  }
}
function axisResponse(value) {
  const amount = Math.max(0, (Math.abs(value) - 0.16) / 0.84);
  return Math.sign(value) * amount ** 1.65;
}
canvas.onpointerdown = (e) => {
  if (drag || e.button !== 0 || document.pointerLockElement === canvas) return;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === "mouse" && canvas.requestPointerLock) {
    const lock = canvas.requestPointerLock();
    lock?.catch(() => {});
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  steerX = steerY = turnRate = tiltRate = 0;
  document.activeElement?.blur();
};
canvas.onpointermove = (e) => {
  if (document.pointerLockElement === canvas) {
    goalYaw += e.movementX * 0.0045;
    goalPitch = limit(goalPitch - e.movementY * 0.0045, -1.35, 1.35);
    s.yaw = goalYaw;
    s.pitch = goalPitch;
    return;
  }
  if (drag) {
    if (e.pointerId !== drag.id) return;
    const sensitivity =
      Math.PI / Math.max(460, Math.min(canvas.clientWidth, 950));
    goalYaw += (e.clientX - drag.x) * sensitivity;
    goalPitch = limit(
      goalPitch - (e.clientY - drag.y) * sensitivity,
      -1.16,
      1.08,
    );
    drag.x = e.clientX;
    drag.y = e.clientY;
  } else if (e.pointerType === "mouse") {
    const r = canvas.getBoundingClientRect();
    steerX = axisResponse(((e.clientX - r.left) / r.width) * 2 - 1);
    steerY = -axisResponse(((e.clientY - r.top) / r.height) * 2 - 1);
  }
};
canvas.onpointerleave = () => {
  steerX = steerY = 0;
};
canvas.onlostpointercapture = canvas.onpointercancel = () => {
  drag = null;
  steerX = steerY = 0;
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clear();
});
document.querySelectorAll("[data-key]").forEach((b) => {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    if (b.dataset.key === "Space") jump();
    keys.add(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
});
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function step(dt, t) {
  const arrowX = axis("ArrowRight", "ArrowLeft"),
    arrowY = axis("ArrowUp", "ArrowDown");
  turnRate += ((arrowX || steerX) * 3.9 - turnRate) * (1 - Math.exp(-dt * 12));
  tiltRate += ((arrowY || steerY) * 2.1 - tiltRate) * (1 - Math.exp(-dt * 12));
  goalYaw += turnRate * dt;
  goalPitch = limit(goalPitch + tiltRate * dt, -1.35, 1.35);
  const ease = 1 - Math.exp(-dt * 49);
  s.yaw += (goalYaw - s.yaw) * ease;
  s.pitch += (goalPitch - s.pitch) * ease;
  const forward = axis("KeyW", "KeyS"),
    side = axis("KeyD", "KeyA");
  if (s.rowing) {
    row(s.boat, forward, side, dt);
    Object.assign(s, {
      x: s.boat.x,
      z: s.boat.z,
      y: s.boat.heave,
      swimming: false,
    });
    return;
  }
  if (s.riding) {
    const b = s.balloon;
    if(s.route){flyRoute(s,dt);return}
    const blend = 1 - Math.exp(-dt * 1.5),
      mag = 6 / Math.max(1, Math.hypot(side, forward));
    b.vx =
      (b.vx || 0) +
      ((forward * Math.sin(s.yaw) + side * Math.cos(s.yaw)) * mag -
        (b.vx || 0)) *
        blend;
    b.vz =
      (b.vz || 0) +
      ((forward * Math.cos(s.yaw) - side * Math.sin(s.yaw)) * mag -
        (b.vz || 0)) *
        blend;
    s.burner = keys.has("Space") && b.y < 78;
    balloonStep(
      b,
      s.burner,
      keys.has("ShiftLeft") || keys.has("ShiftRight"),
      dt,
      t,
    );
    if (b.y > 68) b.temp = Math.min(b.temp, 353 - (b.y - 68) * 1.2);
    Object.assign(s, { x: b.x, z: b.z, y: b.y + 0.3 });
    return;
  }
  const swim = s.swimming;
  const speed = (swim ? 3.4 : 6) / Math.max(1, Math.hypot(forward, side));
  const blend = 1 - Math.exp(-dt * (swim ? 1.3 : 10));
  s.vx +=
    ((forward * Math.sin(s.yaw) + side * Math.cos(s.yaw)) * speed - s.vx) *
    blend;
  s.vz +=
    ((forward * Math.cos(s.yaw) - side * Math.sin(s.yaw)) * speed - s.vz) *
    blend;
  const correction = travel(s, s.vx * dt, s.vz * dt);
  s.yaw += correction;
  goalYaw += correction;
  const oldEast = s.vx;
  s.vx = oldEast * Math.cos(correction) + s.vz * Math.sin(correction);
  s.vz = s.vz * Math.cos(correction) - oldEast * Math.sin(correction);
  resolveBody(s);
  const onDock = Math.abs(s.x - 6) < 1.7 && s.z >= 68 && s.z <= 73;
  const floor = onDock ? 0.64 : ground(s.x, s.z);
  s.swimming = floor < -0.72 && s.y < -0.34;
  if (s.swimming) {
    s.grounded = false;
    const submerged = Math.min(1, Math.max(0, -s.y / 1.7));
    const thrust =
      Number(keys.has("Space")) -
      Number(keys.has("ShiftLeft") || keys.has("ShiftRight"));
    s.vy +=
      (11.7 * submerged -
        9.81 +
        thrust * 5.8 -
        1.4 * s.vy -
        0.7 * s.vy * Math.abs(s.vy)) *
      dt;
    s.y = Math.max(floor, s.y + s.vy * dt);
    if (s.y === floor) s.vy = Math.max(0, s.vy);
  } else {
    s.vy -= 26 * dt;
    s.y += s.vy * dt;
    s.grounded = s.y <= floor;
    if (s.grounded) {
      s.y = floor;
      s.vy = 0;
    }
  }
}
function updateHud(hour) {
  let near = null,
    distance = 6;
  for (const site of sites) {
    const d = Math.hypot(site.x - s.x, site.z - s.z);
    if (d < distance) {
      distance = d;
      near = site;
    }
  }
  let prompt = "",
    message = near?.text || "",
    place = near?.name || (Math.abs(s.z) > 74 ? (s.z > 0 ? "North ice cap" : "South ice cap") : "Wildflower meadow");
  action = null;
  visit.hidden = true;
  if (near?.url && !s.riding && !s.rowing) {
    visit.href = near.url;
    visit.hidden = false;
    visit.textContent = near.url.startsWith("mailto")
      ? "Write a letter ↗"
      : "Open " + near.name + " ↗";
  }
  if (s.rowing) {
    place = "Rowboat";
    message = "W / S to row ahead or back. A / D to pull on one oar.";
    prompt = "Leave boat · E";
    action = () => {
      s.rowing = false;
      s.x += 1.4;
      s.boat.speed = s.boat.spin = 0;
      s.grounded = false;
      s.vy = 0;
    };
  } else if (!s.riding && Math.hypot(s.x - s.boat.x, s.z - s.boat.z) < 4) {
    place = "Rowboat landing";
    prompt = "Take the oars · E";
    action = () => {
      s.rowing = true;
      s.swimming = false;
      s.vx = s.vy = s.vz = 0;
    };
  } else if (s.riding) {
    place = "Balloon meadow / airborne";
    message = "WASD to steer. Space to fire the burner. Shift to vent.";
    if (s.balloon.y - Math.max(0, ground(s.x, s.z)) < 1) {
      prompt = "Step out · E";
      action = () => {
        s.riding = false;
        s.x += 2;
        s.vy = 0;
      };
    }
  } else if (Math.hypot(s.x - s.balloon.x, s.z - s.balloon.z) < 5) {
    place = "Balloon meadow";
    prompt = "Climb aboard · E";
    action = () => {
      s.riding = true;
      s.swimming = false;
      s.vx = s.vz = 0;
      s.balloon.temp = Math.max(354, s.balloon.temp);
    };
  } else if (near?.name === "Sundial") {
    prompt = "Turn the dial · E";
    action = () => {
      timeOverride =
        timeOverride === null
          ? 6
          : timeOverride === 24
            ? null
            : timeOverride + 6;
    };
  } else if (ground(s.x, s.z) < 0)
    place =
      Math.hypot(s.x - 18, s.z - 13) < 8
        ? "Koi pond"
        : s.y < -3
          ? "Jellyfish reef"
          : "Open sea";
  const house=insideHouse(s.x,s.z);
 if(!s.rowing&&!s.riding&&house){place=house.name;message="";const key=house.collection;
 if(key){const items=collections[key],item=items[s.pages[key]%items.length];message=item.name;prompt="Next page · E";action=()=>s.pages[key]=(s.pages[key]+1)%items.length;if(item.url){visit.hidden=false;visit.href=item.url;visit.textContent="Visit "+item.name+" ↗"}}}
 if(!s.rowing&&!s.riding&&Math.hypot(s.x-18,(s.z-13)*1.3)<11){place="Koi pond";prompt="Toss food · E";message="";action=()=>{if(s.food.length>=12)return;const a=Math.atan2(s.x-18,s.z-13),r=1+Math.random()*3;s.food.push({x:18+Math.sin(a)*r+(Math.random()-.5),z:13+Math.cos(a)*r,fromX:s.x,fromZ:s.z,fromY:s.y+1.35,born:performance.now()/1000})}}
 if(s.riding&&s.route)message="Flying to "+s.route.name+" at "+s.cruise+" m/s.";
 updateMap();
  const heading = ((Math.round((s.yaw * 180) / Math.PI) % 360) + 360) % 360;
  $("#heading").textContent =
    ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(heading / 45) % 8] +
    "  " +
    String(heading).padStart(3, "0") +
    "°";
  $("#altitude").textContent =
    (s.y < 0 ? "DEPTH " : "ALT ") + Math.round(Math.abs(s.y)) + " M";
  document.querySelector('[data-key="Space"]').textContent = s.swimming
    ? "Rise"
    : s.riding
      ? "Heat"
      : "Jump";
  act.hidden = !prompt;
  act.textContent = prompt;
  if ($("#caption").textContent !== message)
    $("#caption").textContent = message;
  $("#location").textContent =
    place.toUpperCase() +
    "  /  " +
    String(Math.floor(hour)).padStart(2, "0") +
    ":" +
    String(Math.floor((hour % 1) * 60)).padStart(2, "0");
}
let last = 0,
  acc = 0,
  lastHud = -1;
function frame(ms) {
  const t = ms / 1000;
  acc += Math.min(0.1, t - last);
  last = t;
  while (acc >= 1 / 60) {
    step(1 / 60, t);
    acc -= 1 / 60;
  }
  const now = new Date(),
    hour = (timeOverride ?? now.getHours() + now.getMinutes() / 60) % 24;
  if (t - lastHud > 0.12) {
    updateHud(hour);
    lastHud = t;
  }
  draw(s, t, hour);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
