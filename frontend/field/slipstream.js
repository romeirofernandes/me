import * as T from "three";
import {nozzleZ,nozzleY,sockets} from "./airframe.js";

// The aft glow is a very short volume. Integrate along the sight line,
// including on the centreline where a transparent cone would look hollow.
// Axial scale encodes thrust per aircraft so all visitors share one material.
export function slipstream(clock){
  const effect=new T.ShaderMaterial({
    uniforms:{clock},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 entry,eye;
      varying float thrust;
      void main(){
        entry=position;
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        thrust=clamp((length(modelMatrix[2].xyz)-.18)/1.55,0.,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 entry,eye;
      varying float thrust;
      uniform float clock;
      void main(){
        vec3 dir=normalize(entry-eye);
        vec3 wall=mix(vec3(-.263,-.263,-1.),vec3(.263,.263,.03),step(vec3(0.),dir));
        vec3 dist=abs(wall-entry)/max(vec3(.00001),abs(dir));
        float stride=min(dist.x,min(dist.y,dist.z))*.1;
        vec3 color=vec3(0.);
        float nozzle=0.;
        for(int i=0;i<10;i++){
          vec3 p=entry+dir*(float(i)+.5)*stride;
          float z=max(0.,-p.z);
          float pulse=clock*19.-z*21.;
          p.xy+=vec2(sin(pulse+8.*p.y),cos(1.32*pulse+11.*p.x))*.032*z;
          float r=dot(p.xy,p.xy);
          float expansion=.0097+.008*z+.003*sin(17.*z);
          float column=exp(-r/expansion-3.57*z)*(1.-smoothstep(.59,.993,z));
          vec3 heat=mix(vec3(1.,.452,.154),vec3(.37,.697,1.),smoothstep(.0,.147,z));
          color+=heat*column*(.93+.07*sin(pulse))*stride;
          nozzle+=stride*exp(-r/.0211-12.*z);
        }
        float fade=smoothstep(.04,.23,thrust);
        color=color*(.61+2.89*thrust)*fade+nozzle*vec3(2.41,.856,.208)*(.32+thrust);
        gl_FragColor=vec4(color,1.);
      }`
  });
  const volume=new T.BoxGeometry(.526,.526,1.03).translate(0,0,-.485);
  const plumes=new T.Group();plumes.name="plumes";
  for(const x of sockets){
    const plume=new T.Mesh(volume,effect);
    plume.position.set(x,nozzleY,nozzleZ);
    plume.userData.noShadow=true;
    plume.renderOrder=5;
    plumes.add(plume);
  }
  return plumes;
}
