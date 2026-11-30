import {getAudioContext} from "../src/vendor/sensory-ui/config/engine";
import {insideHouse,winterGround} from "./places.js";

export function fieldSound(button) {
  let enabled=true, ctx, noise, nextStep=0, nextSwim=0, nextFlame=0, lastStroke=-1;
  try {enabled=localStorage.getItem("sound")!=="off"} catch { /* Session preference. */ }
  function label(){
    button.textContent=enabled?"Sound on":"Sound off";
    button.setAttribute("aria-pressed",String(enabled));
  }
  function unlock(){
    if(!enabled || !window.AudioContext)return;
    ctx=getAudioContext();
    if(ctx.state==="suspended")void ctx.resume().catch(()=>{});
    if(noise)return;
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  window.addEventListener("pointerdown",unlock,{capture:true});
  window.addEventListener("keydown",unlock,{capture:true});
  button.onclick=()=>{
    enabled=!enabled;
    try{localStorage.setItem("sound",enabled?"on":"off")}catch{ /* Session preference. */ }
    if(enabled)unlock();
    label();
  };
  label();
  function pulse(freq,end,duration,volume,tonal=false){
    if(!enabled || ctx?.state!=="running" || document.hidden)return;
    const now=ctx.currentTime, source=tonal?ctx.createOscillator():ctx.createBufferSource();
    const filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    filter.type="bandpass";
    filter.Q.value=.75;
    if(tonal)source.type="triangle";
    else source.buffer=noise;
    const pitch=tonal?source.frequency:filter.frequency;
    pitch.setValueAtTime(freq,now);
    pitch.exponentialRampToValueAtTime(end,now+duration);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    if(tonal)source.connect(gain);
    else source.connect(filter).connect(gain);
    gain.connect(ctx.destination);
    if(tonal)source.start(now);
    else source.start(now,Math.random()*.25);
    source.stop(now+duration);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};
  }
  const splash=()=>{pulse(2000,430,.29,.14);pulse(360,160,.12,.038,true)};
  function action(){pulse(680,260,.12,.07);pulse(320,230,.09,.035,true)}
  let wasGrounded=true, wasSwimming=false, lastRoom=null;
  document.addEventListener("click",event=>{
    const control=event.target.closest?.("button,a");
    if(control && !["sound","action"].includes(control.id))action();
  });
  function update(s,t,vent){
    if(!enabled||!ctx||document.hidden)return;
    const room=!s.riding&&!s.rowing&&insideHouse(s.x,s.z);
    if((room||null)!==lastRoom){
      pulse(460,240,.26,.08);
      pulse(185,126,.17,.032,true);
      lastRoom=room||null;
    }
    const speed=Math.hypot(s.vx,s.vz);
    if(s.rowing){
      const stroke=Math.floor(s.boat.phase/(2*Math.PI)+.16);
      if(stroke!==lastStroke && (s.boat.left||s.boat.right))splash();
      lastStroke=stroke;
    }else if(s.riding){
      if((vent||s.burner)&&t>=nextFlame){
        pulse(vent?2800:540,vent?1450:180,.43,vent?.07:.18);
        nextFlame=t+.26;
      }
    }else if(s.swimming){
      if(!wasSwimming || (speed>1&&t>=nextSwim)){splash();nextSwim=t+1.38}
    }else if(s.grounded && !s.sleeping && (!wasGrounded || (speed>.8&&t>=nextStep))){
      const wood=room|| (Math.abs(s.x-6)<1.7&&s.z>68&&s.z<73);
      const freq=wood?370:winterGround(s.x,s.z)?3200:1600;
      pulse(freq*(.9+Math.random()*.2),freq*.38,.13,.13);
      pulse(wood?164:95,55,.12,.055,true);
      nextStep=t+Math.max(.27,.62-speed*.04);
    }
    wasSwimming=s.swimming;wasGrounded=s.grounded;
  }
  return {action,update,splash,board:()=>{pulse(310,125,.24,.14);pulse(157,96,.15,.048,true)},jump:()=>pulse(580,1200,.12,.1)};
}
