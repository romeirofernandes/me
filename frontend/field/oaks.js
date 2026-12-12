import * as T from "three";

// Each shoot is curved along its midrib and across its width, so its leaves
// keep depth when viewed from above or through a gap in the crown.
export function oakShoot() {
  const g=new T.PlaneGeometry(1,1,2,2).toNonIndexed();
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), t=p.getY(i)+.5;
    p.setXYZ(i,x,t,.23*Math.sin(t*Math.PI)-.14*x*x);
  }
  g.computeVertexNormals();
  return g;
}

// Ridges spiral slightly between rings, with a flared base and narrow fissures.
export function oakWood(sides=18, rings=6){
  const g=new T.CylinderGeometry(rings>4?.58:rings>1?.74:.54,1,1,sides,rings);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), angle=Math.atan2(x,z);
    const flute=.038*Math.sin(angle*13+y*.8)+.027*Math.sin(angle*7-y*1.3);
    const flare=Math.pow(.5-y,3)*(rings>4?.16+.09*Math.cos(angle*5):.045);
    const bow=(rings>4?.13:.035)*(1.-4*y*y);
    const tip=rings>4 && y>.32 ? .033*Math.sin(angle*3)+.014*Math.cos(angle*5) : 0;
    p.setXYZ(i,x*(1+flute+flare)+bow*Math.cos(y*5),y+tip,z*(1+flute+flare)+bow*Math.sin(y*4));
  }
  g.computeVertexNormals();
  return g;
}

// The same wind field follows the trees and the wildflowers. The root edge
// of a card stays fixed, with the largest bend at the tip.
export function inWind(material,clock,strength){
  if(!clock)return material;
  material.customProgramCacheKey=()=>"wind-"+strength;
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=clock;
    shader.vertexShader="uniform float breeze;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float gust=sin(dot(position,vec3(.23,.37,.19))+breeze*1.5);
      float flutter=sin(position.z*1.74+position.x*.55+breeze*3.43);
      vec3 wind=vec3(.77,-.35,.45);
      vec3 up=normalize(position);
      transformed+=(wind-up*dot(up,wind))*${strength.toFixed(3)}*uv.y*uv.y*(gust+.42*flutter);
    `);
  };
  return material;
}

export function barkMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true});
  if(typeof document==="undefined")return m;
  const sheet=document.createElement("canvas");
  sheet.width=256;sheet.height=512;
  const c=sheet.getContext("2d");
  c.fillStyle="#d7c8b2";c.fillRect(0,0,256,512);
  let seed=415;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<1650;i++){
    const x=roll()*256,y=roll()*512,w=.47+roll()*3.5,h=11+roll()*127;
    const dx=4*Math.sin(x*.13+y*.021);
    c.fillStyle=i%5===0?"#45362863":i%3===0?"#ffedc379":"#60473141";
    for(const shift of [0,-512]){
      c.beginPath();c.moveTo(x,y+shift);
      c.quadraticCurveTo(x+dx+w,y+shift+h*.55,x+dx,y+shift+h);
      c.quadraticCurveTo(x+dx-w,y+shift+h*.48,x,y+shift);
      c.fill();
    }
  }
  m.map=new T.CanvasTexture(sheet);m.map.colorSpace=T.SRGBColorSpace;
  m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.anisotropy=4;
  return m;
}

export function oakMaterial(clock){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.36});
  if(typeof document!=="undefined"){
    // A missing texture leaves the leaves untextured rather than breaking the scene.
    m.map=new T.TextureLoader().load(new URL("./assets/oak-bough.webp",import.meta.url).href,undefined,undefined,()=>console.warn("oak texture failed to load"));
    m.map.colorSpace=T.SRGBColorSpace;
    m.map.anisotropy=4;
  }
  return inWind(m,clock,.084);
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
    const type=r>girth*.76?"oakWood":r>girth*.36?"oakLimb":"oakTwig";
    const g=part(type,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,length*1.035,r,
      type==="oakWood"?"#9b8771":"#8e7965",angle.x,angle.y,angle.z);
    if(hard)solid(g);
  }
  // A slight bend at the lower trunk and buttress roots break the silhouette.
  wood(foot,fork,girth*1.09,true);
  part("bud",fork.x,fork.y,fork.z,girth*.74,girth*.68,girth*.74,"#6e5943");
  for(let j=0;j<5;j++){
    const a=phase+j*1.257;
    const end=new T.Vector3(x+Math.cos(a)*girth*2.65,y-.11,z+Math.sin(a)*girth*2.65);
    const joint=foot.clone().lerp(end,.49).setY(y+girth*.33);
    wood(foot.clone().setY(y+girth*1.84),joint,girth*.50,false);
    wood(joint,end,girth*.31,false);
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
        const shade=.79+.27*roll()+.09*f;
        const warm=Math.cos(seed*1.7)*.15+.18*f;
        part("oakLeaves",start.x,start.y,start.z,size*1.36,size,size,
          new T.Color(shade*(1+warm),shade*1.06,shade*(1-.58*warm)),angles.x,angles.y,angles.z);
      }
    }
    const next=base.clone().add(new T.Vector3(Math.cos(a)*h*.017,h*.37/limbs,Math.sin(a)*h*.017));
    wood(base,next,girth*.71*(1-.78*f),true);
    base=next;
  }
}
