import {drive,jeepContact,wheelPoint} from "./driving.js";
import {createFleet,onboardPoint,separate} from "./fleet.js";
import {islandSession} from "./visitors.js";
import {startVehicleStep,advanceVehicleStep,startBasketStep,advanceBasketStep,startToss,advanceToss,tossFlight} from "./actions.js";
import {resolveJellyfish} from "./reef.js";
import {advanceGait,walkingSpeed} from "./gait.js";
import {islandSounds} from "./sfx.js";
import {mountJoystick,followTravel} from "./joystick.js";
import {mountControls} from './chart-controls.jsx';
import {walkingTrail} from './trails.js';
import {chart,flyRoute} from "./navigation.js";
import {campSeat,jettyFloor,plotPoint,insideHouse,resolveBalloon,resolveBody,roomPoint,course,winterGround} from "./places.js";
import { radius,advanceWalker,transportView,bearingChange,rotateVelocity } from "./planet.js";
import { row, resolveHull, boatDesigns } from "./rowing.js";
const boatName=v=>boatDesigns[v.id]?boatDesigns[v.id].name[0]+boatDesigns[v.id].name.slice(1).toLowerCase()+" rowboat":"Rowboat";
import { projects } from "../src/content/projects.js";
import { experience } from "../src/content/experience.js";
import { achievements } from "../src/content/achievements.js";
import { profile,socials } from "../src/content/profile.js";
import { sendMessage } from "../src/lib/contact.js";
import {shoreDistance} from "./pond.js";
import { ground, balloonStep } from "./island.js";
import { createWorld } from "./render.js";

const $ = (s) => document.querySelector(s);
// Touch screens have no keyboard, so buttons drop their " · K" shortcut hints.
// Labels change as the game runs, so every update is trimmed as it lands.
if(matchMedia("(pointer:coarse)").matches){
  const hint=/ · (?:[A-Z]|Esc|\[ \])$/;
  const trim=root=>{
    for(const el of root.querySelectorAll?.("button,a,.map-field>span")??[])
      if(el.childElementCount===0&&hint.test(el.textContent))el.textContent=el.textContent.replace(hint,"");
  };
  trim(document);
  new MutationObserver(changes=>{for(const c of changes){const el=c.target.nodeType===1?c.target:c.target.parentElement;if(el)trim(el.parentElement??el)}})
    .observe(document.body,{subtree:true,childList:true,characterData:true});
}
const sounds=islandSounds($("#effects"));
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
    letter: true,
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
  vx: 0,
  vy: 0,
  vz: 0,
};

