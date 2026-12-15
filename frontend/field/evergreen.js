import * as T from "three";
import { assembly } from "./assembly.js";
import { ground } from "./island.js";
import { course, houses, moorings, obstacle, plotPoint, roomPoint, winterGround } from "./places.js";
import { radius } from "./planet.js";

const fir=[0x255443,0x33654c,0x3b7155,0x235346,0x32694f];
const frost=[0xe6f3fa,0xd7e9fa,0xf7f9ff,0xe1edf6];
const tau=2*Math.PI;

// Build out from the trunk toward the drooping tips. The cap is shorter
// and sits on the upper face, leaving the lower needles in the shade.
function frond(a,cx,y,cz,angle,reach,width,color,dip,snow){
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const rows=snow?[.03,.21,.55,.78,.92]:[0,.26,.52,.82,1];
  a.shell(rows,snow?5:6,(f,u)=>{
    const t=Math.PI*f;
    const side=Math.cos(u)*width*(snow?.68:.91)*Math.sin(t)**.45;
    const spin=.096*reach*f*f*Math.sin(angle*8);
    const edge=Math.sin(u);
    const span=reach*f+(snow?0:.054*Math.cos(3*u)*Math.sin(t));
    const drift=width*(snow?.46:.39)*Math.sin(t)**.56;
    const top=y+drift*(edge+(snow?.96:0))+dip*(.064*f*f*f-f);
    return [cx+dx*span+dz*(side+spin),top,cz+dz*span-dx*(side+spin),edge<-.29&&!snow?0x1e4437:color];
  });
}

export function spruce(a,cx,cy,cz,decorate){
  a.rod([cx,cy-.37,cz],[cx,cy+3.84,cz],.157,0x5f4130,.045);
  const tips=[];
  for(let tier=0;tier<10;tier++){
    const y=cy+.86+tier*.317, reach=1.25-tier*.117;
    const count=(decorate?15:11)-Math.floor(tier*.59);
    a.rod([cx,y-.28,cz],[cx,y+.32,cz],reach*.64,fir[tier%fir.length],.038,9);
    for(let i=0;i<count;i++){
      const angle=i*tau/count+tier*1.61+.05*Math.sin(i*74+tier);
      const length=reach*(1+.13*Math.sin(i*1.73+tier*4.02));
      const width=length*2.91/count+.056;
      const dip=length*(.24+.11*Math.cos(i+tier*.41));
      frond(a,cx,y,cz,angle,length,width,fir[(i+tier*3)%5],dip,false);
      if((i+tier)%3!==2)frond(a,cx,y,cz,angle,length,width,frost[(i+tier)%4],dip,true);
      if(decorate){
        // Silhouettes split into short side shoots toward the outside.
        const x=cx+Math.sin(angle)*length*.56,z=cz+Math.cos(angle)*length*.56;
        for(const s of [-1,1]){
          frond(a,x,y-dip*.5,z,angle+.66*s,length*.39,width*.43,fir[(i+tier)%5],dip*.64,false);
        }
        if(i%3===0&&tier<8)tips.push([cx+length*.9*Math.sin(angle),y-.88*dip,cz+length*.9*Math.cos(angle)]);
      }
    }
  }
  a.rod([cx,cy+3.57,cz],[cx,cy+3.974,cz],.126,0x264c39,.005);
  a.rod([cx,cy+3.71,cz],[cx,cy+3.975,cz],.094,0xe2eff1,.005);
  return tips;
}

