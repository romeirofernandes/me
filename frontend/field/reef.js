import {ground} from "./island.js";
import {course,plotPoint, roomPoint} from "./places.js";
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

function swimContact(s,center,height,low,high,clearance,checkOnly){
  const facing=s.facing||0;
  const pitch=s.swimPitch||0, reach=1.98*Math.sin(pitch);
  const rootY=s.y+(s.swimLift||0), tipY=rootY+1.98*Math.cos(pitch);
  if(Math.max(rootY,tipY,s.y+1.53)<low||Math.min(rootY,tipY,s.y+1.53)>high)return;
  // The rotated swimmer extends forward from the feet. Include the hands at
  // full stroke, and keep the first-person eye clear during a steep dive.
  const [east,north]=roomPoint(center,s.x,s.z);
  const scale=1+height/radius, x=east*scale, z=north*scale;
  if(Math.hypot(x,z)>reach+clearance)return;
  const turn=bearingChange(s.x,s.z,center.x,center.z);
  const dx=Math.sin(facing+turn),dz=Math.cos(facing+turn);
  const eyeContact=s.y+1.53>=low && s.y+1.53<=high;
  let start=0,end=1;
  const dy=tipY-rootY;
  if(Math.abs(dy)>.0001){
    const a=(low-rootY)/dy,b=(high-rootY)/dy;
    start=Math.max(0,Math.min(a,b)); end=Math.min(1,Math.max(a,b));
  }else if(rootY<low||rootY>high)end=-1;
  if(start>end&&!eyeContact)return;
  const along=start<=end&&reach>.001
    ? Math.max(start*reach,Math.min(end*reach,-x*dx-z*dz)) : 0;
  let cx=x+dx*along,cz=z+dz*along;
  if(eyeContact&&Math.hypot(x,z)<Math.hypot(cx,cz)){cx=x;cz=z}
  const distance=Math.hypot(cx,cz);
  if(distance>=clearance-1e-7)return false;
  if(checkOnly)return true;
  // A direct descent may put a shape exactly on the arm-to-foot axis.
  // Separate sideways in that case so one correction clears the whole stroke.
  const nx=distance>1e-7?cx/distance:dz,nz=distance>1e-7?cz/distance:-dx;
  const push=(clearance-distance)/scale;
  Object.assign(s,plotPoint(center,east+nx*push,north+nz*push));
  const localX=nx*Math.cos(turn)-nz*Math.sin(turn);
  const localZ=nz*Math.cos(turn)+nx*Math.sin(turn);
  const inward=s.vx*localX+s.vz*localZ;
  if(inward<0){s.vx-=localX*inward;s.vz-=localZ*inward}
  return true;
}

export function resolveJellyfish(s,t,checkOnly=false){
  let hit=false;
  for(const animal of jellyfish){
    if(Math.abs(animal.z-s.z)>4)continue;
    const height=jellyHeight(animal,t), stretch=1+.1*jellyPulse(animal,t);
    if(swimContact(s,animal,height,height-.60*stretch-.31,height+.62*stretch+.31,.97,checkOnly))hit=true;
  }
  return hit;
}

// Share the shelf normal and dimensions with the instanced rendering.
// The stone base is broad and low. Only rigid corals extend the barrier.
function colony(point,y,angle,kind){
  const height=(x,z)=>{
    const p=plotPoint(point,x,z);
    return ground(p.x,p.z);
  };
  const dx=height(-.55,0)-height(.55,0),dz=height(0,-.55)-height(0,.55);
  const f=.79/Math.hypot(dx,1.1,dz);
  const n=Math.hypot(dx*f,1.1*f+.21,dz*f);
  const normal=[dx*f/n,(1.1*f+.21)/n,dz*f/n];
  const scale=[.92+.33*Math.cos(angle),.92+.19*Math.sin(angle*2.8),.87+.19*Math.sin(angle)];
  const width=Math.max(scale[0],scale[2]);
  const top=[1.36,.96,0,.97][kind]*scale[1];
  const offset=top*.55/(1+y/radius);
  const crown=plotPoint(point,normal[0]*offset,normal[2]*offset);
  return {...point,y,angle,kind,normal,scale,width,crown,top};
}

function reefContact(s,t,checkOnly){
  let hit=false;
  for(const p of colonies){
    if(Math.abs(p.z-s.z)>7||Math.abs(p.y-s.y)>5)continue;
    if(swimContact(s,p,p.y,p.y-1.65,p.y+.59,p.width+.37,checkOnly))hit=true;
    if(p.top&&swimContact(s,p.crown,p.y,p.y-.18,p.y+p.top+.22,.79*p.width+.37,checkOnly))hit=true;
    if(hit&&checkOnly)return true;
  }
  return resolveJellyfish(s,t,checkOnly)||hit;
}

export function resolveReef(s,t,previous){
  for(let pass=0;pass<5;pass++){
    if(!reefContact(s,t,false))return;
  }
  if(!reefContact(s,t,true))return;
  // An outstretched swimmer can bridge two rocks. Try the previous
  // location, then the nearest open water around the contact.
  const candidate={y:s.y,swimPitch:s.swimPitch,swimLift:s.swimLift,facing:s.facing};
  function clear(p){
    candidate.x=p.x;candidate.z=p.z;
    if(reefContact(candidate,t,true))return false;
    s.x=p.x;s.z=p.z;
    return true;
  }
  if(previous&&clear(previous))return;
  for(let d=.015;d<7;d*=1.65){
    for(let i=0;i<16;i++){
      if(clear(plotPoint(s,d*Math.sin(i*Math.PI/8),d*Math.cos(i*Math.PI/8))))return;
    }
  }
}

// Small colonies grow on either side of the animals' route down the shelf.
export const colonies=[];
for(const animal of jellyfish){
  for(let k=0;k<6;k++){
    const angle=animal.phase*2.39996+k*2.28;
    // Try neighbouring patches of seabed before dropping a crowded colony.
    for(let attempt=0;attempt<6;attempt++){
      const reach=1.97+k*.64+attempt*.83, bearing=angle+attempt*2.39996;
      const point=plotPoint(animal,reach*Math.cos(bearing),reach*Math.sin(bearing));
      const y=ground(point.x,point.z);
      if(y>=-1.75)continue;
      const p=colony(point,y,angle,(animal.phase+k)%4);
      const crowded=colonies.some(q=>Math.abs(q.z-p.z)<6 &&
        course(p,q).distance*(1+Math.min(y,q.y)/radius)<p.width+q.width+.8);
      if(crowded)continue;
      colonies.push(p);
      break;
    }
  }
}
