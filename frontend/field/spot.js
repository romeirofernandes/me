// Remembers where the explorer left the island and puts them back there.
import { wheelPoint } from "./driving.js";
import { ground } from "./island.js";
import { radius } from "./planet.js";

const spotKey="paradise.spot";
export function restoreSpot(s){
  try{
    const spot=JSON.parse(localStorage.getItem(spotKey));
    const fine=spot && [spot.x,spot.y,spot.z,spot.yaw,spot.facing].every(Number.isFinite) &&
      Math.abs(spot.x)<=Math.PI*radius && Math.abs(spot.z)<=Math.PI*radius/2 && spot.y>-30 && spot.y<110;
    if(fine)Object.assign(s,{x:spot.x,z:spot.z,y:Math.max(spot.y,ground(spot.x,spot.z))+.02,yaw:spot.yaw,facing:spot.facing,grounded:false});
  }catch{/* storage can be blocked */}
}
function spot(s){
  const v=s.vehicle;
  if(v?.kind==="balloon")return null;
  if(v){
    const out=wheelPoint(v,(s.seat===0?-1:1)*1.65,0);
    return {x:out.x,z:out.z,y:Math.max(v.kind==="boat"?-.72:-30,ground(out.x,out.z)),yaw:s.yaw,facing:v.heading};
  }
  if(s.flight || s.sleeping)return null;
  return {x:s.x,y:s.y,z:s.z,yaw:s.yaw,facing:s.facing};
}
export function keepSpot(s){
  const here=spot(s);
  if(here)try{localStorage.setItem(spotKey,JSON.stringify(here))}catch{/* storage can be blocked */}
}
// Save on the way out as well as every couple of seconds from the game loop.
export function keepSpotOnLeave(s){
  window.addEventListener("pagehide",()=>keepSpot(s));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)keepSpot(s)});
}
