import {startBasketStep,advanceBasketStep,startToss,advanceToss,tossFlight} from "./actions.js";
import {resolveJellyfish} from "./reef.js";
import {mountMusic} from "./sound.js";
import {mountJoystick,followTravel} from "./joystick.js";
import {mountControls} from './chart-controls.jsx';
import {walkingTrail} from './trails.js';
import {chart,flyRoute} from "./navigation.js";
import {campSeat,jettyFloor,plotPoint,insideHouse,resolveBalloon,resolveBody,roomPoint,course,winterGround} from "./places.js";
import { advanceWalker,transportView,bearingChange,rotateVelocity } from "./planet.js";
import { mooring, row, resolveHull } from "./rowing.js";
import { projects } from "../src/content/projects.js";
import { experience } from "../src/content/experience.js";
import { achievements } from "../src/content/achievements.js";
import { profile,socials } from "../src/content/profile.js";
import {shoreDistance} from "./pond.js";
import { ground, launch, balloonStep } from "./island.js";
import { createWorld } from "./render.js";

const $ = (s) => document.querySelector(s);
mountMusic($("#sound"));
let canvas = $("canvas");
const keys = new Set();
const sites = [
  {
    x: 4,
    z: -13,
    name: "Trailhead",
    text: "The campfire is just ahead, beside the trail. West to the balloon meadow and east to the koi pond.",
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
const collections={
 journal:[{name:"From Bombay",image:profile.avatar,text:profile.bio[0]},{name:"Field notes",text:profile.bio[1]},{name:"Résumé",text:profile.role+" · "+profile.location,url:profile.resume}],
 post:socials.map(item=>({name:item.label,text:item.id==="mail"?profile.email:item.href,url:item.href})),
 projects:projects.map(p=>({name:p.name,image:p.image,text:p.description,url:p.live})),experience:experience.map(p=>({name:p.company,image:p.logo,text:p.position+" · "+p.period+". "+p.description[0]})),achievements:achievements.map(p=>({name:p.project,image:p.image,text:p.place+" · "+p.name+". "+p.summary}))};
const s = { pages:{projects:0,experience:0,achievements:0,journal:0,post:0},food:[],cruise:6,route:null,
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
  boat: { ...mooring, speed: 0, spin: 0, phase: 0 },
  vx: 0,
  vy: 0,
  vz: 0,
  balloon: { ...launch, y: ground(launch.x, launch.z), vy: 0, temp: 354 },
};

const updateMap=chart(s,mountControls,walkingTrail);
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
function interact(){
  if(!action||s.basketStep||s.toss)return;
  action();
}
act.onclick = () => {
  interact();
  act.blur();
};
visit.target = "_blank";
visit.rel = "noopener";
const {stick, reset: releaseStick, touch}=mountJoystick($("#joystick"),s,()=>{
  if(action) interact();
  else jump();
});
$("#map-dialog").addEventListener("beforetoggle",clear);
function clear() {
  releaseStick();
  keys.clear();
  drag = null;
}
let drag = null;
const help=$("#help-dialog");
$("#instructions").onclick=()=>{
  clear();document.exitPointerLock?.();help.showModal();
};
$("#return-home").onclick=()=>{
  clear();
  Object.assign(s,{x:0,z:-15,y:ground(0,-15),vx:0,vy:0,vz:0,yaw:0,facing:0,pitch:0,frameTurn:0,zoom:0,first:false,grounded:true,
    camp:null,basketStep:null,toss:null,food:[],swimPitch:0,swimLift:0,swimExtension:0,riding:false,rowing:false,sleeping:false,swimming:false,burner:false,route:null,landingHouse:null,approachFor:null,marker:null,trail:[]});
  Object.assign(s.balloon,launch,{y:ground(launch.x,launch.z),vx:0,vz:0,vy:0,temp:354});
  Object.assign(s.boat,mooring,{speed:0,spin:0,phase:0,heave:0,heaveRate:0,roll:0,rollRate:0,left:0,right:0});
  view.textContent="First person · V";help.close();updateHud(new Date().getHours());
};
help.onclick=e=>{
 if(e.target===help){const b=help.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)help.close()}
};
window.addEventListener("blur", clear);
window.addEventListener("keydown", (e) => {
  if(help.open||e.defaultPrevented)return;
  if(e.code==="KeyM"&&!e.repeat){$("#expand").click();clear();return}
  if(!$("#atlas").hidden){if(e.code==="Escape")$("#expand").click();return}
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
  if (!e.repeat && e.code === "KeyE") interact();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function jump() {
  if (!s.camp && !s.basketStep && !s.toss && s.grounded && !s.swimming && !s.riding && !s.rowing) {
    s.vy = 8.1;
    s.grounded = false;
  }
}
canvas.onpointerdown = (e) => {
  if (drag || e.button !== 0 || document.pointerLockElement === canvas) return;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === "mouse" && canvas.requestPointerLock) {
    const lock = canvas.requestPointerLock();
    lock?.catch(() => {});
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  document.activeElement?.blur();
};
canvas.onpointermove = (e) => {
  const locked = document.pointerLockElement === canvas;
  if (!locked && drag?.id !== e.pointerId) return;
  const dx = locked ? e.movementX : e.clientX - drag.x;
  const dy = locked ? e.movementY : e.clientY - drag.y;
  if (drag) { drag.x = e.clientX; drag.y = e.clientY; }
  s.yaw += dx * .0035;
  s.pitch = limit(s.pitch - dy * .0035, -1.35, 1.35);
};
canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = () => { drag = null; };
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clear();
});
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function step(dt, t) {
  if(s.basketStep){advanceBasketStep(s,dt);return}
  if(s.toss)advanceToss(s,t);
  for(const food of s.food){
    if(!food.landed && t-food.born>=tossFlight)food.landed=true;
  }
  s.food=s.food.filter(food=>t-food.born<17);
  if(s.camp){
    if(keys.has("KeyW")||keys.has("KeyA")||keys.has("KeyS")||keys.has("KeyD")||Math.hypot(stick.x,stick.y)>.2)leaveCamp();
    return;
  }
  if(s.sleeping)return;
  const arrowX = axis("ArrowRight", "ArrowLeft"),
    arrowY = axis("ArrowUp", "ArrowDown");
  s.yaw += arrowX * 3.9 * dt;
  s.pitch = limit(s.pitch + arrowY * 2.1 * dt, -1.35, 1.35);
  const forward = s.toss ? 0 : stick.engaged ? stick.y : axis("KeyW", "KeyS");
  const side = s.toss ? 0 : stick.engaged ? stick.x : axis("KeyD", "KeyA");
  const bearing = stick.engaged ? stick.heading + (s.frameTurn || 0) : s.yaw;
  const rise = keys.has("Space") || stick.lift > .12;
  const sink = keys.has("ShiftLeft") || keys.has("ShiftRight") || stick.lift < -.12;
  if (s.rowing) {
    transportView(s,row(s.boat, forward, side, dt));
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
    if (rise || sink) s.route = null;
    if(s.route){flyRoute(s,dt);return}
    const blend = 1 - Math.exp(-dt * 1.5),
      mag = 6 / Math.max(1, Math.hypot(side, forward));
    b.vx =
      (b.vx || 0) +
      ((forward * Math.sin(bearing) + side * Math.cos(bearing)) * mag -
        (b.vx || 0)) *
        blend;
    b.vz =
      (b.vz || 0) +
      ((forward * Math.cos(bearing) - side * Math.sin(bearing)) * mag -
        (b.vz || 0)) *
        blend;
    s.burner = rise && b.y < 78;
    if(sink)s.burner=false;
    const turn = balloonStep(
      b,
      s.burner,
      sink,
      dt,
      t,
    );
    transportView(s,turn);
    if (b.y > 68) b.temp = Math.min(b.temp, 353 - (b.y - 68) * 1.2);
    Object.assign(s, { x: b.x, z: b.z, y: b.y + 0.3 });
    return;
  }
  const swim = s.swimming;
  const speed = (swim ? 4.2 : 8) / Math.max(1, Math.hypot(forward, side));
  const blend = 1 - Math.exp(-dt * (swim ? 1.3 : 10));
  s.vx +=
    ((forward * Math.sin(bearing) + side * Math.cos(bearing)) * speed - s.vx) *
    blend;
  s.vz +=
    ((forward * Math.cos(bearing) - side * Math.sin(bearing)) * speed - s.vz) *
    blend;
  advanceWalker(s,dt);
  const preX=s.x,preZ=s.z;
  const contact=resolveBody(s);
  resolveHull(s,s.boat);
  resolveBalloon(s,s.balloon);
  if(preX!==s.x||preZ!==s.z){
    const angle=bearingChange(preX,preZ,s.x,s.z);
    transportView(s,angle);rotateVelocity(s,angle);
  }
  let floor = Math.max(contact.floor, jettyFloor(s.x,s.z), ground(s.x,s.z));
  const room=insideHouse(s.x,s.z);
  if(room){
    const [x,z]=roomPoint(room,s.x,s.z);
    if(x< -2.88&&z>=-3.04&&z<2.82){
      floor+=Math.min(16,Math.max(0,Math.floor((z+2.98)/.36)+1))*3.26/16;
    }else if(s.y>floor+2.86){
      floor+=3.26;
      if(Math.abs(x-.8)<1.06 && Math.abs(z-2.2)<1.49 && s.y>=floor+.72)floor+=.82;
    }
  }
  s.swimming = floor < -.72 && (s.swimming || s.y < -.34);
  if (s.swimming) {
    s.grounded = false;
    const submerged = Math.min(1, Math.max(0, -s.y / 1.7));
    const thrust =
      Number(rise) - Number(sink);
    s.vy +=
      (11.7 * submerged -
        9.81 +
        thrust * 5.8 -
        1.4 * s.vy -
        0.7 * s.vy * Math.abs(s.vy)) *
      dt;
    // At the surface the head clears the water; keep buoyancy active under it.
    s.y = Math.max(floor, Math.min(-.72, s.y + s.vy * dt));
    if(s.y>=-.72)s.vy=Math.min(0,s.vy);
    if (s.y === floor) s.vy = Math.max(0, s.vy);
    const speed=Math.hypot(s.vx,s.vz);
    if(speed>.25){
      const angle=Math.atan2(s.vx,s.vz)-s.facing;
      s.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*16));
    }
    const target=limit((speed-.15)/2,0,1);
    s.swimExtension=(s.swimExtension||0)+(target-(s.swimExtension||0))*(1-Math.exp(-dt*4));
    const tilt=limit(Math.atan2(-s.vy,Math.max(.8,speed)),-.55,.8);
    s.swimPitch=.12+(1.32+tilt)*s.swimExtension;
    s.swimLift=.03+1.03*s.swimExtension;
    resolveJellyfish(s,t);
    s.y=Math.max(s.y,ground(s.x,s.z));
  } else {
    s.swimExtension=s.swimPitch=s.swimLift=0;
    if (s.grounded && s.vy <= 0 && floor >= s.y - .28) s.y = floor;
    s.vy -= 26 * dt;
    s.y += s.vy * dt;
    if(s.vy>0 && s.y>contact.ceiling){s.y=contact.ceiling; s.vy=0}
    s.grounded = s.y <= floor;
    if (s.grounded) {
      s.y = floor;
      s.vy = 0;
    }
  }
}
function leaveCamp(){
  Object.assign(s,plotPoint(campSeat,0,-.72),{camp:null});
  s.y=ground(s.x,s.z);
}
function updateHud(hour) {
  const theme=hour>=6&&hour<17?"day":hour>=17&&hour<20?"sunset":"night";
  const html=document.documentElement;
  if(html.dataset.theme!==theme){
    html.dataset.theme=theme;
    html.classList.add("dark");
  }
  html.dataset.surroundings=s.swimming?"water":winterGround(s.x,s.z)?"ice":insideHouse(s.x,s.z)?"inside":"meadow";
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
    place = near?.name || (winterGround(s.x,s.z) ? (s.z > 0 ? "North ice cap" : "South ice cap") : "Wildflower meadow");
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
    message = touch.matches ? "Push to row. Move sideways to turn." : "W / S to row ahead or back. A / D to pull on one oar.";
    prompt = "Leave boat · E";
    action = () => {
      s.rowing = false;
      Object.assign(s,plotPoint(s,1.55*Math.cos(s.boat.heading),-1.55*Math.sin(s.boat.heading)));
      s.boat.speed = s.boat.spin = 0;
      s.grounded = false;
      s.vy = 0;
    };
  } else if (!s.riding && course(s,s.boat).distance < 3.4 && Math.abs(s.y)<2.4) {
    place = "Rowboat landing";
    prompt = "Take the oars · E";
    action = () => {
      s.rowing = true;
      s.swimming = false;
      s.vx = s.vy = s.vz = 0;
    };
  } else if (s.riding) {
    place = "Balloon meadow / airborne";
    message = touch.matches ? "Hold the joystick centre, then slide up to heat or down to vent." : "WASD to steer. Space to fire the burner. Hold Shift to descend slowly.";
    if(s.balloon.y - ground(s.x,s.z) > 1) message += " Steer clear of roofs to disembark.";
    if (s.balloon.y - Math.max(0, ground(s.x, s.z)) < 1) {
      prompt = "Step out · E";
      action = () => startBasketStep(s,false);
    }
  } else if (course(s,s.balloon).distance < 3 && Math.abs(s.y-s.balloon.y)<2) {
    place = "Balloon meadow";
    prompt = "Climb aboard · E";
    action = () => {
      document.activeElement?.blur();
      startBasketStep(s,true);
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
      shoreDistance(s.x,s.z) < 1
        ? "Koi pond"
        : s.y < -3
          ? "Jellyfish reef"
          : "Open sea";
  const house=insideHouse(s.x,s.z);
 if(!s.rowing&&!s.riding&&house){place=house.name;message="";const key=house.collection;
 const [east,north]=roomPoint(house,s.x,s.z),upstairs=s.y-ground(s.x,s.z)>2.8;
 if(s.sleeping){
   prompt="Wake up · E";action=()=>{s.sleeping=false;s.first=s.beforeSleep;Object.assign(s,plotPoint(house,-.65,2.1));s.y=ground(s.x,s.z)+3.26;clear()};
 } else if(upstairs && Math.hypot(east-.8,north-2.2)<2.3){
   prompt="Rest on the bed · E";action=()=>{s.beforeSleep=s.first;s.sleeping=true;s.first=true;Object.assign(s,plotPoint(house,.8,2.85));s.y=ground(s.x,s.z)+4.08;s.vx=s.vy=s.vz=0;s.pitch=.16;s.yaw=Math.PI;clear()};
 } else if(key && !upstairs && Math.hypot(east,north-2.6)<3.6){const items=collections[key],item=items[s.pages[key]%items.length];message=item.name;prompt=({projects:"Try next project · E",experience:"Turn archive page · E",achievements:"View next award · E",journal:"Turn journal page · E",post:"Next postcard · E"})[key];action=()=>s.pages[key]=(s.pages[key]+1)%items.length;if(item.url){visit.hidden=false;visit.href=item.url;visit.textContent="Visit "+item.name+" ↗"}}}
 if(!s.rowing&&!s.riding&&shoreDistance(s.x,s.z)<2.8){place="Koi pond";prompt="Toss food · E";message="";action=()=>startToss(s,performance.now()/1000)}
 if(!s.riding&&!s.rowing&&!s.swimming&&!s.toss&&!s.basketStep && (s.camp||course(s,campSeat).distance<2.7)){
   const now=performance.now()/1000;
   place="Meadow campfire";
   if(!s.camp){
     message="Sit on the log to toast a marshmallow.";prompt="Sit by the fire · E";
     action=()=>{
       // The chair clip settles the hips behind its root. Place the hips over the log.
       const seated=plotPoint(campSeat,0,.50);
       Object.assign(s,seated,{y:ground(seated.x,seated.z)+.045,camp:{start:performance.now()/1000,bite:null},
         vx:0,vy:0,vz:0,facing:0,yaw:-2.14,pitch:-.08,zoom:0,first:false,grounded:true});
       view.textContent="First person · V";clear();
     };
   }else if(s.camp.bite!==null){
     message="Move to leave the log.";prompt="Stand up · E";action=leaveCamp;
   }else{
     message=now-s.camp.start<3?"Hold it over the embers. Move to stand up.":"Golden brown. Move to stand up.";
     prompt=now-s.camp.start<3?"":"Eat marshmallow · E";
     action=prompt?()=>{s.camp.bite=performance.now()/1000}:null;
   }
 }
 if(s.basketStep||s.toss){action=null;prompt=""}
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
    const height = s.y;
    step(1 / 60, t);
    if(touch.matches && !s.sleeping && !drag && !help.open && $("#atlas").hidden &&
       (stick.engaged || s.riding && s.route)) followTravel(s,1/60,height);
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
