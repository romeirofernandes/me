import {ground} from "./island.js";
import {plotPoint, roomPoint} from "./places.js";
import {bearingChange,radius} from "./planet.js";

// The swimming simulation uses the same coordinates and pulse as each bell.
export const jellyfish = [];
function place(x,z) {
  const bottom=ground(x,z);
  if(bottom>=-3.6)return false;
  if(jellyfish.some(other=>{
    const [east,north]=roomPoint(other,x,z);
    return Math.hypot(east,north)<3.2;
  }))return false;
  const phase=jellyfish.length;
  jellyfish.push({x,z,phase,depth:Math.max(bottom+1.35,-2.6-phase%8)});
  return true;
}
for(let i=0;i<22;i++)place(18+i*2.2,75-i*.46);
for(let i=0;i<39;i++){
  for(let j=0;j<240;j++){
    const angle=(i*7+j)*2.39996;
    if(place(155*Math.sin(angle),68*Math.cos(angle)))break;
  }
}

export const jellyHeight=(animal,t)=>animal.depth+.35*Math.sin(t+animal.phase);
export const jellyPulse=(animal,t)=>Math.sin(t*2+animal.phase);

export function resolveJellyfish(s,t){
  const facing=s.facing||0;
  const pitch=s.swimPitch||0, reach=1.98*Math.sin(pitch);
  const rootY=s.y+(s.swimLift||0), tipY=rootY+1.98*Math.cos(pitch);
  // The rotated swimmer extends forward from the feet. Include the hands at
  // full stroke, and keep the first-person eye clear during a steep dive.
  for(const animal of jellyfish){
    const height=jellyHeight(animal,t), stretch=1+.1*jellyPulse(animal,t);
    const low=height-.60*stretch-.31, high=height+.62*stretch+.31;
    const [east,north]=roomPoint(animal,s.x,s.z);
    const scale=1+height/radius, x=east*scale, z=north*scale;
    if(Math.hypot(x,z)>3.2)continue;
    const turn=bearingChange(s.x,s.z,animal.x,animal.z);
    const dx=Math.sin(facing+turn),dz=Math.cos(facing+turn);
    const eyeContact=s.y+1.53>=low && s.y+1.53<=high;
    let start=0,end=1;
    const dy=tipY-rootY;
    if(Math.abs(dy)>.0001){
      const a=(low-rootY)/dy,b=(high-rootY)/dy;
      start=Math.max(0,Math.min(a,b)); end=Math.min(1,Math.max(a,b));
    }else if(rootY<low||rootY>high)end=-1;
    if(start>end&&!eyeContact)continue;
    const along=start<=end&&reach>.001
      ? Math.max(start*reach,Math.min(end*reach,-x*dx-z*dz)) : 0;
    let cx=x+dx*along,cz=z+dz*along;
    if(eyeContact&&Math.hypot(x,z)<Math.hypot(cx,cz)){cx=x;cz=z}
    const distance=Math.hypot(cx,cz), clearance=.49+.48;
    if(distance>=clearance)continue;
    // A direct descent may put the bell exactly on the arm-to-foot axis.
    // Separate sideways in that case so one correction clears the whole stroke.
    const nx=distance>1e-7?cx/distance:dz,nz=distance>1e-7?cz/distance:-dx;
    const push=(clearance-distance)/scale;
    Object.assign(s,plotPoint(animal,east+nx*push,north+nz*push));
    const localX=nx*Math.cos(turn)-nz*Math.sin(turn);
    const localZ=nz*Math.cos(turn)+nx*Math.sin(turn);
    const inward=s.vx*localX+s.vz*localZ;
    if(inward<0){s.vx-=localX*inward;s.vz-=localZ*inward}
  }
}

// Small colonies grow on either side of the animals' route down the shelf.
export const colonies=[];
for(const animal of jellyfish){
  for(let k=0;k<6;k++){
    const angle=animal.phase*2.39996+k*2.28;
    const point=plotPoint(animal,(1.97+k*.64)*Math.cos(angle),(1.97+k*.64)*Math.sin(angle));
    const y=ground(point.x,point.z);
    if(y< -1.75)colonies.push({...point,y,angle,kind:(animal.phase+k)%4});
  }
}
