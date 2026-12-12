import * as T from "three";
import {assembly} from "./assembly.js";

// Sweep a tinted canopy from the rear seal to the tip of the windscreen.
// It slides back as one piece. No dummy occupant is baked into the glass.
export function canopy(uniforms){
  const shell=assembly(),trim=assembly();
  const frames=[
    [-.299,.042,.018],[-.193,.271,.23],[-.009,.363,.389],
    [.28,.413,.493],[.55,.426,.54],[.87,.425,.553],[1.18,.387,.483],
    [1.445,.332,.327],[1.71,.21,.143],[1.826,.096,.043],[1.855,.007,.005]
  ];
  const point=([z,w,h],q)=>[Math.cos(q)*w,.343+Math.sin(q)*h,z];
  shell.shell(frames,36,(row,q)=>{
    const p=point(row,q);
    if(p[1]<.343)p[1]=.343+(p[1]-.343)*.105;
    return [...p,0xffffff];
  });
  for(const sign of [-1,1]){
    for(let i=1;i<frames.length;i++){
      const q=sign===1?0:Math.PI;
      trim.rod(point(frames[i-1],q),point(frames[i],q),.027,0x183131,.026,6);
    }
  }
  for(const index of [1,6,9])for(let j=0;j<18;j++){
    trim.rod(point(frames[index],j*Math.PI/18),point(frames[index],(j+1)*Math.PI/18),
      index===6?.014:.021,index===6?0xe1bd7e:0x3d4d4b,index===6?.014:.021,6);
  }
  const glass=shell.mesh(new T.ShaderMaterial({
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
  glass.name="visor";
  const rim=trim.mesh();rim.name="frame";
  const cabin=new T.Group();cabin.name="canopy";cabin.add(glass,rim);
  return cabin;
}
