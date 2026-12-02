import {ground} from "./island.js";
import {plotPoint,resolveBody,roomPoint} from "./places.js";
import {radius,travel,rotateVelocity} from "./planet.js";

export const axles=[[-.87,1.16],[.87,1.16],[-.87,-1.11],[.87,-1.11]];
const bumperProbes=[...axles,[0,1.22],[0,-1.22],[0,0]];
export function wheelPoint(v,side,length){
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading),scale=1+v.y/radius;
  return plotPoint(v,(side*cs+length*sn)/scale,(length*cs-side*sn)/scale);
}
function contact(v){
  const heights=axles.map(([side,length])=>{
    const p=wheelPoint(v,side,length);return ground(p.x,p.z);
  });
  return {height:heights.reduce((a,b)=>a+b)/4,
    pitch:-Math.atan2(heights[0]+heights[1]-heights[2]-heights[3],4.54),
    roll:Math.atan2(heights[1]+heights[3]-heights[0]-heights[2],3.48),heights};
}
export function parkJeep(v){
  const c=contact(v);v.hold=true;v.y=c.height;v.pitch=c.pitch;v.roll=c.roll;
}
export function jeepContact(body,v,margin=.28){
  if(body.y>v.y+1.85||body.y+1.65<v.y)return false;
  const [e,n]=roomPoint(v,body.x,body.z),cs=Math.cos(v.heading),sn=Math.sin(v.heading),scale=1+v.y/radius;
  if(!Number.isFinite(e))return false;
  const x=(e*cs-n*sn)*scale,z=(e*sn+n*cs)*scale;
  const dx=1.01+margin-Math.abs(x),dz=1.88+margin-Math.abs(z);
  if(dx<=0||dz<=0)return false;
  Object.assign(body,wheelPoint(v,x+(dx<dz?(Math.sign(x)||1)*dx:0),z+(dz<=dx?(Math.sign(z)||1)*dz:0)));
  return true;
}
export function drive(v,gas,turn,brake,dt,obstructed){
  if(Math.abs(gas)>.025 || Math.hypot(v.vx,v.vz)>.35)v.hold=false;
  else if(brake && Math.hypot(v.vx,v.vz)<.1)v.hold=true;
  if(v.hold){
    v.speed=v.vx=v.vz=v.spin=v.turnRate=v.throttle=0;
    v.steer+=(turn*.53-v.steer)*(1-Math.exp(-dt*9));return 0;
  }
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading);
  const longitudinal=v.vx*sn+v.vz*cs, lateral=(v.vx*cs-v.vz*sn)*Math.exp(-dt*(brake?3:9));
  v.steer+=(turn*.53/(1+.037*Math.abs(longitudinal))-v.steer)*(1-Math.exp(-9*dt));
  v.throttle=(v.throttle||0)+(gas-(v.throttle||0))*(1-Math.exp(-dt*(gas?7:13)));
  const throttle=brake?0:v.throttle;
  const thrust=throttle*(longitudinal*throttle<0?17:throttle<0?4.8:9.4);
  let speed=longitudinal+(thrust+8*Math.sin(v.pitch)-.038*longitudinal*Math.abs(longitudinal))*dt;
  const friction=(brake?22:gas?.55:2.6)*dt;
  speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-friction);
  v.spin*=Math.exp(-3.8*dt);
  const targetYaw=speed*Math.tan(v.steer)/2.27;
  v.turnRate=(v.turnRate||0)+(targetYaw-(v.turnRate||0))*(1-Math.exp(-dt*9));
  const yaw=(v.turnRate+v.spin)*dt,heading=v.heading+yaw;
  const next={...v,heading,vx:speed*Math.sin(heading)+lateral*cs,vz:speed*Math.cos(heading)-lateral*sn};
  const correction=travel(next,next.vx*dt,next.vz*dt);next.heading+=correction;

  const c=contact(next);
  let blocked=c.heights.some(h=>h<-.19)||c.height-v.y>.63;
  for(const [side,length] of bumperProbes){
    if(blocked)break;
    const p=wheelPoint(next,side,length*1.22),body={...p,y:c.height+.08,vx:0,vz:0};
    resolveBody(body,.34,1.38);
    blocked=Math.abs(body.x-p.x)+Math.abs(body.z-p.z)>.002 || obstructed?.(body);
  }
  if(blocked){v.speed=v.vx=v.vz=v.turnRate=v.spin=0;return 0}
  Object.assign(v,{x:next.x,z:next.z,heading:next.heading,vx:next.vx,vz:next.vz,speed});
  rotateVelocity(v,correction);
  v.vy+=(88*(c.height-v.y)-13*v.vy)*dt;
  v.y=Math.max(c.height-.10,v.y+v.vy*dt);
  const gain=1-Math.exp(-8*dt);
  v.pitch+=(c.pitch-.005*thrust-v.pitch)*gain;
  v.roll+=(c.roll+Math.max(-.095,Math.min(.095,yaw/dt*speed*.012))-v.roll)*gain;
  v.phase=(v.phase+speed*dt/.42)%(Math.PI*2);
  return yaw+correction;
}
