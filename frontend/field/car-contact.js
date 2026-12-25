import {bearingChange,radius,travel} from "./planet.js";
import {drive} from "./driving.js";
import {course,roomPoint} from "./places.js";

// A separating-axis test in the moving car's tangent plane. Dimensions include
// the wheel shoulders and bumpers. Vertical clearance permits driving below a ledge.
const width=1.075,length=2.02;
function axes(h){return [[Math.cos(h),-Math.sin(h)],[Math.sin(h),Math.cos(h)]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]}
function extent(frame,n){return width*Math.abs(dot(frame[0],n))+length*Math.abs(dot(frame[1],n))}
function contact(a,b){
  if(Math.abs(a.y-b.y)>1.72)return null;
  const scale=1+(a.y+b.y)/(2*radius),[east,north]=roomPoint(a,b.x,b.z);
  if(!Number.isFinite(east))return null;
  const offset=[east*scale,north*scale];
  const rotation=bearingChange(b.x,b.z,a.x,a.z);
  const af=axes(a.heading),bf=axes(b.heading+rotation);
  let depth=Infinity,normal;
  for(const axis of [...af,...bf]){
    const d=dot(offset,axis),overlap=extent(af,axis)+extent(bf,axis)-Math.abs(d);
    if(overlap<=0)return null;
    if(overlap<depth){depth=overlap;normal=axis.map(x=>d>=0?-x:x)}
  }
  const tangent=[-normal[1],normal[0]],center=dot(offset,tangent);
  const at=extent(af,tangent),bt=extent(bf,tangent);
  const arm=(Math.max(-at,center-bt)+Math.min(at,center+bt))*.5;
  return {normal,tangent,depth,arm,otherArm:arm-center,rotation};
}

// Resolve the earliest contact across a snapshot, including rotation between packets.
export function sweepCars(from,to,cars){
  const path=course(from,to);
  const distance=path.distance*(1+Math.max(-20,from.y)/radius);
  const transported=bearingChange(from.x,from.z,to.x,to.z);
  const angle=Math.atan2(Math.sin(to.heading-from.heading-transported),Math.cos(to.heading-from.heading-transported));
  const steps=Math.max(1,Math.ceil((distance+2.3*Math.abs(angle))/.16));
  function pose(t){
    const p={x:from.x,z:from.z,y:from.y};
    travel(p,t*distance*Math.sin(path.bearing),t*distance*Math.cos(path.bearing));
    p.heading=from.heading+angle*t+bearingChange(from.x,from.z,p.x,p.z);
    p.y+=(to.y-from.y)*t;
    return p;
  }
  let earliest=null;
  for(const other of cars){
    if(other.kind!=="jeep"||other.id===to.id||course(from,other).distance*(1+Math.min(from.y,other.y)/radius)>distance+4.8)continue;
    const initial=contact(from,other);
    for(let i=1;i<=steps;i++){
      const end=i/steps;
      if(earliest && (i-1)/steps>=earliest.time)break;
      const hit=contact(pose(end),other);
      if(!hit || (initial && hit.depth<initial.depth))continue;
      let lo=(i-1)/steps,hi=end;
      for(let j=0;j<8;j++){const mid=(hi+lo)/2;if(contact(pose(mid),other))hi=mid;else lo=mid}
      if(!earliest||lo<earliest.time){
        const safe=pose(lo),manifold=contact(pose(hi),other)??hit;
        if(initial && lo===0)travel(safe,manifold.normal[0]*(initial.depth+.002),manifold.normal[1]*(initial.depth+.002));
        earliest={time:lo,safe,other,...manifold};
      }
      break;
    }
  }
  return earliest;
}

