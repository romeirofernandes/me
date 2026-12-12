import {course, landingPosts, moorings, plotPoint, roomPoint} from "./places.js";
import {bearingChange, radius} from "./planet.js";
import {ground} from "./island.js";

export const gearHeight=.74;
export const jetHeading=pad=>course(pad,pad.house).bearing;
const smooth=(v,a,b)=>{
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
const mix=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

// Offsets are physical metres along the parked airframe, including at the
// two lodges where one map metre of longitude can be less than a shoe.
export function onApron(pad,x,z) {
  const h=jetHeading(pad),cs=Math.cos(h),sn=Math.sin(h),scale=1+ground(pad.x,pad.z)/radius;
  return plotPoint(pad,(x*cs+z*sn)/scale,(z*cs-x*sn)/scale);
}
export function fromApron(pad,p){
  const [east,north]=roomPoint(pad,p.x,p.z);
  const h=jetHeading(pad),cs=Math.cos(h),sn=Math.sin(h),scale=1+ground(pad.x,pad.z)/radius;
  return {x:(east*cs-north*sn)*scale,z:(north*cs+east*sn)*scale};
}
function exitSpot(s,pad){
  const vehicles=Object.values(s.fleet||{}).filter(v=>Math.abs(ground(pad.x,pad.z)-v.y)<2.5);
  const walkers=Array.from(s.visitors?.values()??[]).filter(v=>!v.vehicle&&v.mode!=="jet");
  let best,clearance=-Infinity;
  for(const [x,z] of [[-1.95,1.32],[1.95,1.32],[-1.28,1.94],[1.28,1.94],[-1.15,2.74],[1.15,2.74]]){
    const pos=onApron(pad,x,z);
    let gap=Infinity;
    for(const p of landingPosts)if(p.mooring===pad)gap=Math.min(gap,course(p,pos).distance-.51);
    for(const v of vehicles)gap=Math.min(gap,course(v,pos).distance-(v.kind==="bike"?1.2:2.48));
    for(const p of walkers)gap=Math.min(gap,course(p,pos).distance-.85);
    if(gap>clearance){best=pos;clearance=gap}
    if(gap>=0)break;
  }
  return best;
}

export function cabinStep(s,pad,boarding) {
  const outside=boarding?{x:s.x,z:s.z}:exitSpot(s,pad);
  const {x,z}=fromApron(pad,outside),side=x>0?1:-1;
  const offset=bearingChange(outside.x,outside.z,pad.x,pad.z)-jetHeading(pad);
  const yaw=boarding?s.yaw:-offset-side*.023;
  const step={boarding,pad,outside,yaw,view:yaw+offset,pitch:boarding?s.pitch:-.079,start:(boarding?s.facing:yaw)+offset,
    height:(radius+ground(outside.x,outside.z))*roomPoint(pad,outside.x,outside.z)[2]-radius-ground(pad.x,pad.z),
    x,z,side,elapsed:0,progress:boarding?0:1};
  const distance=footpath(step).length;
  step.walkTime=Math.max(.58,distance/3.54);
  step.duration=1.91+step.walkTime;
  return step;
}

// A pilot approaching from the tail walks around the end of the swept wing.
function footpath(step){
  const {side,x,z}=step;
  const end={x:side*1.013,z:1.24},points=[{x,z}];
  if(z<-.33){
    if(z<-1.5)points.push({x:3.14*side,z:-1.78});
    points.push({x:3.09*side,z:-.28});
  }
  points.push(end);
  let length=0;
  for(let i=1;i<points.length;i++){
    length+=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);
    points[i].distance=length;
  }
  return {points,length};
}

