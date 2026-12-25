import {jetContact} from "./jet-transfer.js";
import {waveHeight} from "./waves.js";
import {ground} from "./island.js";
import {plotPoint,nearbySolids,bodyBlocked,resolveBody,roomPoint,landingPosts,course,winterGround} from "./places.js";
import {radius,travel,rotateVelocity,bearingChange} from "./planet.js";

export const axles=[[-.87,1.16],[.87,1.16],[-.87,-1.11],[.87,-1.11]];
// Cover both flanks as well as the bumpers. The tail swings outward on turns.
const bumperProbes=[-.73,0,.73].flatMap(side=>
  [-1.6,-1.07,-.53,0,.53,1.07,1.6].map(length=>[side,length]));
export function wheelPoint(v,side,length){
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading),scale=1+v.y/radius;
  return plotPoint(v,(side*cs+length*sn)/scale,(length*cs-side*sn)/scale);
}
// Afloat, the chassis rides at this height with its tyres folded into floats.
export const waterline=-.46;
// 0 with all four tyres on the ground, 1 once the hull is fully supported by water.
export const wetness=floor=>Math.min(1,Math.max(0,(-.12-floor)/.5));
export function axleContact(v,time=0){
  const floors=[],heights=[];
  let wet=0, rise=0;
  for(const [side,length] of axles){
    const p=wheelPoint(v,side,length),floor=ground(p.x,p.z);
    const water=waterline+waveHeight(p.x,p.z,time,-floor);
    const height=Math.max(floor,water);
    floors.push(floor);
    heights.push(height);
    rise+=height-Math.max(waterline,floor);
    wet+=wetness(floor);
  }
  return {height:heights.reduce((a,b)=>a+b)/4,
    pitch:-Math.atan2(heights[0]+heights[1]-heights[2]-heights[3],4.54),
    roll:Math.atan2(heights[1]+heights[3]-heights[0]-heights[2],3.48),
    floors,float:wet/4,rise:rise/4};
}
export function parkJeep(v,time=0){
  const c=axleContact(v,time);
  Object.assign(v,{hold:true,rise:c.rise,y:c.height,pitch:c.pitch,roll:c.roll,float:c.float});
}
function suspension(v,c,dt,thrust=0,throttle=0,corner=0){
  // Work in the moving frame of the waterline. A wave lifts the chassis
  // without feeding that whole vertical velocity into its springs on land.
  v.y+=c.rise-(v.rise??c.rise);
  v.rise=c.rise;
  v.vy+=(88*(c.height-v.y)-13*v.vy)*dt;
  v.y=Math.max(c.height-.10,v.y+v.vy*dt);
  v.float=c.float;
  const gain=1-Math.exp(-(8+6*c.float)*dt);
  v.pitch+=(c.pitch-.005*thrust+c.float*.05*throttle-v.pitch)*gain;
  v.roll+=(c.roll+Math.max(-.095,Math.min(.095,corner))-v.roll)*gain;
}
// Side and forward distances in metres in the vehicle's tangent frame.
export function vehicleOffset(v,point){
  const [e,n]=roomPoint(v,point.x,point.z);
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading),scale=1+v.y/radius;
  return [(e*cs-n*sn)*scale,(e*sn+n*cs)*scale];
}
export function jeepContact(body,v,margin=.28){
  if(body.y>v.y+1.85||body.y+1.65<v.y)return false;
  const [x,z]=vehicleOffset(v,body);
  if(!Number.isFinite(x))return false;
  const dx=1.01+margin-Math.abs(x),dz=1.88+margin-Math.abs(z);
  if(dx<=0||dz<=0)return false;
  Object.assign(body,wheelPoint(v,x+(dx<dz?(Math.sign(x)||1)*dx:0),z+(dz<=dx?(Math.sign(z)||1)*dz:0)));
  return true;
}
function postClearance(car,post){
  const [x,z]=vehicleOffset(car,post);
  if(!Number.isFinite(x))return Infinity;
  const side=Math.abs(x)-1.02,end=Math.abs(z)-1.98;
  return Math.hypot(Math.max(0,side),Math.max(0,end))+Math.min(0,Math.max(side,end));
}

