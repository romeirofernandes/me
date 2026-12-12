// Fists: jab with Q or a click while looking around, alternating hands. The
// island server decides hits; this plays the swing and applies what lands.
import { course } from "./places.js";

export function mountFists(s,session,sounds,button){
  let lastPunch=-1,nextHand=0;
  const dazed=()=>s.stunned && performance.now()/1000<s.stunned.until;
  function punch(){
    const now=performance.now()/1000;
    if(s.flight||s.vehicle||s.swimming||s.sleeping||s.camp||s.stumble||s.toss||s.basketStep||s.vehicleStep||dazed()||now-lastPunch<.38)return;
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
  button.onclick=()=>{punch();button.blur()};
  return {punch,dazed};
}
