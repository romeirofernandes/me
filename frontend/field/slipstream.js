import * as T from "three";
import {nozzleZ,nozzleY,sockets} from "./airframe.js";

// Capture only the small rectangle behind the local jet. Both engines
// sample the same pixels. A visitor's clone has no capture callbacks,
// and slower devices use only the emission and scattering below.
const patchSize=224;
function heatHaze(plumes,material){
  const origin=material.uniforms.origin,backdrop=material.uniforms.backdrop;
  const center=new T.Vector3(),size=new T.Vector2(),offset=new T.Vector2();
  let frame=-1;
  function capture(renderer,scene,camera){
    if(!plumes.userData.shimmer||renderer.getRenderTarget())return;
    if(frame!==renderer.info.render.frame){
      renderer.getDrawingBufferSize(size);
      if(size.x<patchSize||size.y<patchSize)return;
      center.set(0,nozzleY,nozzleZ-.71).applyMatrix4(plumes.matrixWorld).project(camera);
      if(Math.abs(center.x)>1||Math.abs(center.y)>1||Math.abs(center.z)>1)return;
      offset.set((center.x+1)*size.x/2-patchSize/2,(center.y+1)*size.y/2-patchSize/2);
      offset.clampScalar(0,Infinity);
      offset.min(size.subScalar(patchSize)).floor();
      if(!backdrop.value){
        const image=backdrop.value=new T.FramebufferTexture(patchSize,patchSize);
        image.minFilter=image.magFilter=T.LinearFilter;
      }
      renderer.copyFramebufferToTexture(backdrop.value,offset);
      frame=renderer.info.render.frame;
    }
    origin.value.copy(offset);
    material.uniformsNeedUpdate=true;
  }
  function release(){
    if(origin.value.x<0)return;
    origin.value.set(-1,-1);
    material.uniformsNeedUpdate=true;
  }
  for(const plume of plumes.children){
    plume.onBeforeRender=capture;
    plume.onAfterRender=release;
  }
}

// The aft glow is a very short volume. Integrate along the sight line,
// including on the centreline where a transparent cone would look hollow.
// Axial scale encodes thrust per aircraft so all visitors share one material.
export function slipstream(clock){
  const effect=new T.ShaderMaterial({
    uniforms:{clock,origin:{value:new T.Vector2(-1,-1)},backdrop:{value:null}},
    depthWrite:false,transparent:true,premultipliedAlpha:true,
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
      uniform vec2 origin;
      uniform sampler2D backdrop;
      void main(){
        vec3 dir=normalize(entry-eye);
        vec3 wall=mix(vec3(-.263,-.263,-1.),vec3(.263,.263,.03),step(vec3(0.),dir));
        vec3 dist=abs(wall-entry)/max(vec3(.00001),abs(dir));
        float stride=min(dist.x,min(dist.y,dist.z))*.1;
        float lit=smoothstep(.03,.48,thrust);
        float burn=smoothstep(.51,1.,thrust);
        // Look into the opening along this pixel's ray. At an oblique
        // angle the near rim hides the copper ring inside the recess.
        vec2 aperture=entry.xy-dir.xy*entry.z/max(.001,dir.z);
        float radius=length(aperture);
        float face=smoothstep(.07,.54,dir.z)*(1.-smoothstep(.164,.183,radius));
        vec2 inside=aperture+dir.xy*(.082/(.18+1.55*thrust))/max(.001,dir.z);
        float delta=(length(inside)-.126)*46.;
        float ring=exp(-delta*delta);
        float inner=1.-smoothstep(.09,.191,length(inside));
        float heat=face*(.118+.128*inner+.344*ring+(.37*inner+.074)*burn)*lit;
        vec3 color=heat*mix(vec3(1.,.385,.128),vec3(1.,.543,.226),burn);
        float alpha=heat*.33;
        float opacity=0.,air=0.;
        vec2 ripple=vec2(0.);
        for(int i=0;i<10;i++){
          vec3 p=entry+dir*(float(i)+.5)*stride;
          float z=max(0.,-p.z);
          float phase=clock*14.-z*21.;
          float taper=smoothstep(.0,.9,z);
          vec2 gust=vec2(sin(phase+24.*p.y),cos(1.36*phase+21.*p.x));
          float gas=(1.-smoothstep(.005,.067,dot(p.xy,p.xy)))*smoothstep(.03,.28,z)*
                    (1.-smoothstep(.59,1.,z))*stride;
          air+=gas;
          ripple+=gust*gas;
          p.xy+=gust*(.003+.026*taper);
          float flow=cos(16.8*z-.65);
          float width=.114+.031*flow*burn+.048*z;
          float r2=dot(p.xy,p.xy)/(width*width);
          float column=exp(-r2-3.05*z)*(1.-smoothstep(.53,.93,z));
          float rim=exp(-3.*abs(r2-.87)-6.4*z);
          float pulse=.96+.04*sin(phase);
          float plume=(column*(.44+2.83*burn)+rim*.43)*lit*pulse*stride;
          vec3 ember=mix(vec3(1.,.412,.092),vec3(1.,.772,.492),burn);
          vec3 flame=mix(ember,vec3(.431,.57,1.),smoothstep(.015,.205,z));
          color+=flame*plume;
          opacity+=plume;
        }
        // Hot gas emits and also scatters some of the light behind it.
        // Pure addition made the blue flame turn green above the meadow.
        alpha=min(.89,alpha+.72*(1.-exp(-opacity*1.15)));
        if(origin.x>=0. && air>.001){
          vec2 uv=gl_FragCoord.xy-origin;
          const float size=${patchSize}.;
          vec2 edge=min(uv,vec2(size)-uv);
          float fade=smoothstep(3.,11.,min(edge.x,edge.y));
          float scatter=fade*(1.-alpha)*min(1.,air*5.4)*lit;
          vec2 offset=ripple*(1.67+1.18*burn)/max(air,.08);
          vec3 refracted=texture2D(backdrop,(uv+offset)/size).rgb;
          color+=scatter*refracted;
          alpha+=scatter;
        }
        gl_FragColor=vec4(color,alpha);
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
  heatHaze(plumes,effect);
  return plumes;
}
