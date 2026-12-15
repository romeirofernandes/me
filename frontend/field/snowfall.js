import * as T from "three";
import { course, insideHouse, moorings, plotPoint, winterGround } from "./places.js";
import { ground } from "./island.js";
import { radius } from "./planet.js";
import { seededRandom } from "./landscape.js";

// Pack the artist's two tread patterns into one tiny texture. The translucent
// edges sit just proud of the snow, with a blue shadow below the heel.
function prints(world){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext("2d");
  ctx.lineCap="round";
  for(const [w,c,y] of [[37,"#f9fdff",4],[32,"#7994a9",0],[22,"#9db3c2",0]]){
    ctx.strokeStyle=c;ctx.lineWidth=w;
    for(const [top,base] of [[25,55],[92,98]]){
      ctx.beginPath();ctx.moveTo(32,top+y);ctx.lineTo(32,base+y);ctx.stroke();
    }
  }
  ctx.strokeStyle="#7693aa";ctx.lineWidth=5;
  for(const y of [24,37,50,89,100]){
    ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(32,y+4);ctx.lineTo(40,y);ctx.stroke();
  }
  ctx.fillStyle="#f6fbff";ctx.fillRect(70,0,52,128);
  ctx.fillStyle="#8aa7b9";ctx.fillRect(75,0,42,128);
  for(let y=0;y<=128;y+=16){
    ctx.beginPath();ctx.moveTo(76,y);ctx.lineTo(96,y+7);ctx.lineTo(116,y);ctx.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const capacity=128;
  const stamps=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  geo.setAttribute("stamp",stamps);
  const clock={value:0};
  const mat=new T.MeshLambertMaterial({map,transparent:true,opacity:.73,polygonOffset:true,polygonOffsetFactor:-1,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock;
    shader.vertexShader="uniform float clock;attribute vec2 stamp;varying float press;\n"+shader.vertexShader.replace(
      "#include <uv_vertex>",`
        #include <uv_vertex>
        vMapUv.x=(vMapUv.x+stamp.x)*.5;
        press=1.-smoothstep(9.,25.,clock-stamp.y);
      `);
    shader.fragmentShader="varying float press;\n"+shader.fragmentShader.replace(
      "#include <map_fragment>","#include <map_fragment>\ndiffuseColor.a*=press;");
  };
  const layer=new T.InstancedMesh(geo,mat,capacity);
  layer.frustumCulled=false;layer.receiveShadow=true;layer.count=0;
  world.add(layer);
  const frame=new T.Matrix4(),tilt=new T.Matrix4(),point=new T.Vector3(),angles=new T.Euler();
  let index=0,side=0,lastTrack=null,lastStamp=-50;
  function place(person,yaw,lateral,along,w,d,tread,t){
    const sn=Math.sin(yaw),cs=Math.cos(yaw);
    const p=plotPoint(person,lateral*cs+along*sn,along*cs-lateral*sn);
    if(insideHouse(p.x,p.z)||moorings.some(m=>Math.abs(m.z-p.z)<4&&course(p,m).distance<3.31))return;
    const at=(x,z)=>{const q=plotPoint(p,x,z);return ground(q.x,q.z)};
    const dx=at(.25,0)-at(-.25,0),dz=at(0,.25)-at(0,-.25);
    if(Math.hypot(dx,dz)>.43)return;
    const y=ground(p.x,p.z);
    if(y<.08)return;
    frame.makeRotationFromEuler(angles.set(p.z/radius,0,-p.x/radius,"ZXY"));
    point.set(0,radius+y+.024,0).applyMatrix4(frame);
    tilt.makeRotationFromEuler(angles.set(-Math.atan2(dz,.5),yaw,Math.atan2(dx,.5),"XZY"));
    frame.multiply(tilt).scale(new T.Vector3(w,1,d)).setPosition(point);
    layer.setMatrixAt(index,frame);stamps.setXY(index,tread,t);
    layer.count=Math.max(layer.count,index+1);
    index=(index+1)%capacity;
    layer.instanceMatrix.needsUpdate=true;
    stamps.needsUpdate=true;lastStamp=t;
  }
  return (s,t)=>{
    clock.value=t;
    const local=Math.abs(s.z)>58&&s.zoom<32&&s.y<19;
    if(local&&s.grounded&&!s.vehicle&&!s.swimming&&!s.camp&&!s.sleeping){
      const heel=(s.gait??0)<.5?1:-1;
      if(side!==heel&&Math.hypot(s.vx,s.vz)>.35&&winterGround(s.x,s.z)){
        place(s,s.facing,heel*.139,.078,.245,.36,0,t);
      }
      side=heel;
    }else side=0;
    const v=local&&(s.cycling||s.driving)&&s.vehicle;
    if(v&&!v.float&&Math.abs(v.speed)>.3&&winterGround(v.x,v.z)){
      if(!lastTrack||course(v,lastTrack).distance>.385){
        for(const x of s.cycling?[0]:[-.87,.87])place(v,v.heading,x,s.cycling?-.56:-1.1,s.cycling?.109:.26,.432,1,t);
        lastTrack={x:v.x,z:v.z};
      }
    }else lastTrack=null;
    layer.visible=local&&t-lastStamp<25;
  };
}

export function snowfall(world,scene,cottages){
  const random=seededRandom(15626);
  const g=new T.BufferGeometry(),vertices=[];
  for(let i=0;i<2100;i++)vertices.push(random()*25-12.5,random()*18-9,random()*25-12.5);
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  const position=new T.Vector3(),last={},shelter=new T.Matrix4();
  const uniforms={time:{value:0},intensity:{value:0},offset:{value:position},
    height:{value:0},shelter:{value:shelter},day:{value:1}};
  const snow=new T.Points(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,height,intensity,day;
      uniform mat4 shelter;
      uniform vec3 offset;
      varying float alpha;
      void main(){
        float size=fract(73.264*position.x+position.z*.129);
        float id=position.x*3.1+position.z*2.7;
        vec3 velocity=vec3(.48+.08*size,-.69-.52*size,-.18);
        vec3 wind=velocity*time+vec3(.52*sin(time*.82+id),.09*sin(time*1.37+id),.2*cos(time*1.24+id));
        vec3 extents=vec3(25.,18.,25.);
        vec3 p=mod(position+wind-offset+.5*extents,extents)-.5*extents;
        float fade=(1.-smoothstep(8.,12.5,length(p.xz)))*(1.-smoothstep(6.2,9.,abs(p.y)));
        p.y+=height;
        vec4 mv=viewMatrix*vec4(p,1.);
        float dist=-mv.z;
        vec3 q=(shelter*vec4(p,1.)).xyz;
        bool roof=abs(q.x)<4.92&&q.z<4.97&&q.z>-5.21&&q.y<8.52-.38*abs(q.x);
        bool balcony=abs(q.x)<4.6&&q.z< -4.5&&q.z> -6.1&&q.y<3.46;
        alpha=roof||balcony?0.:intensity*fade*smoothstep(.26,1.36,dist)*(.36+.46*size)*(.56+.44*day);
        gl_PointSize=clamp((7.+size*24.)/max(.1,dist),1.,11.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(.94,.98,1.,alpha*(1.-smoothstep(.17,1.,r)));
      }`,
  }));
  snow.frustumCulled=false;scene.add(snow);
  const track=prints(world);
  return (s,t,day,reduced,quality)=>{
    track(s,t);
    const house=cottages[s.z>0?0:1];
    const garden=1-T.MathUtils.smoothstep(course(s,house.position).distance,11,19);
    const amount=Math.max(garden,T.MathUtils.smoothstep(Math.abs(s.z),65,76))*(1-T.MathUtils.smoothstep(s.y,12,23));
    snow.visible=amount>.005&&s.zoom<12&&s.y>-.65;
    if(!snow.visible){last.x=undefined;return}
    house.updateWorldMatrix(true,false);
    shelter.copy(house.matrixWorld).invert();
    if(last.x!==undefined){
      const {bearing,distance}=course(last,s);
      position.x=(position.x+distance*Math.sin(bearing))%25;
      position.z=(position.z-distance*Math.cos(bearing))%25;
    }
    last.x=s.x;last.z=s.z;
    position.y=s.y%18;
    uniforms.height.value=s.y;
    uniforms.time.value=t*(reduced?.31:1);
    uniforms.day.value=day;
    uniforms.intensity.value=amount*(reduced?.45:1);
    g.setDrawRange(0,quality.pixels<800000?1050:2100);
  };
}
