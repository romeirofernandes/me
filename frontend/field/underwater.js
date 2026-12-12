import * as T from "three";
import { seededRandom } from "./landscape.js";
import { course } from "./places.js";

// Nearby motes and a few broad shafts of filtered light, both depth tested
// against the reef. The pattern drifts in world space as the camera swims.
export function underwater(scene){
  const random=seededRandom(3634);
  const offset=new T.Vector3(),sun=new T.Vector3(),last={};
  const uniforms={time:{value:0},offset:{value:offset},sun:{value:sun},light:{value:1}};
  const dust=new T.BufferGeometry(),points=[],weights=[];
  for(let i=0;i<860;i++){
    points.push(random()*24-12,random()*24-12,random()*24-12);
    weights.push(random());
  }
  dust.setAttribute("position",new T.Float32BufferAttribute(points,3));
  dust.setAttribute("mass",new T.Float32BufferAttribute(weights,1));
  const motes=new T.Points(dust,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,light;
      uniform vec3 offset;
      attribute float mass;
      varying float alpha,ring;
      void main(){
        vec3 q=position+vec3(.28*sin(time*.74+mass*27.),time*(.028+.112*mass),.18*cos(time*.83+mass*12.));
        q=mod(q-offset+12.,24.)-12.;
        vec4 eye=modelViewMatrix*vec4(q,1.);
        float depth=58.-length(q+vec3(0.,58.+offset.y,0.));
        alpha=(1.-smoothstep(5.,11.5,length(q)))*smoothstep(.14,.5,depth)*(.18+.58*light);
        ring=step(.91,mass);
        gl_PointSize=clamp((4.7+mass*6.2+ring*19.)/max(.12,-eye.z),1.,16.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float alpha,ring;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=length(p)*2.;
        float sheen=1.-smoothstep(.03,.24,abs(r-.72));
        float speck=1.-smoothstep(.1,.98,r);
        gl_FragColor=vec4(.63,.91,1.,alpha*mix(speck*.66,sheen*.48+speck*.17,ring));
      }`,
  }));
  const rays=new T.BufferGeometry(),strips=[],uv=[],index=[];
  for(let j=0;j<15;j++){
    const x=random()*24-12,z=random()*24-12,width=.37+random()*1.47;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      strips.push(x,width,z);uv.push(u,v);
    }
    const i=j*4;index.push(i,i+1,i+2,i,i+2,i+3);
  }
  rays.setAttribute("position",new T.Float32BufferAttribute(strips,3));
  rays.setAttribute("uv",new T.Float32BufferAttribute(uv,2));rays.setIndex(index);
  const beams=new T.Mesh(rays,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform vec3 offset,sun;
      uniform float time;
      varying vec2 vUv;
      varying float intensity,depth;
      void main(){
        vec2 center=mod(position.xz-offset.xz+12.,24.)-12.;
        float y=mix(-18.,.9,uv.y);
        vec2 across=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+.0001);
        vec2 q=center+y*sun.xz*.31+across*(uv.x-.5)*position.y*(2.6-uv.y);
        vec3 local=vec3(q.x,y,q.y);
        depth=58.-length(local+vec3(0.,58.,0.));
        vUv=uv;
        float pool=sin(position.x+time*.76)*.24+.68;
        intensity=(1.-smoothstep(7.,12.,length(center)))*pool;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
      }`,
    fragmentShader:`
      uniform float light,time;
      varying vec2 vUv;
      varying float intensity,depth;
      void main(){
        float d=abs(vUv.x-.5);
        float mist=1.-smoothstep(.02,.5,d);
        float band=.69+.19*sin(41.*vUv.x+time*.85)+.12*sin(13.*vUv.x-time);
        float fade=smoothstep(0.,.48,depth)*(1.-smoothstep(2.,15.,depth));
        gl_FragColor=vec4(.48,.92,1.,intensity*fade*mist*band*light*.135);
      }`,
  }));
  for(const obj of [beams,motes]){
    obj.frustumCulled=false;obj.renderOrder=6;
    scene.add(obj);
  }
  return (s,t,day,direction,under)=>{
    motes.visible=under;beams.visible=under&&day>.02;
    if(!under){last.x=undefined;return}
    if(last.x!==undefined){
      const {bearing,distance}=course(last,s);
      offset.x=(offset.x+distance*Math.sin(bearing))%24;
      offset.z=(offset.z-distance*Math.cos(bearing))%24;
    }
    last.x=s.x;last.z=s.z;
    uniforms.time.value=t;
    uniforms.light.value=day*(1-.66*T.MathUtils.smoothstep(-s.y,3,18));
    sun.copy(direction);
    motes.position.y=s.y;
    offset.y=s.y;
  };
}
