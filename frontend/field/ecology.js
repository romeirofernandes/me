import {foodPosition} from "./actions.js";
import * as T from 'three';
import {model} from './landscape.js';
import {ground} from './island.js';
import {pond,pondPoint} from './pond.js';
export function gull(){
 const bird=new T.Group();bird.add(model(p=>{
 p("oval",0,0,0,.095,.10,.28,"#e5e4d3");p("oval",0,.07,.19,.087,.09,.11,"#f4ecd8");
 p("cone",0,.065,.32,.042,.14,.042,"#d6a251",Math.PI/2);p("oval",0,.025,-.28,.108,.025,.15,"#b9c4c0");
 for(const side of [-1,1])p("oval",side*.075,.09,.229,.014,.016,.015,"#343f45")}));
 for(const side of [-1,1]){const wing=new T.Group();wing.add(model(p=>{
 p("oval",side*.18,0,-.01,.225,.033,.105,"#afbfc2",0,side*.17);
 for(let k=0;k<5;k++)p("oval",side*(.34+k*.048),-.01,-.045-k*.034,.16-k*.014,.019,.046,"#526778",0,side*(.2+k*.08))
 }));bird.add(wing)}return bird
}
export function pondLife(school,foodMeshes,s,t,dt){

 school.forEach((fish,i)=>{
 const ai=fish.userData, p=fish.position;
 if(ai.until===undefined){p.set(pond.x+Math.sin(i)*3,-.6,pond.z+Math.cos(i)*2);ai.until=0;ai.yaw=i;ai.speed=.6}
 if(t>ai.until){const target=pondPoint(Math.random()*Math.PI*2,.72*Math.sqrt(Math.random()));ai.x=target.x;ai.z=target.z;ai.depth=-.28-Math.random()*.82;ai.until=t+1.8+Math.random()*4}
 let meal=null,best=6;for(const f of s.food){const d=Math.hypot(f.x-p.x,f.z-p.z);if(f.landed&&d<best){best=d;meal=f}}
 let dx=(meal?.x??ai.x)-p.x,dz=(meal?.z??ai.z)-p.z;
 for(const other of school){if(other===fish)continue;const ox=p.x-other.position.x,oz=p.z-other.position.z,d=ox*ox+oz*oz;if(d<.3){dx+=ox/(d+.04)*.15;dz+=oz/(d+.04)*.15}}
 const yaw=Math.atan2(dx,dz);ai.yaw+=Math.atan2(Math.sin(yaw-ai.yaw),Math.cos(yaw-ai.yaw))*(1-Math.exp(-dt*2.4));
 ai.speed+=((meal?1.55:.55+.25*Math.sin(i+t*.7))-ai.speed)*(1-Math.exp(-dt*2));
 const nextX=p.x+Math.sin(ai.yaw)*ai.speed*dt, nextZ=p.z+Math.cos(ai.yaw)*ai.speed*dt;
 if(ground(nextX,nextZ)<-.45){p.x=nextX;p.z=nextZ}
 else{ai.x=pond.x;ai.z=pond.z;ai.until=t+2}
 p.y+=((meal?-.14:ai.depth)-p.y)*(1-Math.exp(-dt*2));p.y=Math.max(p.y,ground(p.x,p.z)+.13);
 fish.rotation.set(.06*Math.sin(t+i),ai.yaw,.07*Math.sin(t*2+i),"YXZ");fish.children[0].rotation.y=.48*Math.sin(t*(4+ai.speed*2)+i);
 if(meal&&best<.36&&p.y>-.3)s.food.splice(s.food.indexOf(meal),1)
 });
 foodMeshes.forEach((obj,i)=>{const f=s.food[i];obj.visible=!!f;if(!f)return;const p=foodPosition(f,t);obj.position.set(p.x,p.y,p.z)})
}
export function fireflies(){
 const group=new T.Group(),positions=new Float32Array(100*3),geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(positions,3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:{value:0}},vertexShader:`uniform float clock;varying float glow;void main(){float id=position.x*3.7+position.z;vec3 p=position+vec3(sin(clock*.52+id),sin(clock*.86+id)*.45,cos(clock*.67+id));float pulse=.5+.5*sin(clock*1.7+id);glow=pulse*pulse;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(52./max(.8,-mv.z),1.5,12.);}`,fragmentShader:`varying float glow;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.89,.34,(1.-smoothstep(0.,1.,r))*glow);}`});
 group.add(new T.Points(geo,mat));return {group,mat,positions}
}

// Four-frame sprites from Romeiro's ASCII Garden T3 theme.
export function gardenButterflies() {
  const kinds = ["copper","silver","azure","lilac"];
  const materials = kinds.map(kind => {
    const map = new T.TextureLoader().load(new URL(`./assets/butterfly-${kind}.png`,import.meta.url).href,undefined,undefined,()=>console.warn("butterfly texture failed to load"));
    map.colorSpace = T.SRGBColorSpace;
    map.repeat.x = .25;
    return new T.SpriteMaterial({map, transparent:true, depthWrite:false});
  });
  const flowers = [[-2,-13],[-8,10],[11,6],[-16,-3],[6,-15],[1,12]];
  const sprites = Array.from({length:18},(_,i)=>{
    const sprite = new T.Sprite(materials[i%4]);
    sprite.scale.set(.64,.35,1);
    return sprite;
  });
  function update(t,day) {
    for (const [i,m] of materials.entries())
      m.map.offset.x = Math.floor(t*(9+i)+i)%4/4;
    sprites.forEach((sprite,i)=>{
      sprite.visible=day>.24;
      const [cx,cz]=flowers[i%flowers.length], phase=t*.55+i*2.4;
      const x=cx+Math.sin(phase)*2.1+Math.sin(phase*2.3)*.43;
      const z=cz+Math.cos(phase*.83)*1.37;
      sprite.position.set(x,ground(x,z)+.96+.38*Math.sin(phase*2.1),z);
    });
  }
  return {sprites,update};
}
