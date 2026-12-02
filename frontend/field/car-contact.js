import {bearingChange,radius,travel} from "./planet.js";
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

// Equal-mass occupied cars exchange an impulse at the contact patch. A parked
// car holds its parking brake. Tangential velocity survives a glancing impact.
export function impact(a,b,hit){
  Object.assign(a,hit.safe);
  const [nx,nz]=hit.normal,cs=Math.cos(hit.rotation),sn=Math.sin(hit.rotation);
  const bx=b.vx*cs+b.vz*sn,bz=b.vz*cs-b.vx*sn;
  const mobile=b.seats[0]!=null, inertia=(width*width+length*length)/3;
  const closing=(a.vx-bx)*nx+(a.vz-bz)*nz+a.spin*hit.arm-b.spin*hit.otherArm;
  if(closing>=0)return;
  const mass=1+Number(mobile)+(hit.arm**2+(mobile?hit.otherArm**2:0))/inertia;
  const impulse=-(1+(closing< -2?.13:0))*closing/mass;
  a.hold=false;
  a.impact=Math.max(a.impact||0,-closing);
  a.vx+=nx*impulse;a.vz+=nz*impulse;a.spin+=hit.arm*impulse/inertia;
  a.speed=a.vx*Math.sin(a.heading)+a.vz*Math.cos(a.heading);
  if(mobile){
    b.hold=false;b.impact=Math.max(b.impact||0,-closing);
    b.vx-=impulse*(nx*cs-nz*sn);b.vz-=impulse*(nz*cs+nx*sn);
    b.spin-=hit.otherArm*impulse/inertia;
    b.speed=b.vx*Math.sin(b.heading)+b.vz*Math.cos(b.heading);
  }
}