export function hitsLandingPost(from,to){
  return landingPosts.some(post=>{
    if(Math.abs(to.z-post.z)>4)return false;
    const gap=postClearance(to,post);
    if(gap>=.14 || gap>=postClearance(from,post))return false;
    const base=ground(post.mooring.x,post.mooring.z);
    const top=Math.hypot(radius+base+.74,Math.hypot(post.east,post.north)*(1+base/radius))-radius;
    return to.y<top && to.y+2.35>ground(post.x,post.z)-.25;
  });
}
// A network update can span several physics steps. Check the space between
// accepted poses as well as the final bumper position.
export function sweepsLandingPost(from,to){
  const path=course(from,to);
  if(!landingPosts.some(p=>Math.abs(p.z-from.z)<path.distance+4))return false;
  const distance=path.distance*(1+from.y/radius);
  const rotation=bearingChange(from.x,from.z,to.x,to.z);
  const heading=Number.isFinite(to.heading)?to.heading:from.heading;
  const yaw=Math.atan2(Math.sin(heading-from.heading-rotation),Math.cos(heading-from.heading-rotation));
  const steps=Math.max(1,Math.ceil((distance+2.3*Math.abs(yaw))/.35));
  let prev=from;
  for(let i=1;i<=steps;i++){
    const f=i/steps,pos={x:from.x,y:from.y,z:from.z};
    const turn=travel(pos,distance*f*Math.sin(path.bearing),distance*f*Math.cos(path.bearing));
    pos.heading=from.heading+turn+yaw*f;pos.y+=(to.y-from.y)*f;
    if(hitsLandingPost(prev,pos))return true;
    prev=pos;
  }
  return false;
}

function bumperBody(car,pose,side,length){
  const y=pose.height+.08-length*Math.sin(pose.pitch)+side*Math.sin(pose.roll);
  return {...wheelPoint(car,side,length),y,vx:0,vz:0};
}

// A shove or a restored pose can embed several probes in the same prop.
// Individual probes may have to cross its centre to free the chassis.
function freeChassis(v,current,local,dt,obstructed,pads){
  const probes=bumperProbes.map(([x,z])=>bumperBody(v,current,x,z));
  if(!probes.some(p=>bodyBlocked(p,.38,1.65,local))){
    // A narrow gap can trap both bumpers without any initial overlap.
    for(const sign of [-1,1]){
      if(!bumperProbes.some(([x,z])=>bodyBlocked(bumperBody(v,current,x,z+sign*.18),.38,1.65,local)))return;
    }
  }
  const embedded=local.filter(o=>probes.some(p=>bodyBlocked(p,.38,1.65,[o])));
  const clear=local.filter(o=>!embedded.includes(o));
  const away=embedded.length?course(v,embedded[0]).bearing+Math.PI:v.heading+Math.PI/2;
  for(const offset of [0,Math.PI,.65,-.65,1.25,-1.25]){
    const next={...v},step=Math.min(.06,2*dt);
    const turn=travel(next,step*Math.sin(away+offset),step*Math.cos(away+offset));
    next.heading+=turn;
    if(hitsLandingPost(v,next) || embedded.some(o=>course(next,o).distance<=course(v,o).distance))continue;
    const pose=axleContact(next,v.clock);
    if(pose.height-current.height>.15)continue;
    const blocked=bumperProbes.some(([x,z])=>{
      const p=bumperBody(next,pose,x,z);
      return bodyBlocked(p,.38,1.65,clear)||pads.some(pad=>jetContact(p,pad,.38))||obstructed?.(p);
    });
    if(blocked)continue;
    Object.assign(v,{x:next.x,z:next.z,heading:next.heading,speed:0,vx:0,vz:0,turnRate:0,spin:0});
    suspension(v,pose,dt);
    return turn;
  }
}