// Stable polar groves follow the local vertical rather than the longitude
// grid, which collapses to a point at each pole. Leave both approaches open.
export function pineSites(house){
  const trees=[];
  function place(point,size,angle){
    const {x,z}=point,y=ground(x,z);
    if(y<1.5||!winterGround(x,z))return;
    if(moorings.some(m=>Math.abs(z-m.z)<8&&course(point,m).distance<6.21))return;
    const [e,n]=roomPoint(house,x,z);
    if(Math.abs(e)<6.54&&n<6.48 || Math.abs(e)<4.2&&n<9.4)return;
    if(Math.hypot(e+6.3,n+2)<3.35||Math.hypot(e-6.6,n+1.8)<3.4)return;
    if(trees.some(p=>course(p,point).distance<(size+p.size)*1.54))return;
    const slope=Math.max(...[[-.87,0],[.87,0],[0,.87],[0,-.87]].map(([dx,dz])=>{
      const q=plotPoint(point,dx,dz);return Math.abs(ground(q.x,q.z)-y);
    }));
    if(slope>.7)return;
    trees.push({x,y,z,size,angle});
  }
  const corners=[[-7.8,2.8,1.16],[-8.25,-6.78,.85],[-5.2,7.8,1.33],[7.37,3.9,1.22],[4.3,7,.96]];
  corners.forEach(([x,z,r],i)=>place(plotPoint(house,x,z),r,i));
  for(let k=0;k<92;k++){
    const angle=k*2.399963,r=10+Math.sqrt(k)*1.95;
    place(plotPoint(house,r*Math.cos(angle),r*Math.sin(angle)),.94+.48*Math.cos(k*4.7),angle);
    if(trees.length>=19)break;
  }
  return trees;
}

export function winterWoods(){
  const a=assembly();
  spruce(a,0,0,0,false);
  a.oval(0,-.061,0,1.12,.216,.98,0xd1e3ee,9);
  const near=a.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  const b=assembly();
  b.rod([0,-.2,0],[0,2,0],.14,0x5e4035,.09,5);
  for(let i=0;i<6;i++){
    const r=1.22-.188*i,y=.37+.533*i;
    b.rod([0,y,0],[0,y+.97,0],r,fir[i%5],.016,7);
    b.rod([0,y+.19,0],[0,y+1.02,0],r*.84,frost[i%4],.012,7);
  }
  const far=b.mesh();
  return houses.filter(h=>h.winter).map(h=>{
    const sites=pineSites(h);
    const root=new T.Group();
    const trees=new T.InstancedMesh(near.geometry,near.material,sites.length);
    const distant=new T.InstancedMesh(far.geometry,far.material,sites.length);
    trees.receiveShadow=trees.castShadow=true;distant.receiveShadow=true;
    root.add(trees,distant);
    const transforms=sites.map(({x,y,z,size,angle},index)=>{
      const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(z/radius,0,-x/radius,"ZXY"));
      const position=new T.Vector3(0,radius+y-.076,0).applyMatrix4(matrix);
      matrix.multiply(new T.Matrix4().makeRotationY(angle)).scale(new T.Vector3(size,size,size)).setPosition(position);
      trees.setMatrixAt(index,matrix);
      obstacle(x,z,y-.15,.48*size,.48*size,3.93*size,{house:{x,z},x:0,z:0});
      return matrix;
    });
    // Both batches share one conservative bound. Only re-partition the
    // instances when a viewer has moved an appreciable distance.
    trees.instanceMatrix.needsUpdate=true;
    trees.computeBoundingSphere();
    distant.boundingSphere=trees.boundingSphere.clone();
    let last;
    const update=(s,range)=>{
      const d=Math.hypot(course(s,h).distance,s.y-3,s.zoom);
      root.visible=d<100||s.zoom>20;
      if(!root.visible)return;
      if(last&&last.range===range&&course(s,last).distance<1&&Math.abs(s.y-last.y)<1&&Math.abs(s.zoom-last.zoom)<1)return;
      last={x:s.x,z:s.z,y:s.y,zoom:s.zoom,range};
      trees.count=distant.count=0;
      sites.forEach((site,i)=>{
        const gap=Math.hypot(course(s,site).distance,s.y-site.y,s.zoom);
        const mesh=gap<range*.63?trees:distant;
        mesh.setMatrixAt(mesh.count++,transforms[i]);
      });
      for(const mesh of [trees,distant]){
        mesh.visible=mesh.count>0;
        mesh.instanceMatrix.needsUpdate=true;
      }
    };
    return {root,update};
  });
}
