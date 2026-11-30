import {ground} from "./island.js";
import {plotPoint, roomPoint} from "./places.js";
import {radius} from "./planet.js";

// Both renderers and the swimming simulation use these same animals.
export const jellyfish = [];
function place(x,z) {
  const bottom=ground(x,z);
  if(bottom>=-3.6)return false;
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
  for(const animal of jellyfish){
    const height=jellyHeight(animal,t), stretch=1+.1*jellyPulse(animal,t);
    if(s.y>height+.62*stretch || s.y+1.65<height-.60*stretch)continue;
    const [east,north]=roomPoint(animal,s.x,s.z);
    const scale=1+height/radius;
    const distance=Math.hypot(east,north)*scale;
    const clearance=(s.y+1.65<height+.06*stretch ? .34 : .49)+.32;
    if(distance>=clearance)continue;
    const length=Math.hypot(east,north);
    const nx=length>1e-7?east/length:1, nz=length>1e-7?north/length:0;
    Object.assign(s,plotPoint(animal,nx*clearance/scale,nz*clearance/scale));
    const inward=s.vx*nx+s.vz*nz;
    if(inward<0){s.vx-=nx*inward;s.vz-=nz*inward}
  }
}

// Small colonies grow on either side of the animals' route down the shelf.
export const colonies=[];
for(const animal of jellyfish){
  for(let k=0;k<3;k++){
    const angle=animal.phase*2.39996+k*2.1;
    const point=plotPoint(animal,(2+k)*Math.cos(angle),(2+k)*Math.sin(angle));
    const y=ground(point.x,point.z);
    if(y< -1.75)colonies.push({...point,y,angle,kind:(animal.phase+k)%3});
  }
}
