import {DetailGroup} from "./globe.js";
import * as T from "three";
import {airframe,undercarriage,lowerGear,padContact,wingtip} from "./airframe.js";
import {slipstream} from "./slipstream.js";
import {canopy,openCanopy} from "./jet-glass.js";
import {jetAtPad,jetHeading} from "./jet-transfer.js";
import {ground} from "./island.js";
import {gearHeight,rollAngle} from "./flight.js";

export {wingtip};

// The existing lenses catch the sun by day. At night their three small
// pools of light make a bank readable without lighting the entire jet.
function positionLights(light){
  const g=new T.BufferGeometry(),{x,y,z}=wingtip;
  g.setAttribute("position",new T.Float32BufferAttribute([-x-.027,y+.023,z,x+.027,y+.023,z,0,.082,-2.795],3));
  const lamps=new T.Points(g,new T.ShaderMaterial({
    uniforms:{light},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 lamp;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        view.z+=.069; // Place the glow just in front of its lens.
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(243./max(1.,-view.z),3.,42.);
        lamp=position.x< -1.?vec3(1.,.084,.03):position.x>1.?vec3(.035,1.,.54):vec3(.68,.61,.5);
      }`,
    fragmentShader:`
      uniform float light;
      varying vec3 lamp;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        vec3 rgb=(lamp+.31)*exp(-54.*r)+lamp*.47*exp(-5.3*r);
        gl_FragColor=vec4(rgb,1.-smoothstep(.21,.91,light));
      }`
  }));
  lamps.name="positionLights";
  lamps.renderOrder=6;
  return lamps;
}

export function createJet(uniforms){
  const root=new DetailGroup(),exhaust=slipstream(uniforms.time);
  root.add(airframe(),canopy(uniforms),undercarriage(),padContact(),exhaust,positionLights(uniforms.light));
  function pose(model,p,heading,bank,pitch,gear,thrust,open=0){
    model.position.set(p.x,p.y,p.z);
    model.rotation.set(-pitch,heading,bank,"YXZ");
    openCanopy(model,open);
    const clearance=gear>.015?p.y-ground(p.x,p.z)-gearHeight:Infinity;
    lowerGear(model,gear,clearance,pitch);
    const plume=model.getObjectByName("plumes");
    plume.visible=thrust>.015;
    model.getObjectByName("positionLights").visible=plume.visible&&uniforms.light.value<.91;
    for(const nozzle of plume.children)nozzle.scale.z=.18+thrust*1.55;
  }
  return {
    root,
    remoteModel:()=>root.clone(),
    remotePose(model,p){
      model.visible=true;
      pose(model,p,p.facing,(p.bank||0)+(p.spinAngle||0),p.nose||0,
        p.gear??Number(p.gearDown),p.power??.35,p.open);
    },
    update(s,heatHaze=false){
      const f=s.flight,pad=s.parked;
      root.visible=!!(pad||f&&!s.first);
      if(!root.visible)return;
      if(!f){
        if(s.visitors)for(const p of s.visitors.values())if(p.mode==="jet"&&jetAtPad(p,pad)){
          root.visible=false;return;
        }
        pose(root,{...pad,y:ground(pad.x,pad.z)+gearHeight},jetHeading(pad),0,0,1,0,0);
        return;
      }
      exhaust.userData.shimmer=heatHaze&&f.power>.36&&s.zoom<5;
      pose(root,s,s.yaw,f.bank+rollAngle(f),f.nose,f.gear??Number(f.gearDown),
        f.power??(.066+.934*f.speed/20),f.open);
    }
  };
}