export function drive(v,gas,turn,brake,dt,obstructed,time,pads=[]){
  v.clock=time??((v.clock||0)+dt);
  v.braking=!!brake||gas*v.speed<-.15;
  if(Math.abs(gas)>.025 || Math.hypot(v.vx,v.vz)>.35)v.hold=false;
  else if(brake && Math.hypot(v.vx,v.vz)<.1)v.hold=true;
  if(v.hold){
    v.speed=v.vx=v.vz=v.spin=v.turnRate=v.throttle=0;
    if(v.float>0 || v.y<.4)suspension(v,axleContact(v,v.clock),dt);
    v.steer+=(turn*.53-v.steer)*(1-Math.exp(-dt*9));return 0;
  }
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading),current=axleContact(v,v.clock),wet=current.float;
  // Tyres grip on land. Afloat, the hull slides sideways and a propeller pushes and steers.
  const longitudinal=v.vx*sn+v.vz*cs, lateral=(v.vx*cs-v.vz*sn)*Math.exp(-dt*(v.shoved?2:brake?3:9-7.2*wet));
  v.steer+=(turn*.53/(1+.037*Math.abs(longitudinal))-v.steer)*(1-Math.exp(-9*dt));
  v.throttle=(v.throttle||0)+(gas-(v.throttle||0))*(1-Math.exp(-dt*(gas?7:13)));
  const throttle=brake?0:v.throttle;
  // Reverse is geared low but strong, so a nose-down Jeep can always back out.
  const thrust=throttle*(longitudinal*throttle<0?17:throttle<0?8.6:9.4)*(1-.42*wet);
  let speed=longitudinal+(thrust+4.6*Math.sin(v.pitch)*(1-wet)-(.038+.11*wet)*longitudinal*Math.abs(longitudinal))*dt;
  const friction=(brake?22-14*wet:gas?.55:2.6-1.6*wet)*dt;
  speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-friction);
  v.spin*=Math.exp(-3.8*dt);
  const targetYaw=speed*Math.tan(v.steer)/2.27+wet*throttle*Math.tan(v.steer)*.9;
  v.turnRate=(v.turnRate||0)+(targetYaw-(v.turnRate||0))*(1-Math.exp(-dt*9));
  const yaw=(v.turnRate+v.spin)*dt,heading=v.heading+yaw;
  const next={...v,heading,vx:speed*Math.sin(heading)+lateral*cs,vz:speed*Math.cos(heading)-lateral*sn};
  const correction=travel(next,next.vx*dt,next.vz*dt);next.heading+=correction;

  const c=axleContact(next,v.clock);
  // A wall of ground counts only when the car is driving into it. Moves that lower the nose always pass.
  const post=hitsLandingPost(v,next);
  let material=post?"wood":winterGround(next.x,next.z)?"snow":"earth";
  let blocked=post || (c.height-c.rise-v.y+(v.rise||0)>.63 && c.height-c.rise>current.height-current.rise);
  const local=nearbySolids(next,3);
  for(const [side,length] of bumperProbes){
    if(blocked)break;
    function intrusion(car,pose){
      const body=bumperBody(car,pose,side,length),p={x:body.x,z:body.z};
      const {wall}=resolveBody(body,.38,1.65,local);
      if(car===next && wall)material=wall.material??"wood";
      for(const pad of pads)if(jetContact(body,pad,.38) && car===next)material="metal";
      const hit=obstructed?.(body);
      if(car===next && typeof hit==="string")material=hit;
      if(p.x===body.x&&p.z===body.z)return hit?Infinity:0;
      return course(p,body).distance;
    }
    const depth=intrusion(next,c);
    // A parked vehicle may already overlap an arriving pilot. Keep the
    // escape direction available while rejecting any deeper penetration.
    blocked=depth===Infinity || (depth>.0001 && depth>intrusion(v,current)+1e-6);
  }
  if(blocked){
    if(!brake && Math.abs(gas)>.1 && Math.abs(speed)<.5){
      const turn=freeChassis(v,current,local,dt,obstructed,pads);
      if(turn!==undefined)return turn;
    }
    // An inelastic bounce off whatever stopped the car. The hit speed drives the crash sound.
    suspension(v,current,dt);
    const hit=Math.abs(speed);
    if(hit>1.2 && hit>(v.impact||0)){
      v.impact=hit;
      v.impactMaterial=material;
    }
    v.speed=-.18*speed;v.vx=v.speed*sn;v.vz=v.speed*cs;v.turnRate=v.spin=0;
    // Gravity can push the car into a wall while the driver is backing
    // uphill. Cutting opposing throttle every tick makes escape impossible.
    if(brake || !gas || gas*speed>0)v.throttle*=.3;
    return 0;
  }
  Object.assign(v,{x:next.x,z:next.z,heading:next.heading,vx:next.vx,vz:next.vz,speed});
  rotateVelocity(v,correction);
  suspension(v,c,dt,thrust,throttle,yaw/dt*speed*.012);
  v.phase=(v.phase+speed*dt/.42)%(Math.PI*2);
  return yaw+correction;
}
