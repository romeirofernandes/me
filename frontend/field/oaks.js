import * as T from "three";

// Each shoot is curved along its midrib and across its width, so its leaves
// keep depth when viewed from above or through a gap in the crown.
export function oakShoot() {
  const g=new T.PlaneGeometry(1,1,3,3).toNonIndexed();
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), t=p.getY(i)+.5;
    p.setXYZ(i,x,t,.23*Math.sin(t*Math.PI)-.14*x*x);
  }
  g.computeVertexNormals();
  return g;
}

// Ridges spiral slightly between rings, with a flared base and narrow fissures.
// Thin limbs and twigs share the bark profile with fewer facets, since their
// fissures are only millimetres deep at that girth.
export function oakWood(radial=40,rings=6){
  const g=new T.CylinderGeometry(.72,1,1,radial,rings);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), angle=Math.atan2(x,z);
    const flute=.038*Math.sin(angle*13+y*.8)+.027*Math.sin(angle*7-y*1.3);
    const flare=Math.pow(.5-y,3)*(.09+.045*Math.cos(angle*5));
    p.setXYZ(i,x*(1+flute+flare)+.035*Math.cos(y*3),y,z*(1+flute+flare));
  }
  g.computeVertexNormals();
  return g;
}

export function oakMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.36});
  if(typeof document!=="undefined"){
    m.map=new T.TextureLoader().load(new URL("./assets/oak-bough.webp",import.meta.url).href);
    m.map.colorSpace=T.SRGBColorSpace;
    m.map.anisotropy=4;
  }
  return m;
}

export function growOak(part,solid,x,y,z,h,seed){
  let state=seed+3571;
  const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const phase=roll()*Math.PI*2, girth=h*(.052+.019*roll());
  const spread=h*(.31+.13*roll()), low=h*(.30+.11*roll());
  const foot=new T.Vector3(x,y-.13,z), fork=foot.clone().add(new T.Vector3(
    .025*h*Math.cos(phase),low,.025*h*Math.sin(phase)));
  const up=new T.Vector3(0,1,0);
  function wood(a,b,r,hard){
    const dir=b.clone().sub(a), length=dir.length();
    const angle=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
    const g=part(r>.2?"oakWood":r>.09?"oakLimb":"oakTwig",(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,length*1.035,r,
      "#786956",angle.x,angle.y,angle.z);
    if(hard)solid(g);
  }
  wood(foot,fork,girth,true);
  for(let j=0;j<5;j++){
    const a=phase+j*1.257;
    wood(foot.clone().setY(y+girth*1.5),new T.Vector3(x+Math.cos(a)*girth*2,y-.08,z+Math.sin(a)*girth*2),girth*.43,false);
  }
  const limbs=7+Math.floor(roll()*3);
  let base=fork;
  for(let j=0;j<limbs;j++){
    const f=j/(limbs-1), a=phase+j*2.39996+(roll()-.5)*.5;
    const reach=spread*(1-.68*f)*(.85+.32*roll());
    const lateral=new T.Vector3(Math.cos(a),0,Math.sin(a));
    const elbow=base.clone().addScaledVector(lateral,reach*.54);
    elbow.y+=h*(.10+.055*roll());
    wood(base,elbow,girth*(.52-.20*f),j<4);
    for(const side of [-1,1]){
      const bearing=a+side*(.33+.39*roll());
      const end=elbow.clone().add(new T.Vector3(Math.cos(bearing)*reach*.60,
        h*(.12+.08*roll()),Math.sin(bearing)*reach*.60));
      wood(elbow,end,girth*(.27-.10*f),false);
      for(let k=0;k<6;k++){
        const turn=bearing+k*2.4+.34*roll(),size=h*(.20+.073*roll());
        const start=elbow.clone().lerp(end,.55+.45*roll());
        const tilt=.40+roll()*1.17;
        const angles=new T.Euler(tilt,turn,(roll()-.5)*.66,"YXZ").reorder("XYZ");
        const shade=.78+.20*roll();
        part("oakLeaves",start.x,start.y,start.z,size*1.36,size,size,
          new T.Color(shade,shade,shade),angles.x,angles.y,angles.z);
      }
    }
    const next=base.clone().add(new T.Vector3(Math.cos(a)*h*.017,h*.37/limbs,Math.sin(a)*h*.017));
    wood(base,next,girth*.71*(1-.78*f),true);
    base=next;
  }
}
