import {poseCyclist} from "./bicycle.js";
import {seatBlend} from "./actions.js";
import {poseJeepOccupant} from "./jeep.js";
import * as T from "three";
import {traveler} from "./explorer.js";
import {mobileAnchor} from "./globe.js";
import {course,plotPoint} from "./places.js";
import {gripOars} from "./skiff.js";

function nameTag(name){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=88;
  const ctx=canvas.getContext("2d");ctx.font='500 43px Geist, system-ui';ctx.textAlign="center";
  const w=Math.min(510,Math.ceil(ctx.measureText(name).width)+42);
  ctx.fillStyle="#25352ef2";ctx.beginPath();ctx.roundRect((512-w)/2,9,w,68,28);ctx.fill();
  ctx.fillStyle="#fff9e8";ctx.fillText(name,256,56,w-22);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
  sprite.scale.set(2.48,.43,1);return sprite;
}
const hand=new T.Vector3();
export function visitorModels(world,trucks,camp,boats,jet,bikes){
  const models=new Map();
  function remove(id,m){
    m.skewer?.dispose();
    m.root.parent.removeFromParent();m.actor?.dispose();
    m.tag?.material.map.dispose();m.tag?.material.dispose();models.delete(id);
  }
  return {update(s,t,dt){
    for(const [id,m] of models)if(!s.visitors.has(id))remove(id,m);
    for(const p of s.visitors.values()){
      let m=models.get(p.id);
      if(course(s,p).distance>55){if(m)remove(p.id,m);continue}
      const flying=p.mode==="jet";
      if(m && m.flying!==flying){remove(p.id,m);m=null}
      if(!m){
        const actor=flying?null:traveler();
        const root=flying?jet.remoteModel():actor.root;
        m={actor,root,flying,anchor:mobileAnchor(world,root)};
        models.set(p.id,m);
      }
      if(m.name!==p.name){
        if(m.tag){m.tag.removeFromParent();m.tag.material.map.dispose();m.tag.material.dispose()}
        m.name=p.name;m.tag=nameTag(p.name);m.tag.position.y=2.25;m.root.add(m.tag);
      }
      if(flying){
        jet.remotePose(m.root,p);
        m.anchor();
        continue;
      }
      const v=s.fleet[p.vehicle];
      const transfer=v && v.kind!=="balloon" && Number.isFinite(p.climb)?{progress:p.climb}:null;
      const seated=transfer?seatBlend(transfer.progress):1;
      const pose={...p,vehicleStep:transfer,basketStep:v?.kind==="balloon" && Number.isFinite(p.climb)?{flightView:p.climb}:null,driving:v?.kind==="jeep",rowing:v?.kind==="boat",
        cycling:v?.kind==="bike",bike:v,riding:v?.kind==="balloon",boat:v,balloon:v,swimming:p.mode==="swim",camp:p.camp??(p.mode==="sit"),grounded:p.mode!=="jump",
        yaw:p.facing,facing:Number.isFinite(p.climb)?p.facing:v?.heading??p.facing};
      if(pose.rowing&&!transfer)pose.y=v.heave;
      m.actor.update(pose,p.speed||0,dt);
      if(p.mode==="sleep"){
        // The pillow is at the north end of the bed. The root is at the pillow.
        m.actor.root.rotation.set(-Math.PI/2,Math.PI,0,"YXZ");
        const feet=plotPoint(p,0,-1.25);
        m.actor.root.position.x=feet.x;m.actor.root.position.z=feet.z;
        m.actor.root.position.y+=.17;
      }
      m.anchor();
      if(pose.cycling)poseCyclist(m.actor,bikes[v.id],seated);
      if(pose.rowing)gripOars(m.actor,boats[v.id].oars,hand,seated);
      m.actor.tossPose(pose,t);
      m.actor.fightPose(pose,t);
      if(p.camp){
        m.skewer??=camp.createSkewer();
        m.actor.nod(m.skewer.hold(p,t,m.actor.mouth(hand)));
        m.actor.reachOar(0,m.skewer.grip.getWorldPosition(hand));
      }else if(m.skewer){m.skewer.dispose();m.skewer=null}
      if(pose.driving){
        poseJeepOccupant(m.actor,trucks[v.id],p.seat,transfer?.progress);
      }
    }
  }};
}
