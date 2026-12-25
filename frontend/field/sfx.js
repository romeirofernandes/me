import {ground} from "./island.js";
import {course,hearth} from "./places.js";

import {clamp} from "./math.js";
// Gear ratios for a short-geared 4x4: road speed (m/s) at which each gear tops out.
const gears=[0,4.2,8.4,13,18,99];

export function islandSounds(button){
  let ctx,master,muted=false,noise,brown;
  try{muted=localStorage.getItem("jumanji.effects")==="off"}catch{/* storage can be blocked */}
  const voices={};
  function label(){
    button.textContent=muted?"Effects off":"Effects on";
    button.setAttribute("aria-pressed",String(!muted));
    if(master)master.gain.setTargetAtTime(muted||document.hidden?0:.55,ctx.currentTime,.03);
  }
  function buffer(kind){
    const length=ctx.sampleRate*2,data=new Float32Array(length);
    let b=0;
    for(let i=0;i<length;i++){
      const w=Math.random()*2-1;
      if(kind==="brown"){b=(b+.02*w)/1.02;data[i]=b*3.5}else data[i]=w;
    }
    const out=ctx.createBuffer(1,length,ctx.sampleRate);out.copyToChannel(data,0);return out;
  }
  function unlock(){
    if(muted||document.hidden)return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    if(!ctx){
      ctx=new Context();
      const squeeze=ctx.createDynamicsCompressor();
      squeeze.threshold.value=-18;squeeze.ratio.value=3;
      master=ctx.createGain();master.connect(squeeze).connect(ctx.destination);
      noise=buffer("white");brown=buffer("brown");
      label();
    }
    if(ctx.state!=="running")ctx.resume().catch(()=>{});
  }
  button.onclick=()=>{muted=!muted;try{localStorage.setItem("jumanji.effects",muted?"off":"on")}catch{/* storage can be blocked */}label();unlock()};
  for(const event of ["pointerdown","keydown","touchend"])window.addEventListener(event,unlock,{capture:true,passive:true});
  document.addEventListener("visibilitychange",label);
  label();

  const ready=()=>ctx&&ctx.state==="running"&&!muted&&!document.hidden;
  function loop(source,...chain){
    const s=ctx.createBufferSource();s.buffer=source;s.loop=true;s.loopStart=Math.random();
    let node=s;for(const next of chain)node=node.connect(next);
    s.start(0,Math.random()*1.5);return s;
  }
  function filter(type,frequency,Q=.7){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=Q;return f}
  function gain(value=0){const g=ctx.createGain();g.gain.value=value;return g}
  const glide=(param,value,time=.08)=>param.setTargetAtTime(value,ctx.currentTime,time);

  // A one-shot burst of filtered noise with an exponential tail.
  function burst({type="bandpass",frequency=1000,Q=1,volume=.2,decay=.12,attack=.004,delay=0,sweep=0,source=noise}){
    const t=ctx.currentTime+delay,s=ctx.createBufferSource(),f=filter(type,frequency,Q),g=gain(0);
    s.buffer=source;s.connect(f).connect(g).connect(master);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack);
    g.gain.exponentialRampToValueAtTime(.0001,t+attack+decay);
    if(sweep)f.frequency.exponentialRampToValueAtTime(Math.max(40,frequency*sweep),t+attack+decay);
    s.start(t,Math.random()*1.5);s.stop(t+attack+decay+.05);
    s.onended=()=>{s.disconnect();f.disconnect();g.disconnect()};
  }
  // A short decaying tone, for knocks, bubbles and the body of an impact.
  function tone({frequency=120,to=frequency,volume=.2,decay=.15,type="sine",delay=0}){
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=gain(0);
    o.type=type;o.frequency.setValueAtTime(frequency,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+decay);
    o.connect(g).connect(master);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+decay);
    o.start(t);o.stop(t+decay+.05);o.onended=()=>{o.disconnect();g.disconnect()};
  }

  // Four-cylinder petrol engine: saw harmonics at the firing frequency, soft-clipped and filtered by load.
  function engineVoice(){
    const out=gain(0),body=filter("lowpass",300,.8),shape=ctx.createWaveShaper(),low=filter("highpass",32);
    const curve=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;curve[i]=Math.tanh(2.4*x)}shape.curve=curve;
    const mix=gain(.5);mix.connect(shape).connect(body).connect(low).connect(out).connect(master);
    const oscs=[["sawtooth",1,.55,0],["sawtooth",2,.28,7],["triangle",.5,.45,0],["square",4,.05,-5]].map(([type,ratio,level,detune])=>{
      const o=ctx.createOscillator(),g=gain(level);o.type=type;o.detune.value=detune;o.connect(g).connect(mix);o.start();return {o,ratio};
    });
    const intakeLevel=gain(0),intake=filter("bandpass",500,1.4);
    loop(noise,intake,intakeLevel,out);
    return {out,body,oscs,intake,intakeLevel,rpm:0};
  }
  function setEngine(v,rpm,load,level){
    v.rpm=rpm;const firing=rpm/30;
    for(const {o,ratio} of v.oscs)glide(o.frequency,firing*ratio,.06);
    glide(v.body.frequency,160+firing*4+load*900,.08);
    glide(v.intake.frequency,firing*9,.08);glide(v.intakeLevel.gain,.05+load*.18,.1);
    glide(v.out.gain,level,.12);
  }
  function noiseVoice(source,type,frequency,Q=.7){
    const out=gain(0),f=filter(type,frequency,Q);loop(source,f,out,master);return {out,f};
  }
  function voice(name,make){return voices[name]??=make()}

  // Per-frame state used to detect events between frames.
  const memory={distance:0,afloat:0,burner:false,phase:0,swimming:false,vy:0,
    crackle:0,food:new WeakSet(),vehicle:null,seat:-1,pages:"",balloonFloor:true};

  function splash(size){
    burst({type:"bandpass",frequency:1100,Q:.5,volume:.08+.18*size,decay:.18+.25*size,attack:.01,sweep:.55});
    burst({type:"lowpass",frequency:380,volume:.06+.12*size,decay:.2+.2*size,source:brown});
    for(let i=0;i<2+Math.round(size*3);i++)tone({frequency:500+Math.random()*500,to:260,volume:.025,decay:.07,delay:.05+i*.06*Math.random()});
  }
  function impact(material,speed){
    const k=clamp(speed/9,0,1);if(k<.04)return;
    if(material==="metal"){
      tone({frequency:85,to:45,volume:.18+.35*k,decay:.32});
      burst({type:"bandpass",frequency:1600,Q:2.5,volume:.08+.3*k,decay:.22});
      for(const f of [420,661,1013])tone({frequency:f,to:f*.96,volume:.03+.06*k,decay:.4,type:"triangle"});
      if(k>.45)for(let i=0;i<4;i++)burst({type:"highpass",frequency:3500,volume:.05*k,decay:.05,delay:.05+i*.045});
    }else if(material==="stone"){
      tone({frequency:118,to:42,volume:.14+.34*k,decay:.19});
      burst({frequency:930,Q:.7,volume:.11+.32*k,decay:.14,sweep:.34});
      for(const delay of [.036,.083,.141])burst({frequency:2400,Q:2,volume:.11*k,decay:.039,delay});
    }else if(material==="snow" || material==="earth"){
      const snow=material==="snow";
      tone({frequency:83,to:36,volume:.12+.25*k,decay:.15});
      burst({type:"lowpass",frequency:snow?920:520,source:brown,volume:.21+.35*k,decay:snow?.42:.23});
      burst({frequency:snow?3600:1500,Q:.7,volume:.12*k,decay:snow?.32:.12,sweep:.32});
    }else if(material==="bike"){
      tone({frequency:227,to:142,volume:.08+.18*k,decay:.14});
      for(const frequency of [1240,1820])tone({frequency,volume:.05*k,decay:.31,type:"triangle"});
      burst({frequency:3200,volume:.12*k,decay:.16});
    }else if(material==="wood"){
      tone({frequency:180,to:110,volume:.12+.25*k,decay:.16});burst({type:"bandpass",frequency:700,Q:1.5,volume:.08+.2*k,decay:.1});
    }else{
      // Wicker and canvas: a muffled creak.
      tone({frequency:95,to:60,volume:.1+.2*k,decay:.25});burst({type:"bandpass",frequency:450,Q:3,volume:.05+.12*k,decay:.3,attack:.03});
    }
  }

  function update(s,t,dt){
    if(!ready()){
      // Discard one-shot collisions while muted instead of replaying
      // the loudest one when the tab or sound comes back.
      for(const car of Object.values(s.fleet)){
        if(car.kind==="jeep"){car.impact=0;car.impactMaterial=undefined}
      }
      if(s.jeep){s.jeep.impact=0;s.jeep.impactMaterial=undefined}
      for(const v of [s.boat,s.bike,s.balloon])if(v)v.bump=0;
      memory.vehicle=s.vehicle;memory.seat=s.seat;
      memory.burner=!!s.burner;memory.swimming=s.swimming;
      memory.apron=!!s.flight?.transfer;memory.latch=(s.flight?.open||0)<.01;
      memory.afloat=s.driving?s.jeep.float:0;
      memory.balloonFloor=!s.riding||s.balloon.y-Math.max(0,ground(s.balloon.x,s.balloon.z))<.15;
      if(s.rowing)memory.phase=(s.boat.phase/(Math.PI*2))%1;
      if(s.cycling)memory.teeth=Math.floor(s.bike.phase*2.55);
      memory.pages=Object.values(s.pages).join();
      for(const food of s.food)if(food.landed)memory.food.add(food);
      for(const event of s.impacts)event.heard=true;
      for(const v of Object.values(voices))glide(v.out.gain,0,.05);
      return;
    }
    if(s.flight || voices.turbine){
      const turbine=voice("turbine",()=>noiseVoice(brown,"bandpass",180,.65));
      const slipstream=voice("slipstream",()=>noiseVoice(noise,"bandpass",900,.8));
      const load=s.flight ? clamp(.78*s.flight.power+Math.abs(s.vy)/28,0,1) : 0;
      const step=s.flight?.transfer;
      if(step&&!step.boarding&&!memory.apron)impact("wood",2.7);
      if(memory.apron && step && memory.latch!==((s.flight.open||0)<.01)){
        tone({frequency:197,to:102,volume:.074,decay:.109});
        burst({type:"bandpass",frequency:1600,Q:2,volume:.051,decay:.073,delay:.045});
      }
      memory.apron=!!step;memory.latch=(s.flight?.open||0)<.01;
      glide(turbine.f.frequency,100+load*205,.23);
      glide(turbine.out.gain,load*.29,.18);
      glide(slipstream.f.frequency,520+load*1280,.27);
      glide(slipstream.out.gain,load*.047,.18);
    }
    const jeep=s.driving?s.jeep:null;
    // Boarding and leaving: seat creak and a door-latch clunk.
    if(s.vehicle!==memory.vehicle||s.seat!==memory.seat){
      const kind=(s.vehicle||memory.vehicle)?.kind;
      if(kind==="jeep"){tone({frequency:140,to:80,volume:.12,decay:.12});burst({type:"bandpass",frequency:2200,Q:3,volume:.05,decay:.05,delay:.08})}
      else if(kind==="boat")impact("wood",2.4);
      else if(kind==="balloon")impact("wicker",2);
      if(s.vehicle?.kind==="jeep"&&s.seat===0&&memory.vehicle!==s.vehicle){
        // Starter motor cranking, then the engine catches.
        for(let i=0;i<5;i++)tone({frequency:62,to:48,volume:.05,decay:.11,type:"sawtooth",delay:i*.12});
      }
      memory.vehicle=s.vehicle;memory.seat=s.seat;
    }
    // Engine follows every occupied Jeep within earshot; the loudest one wins.
    const engine=voice("engine",engineVoice);
    let heard=null,level=0;
    for(const v of Object.values(s.fleet)){
      if(v.kind!=="jeep"||!v.seats.some(Boolean))continue;
      const d=v===jeep?0:course(s,v).distance;if(d>40)continue;
      const l=v===jeep?1:clamp(1-d/40,0,1)**2*.6;
      if(l>level){level=l;heard=v}
    }
    if(heard){
      const speed=Math.abs(heard.speed||0),afloat=heard.float||0,throttle=Math.abs(heard.throttle||0);
      let gear=1;while(gear<gears.length-1&&speed>gears[gear])gear++;
      const low=gears[gear-1],high=gears[gear],within=clamp((speed-low)/(high-low),0,1);
      const road=gear===1?900+within*2400:1500+within*2000;
      const prop=900+throttle*2300;
      const target=heard.hold&&!throttle?850:(1-afloat)*road+afloat*prop+throttle*250*(1-afloat);
      const rpm=engine.rpm+(target-engine.rpm)*(1-Math.exp(-dt*(target>engine.rpm?6:3.5)));
      setEngine(engine,clamp(rpm,780,4200),throttle,level*(.075+.07*throttle+.02*clamp(rpm/4000,0,1)));
    }else glide(engine.out.gain,0,.25);

    // Tyre roar on land, churn and wake on water.
    const rumble=voice("rumble",()=>noiseVoice(brown,"lowpass",160));
    const wake=voice("wake",()=>noiseVoice(noise,"bandpass",800,.6));
    const churn=voice("churn",()=>noiseVoice(brown,"lowpass",420));
    let road=0,water=0,prop=0,cut=800;
    if(jeep){
      const speed=Math.abs(jeep.speed),afloat=jeep.float||0;
      road=(1-afloat)*clamp(speed/14,0,1)*.16;
      glide(rumble.f.frequency,110+speed*14);
      water=afloat*clamp(speed/6,0,1)*.1;prop=afloat*clamp(Math.abs(jeep.throttle||0),0,1)*.12;
      cut=500+speed*120;
      // Tyres fold into floats: a clunk then the inflation hiss, and a splash on entry.
      if(afloat>.3&&memory.afloat<=.3){
        splash(clamp(speed/5,.3,1));
        tone({frequency:110,to:70,volume:.12,decay:.12,delay:.1});
        burst({type:"highpass",frequency:4200,volume:.06,decay:.9,attack:.15,delay:.2});
      }
      if(afloat<.3&&memory.afloat>=.3)burst({type:"highpass",frequency:3800,volume:.04,decay:.6,attack:.05});
      memory.afloat=afloat;
    }else memory.afloat=0;
    if(s.cycling){
      const bike=s.bike,speed=Math.abs(bike.speed);
      road=(1-bike.float)*clamp(speed/12,0,1)*.064;
      glide(rumble.f.frequency,180+speed*35);
      water=bike.float*clamp(speed/4,0,1)*.08;
      if(bike.bump){impact("wood",bike.bump*.36);bike.bump=0}
      const teeth=Math.floor(bike.phase*2.55);
      if(speed>1&&teeth!==memory.teeth&&!bike.float&&Math.abs(bike.throttle)<.12){
        burst({type:"bandpass",frequency:3900,Q:3,volume:.017,decay:.022});
      }
      memory.teeth=teeth;
    }
    if(s.rowing){
      const b=s.boat,speed=Math.abs(b.speed);
      water=clamp(speed/7,0,1)*.08;cut=600+speed*90;
      // A splash each time the blades bite, a lighter drip as they lift out, and the rowlocks creak.
      const phase=(b.phase/(Math.PI*2))%1;
      if(memory.phase<.84&&phase>=.84){
        const effort=Math.max(Math.abs(b.left||0),Math.abs(b.right||0));
        if(effort>.05){burst({type:"bandpass",frequency:900,Q:.8,volume:.05+.07*effort,decay:.22,attack:.02,sweep:.6});
          burst({type:"bandpass",frequency:320,Q:4,volume:.025,decay:.18,attack:.04,delay:.05})}
      }
      if(memory.phase<.3&&phase>=.3&&Math.abs(b.speed)>.4)for(let i=0;i<3;i++)tone({frequency:900+Math.random()*700,to:500,volume:.018,decay:.05,delay:.08+i*.09});
      memory.phase=phase;
      if(b.bump){impact("wood",b.bump);b.bump=0}
    }
    glide(rumble.out.gain,road,.15);glide(wake.out.gain,water,.2);glide(wake.f.frequency,cut,.2);glide(churn.out.gain,prop,.15);

    // Balloon burner: a broadband roar with a low thump at ignition.
    const burner=voice("burner",()=>{const roar=noiseVoice(noise,"bandpass",320,.5);const hiss=noiseVoice(noise,"highpass",2600);return {out:roar.out,hiss:hiss.out}});
    glide(burner.out.gain,s.burner?.3:0,s.burner?.04:.09);glide(burner.hiss.gain,s.burner?.05:0,.06);
    if(s.burner&&!memory.burner){tone({frequency:70,to:40,volume:.2,decay:.3});burst({type:"lowpass",frequency:600,volume:.12,decay:.25,attack:.01,source:brown})}
    memory.burner=!!s.burner;
    if(s.riding){
      const b=s.balloon,landed=b.y-Math.max(0,ground(b.x,b.z))<.15;
      if(landed&&!memory.balloonFloor)impact("wicker",Math.abs(memory.vy)*3+2);
      memory.balloonFloor=landed;memory.vy=b.vy;
      if(b.bump){impact("wicker",b.bump);b.bump=0}
    }else memory.balloonFloor=true;

    for(const event of s.impacts){
      if(event.heard)continue;
      event.heard=true;
      const volume=clamp(1-course(s,event).distance/26,0,1);
      if(volume<=0)continue;
      if(event.walker){
        tone({frequency:195,to:550,volume:.18*volume,decay:.12,type:"triangle"});
        tone({frequency:465,to:130,volume:.11*volume,decay:.2,delay:.10});
      }else impact("metal",event.strength*volume);
    }
    // Car impacts on any Jeep near the listener.
    for(const v of Object.values(s.fleet)){
      if(v.kind==="jeep"&&v.impact){
        const d=v===jeep?0:course(s,v).distance;
        if(d<30)impact(v.impactMaterial??"earth",v.impact*clamp(1-d/30,0,1));
        v.impact=0;v.impactMaterial=undefined;
      }
      if(v.kind==="boat"&&v.bump&&v!==s.boat){v.bump=0}
    }

    // On foot: swimming strokes and water entry. Footsteps are silent.
    if(!s.vehicle && !s.camp && !s.sleeping){
      const speed=Math.hypot(s.vx,s.vz);
      if(s.swimming){
        if(!memory.swimming)splash(clamp(Math.abs(memory.vy)/8,.3,1));
        memory.distance+=speed*dt;
        if(memory.distance>1.6&&speed>.6){memory.distance=0;burst({type:"bandpass",frequency:800+Math.random()*300,Q:.7,volume:.045,decay:.2,attack:.03,sweep:.6})}
      }else if(s.grounded){
        memory.distance=0;
      }
      memory.swimming=s.swimming;memory.vy=s.vy;
    }else{memory.swimming=false}

    // Campfire crackle, louder as you come close.
    const fire=course(s,hearth).distance;
    if(fire<14&&t>memory.crackle){
      const near=clamp(1-fire/14,0,1);
      memory.crackle=t+.05+Math.random()*(.5-.3*near);
      burst({type:"highpass",frequency:2000+Math.random()*3000,volume:(.02+.08*Math.random())*near*near,decay:.012+Math.random()*.03});
      if(Math.random()<.15)tone({frequency:200+Math.random()*200,to:120,volume:.03*near,decay:.05});
    }
    // Fish food plops into the pond.
    for(const food of s.food)if(food.landed&&!memory.food.has(food)){
      memory.food.add(food);const d=course(s,food).distance;
      if(d<20){tone({frequency:700,to:250,volume:.07*(1-d/20),decay:.09});burst({type:"bandpass",frequency:1400,volume:.04*(1-d/20),decay:.08})}
    }
    // Page turns in the cabins.
    const pages=Object.values(s.pages).join();
    if(pages!==memory.pages){
      if(memory.pages)for(let i=0;i<3;i++)burst({type:"bandpass",frequency:3000+i*900,Q:.8,volume:.035,decay:.08,attack:.02,delay:i*.05});
      memory.pages=pages;
    }
  }
  // A two-note Jeep horn: square reeds through a small speaker cone.
  function horn(volume=1,bell=false){
    if(!ready()||volume<=0)return;
    if(bell){
      for(const delay of [0,.135])for(const [frequency,gain] of [[1318,.09],[1990,.043],[3525,.019]]){
        tone({frequency,to:frequency*.998,volume:volume*gain,decay:.61,attack:.002,delay});
      }
      return;
    }
    const now=ctx.currentTime,out=gain(0),tone=filter("lowpass",2200,.9),body=filter("peaking",900,1.2);
    body.gain.value=6;
    out.gain.setValueAtTime(0,now);
    out.gain.linearRampToValueAtTime(.075*volume,now+.02);
    out.gain.setValueAtTime(.075*volume,now+.36);
    out.gain.exponentialRampToValueAtTime(.0001,now+.5);
    tone.connect(body).connect(out).connect(master);
    for(const frequency of [392,494]){
      const o=ctx.createOscillator();o.type="square";o.frequency.value=frequency;
      o.frequency.setValueAtTime(frequency*.985,now);o.frequency.linearRampToValueAtTime(frequency,now+.05);
      o.connect(tone);o.start(now);o.stop(now+.52);
    }
  }
  // A swish of air for every jab and a dull thump when it lands.
  function swing(){if(ready())burst({type:"bandpass",frequency:900,Q:.6,volume:.05,decay:.12,attack:.02,sweep:1.4})}
  function punch(volume=1){
    if(!ready()||volume<=0)return;
    tone({frequency:150,to:60,volume:.22*volume,decay:.12});
    burst({type:"lowpass",frequency:900,volume:.16*volume,decay:.07});
    burst({type:"bandpass",frequency:2400,Q:1.2,volume:.05*volume,decay:.03,delay:.005});
  }
  function roll(){
    if(!ready())return;
    burst({source:brown,type:"lowpass",frequency:180,sweep:3,volume:.12,attack:.34,decay:.67});
    burst({type:"bandpass",frequency:1290,sweep:.31,volume:.083,attack:.26,decay:.56,delay:.43});
  }
  return {update,horn,swing,punch,roll,click(){if(ready())tone({frequency:1800,to:1600,volume:.04,decay:.03})}};
}
