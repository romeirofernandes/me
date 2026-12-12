import {radius} from "./planet.js";
import {houses,roomPoint,plotPoint,solids,offsets} from "./places.js";
import {groundJets,jetContact} from "./jet-transfer.js";
import {ground} from "./island.js";

// The camera ray lives in the player's tangent frame. Project each probe
// back to the chart before querying walls, especially on the polar slopes.
export function cameraProbe(s,x,y,z){
  const scale=radius/(radius+y);
  const point=plotPoint(s,x*scale,-z*scale);
  point.y=Math.hypot(x,radius+y,z)-radius;
  return point;
}

// On a descent the camera can clear the ground while a ridge halfway
// to the rider still hides both wheels. Swing the camera up around its
// focus, keeping the same distance instead of zooming into the saddle.
export function chaseElevation(s,yaw,back,focusY){
  const x=-Math.sin(yaw),z=Math.cos(yaw);
  const axle=s.bike.y+.26,offset=focusY-axle;
  let slope=-Infinity;
  for(let i=1;i<=12;i++){
    const d=i*back/12;
    const p=cameraProbe(s,d*x,axle,d*z);
    const hill=ground(p.x,p.z)+.12+.106*d-p.y;
    slope=Math.max(slope,hill/d);
  }
  // Where a ray through the axle touches the hill, the additional angle
  // available above the axle is asin(offset*cos(angle)/back).
  return Math.atan(slope)-Math.asin(Math.min(1,offset/(back*Math.hypot(1,slope))));
}

function blocked(pads,p){
  for(const pad of pads)if(jetContact(p,pad,.11,false))return true;
  for(const h of houses){
    if(Math.abs(h.z-p.z)>9)continue;
    const [e,n,up]=roomPoint(h,p.x,p.z);
    if(Math.abs(e)>4.92 || n< -6.31 || n>4.91)continue;
    const y=(radius+p.y)*up-radius-ground(h.x,h.z);
    // The balcony projects ahead of the walls. A ray that clears the
    // doorway can still pass through its floor, fascia or railing.
    if(y>=2.71&&y<4.43)return true;
    if(n< -5.47&&Math.abs(Math.abs(e)-4.2)<.93&&y>2.04&&y<=2.71)return true;
    if(n> -4.87&&y>-.12&&y<7.92)return true;
  }
  for(const o of solids){
    if(Math.abs(o.z-p.z)>o.d*.5+o.w*.5+1 || p.y<o.y-.22 || p.y>o.y+o.h+.74)continue;
    const [x,z]=offsets(o,p.x,p.z);
    if(Math.abs(x)>o.w*.5+.154||Math.abs(z)>o.d*.5+.154)continue;
    const y=o.frame?(radius+p.y)*roomPoint(o.frame.house,p.x,p.z)[2]-radius:p.y;
    if(y>o.y-.15&&y<o.y+o.h+.15)return true;
  }
  return false;
}

// Contract immediately to avoid a wall, then ease back to the full chase
// distance after passing a corner. A short bisection avoids visible steps.
export function cameraReach(s,eye,end){
  const dx=end.x-eye.x,dy=end.y-eye.y,dz=end.z-eye.z;
  const count=Math.min(28,Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.31)));
  const pads=groundJets(s.parked,s.visitors);
  const intersects=u=>blocked(pads,cameraProbe(s,eye.x+u*dx,eye.y+u*dy,eye.z+u*dz));
  for(let i=1;i<=count;i++){
    if(!intersects(i/count))continue;
    let lo=(i-1)/count,hi=i/count;
    for(let j=0;j<4;j++){
      const mid=.5*(lo+hi);
      if(intersects(mid))hi=mid;else lo=mid;
    }
    return Math.max(.05,lo-.038);
  }
  return 1;
}
