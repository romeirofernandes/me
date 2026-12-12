import {foodPosition} from "./actions.js";
import * as T from 'three';
import {model} from './landscape.js';
import {assembly} from './assembly.js';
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

// Carry the four garden colours into the meadow on jointed, veined wings.
function butterfly(paint,clock){
  const a=assembly(), ink=0x322826, light=0xffefbb;
  a.oval(0,0,0,.006,.007,.046,ink,7);
  for(const side of [-1,1]){
    a.rod([0,.003,.032],[side*.021,.022,.061],.0016,ink,.0008,4);
    const outlines=[
      [[.003,.015],[.048,.064],[.093,.077],[.108,.065],[.097,.03],[.065,.001],[.005,-.012]],
      [[.003,.006],[.069,.005],[.087,-.028],[.072,-.056],[.047,-.068],[.02,-.048],[.004,-.018]],
    ];
    for(const [wing,outline] of outlines.entries()){
      const center=[.038,wing?-.026:.023];
      function patch(scale,y,c){
        const coords=[];
        for(let i=0;i<outline.length;i++){
          coords.push(side*center[0],y,center[1]);
          for(const v of [outline[i],outline[(i+1)%outline.length]]){
            coords.push(side*(center[0]+(v[0]-center[0])*scale),y,center[1]+(v[1]-center[1])*scale);
          }
        }
        const g=new T.BufferGeometry();
        g.setAttribute("position",new T.Float32BufferAttribute(coords,3));g.computeVertexNormals();a.add(g,c);
      }
      patch(1,0,ink);
      for(const above of [-1,1])patch(.83,above*.0005,paint);
      for(let i=1;i<=4;i++){
        const [x,z]=outline[i];
        a.rod([side*.006,.001,0],[side*x,.001,z],.0011,ink,.00062,3);
        a.oval(side*x*.87,.0013,z*.87,.0037,.0015,.003,light,5);
      }
    }
  }
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.wingTime=clock;
    shader.vertexShader="uniform float wingTime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float beat=.35+.9*sin(wingTime*30.+dot(modelMatrix[3].xyz,vec3(.92,.33,.73)));
      transformed.x*=cos(beat);
      transformed.y+=abs(position.x)*sin(beat);`);
  };
  const mesh=a.mesh(m);
  mesh.castShadow=false;mesh.userData.noShadow=true;
  return mesh;
}
export function gardenButterflies() {
  const clock={value:0};
  const kinds=[0xe98a39,0xfff3d7,0x56a7e6,0xc18acc].map(c=>butterfly(c,clock));
  const flowers = [[-2,-13],[-8,10],[11,6],[-16,-3],[6,-15],[1,12]];
  const sprites = Array.from({length:18},(_,i)=>{
    const sprite=kinds[i%4].clone();
    sprite.scale.setScalar(.87+.13*(i%4));
    return sprite;
  });
  function update(t,day) {
    clock.value=t;
    sprites.forEach((sprite,i)=>{
      sprite.visible=day>.24;
      const [cx,cz]=flowers[i%flowers.length], phase=t*.55+i*2.4;
      const x=cx+Math.sin(phase)*2.1+Math.sin(phase*2.3)*.43;
      const z=cz+Math.cos(phase*.83)*1.37;
      sprite.position.set(x,ground(x,z)+.86+.38*Math.sin(phase*2.1),z);
      const heading=Math.atan2(2.1*Math.cos(phase)+.99*Math.cos(phase*2.3),-1.14*Math.sin(phase*.83));
      sprite.rotation.set(-.26*Math.cos(phase*2.1),heading,.36*Math.sin(phase*1.9),"YXZ");
    });
  }
  return {sprites,update};
}
