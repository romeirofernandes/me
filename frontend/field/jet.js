import * as T from "three";
import {airframe,undercarriage} from "./airframe.js";
import {slipstream} from "./slipstream.js";
import {canopy} from "./jet-glass.js";
import {course} from "./places.js";
import {ground} from "./island.js";
import {gearHeight,rollAngle} from "./flight.js";

export {wingtip} from "./airframe.js";

export function createJet(uniforms){
  const root=new T.Group();
  root.add(airframe(),canopy(uniforms),undercarriage(),slipstream(uniforms.time));
  function pose(model,p,heading,bank,pitch,gear,thrust,open=0){
    model.position.set(p.x,p.y,p.z);
    model.rotation.set(-pitch,heading,bank,"YXZ");
    const cabin=model.getObjectByName("canopy");
    cabin.position.set(0,.119*Math.min(1,open*4),-open*1.478);
    const wheels=model.getObjectByName("wheels");
    wheels.visible=gear>.025;
    wheels.position.y=-.204*(1-gear);
    wheels.scale.y=Math.max(.01,gear);
    const plume=model.getObjectByName("plumes");
    plume.visible=thrust>.015;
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
    update(s){
      const f=s.flight,pad=s.parked;
      root.visible=!!(pad||f&&!s.first);
      if(!root.visible)return;
      if(!f){
        pose(root,{...pad,y:ground(pad.x,pad.z)+gearHeight},course(pad,pad.house).bearing,0,0,1,0,0);
        return;
      }
      pose(root,s,s.yaw,f.bank+rollAngle(f),f.nose,f.gear??Number(f.gearDown),
        f.power??(.066+.934*f.speed/20),f.open);
    }
  };
}
