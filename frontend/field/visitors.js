import {sweepCars,impact} from "./car-contact.js";
import {wrap} from "./planet.js";
import {mountOutfit} from "./chart-controls.jsx";

export function islandSession(s,onSeat,onLost){
  let saved;
  try{saved=JSON.parse(localStorage.getItem("paradise.explorer"))}catch{}
  const look=Math.floor(Math.random()*4);
  let custom=!!saved&&typeof saved.name==="string" && Number.isInteger(saved.look)&&saved.look>=0&&saved.look<4;
  s.profile=custom?{name:saved.name.slice(0,22),look:saved.look}:{name:"Explorer "+Math.floor(100+Math.random()*900),look};
  const dialog=document.querySelector("#identity-dialog"),name=document.querySelector("#explorer-name"),
    status=document.querySelector("#presence");
  const outfit=mountOutfit(document.querySelector("#explorer-look"),s.profile.look,look=>setLook(look,false));
  // Characters switch the moment they are picked, from the card or with keys 1 to 4.
  function setLook(look,sync=true){
    if(!(look>=0&&look<4))return;
    custom=true;s.profile={...s.profile,look};
    if(sync)outfit.selectedIndex=look;
    send({type:"profile",...s.profile});try{localStorage.setItem("paradise.explorer",JSON.stringify(s.profile))}catch{/* storage can be blocked */}
  }
  name.value=s.profile.name;
  document.querySelector("#identity").onclick=()=>{document.exitPointerLock?.();if(!dialog.open)dialog.showModal()};
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  });
  dialog.addEventListener("close",()=>{
    custom=true;
    s.profile={name:name.value.trim().slice(0,22)||"Explorer",look:outfit.selectedIndex};
    send({type:"profile",...s.profile});try{localStorage.setItem("paradise.explorer",JSON.stringify(s.profile))}catch{}
  });
  let ws,id,ready=false,suspended=false,retry=0,timer,pending=false,lastSend=-1;
  s.visitors=new Map();
  function send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
  const targets=new Map();
  function applyFleet(fleet,initial=false){
    for(const v of Object.values(s.fleet)){
      const update=fleet[v.id];
      if(!update)continue;
      if(v===s.vehicle && s.seat===0)v.seats=update.seats;
      else if(initial){targets.delete(v.id);Object.assign(v,update)}
      else {
        v.seats=update.seats;
        targets.set(v.id,update);
      }
    }
  }
  function connect(){
    const url=new URL("/ws/globe",import.meta.env.VITE_MAVERICK_SERVER||location.origin);
    url.protocol=url.protocol==="https:"?"wss:":"ws:";
    const socket=ws=new WebSocket(url);
    ws.onopen=()=>send({type:"join",custom,...s.profile});
    ws.onmessage=e=>{
      if(socket!==ws)return;
      const m=JSON.parse(e.data);
      if(m.type==="welcome"){
        if(s.vehicle)onLost();
        if(!custom){s.profile.look=m.look;outfit.selectedIndex=m.look}
        id=m.id;ready=true;retry=0;pending=false;applyFleet(m.fleet,true);lastSend=-1;
      }else if(m.type==="seat"){
        pending=false;
        if(m.vehicle){
          const v=s.fleet[m.vehicle];targets.delete(v.id);
          Object.assign(v,m.state);onSeat(v,m.seat);
        }
      }else if(m.type==="correct" && s.vehicle?.id===m.vehicle){
        Object.assign(s.vehicle,m.state);
      }else if(m.type==="nudge"&&!s.vehicle){
        s.x=m.x;s.z=m.z;
      }else if(m.type==="state"){
        status.textContent=m.players.length===1?"You have the island to yourself":m.players.length+" explorers on the island";
        applyFleet(m.fleet);const present=new Set();
        for(const p of m.players){
          if(p.id===id)continue;
          present.add(p.id);
          const old=s.visitors.get(p.id);
          if(old){const {x,y,z}=old;Object.assign(old,p,{x,y,z,target:p})}
          else s.visitors.set(p.id,{...p,target:p});
        }
        for(const key of s.visitors.keys())if(!present.has(key))s.visitors.delete(key);
      }
    };
    ws.onclose=()=>{
      if(ws!==socket)return;
      targets.clear();ready=false;pending=false;s.visitors.clear();
      if(id){if(s.vehicle)onLost();for(const v of Object.values(s.fleet))v.seats.fill(null)}
      id=null;status.textContent="Exploring solo · reconnecting";
      if(!suspended)timer=setTimeout(connect,Math.min(15000,1600*2**retry++));
    };
  }
  status.textContent="Joining the island…";connect();
  window.addEventListener("pagehide",()=>{suspended=true;clearTimeout(timer);ws.close()});
  window.addEventListener("pageshow",e=>{if(e.persisted){suspended=false;connect()}});
  function claim(v,swap=false){
    if(pending)return;
    if(ready){
      transmit();pending=true;send({type:swap?"swap":"board",vehicle:v.id});return;
    }
    const seat=swap?1-s.seat:v.seats.indexOf(null);
    if(seat<0||v.seats[seat])return;
    if(swap)v.seats[s.seat]=null;
    v.seats[seat]="local";onSeat(v,seat);
  }
  function transmit(proposal=s.vehicle){
    send({type:"move",x:s.x,y:s.y,z:s.z,facing:s.facing,speed:Math.hypot(s.vx,s.vz),
      mode:s.swimming?"swim":s.camp||s.sleeping?"sit":s.grounded?"walk":"jump",
      drive:s.vehicle&&s.seat===0?proposal:undefined});
  }
  let lastImpact=-Infinity;
  return {claim,setLook,carContact(from,v){
    const hit=sweepCars(from,v,Object.values(s.fleet));
    if(!hit)return;
    // Submit the unconstrained motion so the Worker can apply one impulse to both owners.
    if(ready && performance.now()-lastImpact>65){transmit(v);lastImpact=performance.now()}
    impact(v,ready?{...hit.other}:hit.other,hit);
  },release(){
    if(s.vehicle)s.vehicle.seats[s.seat]=null;
    if(ready){transmit();send({type:"leave"})}
  },update(t,dt){
    if(ready&&t-lastSend>=.085){lastSend=t;transmit()}
    const f=1-Math.exp(-dt*19);
    for(const [id,b] of targets){
      const v=s.fleet[id];
      if(v===s.vehicle&&s.seat===0){targets.delete(id);continue}
      const x=wrap(v.x+wrap(b.x-v.x)*f),z=v.z+(b.z-v.z)*f,y=v.y+(b.y-v.y)*f;
      const d=b.heading-v.heading, heading=v.heading+Math.atan2(Math.sin(d),Math.cos(d))*f;
      Object.assign(v,b,{x,y,z,heading});
      if(Math.abs(wrap(x-b.x))+Math.abs(z-b.z)+Math.abs(y-b.y)+Math.abs(heading-b.heading)<.001){Object.assign(v,b);targets.delete(id)}
    }
    for(const p of s.visitors.values()){
      p.x=wrap(p.x+wrap(p.target.x-p.x)*f);p.z+=(p.target.z-p.z)*f;p.y+=(p.target.y-p.y)*f;
    }
  }};
}
