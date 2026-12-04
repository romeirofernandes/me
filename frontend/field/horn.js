// The Jeep horn: H or the on-screen button for the driver, heard by everyone nearby.
import { course } from "./places.js";

export function mountHorn(s,session,sounds,button){
  let honked=-1;
  function honk(){
    if(s.vehicle?.kind!=="jeep"||s.seat!==0||s.vehicleStep)return;
    const now=performance.now()/1000;if(now-honked<.3)return;honked=now;
    sounds.horn(1);session.honk();
  }
  s.onHorn=m=>{const v=s.fleet[m.car];if(v)sounds.horn(Math.max(0,1-course(s,v).distance/70))};
  button.onclick=()=>{honk();button.blur()};
  return honk;
}
