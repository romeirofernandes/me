import {ground} from './island.js';
import {course,solids,offsets} from './places.js';
import {circuit} from './planet.js';

// A spherical grid with wrapped longitude. Prefer dry, gentle terrain while
// allowing swimming between islands. Rebuild only when plotting a waypoint.
export function walkingTrail(from,to) {
  const cols=120, rows=60, step=circuit/cols;
  const cell=(x,z)=>Math.min(rows-1,Math.max(0,Math.floor(z/step+rows/2)))*cols+((Math.floor(x/step+cols/2)%cols+cols)%cols);
  const point=id=>({x:(id%cols+.5-cols/2)*step,z:(Math.floor(id/cols)+.5-rows/2)*step});
  const cache=new Map();
  function sample(id){
    if(cache.has(id))return cache.get(id);
    const p=point(id),y=ground(p.x,p.z);
    const blocked=solids.some(o=>{
      if(o.y>y+1.8||o.y+o.h<y)return false;
      const [x,z]=offsets(o,p.x,p.z);
      return Math.abs(x)<o.w/2+.35&&Math.abs(z)<o.d/2+.35;
    });
    const value={...p,y,blocked};cache.set(id,value);return value;
  }
  const start=cell(from.x,from.z), end=cell(to.x,to.z),open=new Set([start]),parent=new Map(),cost=new Map([[start,0]]),rank=new Map([[start,0]]);
  while(open.size){
    let id,lowest=Infinity;
    for(const n of open)if(rank.get(n)<lowest){id=n;lowest=rank.get(n)}
    if(id===end)break;
    open.delete(id);
    const p=sample(id),h=p.y;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const next=cell(p.x+dx*step,p.z+dz*step);
      const q=sample(next),y=q.y;
      if(next!==end&&q.blocked)continue;
      const g=cost.get(id)+course(p,q).distance*(y<-.6?3:1)+Math.abs(y-h)*1.4;
      if(g>=(cost.get(next)??Infinity))continue;
      cost.set(next,g);parent.set(next,id);rank.set(next,g+course(q,to).distance);open.add(next);
    }
  }
  const path=[to];for(let n=end;parent.has(n);){n=parent.get(n);if(n!==start)path.unshift(point(n))}
  return path;
}
