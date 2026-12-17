import { mountCanopy } from "./canopy.js";
import { launch, stepFlight, barrelRoll } from "./flight.js";
// The island: wires the world, the explorer, the island session and the
// on-screen controls together, then runs the frame loop.
import {driverView} from "./remote-island.js";
import {createFleet} from "./fleet.js";
import {islandSession} from "./visitors.js";
import {advanceGait,walkingSpeed} from "./gait.js";
import {islandSounds} from "./sfx.js";
import {mountJoystick,followTravel} from "./joystick.js";
import {mountControls} from './chart-controls.jsx';
import {walkingTrail} from './trails.js';
import {chart} from "./navigation.js";
import { ground } from "./island.js";

import { sites,collections } from "./content.js";
import { restoreSpot,keepSpot,keepSpotOnLeave } from "./spot.js";
import { createBoarding } from "./boarding.js";
import { mountLetter } from "./letter.js";
import { mountHorn } from "./horn.js";
import { mountFists } from "./fists.js";
import { createStep } from "./movement.js";
import { createHud } from "./hud.js";

const $ = (s) => document.querySelector(s);
const sounds=islandSounds($("#effects"));
const canvas = $("canvas");
const keys = new Set();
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
  cycling: false,
  swimming: false,
  grounded: true,
  vx: 0,
  vy: 0,
  vz: 0,
};

restoreSpot(s);
keepSpotOnLeave(s);
s.fleet=createFleet();
s.jeep=s.fleet.jeep;s.bike=s.fleet.kingfisher;
s.boat=s.fleet.reed;s.balloon=s.fleet.amber;
s.vehicle=null;s.seat=-1;
const boarding=createBoarding(s,()=>session);
const exitVehicle=boarding.exit;
const session=islandSession(s,boarding.enter,()=>exitVehicle(true));

const options=new URLSearchParams(location.search);
const loading = $("#loading");
let draw;
let suspended = false;
canvas.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  suspended = true;
  loading.hidden = false;
  loading.classList.add("interrupted");
  loading.querySelector("p").textContent = "Graphics paused. Waiting for the display to reconnect…";
});
canvas.addEventListener("webglcontextrestored", () => {
  suspended = false;
});

async function begin() {
  try {
    const { createWorld } = await import("./render.js");
    draw = createWorld(canvas, sites, collections, touch.matches);
    requestAnimationFrame(frame);
  } catch (error) {
    console.error("Jumanji could not start", error);
    loading.classList.add("interrupted");
    loading.querySelector("p").textContent = "The island couldn’t load. Check that WebGL 2 is available and try again.";
    loading.querySelector("a").hidden = false;
  }
}
if(!options.has("walk"))launch(s,true);
s.dial??=null;
const updateCanopy=mountCanopy(canvas);
const view = $("#view"),
  act = $("#action"),
  visit = $("#visit");