// Test the accepted path of the bumper against an explorer in its tangent plane.
export function pedestrianShove(from,to,p){
  const [x,z]=roomPoint(from,p.x,p.z),end=roomPoint(from,to.x,to.z);
  if(!Number.isFinite(x)||!Number.isFinite(end[0]))return null;
  const scale=1+from.y/radius, dx=end[0]*scale,dz=end[1]*scale;
  const distance=Math.hypot(dx,dz),speed=Math.hypot(to.vx,to.vz);
  if(distance<.001 || speed<.3 || Math.hypot(x,z)*scale>distance+2.85)return null;
  const angle=to.heading-from.heading-bearingChange(from.x,from.z,to.x,to.z);
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const steps=Math.max(1,Math.ceil((distance+2.3*Math.abs(turn))/.25));
  for(let i=0;i<=steps;i++){
    const u=i/steps,y=from.y+(to.y-from.y)*u;
    if(p.y>y+1.65 || p.y+1.55<y)continue;
    const ex=x*scale-dx*u,ez=z*scale-dz*u,h=from.heading+turn*u;
    const sn=Math.sin(h),cs=Math.cos(h),side=ex*cs-ez*sn;
    if(Math.abs(side)>width+.38 || Math.abs(ex*sn+ez*cs)>length+.38 || ex*dx+ez*dz<0)continue;
    // Knock the explorer clear of the bumper with a short hop, not a launch.
    const push=Math.min(7,1.4+speed*.5),out=(side>=0?1:-1)*Math.min(8.5,3.2+speed*.48);
    return {vx:dx/distance*push+cs*out,vz:dz/distance*push-sn*out,
      vy:Math.min(3.6,1.5+speed*.17),twist:Math.sign(out),strength:speed};
  }
  return null;
}

// A springy bumper separates occupied cars. An empty Jeep gives briefly against its brake.
export function impact(a,b,hit){
  Object.assign(a,hit.safe);
  const [nx,nz]=hit.normal,cs=Math.cos(hit.rotation),sn=Math.sin(hit.rotation);
  const bx=b.vx*cs+b.vz*sn,bz=b.vz*cs-b.vx*sn;
  const mobile=b.seats[0]!=null, inertia=(width*width+length*length)/3;
  const closing=(a.vx-bx)*nx+(a.vz-bz)*nz+a.spin*hit.arm-b.spin*hit.otherArm;
  if(closing>=0)return null;
  // A parked Jeep is out of gear, so a slow nudge rolls it along.
  const inverseMass=mobile?1:.75;
  const mass=1+inverseMass+(hit.arm**2+inverseMass*hit.otherArm**2)/inertia;
  const impulse=-(1+(closing< -1?(mobile?.82:.25):0))*closing/mass;
  a.hold=false;
  a.vx+=nx*impulse;a.vz+=nz*impulse;a.spin+=hit.arm*impulse/inertia;
  a.speed=a.vx*Math.sin(a.heading)+a.vz*Math.cos(a.heading);
  b.hold=false;
  b.vx-=impulse*(nx*cs-nz*sn)*inverseMass;b.vz-=impulse*(nz*cs+nx*sn)*inverseMass;
  b.spin-=hit.otherArm*impulse*inverseMass/inertia;
  b.speed=b.vx*Math.sin(b.heading)+b.vz*Math.cos(b.heading);
  if(!mobile)b.recoiling=true;
  const contactPoint={x:a.x,y:a.y,z:a.z};
  const face=extent(axes(a.heading),hit.normal);
  travel(contactPoint,-nx*face+hit.tangent[0]*hit.arm,-nz*face+hit.tangent[1]*hit.arm);
  return {...contactPoint,y:a.y+.76,strength:-closing};
}

export function settleParkedCar(car,fleet,dt,time){
  if(car.seats[0]!=null){car.recoiling=false;return}
  const before={...car};
  // A shoved car scrubs its tyres sideways instead of stopping dead.
  car.shoved=true;drive(car,0,0,false,dt,undefined,time);delete car.shoved;
  const hit=sweepCars(before,car,fleet);
  if(hit)Object.assign(car,hit.safe);
  // Keep rolling while a bumper is still pushing; stop once it has really come to rest.
  if(hit || Math.hypot(car.vx,car.vz)<.04){
    car.vx=car.vz=car.speed=car.spin=0;car.hold=true;car.recoiling=false;
  }
}
