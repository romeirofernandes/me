import { wingtip } from "./airframe.js";
import * as T from "three";

// Keep the two wakes in the planet frame. Age each section in seconds so
// a slow frame or a change of bank never stretches the whole trail.
export function condensation(world,jet,light){
  const count=32,geometry=new T.BufferGeometry(),indices=[];
  function stream(name,size){
    const attr=new T.BufferAttribute(new Float32Array(4*count*size),size);
    attr.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name,attr);
    return attr;
  }
  const center=stream("position",3),direction=stream("tangentLine",3),profile=stream("profile",3);
  for(let i=0;i<count*2;i++){
    if(i%count){
      const q=2*i;
      indices.push(q-2,q-1,q,q,q-1,q+1);
    }
  }
  geometry.setIndex(indices);
  const now={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{now,light},depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 tangentLine,profile;
      uniform float now;
      varying vec2 ribbon;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 d=mat3(modelViewMatrix)*tangentLine;
        vec3 across=cross(p.xyz,d);
        float age=clamp((now-profile.y)/.74,0.,1.);
        p.xyz+=profile.x*(.023+.15*age)*across/max(length(across),.00001);
        gl_Position=projectionMatrix*p;
        ribbon=vec2(profile.x,profile.z*(1.-age)*(1.-age));
      }`,
    fragmentShader:`
      uniform float light;
      varying vec2 ribbon;
      void main(){
        float density=exp(-4.6*ribbon.x*ribbon.x)*ribbon.y;
        gl_FragColor=vec4(mix(vec3(.54,.643,.817),vec3(.96,.982,1.),light),density*(.41+.59*light));
      }`
  });
  const trails=new T.Mesh(geometry,material);
  trails.frustumCulled=false;
  world.add(trails);
  const matrix=new T.Matrix4(),tip=new T.Vector3(),line=new T.Vector3(),other=new T.Vector3();
  let last=-1,lastWet=-1;
  return (s,t)=>{
    const f=s.flight;
    if(!f||s.first||f.speed<5||s.zoom>=18){trails.visible=false;last=-1;return}
    const roll=Math.abs(Math.sin((f.roll?.angle??0)*.5));
    const strength=Math.min(.8,roll*.64+Math.abs(f.bank)*.43+.12*T.MathUtils.smoothstep(f.speed,12,19));
    if(strength>.015)lastWet=t;
    trails.visible=t>=lastWet && t-lastWet<.74;
    if(!trails.visible){last=-1;return}
    jet.updateMatrix();
    jet.parent.updateMatrix();
    matrix.multiplyMatrices(jet.parent.matrix,jet.matrix);
    const sample=t-last>=1/40,reset=last<0||t<last||t-last>.2;
    for(const side of [-1,1]){
      tip.set(side*wingtip.x,wingtip.y,wingtip.z).applyMatrix4(matrix);
      const start=side<0?0:count*2;
      const end=start+count*2;
      if(sample && !reset){
        center.array.copyWithin((start+2)*3,start*3,(end-2)*3);
        profile.array.copyWithin((start+2)*3,start*3,(end-2)*3);
      }
      for(let i=start;i<(reset?end:start+2);i+=2){
        center.setXYZ(i,tip.x,tip.y,tip.z);
        center.setXYZ(i+1,tip.x,tip.y,tip.z);
        profile.setXYZ(i,-1,t,strength);
        profile.setXYZ(i+1,1,t,strength);
      }
      for(let i=start;i<end;i+=2){
        line.fromBufferAttribute(center,Math.max(start,i-2));
        other.fromBufferAttribute(center,Math.min(end-2,i+2));
        line.sub(other);
        direction.setXYZ(i,line.x,line.y,line.z);
        direction.setXYZ(i+1,line.x,line.y,line.z);
      }
    }
    if(sample||reset)last=t;
    now.value=t;
    center.needsUpdate=direction.needsUpdate=profile.needsUpdate=true;
  };
}