view.onclick = () => {
  view.blur();
  if(s.flight?.transfer)return;
  s.first = !s.first;
  if(s.first)s.zoom=0;
  if(s.camp){s.yaw=s.first?0:-2.14;s.pitch=-.08;s.zoom=0}
  hud.updateView();
};
function globeView() {
  if(s.flight?.transfer)return;
  s.first = false;
  hud.updateView();
  s.zoom = s.zoom > 12 ? 0 : 85;
}
$("#globe").onclick = globeView;
canvas.addEventListener(
  "wheel",
  (e) => {
    if (!s.first && !s.flight?.transfer) {
      e.preventDefault();
      s.zoom = limit(s.zoom + e.deltaY * 0.045, 0, 95);
    }
  },
  { passive: false },
);
function interact(){
  const action=hud.action;
  if(!action||s.stumble||s.basketStep||s.vehicleStep||s.toss)return;
  action();
  hud.update(s.dial ?? new Date().getHours());
}
act.onclick = () => {
  interact();
  act.blur();
};
visit.target = "_blank";
visit.rel = "noopener";
const {stick, reset: releaseStick, touch}=mountJoystick($("#joystick"),s,()=>{
  if(s.flight)roll();
  else if(hud.action) interact();
  else jump();
});
const updateMap=chart(s,mountControls,walkingTrail,touch);
function roll(){
  if(barrelRoll(s,Number(keys.has("KeyD"))-Number(keys.has("KeyA"))+stick.x)) {
    sounds.roll();
    $("#roll").disabled=true;
  }
}
$("#roll").onclick=()=>{roll();$("#roll").blur()};
const honk=mountHorn(s,session,sounds,$("#horn"));
const {punch,dazed}=mountFists(s,session,sounds,$("#punch"));
$("#swap").onclick=()=>{if(s.vehicle&&!s.vehicleStep&&!s.basketStep)session.claim(s.vehicle,true);$("#swap").blur()};
$("#map-dialog").addEventListener("beforetoggle",clear);
$("#identity-dialog").addEventListener("beforetoggle",clear);
function clear() {
  releaseStick();
  keys.clear();
  drag = null;
}
let drag = null;
const help=$("#help-dialog"),card=$("#identity-dialog"),atlas=$("#atlas");
$("#resume").onclick=()=>{
  $("#return-home").click();
  restoreSpot(s);
  hud.update(s.dial ?? new Date().getHours());
};
$("#instructions").onclick=()=>{
  $("#resume").hidden=!s.flight;
  clear();document.exitPointerLock?.();help.showModal();
};
$("#return-home").onclick=()=>{
  s.flight=null;
  if(s.padControl)s.padControl.pending=null;
  if(!s.vehicle)session.cancelClaim();
  exitVehicle();
  clear();
  Object.assign(s,{x:0,z:-15,y:ground(0,-15),vx:0,vy:0,vz:0,yaw:0,facing:0,pitch:0,frameTurn:0,zoom:0,first:false,grounded:true,
    camp:null,basketStep:null,vehicleStep:null,dismounting:false,stumble:null,knock:null,toss:null,food:[],swimPitch:0,swimLift:0,swimExtension:0,riding:false,rowing:false,cycling:false,sleeping:false,swimming:false,burner:false,route:null,landingHouse:null,approachFor:null,marker:null,trail:[]});


  help.close();hud.update(new Date().getHours());
};
// Move the actual controls so focus, shortcuts and seat state survive rotation.
function layoutControls() {
  const menu = $("#instructions"), identity = $("#identity"), globe = $("#globe");
  if (touch.matches) {
    $("header").append(menu);
    $(".sound-row").prepend(identity, globe);
  } else {
    $("header").append(identity);
    $(".controls").prepend(globe);
    help.before(menu);
  }
  menu.textContent = touch.matches ? "Menu" : "Instructions";
  if (atlas.hidden) $("#expand").textContent = touch.matches ? "Map" : "World map";
}
touch.addEventListener("change", layoutControls);
layoutControls();
$(".sound-row").addEventListener("click", e => {
  if (e.target.matches("#identity, #globe")) help.close();
});
const letter=mountLetter({clear,sounds,touch});
visit.addEventListener("click",e=>{if(visit.dataset.letter){e.preventDefault();letter.open()}});
// Older browsers do not yet implement native light-dismiss for dialogs.
if(!("closedBy" in HTMLDialogElement.prototype)){
  for(const dialog of document.querySelectorAll('dialog[closedby="any"]')){
    dialog.addEventListener("click",e=>{
      if(e.target!==dialog)return;
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
    });
  }
}
window.addEventListener("blur", clear);
window.addEventListener("keydown", (e) => {
  if(e.defaultPrevented||letter.isOpen)return;
  const typing=e.target.closest?.("input,textarea");
  // Every button on screen has a key, so nobody has to leave mouse look to press it.
  if(help.open){
    if(e.repeat||typing)return;
    const button={KeyK:"#effects",KeyT:"#return-home"}[e.code];
    if(button){e.preventDefault();$(button).click()}
    else if(e.code==="KeyI"){e.preventDefault();help.close()}
    return;
  }
  if(card.open){
    if(e.repeat||typing&&e.code!=="Enter")return;
    if(/^Digit[1-4]$/.test(e.code)){e.preventDefault();session.setLook(Number(e.code.slice(5))-1)}
    else if(e.code==="Enter"||e.code==="KeyP"){e.preventDefault();card.close()}
    return;
  }
  if(e.code==="KeyM"&&!e.repeat){$("#expand").click();clear();return}
  if(!atlas.hidden){
    if(e.code==="Escape")$("#expand").click();
    else if(!e.repeat&&!typing){
      const zoom={Equal:"#zoom-in",NumpadAdd:"#zoom-in",Minus:"#zoom-out",NumpadSubtract:"#zoom-out"}[e.code];
      const button=zoom?$(zoom):$("#map-dialog [data-key='"+e.code+"']");
      if(button&&!button.disabled){e.preventDefault();button.click()}
    }
    return;
  }
  if(!e.repeat&&!typing){
    if(/^Digit[1-4]$/.test(e.code)){session.setLook(Number(e.code.slice(5))-1);return}
    if(e.code==="KeyI"){e.preventDefault();$("#instructions").click();return}
    if(e.code==="KeyK"){$("#effects").click();return}
    if(e.code==="KeyO"&&!visit.hidden){e.preventDefault();visit.click();return}
    if(e.code==="KeyB"){location.href="/";return}
  }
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
  if (!e.repeat && e.code === "KeyR") roll();
  if (!e.repeat && e.code === "KeyG") globeView();
  if (!e.repeat && e.code === "KeyV") view.click();
  if (!e.repeat && e.code === "KeyE") interact();
  if (!e.repeat && e.code === "KeyH") honk();
  if (!e.repeat && e.code === "KeyQ") punch();
  if (!e.repeat && e.code === "KeyF" && !$("#swap").hidden) $("#swap").click();
  if (!e.repeat && e.code === "KeyP") { e.preventDefault(); clear(); $("#identity").click(); return; }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function jump() {
  if (!s.flight && !s.vehicle && !s.stumble && !dazed() && !s.camp && !s.basketStep && !s.toss && s.grounded && !s.swimming && !s.riding && !s.rowing) {
    s.vy = 8.1;
    s.grounded = false;
  }
}
canvas.onpointerdown = (e) => {
  if (e.button === 0 && document.pointerLockElement === canvas) {
    if(s.flight)roll();else punch();
    return;
  }
  if(s.flight && e.button===0 && e.pointerType==="mouse"){
    roll();
    return;
  }
  if (drag || e.button !== 0) return;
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
  if(s.flight?.target||s.flight?.transfer)return;
  if(s.flight)s.flight.look=limit(s.flight.look+dx*.005,-1.5,1.5);
  else s.yaw += dx * .0035;
  if(s.cycling)s.bikeLook=.78;
  s.pitch = limit(s.pitch - dy * .0035, -1.35, 1.35);
};
canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = () => { drag = null; };
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clear();
});
const step=createStep({s,keys,stick,session,exitVehicle,dazed});
const hud=createHud({s,session,touch,clear,updateMap});
let last = 0,
  acc = 0,
  lastHud = -1,
  lastSpot = 0;
