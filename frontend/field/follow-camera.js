import {radius} from "./planet.js";
import {houses,roomPoint,plotPoint,solids,offsets} from "./places.js";
import {groundJets,jetContact} from "./jet-transfer.js";
import {ground} from "./island.js";
import {jeepContact} from "./driving.js";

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

// Reuse one short list for the probes along the ray and any higher
// sightlines. A full pass through the forest for each probe is expensive.
function obstacles(s,length){
  const range=length*1.25+1;
  return {
    cycling:s.cycling,
    pads:groundJets(s.parked,s.visitors),
    cars:Object.values(s.fleet||{}).filter(v=>v.kind==="jeep" && v!==s.vehicle && Math.abs(v.z-s.z)<range+3),
    objects:solids.filter(o=>Math.abs(o.z-s.z)<range+(o.w+o.d)*.5),
  };
}

function blocked({pads,cars,objects,cycling},p){
  for(const car of cars)if(p.y>=car.y-.18 && jeepContact(p,car,.11))return true;
  for(const pad of pads)if(jetContact(p,pad,.11,false))return true;
  for(const h of houses){
    if(Math.abs(h.z-p.z)>9)continue;
    const [e,n,up]=roomPoint(h,p.x,p.z);
    if(Math.abs(e)>4.92 || n< -6.31 || n>4.91)continue;
    const y=(radius+p.y)*up-radius-ground(h.x,h.z);
    if(n> -4.87&&y>-.12&&y<7.92)return true;
    // A rider cannot enter a porch. Keep its underside out of the
    // chase orbit so the lens never has to jump across the floorboards.
    if(cycling){
      if(Math.abs(e)<4.7 && n> -6.18 && y>-.12 && y<4.43)return true;
      continue;
    }
    // The balcony projects ahead of the walls. A ray that clears the
    // doorway can still pass through its floor, fascia or railing.
    if(y>=2.71&&y<4.43&&n> -6.25)return true;
    // The braces run inwards from the top of each column. A box all
    // the way across the overhang traps a camera just outside the porch.
    if(y>2.04&&y<2.71){
      const inward=4.19-Math.abs(e),rise=y-2.17;
      if(Math.abs(n+5.77)<.23&&Math.abs(inward-.9*rise)<.29)return true;
      if(Math.abs(inward)<.23&&Math.abs(n+5.77-1.16*rise)<.29)return true;
    }
  }
  for(const o of objects){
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
export function cameraReach(s,eye,end,nearby){
  const dx=end.x-eye.x,dy=end.y-eye.y,dz=end.z-eye.z;
  const length=Math.hypot(dx,dy,dz);
  const count=Math.min(28,Math.max(1,Math.ceil(length/.31)));
  nearby??=obstacles(s,length);
  const intersects=u=>blocked(nearby,cameraProbe(s,eye.x+u*dx,eye.y+u*dy,eye.z+u*dz));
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

// Keep the same heading and find the lowest clear angle above nearby
// obstacles. Leave a small horizontal component at the top of the arc.
const overhead=Math.PI/2-.005;
export function followView(s,eye,end,rig,dt){
  const dx=end.x-eye.x,dy=end.y-eye.y,dz=end.z-eye.z;
  const flat=Math.hypot(dx,dz),length=Math.hypot(flat,dy);
  if(flat<1e-5)return;
  const nearby=obstacles(s,length);
  const base=Math.atan2(dy,flat);
  const space=Math.min(length,s.cycling?2.65:s.driving?3.4:2.12);
  let clear=cameraReach(s,eye,end,nearby),angle=base;

  function position(elevation,fraction=1){
    const distance=length*fraction,scale=distance*Math.cos(elevation)/flat;
    end.x=eye.x+dx*scale;
    end.y=eye.y+distance*Math.sin(elevation);
    end.z=eye.z+dz*scale;
  }
  function reachAt(elevation){
    position(elevation);
    return cameraReach(s,eye,end,nearby);
  }
  function liftOver(lo,hi,minimum){
    const upper=reachAt(hi);
    if(upper*length<minimum){
      if(upper>clear){angle=hi;clear=upper}
      return;
    }
    angle=hi;clear=upper;
    for(let i=0;i<4;i++){
      const mid=(lo+angle)*.5,reach=reachAt(mid);
      if(reach*length<minimum)lo=mid;
      else{angle=mid;clear=reach}
    }
  }
  if(clear*length<space && base<overhead && !s.swimming && !s.camp){
    // The first contact limits horizontal travel. If the wall is too
    // tall to look over, rise on the near side instead.
    liftOver(base,Math.min(overhead,Math.acos(clear*flat/space)+.112),space);
    // At the edge of an overhang the only clear sightline can be
    // just beyond vertical. The camera's up vector preserves heading.
    if(clear*length<1.55){
      for(const test of [1.62,1.76,1.94]){
        const reach=reachAt(test);
        if(reach>clear){angle=test;clear=reach}
        if(clear*length>=space)break;
      }
    }
  }

  // Look a quarter second around a turn so a post doesn't suddenly
  // appear between the camera and the handlebars.
  const yaw=Math.atan2(-dx,dz),turn=yaw-(rig.yaw??yaw);
  rig.yaw=yaw;
  let requested=angle;
  if(s.cycling && dt>0 && Math.abs(turn)>.05*dt && angle<1.48){
    const rate=Math.atan2(Math.sin(turn),Math.cos(turn))/dt;
    const ahead=yaw+Math.max(-.68,Math.min(.68,rate*.24)),r=space*flat/length;
    const reach=cameraReach(s,eye,{
      x:eye.x-Math.sin(ahead)*r,y:eye.y+dy*space/length,z:eye.z+Math.cos(ahead)*r,
    },nearby);
    if(reach<.86 && reachAt(overhead)*length>space)
      requested=Math.max(angle,Math.min(1.48,Math.acos(reach*flat/length)+.08));
  }

  // Damp only the collision adjustment so mouse look remains responsive.
  // A little room inside the preferred distance avoids snapping back and
  // forth as a tree grazes the edge of the view.
  const eased=Math.min(1.94,requested+(base+rig.raise-requested)*Math.exp(-8*dt));
  if(Math.abs(eased-angle)>.002){
    const available=reachAt(eased);
    if(available*length>=space*.72 || available>=clear){
      angle=eased;clear=available;
    }else if(rig.raise>.12 && angle<eased && eased<overhead){
      // Both endpoints can be clear while the easing path cuts a corner.
      liftOver(eased,overhead,space*.72);
    }
  }
  rig.raise=angle-base;
  rig.reach=Math.min(clear,rig.reach+dt*3.9);
  position(angle,rig.reach);
}