// Pick up where the explorer left the island last time.
const spotKey="paradise.spot";
try{
  const spot=JSON.parse(localStorage.getItem(spotKey));
  const fine=spot && [spot.x,spot.y,spot.z,spot.yaw,spot.facing].every(Number.isFinite) &&
    Math.abs(spot.x)<=Math.PI*radius && Math.abs(spot.z)<=Math.PI*radius/2 && spot.y>-30 && spot.y<110;
  if(fine)Object.assign(s,{x:spot.x,z:spot.z,y:Math.max(spot.y,ground(spot.x,spot.z))+.02,yaw:spot.yaw,facing:spot.facing,grounded:false});
}catch{/* storage can be blocked */}
function spot(){
  const v=s.vehicle;
  if(v?.kind==="balloon")return null;
  if(v){
    const out=wheelPoint(v,(s.seat===0?-1:1)*1.65,0);
    return {x:out.x,z:out.z,y:Math.max(v.kind==="boat"?-.72:-30,ground(out.x,out.z)),yaw:s.yaw,facing:v.heading};
  }
  if(s.sleeping)return null;
  return {x:s.x,y:s.y,z:s.z,yaw:s.yaw,facing:s.facing};
}
function keepSpot(){
  const here=spot();
  if(here)try{localStorage.setItem(spotKey,JSON.stringify(here))}catch{/* storage can be blocked */}
}
window.addEventListener("pagehide",keepSpot);
document.addEventListener("visibilitychange",()=>{if(document.hidden)keepSpot()});
s.fleet=createFleet();
s.jeep=s.fleet.jeep;
s.boat=s.fleet.reed;s.balloon=s.fleet.amber;
s.vehicle=null;s.seat=-1;
const session=islandSession(s,enterVehicle,()=>exitVehicle(true));
function enterVehicle(v,seat){
  const boarding=s.vehicle!==v;
  Object.assign(s,{vehicle:v,seat,driving:v.kind==="jeep",swimming:false,grounded:false,vx:0,vy:0,vz:0,camp:null});
  if(v.kind==="jeep"){s.jeep=v;if(seat===0 && Math.abs(v.speed)<.1)v.hold=true}
  if(v.kind==="balloon"){
    s.balloon=v;
    if(boarding)startBasketStep(s,true);
  }else{
    if(v.kind==="boat"){s.boat=v;s.rowing=true}
    if(boarding){
      startVehicleStep(s,true);
      if(v.kind==="boat"){s.pitch=0;s.zoom=0}
    }else Object.assign(s,onboardPoint(v,seat),{facing:v.heading});
  }
  if(seat!==0)s.route=null;
}
function exitVehicle(lost=false,atExit=false){
  const v=s.vehicle;if(!v)return;
  const side=s.seat===0?-1:1;
  if(!lost)session.release();
  if(v.kind==="jeep"&&s.seat===0)v.speed=v.vx=v.vz=0;
  Object.assign(s,{vehicle:null,seat:-1,driving:false,riding:false,rowing:false,basketStep:null,vehicleStep:null,burner:false,route:null});
  if(atExit){s.grounded=s.y>=0;return}
  Object.assign(s,wheelPoint(v,side*(v.kind==="balloon"?2:1.65),0));
  s.y=ground(s.x,s.z);s.vx=s.vy=s.vz=0;s.grounded=false;
  if(v.kind==="boat")s.y=Math.max(-.72,s.y);
}
function nearest(kind){
  return Object.values(s.fleet).filter(v=>v.kind===kind).sort((a,b)=>course(s,a).distance-course(s,b).distance)[0];
}
const updateMap=chart(s,mountControls,walkingTrail);
let draw;
try {
  draw = createWorld(canvas, sites,collections);
} catch (error) {
  console.warn("Jumanji switched to its Canvas renderer", error);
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
let action = null;
s.dial=null;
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
  if(!action||s.stumble||s.basketStep||s.vehicleStep||s.toss)return;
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
let honked=-1;
function honk(){
  if(s.vehicle?.kind!=="jeep"||s.seat!==0||s.vehicleStep)return;
  const now=performance.now()/1000;if(now-honked<.3)return;honked=now;
  sounds.horn(1);session.honk();
}
s.onHorn=m=>{const v=s.fleet[m.car];if(v)sounds.horn(Math.max(0,1-course(s,v).distance/70))};
$("#horn").onclick=()=>{honk();$("#horn").blur()};
// Fists: jab with Q or a click while looking around, alternating hands.
let lastPunch=-1,nextHand=0;
const dazed=()=>s.stunned && performance.now()/1000<s.stunned.until;
function punch(){
  const now=performance.now()/1000;
  if(s.vehicle||s.swimming||s.sleeping||s.camp||s.stumble||s.toss||s.basketStep||s.vehicleStep||dazed()||now-lastPunch<.38)return;
  lastPunch=now;s.punch={start:now,hand:nextHand};nextHand=1-nextHand;
  sounds.swing();session.punch(s.punch.hand);
}
s.onPunch=(m,me)=>{
  const now=performance.now()/1000;
  if(m.from!==me){const attacker=s.visitors.get(m.from);if(attacker)attacker.punch={start:now,hand:m.hand}}
  if(!m.to)return;
  // The blow lands at full stretch of the jab.
  setTimeout(()=>{
    const start=performance.now()/1000,victim=m.to===me?s:s.visitors.get(m.to);
    const near=victim?Math.max(0,1-course(s,victim).distance/30):0;
    sounds.punch(m.to===me||m.from===me?1:near);
    if(!victim||victim.vehicle)return;
    if(m.knock && victim===s){s.landKnock({...m,twist:m.twist});return}
    if(m.knock){victim.stumble={start,twist:m.twist};return}
    victim.stunned={start,until:start+1};
    if(victim===s)Object.assign(s,{vx:m.vx,vz:m.vz,camp:null,toss:null,punch:null});
  },m.from===me?40:110);
};
$("#punch").onclick=()=>{punch();$("#punch").blur()};
// Voice: hear everyone in voice (U) and talk to them (Y). Both start off.
// While on, the button counts the explorers you are actually connected to.
const voice=session.voice;
function showVoice({joined,talking,linked,others}){
  const state=!joined?"off":others?linked+"/"+others+" connected":"on";
  for(const id of ["#voice","#voice-help"]){const b=$(id);b.textContent="Voices "+state+" · U";b.setAttribute("aria-pressed",joined)}
  for(const id of ["#mic","#mic-help"]){const b=$(id);b.textContent="Mic "+(talking?"on":"off")+" · Y";b.setAttribute("aria-pressed",talking)}
  $("#mic").classList.toggle("live",talking);
}
voice.onChange(showVoice);
const toggleVoices=()=>voice.joined?voice.leave():voice.join();
async function toggleMic(){
  if(voice.talking){voice.setMic(false);return}
  if(!await voice.setMic(true))$("#caption").textContent="Microphone blocked. Allow it in your browser to talk.";
}
for(const id of ["#voice","#voice-help"])$(id).onclick=e=>{toggleVoices();e.currentTarget.blur()};
for(const id of ["#mic","#mic-help"])$(id).onclick=e=>{toggleMic();e.currentTarget.blur()};
$("#swap").onclick=()=>{if(s.vehicle&&!s.vehicleStep&&!s.basketStep)session.claim(s.vehicle,true);$("#swap").blur()};
$("#map-dialog").addEventListener("beforetoggle",clear);
$("#identity-dialog").addEventListener("beforetoggle",clear);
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
  exitVehicle();
  clear();
  Object.assign(s,{x:0,z:-15,y:ground(0,-15),vx:0,vy:0,vz:0,yaw:0,facing:0,pitch:0,frameTurn:0,zoom:0,first:false,grounded:true,
    camp:null,basketStep:null,stumble:null,toss:null,food:[],swimPitch:0,swimLift:0,swimExtension:0,riding:false,rowing:false,sleeping:false,swimming:false,burner:false,route:null,landingHouse:null,approachFor:null,marker:null,trail:[]});


  view.textContent="First person · V";help.close();updateHud(new Date().getHours());
};
// The shore post opens a letter on the island instead of a mail app.
const letter=$("#letter-dialog"),letterForm=$("#letter"),letterText=$("#letter-message"),letterEmail=$("#letter-email"),
  letterSend=$("#letter-send"),letterStatus=$("#letter-status");