let previousJeep;
function frame(ms) {
  if (suspended) {
    last = ms / 1000;
    requestAnimationFrame(frame);
    return;
  }
  const t = ms / 1000;
  const frameDt=t-last;
  acc += Math.min(0.1, frameDt);
  last = t;
  while(s.impacts.length && t-s.impacts[0].start>.7)s.impacts.shift();
  session.sample(t);
  const paused=help.open || card.open || !atlas.hidden;
  if(s.padControl)s.padControl.paused=paused;
  while (acc >= 1 / 60) {
    const height = s.y;
    if(s.flight){
      // A map left open cannot reserve a shared pad indefinitely. Let
      // an already committed landing or takeoff finish under the overlay.
      const completing=s.flight.final||s.flight.transfer||s.flight.departing;
      if(!paused || s.padControl&&completing)stepFlight(s,keys,stick,1/60);
    }else previousJeep=step(1 / 60, t - acc + 1 / 60);
    if(!s.flight && touch.matches && !s.driving && !s.cycling && s.seat!==1 && !s.sleeping && !drag && !help.open && atlas.hidden &&
       (stick.engaged || s.riding && s.route)) followTravel(s,1/60,height);
    acc -= 1 / 60;
  }
  const now = new Date(),
    hour = (s.dial ?? now.getHours() + now.getMinutes() / 60) % 24;
  if (t - lastHud > 0.12) {
    hud.update(hour);

    lastHud = t;
  }
  if(t-lastSpot>2){keepSpot(s);lastSpot=t}
  session.update(t,t-acc);
  s.gait=advanceGait(s.gait??.92,walkingSpeed(s),Math.min(.1,frameDt));
  sounds.update(s,t,Math.min(.1,frameDt));
  updateCanopy(s,t);
  draw(driverView(s,previousJeep,acc*60), t, hour);
  if (!loading.hidden && !suspended) loading.hidden = true;
  requestAnimationFrame(frame);
}
begin();
