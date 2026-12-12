import {eatingDuration} from "./eating.js";
import {cycleExit} from "./cycling.js";
import { approach, goAround, canLaunch, canRoll, launch, nearestPad } from "./flight.js";
// The heads-up display: theme, place name, caption, the action prompt and
// which buttons show. It also decides what E does right now.
import {startVehicleStep,startBasketStep,startToss} from "./actions.js";
import {campSeat,plotPoint,insideHouse,roomPoint,course,winterGround} from "./places.js";
import {shoreDistance} from "./pond.js";
import { ground } from "./island.js";
import { sites,collections,boatName } from "./content.js";

const $ = (s) => document.querySelector(s);

export function createHud({s,session,touch,clear,updateMap}){
const view=$("#view"),act=$("#action"),visit=$("#visit");
let action=null;
function nearest(kind){
  return Object.values(s.fleet).filter(v=>v.kind===kind).sort((a,b)=>course(s,a).distance-course(s,b).distance)[0];
}
function updateHud(hour) {
  const theme=hour>=6&&hour<17?"day":hour>=17&&hour<20?"sunset":"night";
  const html=document.documentElement;
  if(html.dataset.theme!==theme){
    html.dataset.theme=theme;
    html.classList.add("dark");
  }
  html.dataset.surroundings=s.swimming?"water":winterGround(s.x,s.z)?"ice":insideHouse(s.x,s.z)?"inside":"meadow";
  let prompt="", message="", place="";
  action=null;
  visit.hidden=true;
  $("#roll").hidden=!s.flight||!!s.flight.transfer;
  view.disabled=$("#globe").disabled=$("#expand").disabled=!!s.flight?.transfer;
  $("#roll").disabled=!canRoll(s.flight);
  if(s.flight){
    const f=s.flight, pad=f.target||nearestPad(s);
    $("#swap").hidden=$("#horn").hidden=$("#punch").hidden=true;
    html.dataset.surroundings="sky";
    place="Maverick · "+Math.round(f.speed)+" m/s";
    if(f.transfer){
      place=f.transfer.pad.house.name+" · Landing pad";
      message=f.transfer.boarding?"Climbing aboard":"Stepping out";
    }else if(f.target){
      message="Approaching "+pad.house.name+" · "+Math.ceil(course(s,pad).distance)+" m";
      prompt="Go around · E";
      action=()=>goAround(s);
    }else{
      message=touch.matches?"Drag to steer. Tap the stick to roll.":"A / D steer · W / S speed · Space / Shift altitude";
      prompt="Land at "+pad.house.name+" · E";
      action=()=>approach(s,pad);
    }
  }else{
  let near = null,
    distance = 6;
  for (const site of sites) {
    const d = Math.hypot(site.x - s.x, site.z - s.z);
    if (d < distance) {
      distance = d;
      near = site;
    }
  }
  message = near?.text || "";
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
  if(!s.vehicle){s.jeep=nearest("jeep");s.bike=nearest("bike");s.boat=nearest("boat");s.balloon=nearest("balloon")}
  if (s.vehicle) {
    place=s.vehicle.name||(s.rowing?boatName(s.vehicle):"Balloon");
    message=s.cycling?(s.bike.float>.5?"Pedal across the water. The floats fold away on land.":touch.matches?"Push to pedal. Release to brake.":"W pedal · A / D turn · S brake or back up"):
      s.seat===1?"Passenger seat":s.driving?(s.jeep.float>.5?"Afloat on the floats. W / S drives the propeller, A / D works the rudder.":touch.matches?"Push to drive. Move sideways to steer. Release to brake.":"W / S to drive and reverse. A / D to steer. Space to brake."):
      s.rowing?"Row forward or back and steer with the oars.":(touch.matches?"Hold the centre and slide to climb or descend.":"Space to climb. Shift to descend. WASD to steer.");
    if(s.cycling&&(s.dismounting||Math.abs(s.bike.speed)>.3)){
      prompt=s.dismounting?"Keep riding · E":"Brake & dismount · E";
      if(s.dismounting)message="Stopping the bike";
      action=()=>{s.dismounting=!s.dismounting};
    }
    else if(s.cycling&&!cycleExit(s))message="Move to an open spot to dismount.";
    else if(s.driving&&Math.abs(s.jeep.speed)>1.4)message+=" Stop to get out.";
    else if(!s.riding || s.balloon.y-Math.max(0,ground(s.balloon.x,s.balloon.z))<1){
      prompt=s.cycling?"Dismount · E":"Step out · E";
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
     const done=now-s.camp.bite>=eatingDuration;
     message=done?"Gooey. Move to leave the log.":"Mmm.";
     prompt=done?"Toast another · E":"";
     action=done?()=>{s.camp.start=performance.now()/1000;s.camp.bite=null}:null;
   }else{
     message=now-s.camp.start<3?"Hold it over the embers. Move to stand up.":now-s.camp.start>9?"A little charred. Move to stand up.":"Golden brown. Move to stand up.";
     prompt=now-s.camp.start<3?"":"Eat marshmallow · E";
     action=prompt?()=>{s.camp.bite=performance.now()/1000}:null;
   }
 }
 if(!s.vehicle&&!s.camp&&!s.sleeping&&!s.toss){
   const choices=[s.jeep,s.boat,s.balloon,s.bike].filter(v=>Math.abs(s.y-v.y)<2.7 && course(s,v).distance<(v.kind==="jeep"?3.65:v.kind==="bike"?2.55:3.35));
   choices.sort((a,b)=>course(s,a).distance-course(s,b).distance);
   const v=choices[0];
   if(v){
     const seat=v.seats.indexOf(null);
     place=v.name||(v.kind==="boat"?boatName(v):"Balloon meadow");
     prompt=seat<0?"":(seat===1?"Ride along":v.kind==="bike"?"Ride bicycle":v.kind==="jeep"?"Drive "+v.name:v.kind==="boat"?"Take the oars":"Climb aboard")+" · E";
     message=seat<0?"All seats occupied":"";
     action=seat<0?null:()=>session.claim(v);
   }
 }
 $("#punch").hidden=!!s.vehicle||s.swimming||s.sleeping||!!s.camp||![...s.visitors.values()].some(p=>!p.vehicle&&course(s,p).distance<2.6&&Math.abs(p.y-s.y)<1.5);
 $("#horn").hidden=(!s.driving&&!s.cycling)||s.seat!==0||!!s.vehicleStep;
 $("#horn").textContent=s.cycling?"Bell · H":"Horn · H";
 const swap=$("#swap");
 swap.hidden=!s.vehicle||s.vehicleStep||s.basketStep||s.vehicle.seats.length<2||s.vehicle.seats[1-s.seat]!==null;
 swap.textContent=(s.seat===1?"Take controls":"Passenger seat")+" · F";

 if(s.basketStep||s.vehicleStep||s.toss){action=null;prompt=""}
 if(s.riding&&s.route)message="Flying to "+s.route.name+" at "+s.cruise+" m/s.";
 if(!action && canLaunch(s)){
   place=nearestPad(s).house.name+" · Landing pad";
   message="";
   prompt="Take off · E";
   action=()=>launch(s);
 }
 }
 view.textContent = (s.first ? "Third" : "First") + " person · V";
 updateMap();
  const heading = ((Math.round((s.yaw * 180) / Math.PI) % 360) + 360) % 360;
  $("#heading").textContent =
    ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(heading / 45) % 8] +
    "  " +
    String(heading).padStart(3, "0") +
    "°";
  const depth=s.swimming?Math.max(0,(s.surface||0)-s.y-1.53):0;
  $("#altitude").textContent = depth>.5?"DEPTH "+Math.round(depth)+" M":
    "ALT "+(s.rowing||s.swimming||s.vehicle?.float>.5?0:Math.max(0,Math.round(s.y)))+" M";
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
return {update:updateHud,get action(){return action}};
}