$("#letter-title").textContent="To "+profile.name+" · "+profile.location;
$("#letter-greeting").textContent="Dear "+profile.name.split(" ")[0]+",";
let posting=false;
function letterNote(text,error=false){letterStatus.textContent=text;letterStatus.classList.toggle("error",error)}
function openLetter(){
  clear();document.exitPointerLock?.();
  letter.classList.remove("sent");letterSend.textContent="Send letter";letterNote("⌘ Enter to send");
  letter.showModal();(letterText.value.trim()?letterEmail:letterText).focus();
}
visit.addEventListener("click",e=>{if(visit.dataset.letter){e.preventDefault();openLetter()}});
$("#letter-cancel").onclick=()=>letter.close();
letter.onclick=e=>{
  if(e.target!==letter)return;
  const b=letter.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)letter.close();
};
letter.addEventListener("beforetoggle",clear);
for(const field of [letterText,letterEmail])field.addEventListener("input",()=>field.classList.remove("invalid"));
letterForm.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();letterForm.requestSubmit()}});
letterForm.onsubmit=async e=>{
  e.preventDefault();
  if(posting)return;
  const message=letterText.value.trim(),email=letterEmail.value.trim();
  const missing=[[letterText,!message],[letterEmail,!email||!letterEmail.checkValidity()]].filter(([,bad])=>bad).map(([f])=>f);
  if(missing.length){
    for(const f of missing){f.classList.remove("invalid");void f.offsetWidth;f.classList.add("invalid")}
    missing[0].focus();letterNote(!message?"Write a few words first.":"Add an email so I can write back.",true);return;
  }
  posting=true;letterSend.setAttribute("aria-busy","true");letterSend.textContent="Sending…";letterNote("Sealing the envelope…");
  try{await sendMessage({email,message})}
  catch{letterSend.textContent="Retry";letterNote("Couldn't send. Try again.",true);return}
  finally{posting=false;letterSend.removeAttribute("aria-busy")}
  sounds.click();letterSend.textContent="Sent";letterNote("Posted. I'll write back soon.");
  letter.classList.add("sent");
  setTimeout(()=>{letter.close();letterForm.reset();letter.classList.remove("sent")},1100);
};
help.onclick=e=>{
 if(e.target===help){const b=help.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)help.close()}
};
window.addEventListener("blur", clear);
window.addEventListener("keydown", (e) => {
  if(e.defaultPrevented||letter.open)return;
  const typing=e.target.closest?.("input,textarea");
  // Every button on screen has a key, so nobody has to leave mouse look to press it.
  if(help.open){
    if(e.repeat||typing)return;
    const button={KeyK:"#effects",KeyT:"#return-home",KeyU:"#voice-help",KeyY:"#mic-help"}[e.code];
    if(button){e.preventDefault();$(button).click()}
    else if(e.code==="KeyI"){e.preventDefault();help.close()}
    return;
  }
  const card=$("#identity-dialog");
  if(card.open){
    if(e.repeat||typing&&e.code!=="Enter")return;
    if(/^Digit[1-4]$/.test(e.code)){e.preventDefault();session.setLook(Number(e.code.slice(5))-1)}
    else if(e.code==="Enter"||e.code==="KeyP"){e.preventDefault();card.close()}
    return;
  }
  if(e.code==="KeyM"&&!e.repeat){$("#expand").click();clear();return}
  if(!$("#atlas").hidden){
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
    if(e.code==="KeyU"){toggleVoices();return}
    if(e.code==="KeyY"){toggleMic();return}
    if(e.code==="KeyO"&&!visit.hidden){visit.click();return}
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
  if (!s.vehicle && !s.stumble && !dazed() && !s.camp && !s.basketStep && !s.toss && s.grounded && !s.swimming && !s.riding && !s.rowing) {
    s.vy = 8.1;
    s.grounded = false;
  }
}
canvas.onpointerdown = (e) => {
  if (e.button === 0 && document.pointerLockElement === canvas) { punch(); return; }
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
  s.yaw += dx * .0035;
  s.pitch = limit(s.pitch - dy * .0035, -1.35, 1.35);
};
canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = () => { drag = null; };
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clear();
});
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function advanceBoat(forward,side,dt){
  const b=s.boat,before={x:b.x,z:b.z,heading:b.heading};
  const turn=row(b,forward,side,dt);
  const touches=p=>course(b,p).distance<2.35 && course(b,p).distance<course(before,p).distance;
  if(Object.values(s.fleet).some(v=>v!==b&&v.kind==="boat"&&touches(v)) ||
     [...s.visitors.values()].some(p=>p.vehicle!==b.id&&Math.abs(p.y)<2&&touches(p))){
    // Hulls bump and bounce apart rather than stopping dead.
    const hit=Math.abs(b.speed);
    Object.assign(b,before,{speed:-.3*b.speed,spin:-.3*b.spin,bump:hit>.6?hit:0});
  }else transportView(s,turn);
}
function step(dt, t) {
  session.stepParked(dt);
  if(s.knock){
    // Fall when the Jeep that hit us is drawn alongside, not before it arrives.
    const car=s.fleet[s.knock.car],waited=performance.now()/1000-s.knock.received;
    if(s.vehicle)s.knock=null;
    else if(!car || course(s,car).distance<3.4 || waited>.45){const k=s.knock;s.knock=null;s.landKnock(k)}
  }
  // Knocked down, the explorer lies still for a moment and then gets back up.
  if(s.stumble && t-s.stumble.start>1.75)s.stumble=null;
  if(s.vehicleStep){
    if(s.rowing)advanceBoat(0,0,dt);
    if(advanceVehicleStep(s,dt)){
      if(!s.vehicleStep.boarding)exitVehicle(false,true);
      else s.vehicleStep=null;
    }
    return;
  }
  if(s.basketStep){
    const leaving=!s.basketStep.boarding;
    advanceBasketStep(s,dt);
    if(leaving&&!s.basketStep){session.release();s.vehicle=null;s.seat=-1}
    return;
  }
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
  const forward = s.toss || s.stumble || dazed() ? 0 : stick.engaged ? stick.y : axis("KeyW", "KeyS");
  const side = s.toss || s.stumble || dazed() ? 0 : stick.engaged ? stick.x : axis("KeyD", "KeyA");
  const bearing = stick.engaged ? stick.heading + (s.frameTurn || 0) : s.yaw;
  const rise = keys.has("Space") || stick.lift > .12;
  const sink = keys.has("ShiftLeft") || keys.has("ShiftRight") || stick.lift < -.12;
  if(s.vehicle && s.seat===1){
    Object.assign(s,onboardPoint(s.vehicle,1));s.facing=s.vehicle.heading;
    return;
  }
  if(s.driving){
    const obstacle=body=>{
      for(const v of Object.values(s.fleet))if(v.kind!=="jeep" && Math.abs(v.y-body.y)<2 && course(v,body).distance<1.15)return true;
      return false;
    };
    const before={...s.jeep};
    drive(s.jeep,forward,side,rise||(touch.matches&&!stick.engaged&&!forward),dt,obstacle);
    session.carContact(before,s.jeep);
    s.yaw+=s.jeep.heading-before.heading;
    Object.assign(s,onboardPoint(s.jeep,s.seat),{facing:s.jeep.heading});
    return;
  }
  if (s.rowing) {
    advanceBoat(forward,side,dt);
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
    const before={x:b.x,y:b.y,z:b.z};
    if (rise || sink) s.route = null;
    if(s.route){flyRoute(s,dt);avoidBalloons(b,before);Object.assign(s,onboardPoint(b,s.seat));return}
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
    if(sink)s.burner=!!b.autoBurn;
    if(!avoidBalloons(b,before))transportView(s,turn);
    if (b.y > 68) b.temp = Math.min(b.temp, 353 - (b.y - 68) * 1.2);
    Object.assign(s,onboardPoint(b,s.seat));
    return;
  }
  const swim = s.swimming;
  const speed = (swim ? 4.2 : 8) / Math.max(1, Math.hypot(forward, side));
  const blend = 1 - Math.exp(-dt * (s.stumble || dazed() ? (s.grounded ? 3 : .9) : swim ? 1.3 : 10));
  s.vx +=
    ((forward * Math.sin(bearing) + side * Math.cos(bearing)) * speed - s.vx) *
    blend;
  s.vz +=
    ((forward * Math.cos(bearing) - side * Math.sin(bearing)) * speed - s.vz) *
    blend;
  advanceWalker(s,dt);
  const preX=s.x,preZ=s.z;
  const contact=resolveBody(s);
  for(const v of Object.values(s.fleet)){
    if(v.kind==="jeep")jeepContact(s,v);
    else if(v.kind==="boat")resolveHull(s,v);
    else resolveBalloon(s,v);
  }
  for(const peer of s.visitors.values())separate(s,peer,.58);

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
function avoidBalloons(b,before){
  for(const other of Object.values(s.fleet)){
    if(other===b||other.kind!=="balloon")continue;
    const gap=p=>Math.hypot(course(p,other).distance*(1+Math.max(0,p.y)/radius),(p.y-other.y)*.85);
    if(gap(b)<7.2 && gap(b)<gap(before)){
      // Envelopes bump: reflect the approaching velocity with a soft, fabric-like restitution.
      const q=course(other,b),ny=(b.y-other.y)/7.2,nx=Math.sin(q.bearing),nz=Math.cos(q.bearing),n=Math.hypot(nx,ny,nz)||1;
      const closing=((b.vx||0)*nx+b.vy*ny+(b.vz||0)*nz)/n;
      if(closing<0){const j=-1.3*closing/n;b.vx=(b.vx||0)+j*nx;b.vy+=j*ny;b.vz=(b.vz||0)+j*nz;if(-closing>.5)b.bump=-closing}
      Object.assign(b,{x:before.x,y:before.y,z:before.z});s.route=null;return true;
    }
  }
  return false;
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
  delete visit.dataset.letter;
  if ((near?.url || near?.letter) && !s.riding && !s.rowing) {
    visit.hidden = false;
    if (near.letter) {
      visit.dataset.letter = "1";
      visit.href = "#letter";
      visit.textContent = "Write a letter · O";
    } else {
      visit.href = near.url;
      visit.textContent = "Open " + near.name + " ↗ · O";
    }
  }
  if(!s.vehicle){s.jeep=nearest("jeep");s.boat=nearest("boat");s.balloon=nearest("balloon")}
  if (s.vehicle) {
    place=s.vehicle.kind==="jeep"?s.vehicle.name:s.vehicle.kind==="boat"?boatName(s.vehicle):"Balloon";
    message=s.seat===1?"Passenger seat":s.driving?(s.jeep.float>.5?"Afloat on the floats. W / S drives the propeller, A / D works the rudder.":touch.matches?"Push to drive. Move sideways to steer. Release to brake.":"W / S to drive and reverse. A / D to steer. Space to brake."):
      s.rowing?"Row forward or back and steer with the oars.":(touch.matches?"Hold the centre and slide to climb or descend.":"Space to climb. Shift to descend. WASD to steer.");
    if(s.driving&&Math.abs(s.jeep.speed)>1.4)message+=" Stop to get out.";
    else if(!s.riding || s.balloon.y-Math.max(0,ground(s.balloon.x,s.balloon.z))<1){
      prompt="Step out · E";
      action=()=>s.riding?startBasketStep(s,false):startVehicleStep(s,false);
    }
  } else if (near?.name === "Sundial") {
    prompt = "Turn the dial · E";
    // The dial is shared: everyone on the island sees the same hour.
    action = () => session.turnDial(s.dial === null ? 6 : s.dial === 24 ? null : s.dial + 6);
  } else if (ground(s.x, s.z) < 0)
    place =
      shoreDistance(s.x,s.z) < 1
        ? "Koi pond"
        : s.y < -3
          ? "Jellyfish reef"
          : "Open sea";
  const house=insideHouse(s.x,s.z);
 if(!s.vehicle&&!s.rowing&&!s.riding&&house){place=house.name;message="";const key=house.collection;
 const [east,north]=roomPoint(house,s.x,s.z),upstairs=s.y-ground(s.x,s.z)>2.8;
 if(s.sleeping){
   prompt="Wake up · E";action=()=>{s.sleeping=false;s.first=s.beforeSleep;Object.assign(s,plotPoint(house,-.65,2.1));s.y=ground(s.x,s.z)+3.26;clear()};
 } else if(upstairs && Math.hypot(east-.8,north-2.2)<2.3){
   // Two explorers share the bed: stand on the side you want, the other side is taken if yours is.
   const sides=[{name:"left",east:.32},{name:"right",east:1.28}].map(side=>({...side,...plotPoint(house,side.east,2.85)}));
   const free=sides.filter(side=>[...s.visitors.values()].every(p=>p.mode!=="sleep"||course(side,p).distance>.4));
   const side=free.sort((a,b)=>Math.abs(a.east-east)-Math.abs(b.east-east))[0];
   if(side){
     prompt="Sleep on the "+side.name+" · E";action=()=>{s.beforeSleep=s.first;s.sleeping=true;s.first=true;Object.assign(s,{x:side.x,z:side.z});s.y=ground(s.x,s.z)+4.08;s.vx=s.vy=s.vz=0;s.pitch=.16;s.yaw=Math.PI;clear()};
   }else message="Both sides of the bed are taken.";
 } else if(key && !upstairs && Math.hypot(east,north-2.6)<3.6){const items=collections[key],item=items[s.pages[key]%items.length];message=item.name;prompt=({projects:"Try next project · E",experience:"Turn archive page · E",achievements:"View next award · E",journal:"Turn journal page · E",post:"Next postcard · E"})[key];action=()=>s.pages[key]=(s.pages[key]+1)%items.length;if(item.url){visit.hidden=false;visit.href=item.url;visit.textContent="Visit "+item.name+" ↗ · O"}}}
 if(!s.vehicle&&!s.rowing&&!s.riding&&shoreDistance(s.x,s.z)<2.8){place="Koi pond";prompt="Toss food · E";message="";action=()=>{if(startToss(s,performance.now()/1000))session.sendPose()}}
 if(!s.vehicle&&!s.riding&&!s.rowing&&!s.swimming&&!s.toss&&!s.basketStep && (s.camp||course(s,campSeat).distance<2.7)){
   const now=performance.now()/1000;
   place="Meadow campfire";
   if(!s.camp){
     message="Sit on the log to toast a marshmallow.";prompt="Sit by the fire · E";
     action=()=>{
       // The chair clip settles the hips behind its root. Place the hips over the log.
       const occupied=[...s.visitors.values()].filter(p=>p.camp);
       const spaces=[0,-.72,.72].map(east=>plotPoint(campSeat,east,.50));
       const seated=spaces.find(point=>occupied.every(p=>course(point,p).distance>.62))??spaces[0];
       Object.assign(s,seated,{y:ground(seated.x,seated.z)+.045,camp:{start:performance.now()/1000,bite:null},
         vx:0,vy:0,vz:0,facing:0,yaw:-2.14,pitch:-.08,zoom:0,first:false,grounded:true});
       view.textContent="First person · V";clear();
     };
   }else if(s.camp.bite!==null){
     const done=now-s.camp.bite>3.4;
     message=done?"Gooey. Move to leave the log.":"Mmm.";
     prompt=done?"Toast another · E":"";
     action=done?()=>{s.camp.start=performance.now()/1000;s.camp.bite=null}:null;
   }else{
     message=now-s.camp.start<3?"Hold it over the embers. Move to stand up.":"Golden brown. Move to stand up.";
     prompt=now-s.camp.start<3?"":"Eat marshmallow · E";
     action=prompt?()=>{s.camp.bite=performance.now()/1000}:null;
   }
 }
 if(!s.vehicle&&!s.camp&&!s.sleeping&&!s.toss){
   const choices=[s.jeep,s.boat,s.balloon].filter(v=>Math.abs(s.y-v.y)<2.7 && course(s,v).distance<(v.kind==="jeep"?3.65:3.35));
   choices.sort((a,b)=>course(s,a).distance-course(s,b).distance);
   const v=choices[0];
   if(v){
     const seat=v.seats.indexOf(null);
     place=v.kind==="jeep"?v.name:v.kind==="boat"?boatName(v):"Balloon meadow";
     prompt=seat<0?"":(seat===1?"Ride along":v.kind==="jeep"?"Drive "+v.name:v.kind==="boat"?"Take the oars":"Climb aboard")+" · E";
     message=seat<0?"All seats occupied":"";
     action=seat<0?null:()=>session.claim(v);
   }
 }
 $("#punch").hidden=!!s.vehicle||s.swimming||s.sleeping||!!s.camp||![...s.visitors.values()].some(p=>!p.vehicle&&course(s,p).distance<2.6&&Math.abs(p.y-s.y)<1.5);
 $("#horn").hidden=s.vehicle?.kind!=="jeep"||s.seat!==0||!!s.vehicleStep;
 const swap=$("#swap");
 swap.hidden=!s.vehicle||s.vehicleStep||s.basketStep||s.vehicle.seats.length<2||s.vehicle.seats[1-s.seat]!==null;
 swap.textContent=(s.seat===1?"Take controls":"Passenger seat")+" · F";

 if(s.basketStep||s.vehicleStep||s.toss){action=null;prompt=""}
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
  lastHud = -1,
  lastSpot = 0;
function frame(ms) {
  const t = ms / 1000;
  const frameDt=t-last;
  acc += Math.min(0.1, frameDt);
  last = t;
  while(s.impacts.length && t-s.impacts[0].start>.7)s.impacts.shift();
  session.sample(t);
  while (acc >= 1 / 60) {
    const height = s.y;
    step(1 / 60, t);
    if(touch.matches && !s.driving && s.seat!==1 && !s.sleeping && !drag && !help.open && $("#atlas").hidden &&
       (stick.engaged || s.riding && s.route)) followTravel(s,1/60,height);
    acc -= 1 / 60;
  }
  const now = new Date(),
    hour = (s.dial ?? now.getHours() + now.getMinutes() / 60) % 24;
  if (t - lastHud > 0.12) {
    updateHud(hour);
    lastHud = t;
  }
  if(t-lastSpot>2){keepSpot();lastSpot=t}
  session.update(t,t-acc);
  voice.update();
  s.gait=advanceGait(s.gait??.92,walkingSpeed(s),Math.min(.1,frameDt));
  sounds.update(s,t,Math.min(.1,frameDt));
  draw(s, t, hour);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
