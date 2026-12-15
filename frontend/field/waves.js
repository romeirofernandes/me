import {ground} from "./island.js";
import {radius} from "./planet.js";
import {pond} from "./pond.js";

const tau=2*Math.PI,period=256;
// Distance *along* the surface keeps crests evenly spaced all the way
// across the ocean. The two ends of each great circle lie inland, with
// the secondary trains only slightly offset from the prevailing wind.
const spectrum=[
  // direction, wavelength (m), amplitude (m), starting phase
  [[-.4,.764,.51],19.8,.609,.3],
  [[-.5,.801,.33],14.9,.136,1.84],
  [[-.311,.75,.578],11.7,.062,3.4],
  [[-.437,.78,.444],8.6,.026,5.23],
].map(([direction,length,height,phase])=>{
  const k=tau/length,scale=1/Math.hypot(...direction);
  // The room clock wraps after an integral number of cycles.
  const speed=Math.round(Math.sqrt(9.81*k)*period/tau)*tau/period;
  return {axis:direction.map(v=>v*scale),k,speed,height,phase};
});

export function habitatTime(s,t) {
  return ((s.seaEpoch ?? performance.timeOrigin / 1000) + t) % (400*Math.PI);
}

export function oceanTime(s, t) {
  return ((s.seaEpoch ?? performance.timeOrigin / 1000) + t) % period;
}

function smooth(a,b,x){
  const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return f*f*(3-2*f);
}

export function waveHeight(x,z,time,depth=-ground(x,z)){
  if(depth<=-.28 || Math.hypot(x-pond.x,z-pond.z)<14)return 0;
  const lon=x/radius,lat=z/radius,r=Math.cos(lat);
  const east=r*Math.sin(lon),up=r*Math.cos(lon),north=Math.sin(lat);
  let h=0;
  for(const {axis,k,height,speed,phase} of spectrum){
    const dot=axis[0]*east+axis[1]*up+axis[2]*north;
    const arc=radius*Math.asin(Math.max(-1,Math.min(1,dot)));
    const y=Math.sin(k*arc-speed*time+phase);
    h+=height*(y+.061*(2*y*y-1));
  }
  // Let the last few centimetres wash across the sand. Fade beneath
  // dry ground so a crest never opens a gap at a sloping beach.
  return h*(.058*smooth(-.28,0,depth)+.102*smooth(0,1.54,depth)+.84*smooth(.72,7.9,depth));
}

const gl=n=>n.toFixed(9);
export const windAxis=`vec3(${spectrum[0].axis.map(gl)})`;
export const swellShader=`
  uniform float tide;
  uniform sampler2D seabed;
  varying vec3 swellSlope;
  varying float swell;
  void wave(vec3 axis,float k,float speed,float height,float phase){
    float latitude=clamp(dot(axis,normal),-1.,1.);
    float arc=${gl(radius)}*asin(latitude);
    float a=k*arc-speed*tide+phase;
    float y=sin(a);
    swell+=height*(y+.061*(2.*y*y-1.));
    vec3 tangent=(axis-normal*latitude)*inversesqrt(max(.0001,1.-latitude*latitude));
    swellSlope+=tangent*k*height*cos(a)*(1.+.244*y);
  }
  void displace(){
    vec2 chart=vec2(atan(normal.x,normal.y)/6.2831853+.5,asin(clamp(normal.z,-1.,1.))/3.1415927+.5);
    float depth=texture2D(seabed,chart).r;
    float gain=(.058*smoothstep(-.28,0.,depth)+.102*smoothstep(0.,1.54,depth)+.84*smoothstep(.72,7.9,depth))
      *step(14.,length((chart-.5)*vec2(6.2831853,3.1415927)*${gl(radius)}-vec2(${gl(pond.x)},${gl(pond.z)})));
    swell=0.;
    swellSlope=vec3(0.);
    if(gain==0.)return;
    ${spectrum.map(w=>`wave(vec3(${w.axis.map(gl)}),${gl(w.k)},${gl(w.speed)},${gl(w.height)},${gl(w.phase)});`).join("\n    ")}
    swell*=gain;
    swellSlope*=gain;
  }`;
