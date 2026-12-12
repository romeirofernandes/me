import * as T from "three";
import {assembly} from "./assembly.js";

// The bubble pivots on the rear seal. Leave the bottom open so a real
// seated explorer fits inside, including the high sun hat and bedroll.
const hingeY=.343,hingeZ=-.299;
const stations=[
  [hingeZ,.057,.027],[-.213,.248,.251],[-.036,.382,.458],
  [.189,.443,.609],[.481,.456,.731],[.813,.461,.777],[1.129,.43,.714],
  [1.385,.364,.461],[1.63,.247,.204],[1.81,.124,.061],[1.855,.005,.003]
];
function point([z,w,h],q){
  return [Math.cos(q)*w,hingeY+Math.max(0,Math.sin(q))**.65*h,z];
}
function bubble(){
  const g=new T.BufferGeometry(),vertices=[],indices=[];
  for(let i=0;i<stations.length;i++){
    for(let j=0;j<=18;j++){
      vertices.push(...point(stations[i],Math.PI*j/18));
      if(!i||!j)continue;
      const k=19*i+j;
      indices.push(k-20,k-19,k-1,k-19,k,k-1);
    }
  }
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

export function canopy(uniforms){
  const trim=assembly();
  for(const sign of [-1,1]){
    for(let i=1;i<stations.length;i++){
      const q=sign===1?0:Math.PI;
      trim.rod(point(stations[i-1],q),point(stations[i],q),.027,0x183131,.026,6);
    }
  }
  for(const index of [1,6,9])for(let j=0;j<18;j++){
    trim.rod(point(stations[index],j*Math.PI/18),point(stations[index],(j+1)*Math.PI/18),
      index===6?.014:.021,index===6?0xe1bd7e:0x3d4d4b,index===6?.014:.021,6);
  }
  const glass=new T.Mesh(bubble(),new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{clouds:uniforms.clouds,weather:uniforms.weather,turn:uniforms.skyTurn,light:uniforms.light,sun:uniforms.sun},
    vertexShader:`
      varying vec3 n,p;
      void main(){
        n=mat3(modelMatrix)*normal;
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 n,p;
      uniform float light,turn,weather;
      uniform vec3 sun;
      uniform sampler2D clouds;
      void main(){
        vec3 normal=normalize(n),eye=normalize(cameraPosition-p);
        if(!gl_FrontFacing){
          float edge=1.-abs(dot(normal,eye));
          vec3 lining=mix(vec3(.048,.099,.126),vec3(.105,.239,.277),edge);
          lining+=vec3(.08,.101,.111)*pow(max(0.,dot(reflect(eye,normal),sun)),5.);
          gl_FragColor=vec4(lining*mix(.45,1.,light),1.);
          return;
        }
        vec3 r=reflect(-eye,normal);
        float height=clamp(r.y,0.,1.);
        vec2 uv=vec2(.5+(atan(r.x,r.z)+turn)/6.283185+weather/1256.637,asin(height)*.63662);
        vec2 cloud=textureLod(clouds,uv,3.3).rg;
        vec3 ground=vec3(.073,.16,.151);
        vec3 sky=mix(vec3(.669,.808,.853),vec3(.128,.362,.55),sqrt(height));
        sky=mix(sky,vec3(.694,.754,.803)+.183*cloud.g,cloud.r*.95);
        vec3 reflection=mix(ground,sky,smoothstep(-.075,.1,r.y));
        float fresnel=pow(1.-max(0.,dot(normal,eye)),3.);
        vec3 color=vec3(.021,.086,.126)+reflection*(.428+.521*fresnel);
        vec3 source=sun.y<-.103?-sun:sun;
        float glint=pow(max(0.,dot(r,source)),80.);
        color+=vec3(1.,.92,.75)*(glint*.397+glint*glint*glint*.59);
        gl_FragColor=vec4(color*mix(.38,1.,light),1.);
      }`
  }));
  glass.name="visor";glass.castShadow=glass.receiveShadow=true;
  const rim=trim.mesh();rim.name="frame";
  const hood=new T.Group();hood.name="canopy";
  hood.position.set(0,hingeY,hingeZ);
  for(const part of [glass,rim]){
    part.position.set(0,-hingeY,-hingeZ);
    hood.add(part);
  }
  const arms=assembly();
  for(const side of [-1,1]){
    const x=side*.365;
    arms.rod([x,0,0],[x,.57,0],.022,0x315158,.022,7);
    arms.rod([x,.535,0],[x,1,0],.013,0xe7c47c,.013,7);
    arms.rod([x,.481,0],[x,.582,0],.025,0xdda254,.024,7);
  }
  const struts=arms.mesh();struts.name="struts";struts.visible=false;
  const group=new T.Group();group.add(hood,struts);
  return group;
}

export function openCanopy(model,open){
  const hood=model.getObjectByName("canopy"),struts=model.getObjectByName("struts");
  const angle=1.33*open;
  hood.rotation.x=-angle;
  struts.visible=open>.012;
  if(!struts.visible)return;
  // Lower ball joints stay on the sill. The upper joints follow the seal.
  const length=stations[2][0]-hingeZ;
  const y=.247,z=-.249;
  const dy=hingeY+length*Math.sin(angle)-y;
  const dz=hingeZ+length*Math.cos(angle)-z;
  struts.position.set(0,y,z);
  struts.rotation.x=Math.atan2(dz,dy);
  struts.scale.y=Math.hypot(dy,dz);
}