// The same clock runs in opposite directions for boarding and disembarking.
// The canopy is fully open before the head crosses the rim, and latches
// only once both boots are on the apron or the pilot is seated.
export function cabinPose(step){
  const {side,progress:u}=step, {length,points}=footpath(step);
  const walk=smooth(u,0,.245),at=length*walk;
  let i=1;
  while(i<points.length-1&&at>points[i].distance)i++;
  const a=points[i-1],b=points[i],p=(at-(a.distance||0))/Math.max(.001,b.distance-(a.distance||0));
  const stride=Math.atan2(b.x-a.x,b.z-a.z)+(step.boarding?0:Math.PI);
  const raise=smooth(u,.31,.441),over=smooth(u,.452,.661),sit=smooth(u,.621,.847);
  // Shift weight onto the lead foot before lifting the trailing one. Turn
  // into the well only after the explorer has both feet on the step.
  const plant=smooth(u,.218,.327),stand=smooth(u,.326,.427);
  const tread=mix(mix(mix(a.x,b.x,p),side*.831,plant),side*.69,stand);
  const face=turn(turn(step.start,stride,smooth(u,0,.084)),-side*Math.PI/2,smooth(u,.119,.241));
  const pace=Math.min(1,Math.max(0,u/.245));
  const apron=-gearHeight+.001+(step.height||0)*(1-walk);
  const crouch=smooth(u,.552,.642)*(1-smooth(u,.674,.773));
  return {
    x:mix(tread,0,over),
    y:mix(apron-.032*plant,-.356,raise)+.451*over-.876*sit-.133*crouch,
    z:mix(mix(a.z,b.z,p),.956,smooth(u,.478,.71)),
    facing:turn(face,0,smooth(u,.444,.679)),
    open:smooth(u,.015,.186)*(1-smooth(u,.826,1)),
    visible:u<1,
    sit:smooth(u,.504,.727),
    walk:6*pace*(1-pace)*length/Math.max(.58,length/3.54),
    lean:smooth(u,.168,.346)*(1-smooth(u,.715,.852)),
    hand:smooth(u,.204,.338)*(1-smooth(u,.639,.771))
  };
}

export function advanceStep(s,dt){
  const f=s.flight,step=f.transfer;
  step.elapsed+=dt;
  const t=step.boarding?Math.min(step.duration,step.elapsed):Math.max(0,step.duration-step.elapsed);
  step.progress=t<step.walkTime ? .245*t/step.walkTime : .245+.755*(t-step.walkTime)/1.91;
  f.open=cabinPose(step).open;
  // An arriving rider may have occupied the original exit during descent.
  if(!step.boarding)f.viewSide=mix(step.viewFrom,step.side,smooth(1-step.progress,0,.291));
  if(step.elapsed<step.duration)return;
  f.transfer=null;
  if(step.boarding){
    f.departing=true;
    return;
  }
  const {outside,yaw,pad}=step;
  s.frameTurn+=bearingChange(pad.x,pad.z,outside.x,outside.z);
  Object.assign(s,outside,{y:ground(outside.x,outside.z),yaw,facing:yaw,pitch:step.pitch,zoom:0,first:false,
    flight:null,parked:pad,grounded:true,vx:0,vy:0,vz:0});
}

// A flyover leaves the parked aircraft in place. Only hand off its
// silhouette to a pilot on short final or just lifting off the pad.
export function jetAtPad(p,pad,clearance=3.2){
  return Math.abs(p.z-pad.z)<3.5 && Math.abs(p.y-ground(pad.x,pad.z)-gearHeight)<clearance &&
    course(p,pad).distance<3.5;
}

// Several players can leave the same aircraft at one landing pad. Keep
// a single footprint through the handoff to and from the animated jet.
export function groundJets(parked,visitors){
  const pads=parked?[parked]:[];
  if(visitors)for(const p of visitors.values()){
    const pad=p.mode==="jet" ? p.gearDown&&moorings.find(m=>jetAtPad(p,m,.68)) : moorings[p.parked];
    if(pad&&!pads.includes(pad))pads.push(pad);
  }
  return pads;
}

// A rounded fuselage, swept wings and tail leave space to walk right up
// to the footplate. The camera also uses this footprint at head height.
const hull=[
  [0,-2.45,0,.55,.89,1.26], [0,.6,0,1.63,.49,1.63], [0,1.6,0,3.06,.261,1.06],
];
for(const side of [-1,1]){
  hull.push([side*.7,-.42,side*2.53,-1.33,.431,1.03],
    [side*.74,-1.14,side*2.55,-1.39,.252,1.05],
    [side*.6,-2.53,side*1.24,-2.68,.242,1.9]);
}
export function jetContact(p,pad,margin=.268,resolve=true){
  if(!pad||Math.abs(p.z-pad.z)>5)return false;
  const height=p.y-ground(pad.x,pad.z);
  if(height>2.04||height< -1.62)return false;
  const local=fromApron(pad,p);
  if(Math.hypot(local.x,local.z)>4.3)return false;
  let {x,z}=local;
  for(const [ax,az,bx,bz,rad,top] of hull){
    if(height>top)continue;
    const dx=bx-ax,dz=bz-az;
    const u=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    const vx=x-ax-dx*u,vz=z-az-dz*u,r=Math.hypot(vx,vz);
    if(r>=rad+margin-.00001)continue;
    if(!resolve)return true;
    const gap=rad+margin-r;
    x+=gap*(r>1e-5?vx/r:1);z+=gap*(r>1e-5?vz/r:0);
  }
  if(x===local.x&&z===local.z)return false;
  Object.assign(p,onApron(pad,x,z));
  return true;
}
