import {seatExplorer} from "./jeep.js";
import * as T from "three";
import {traveler} from "./explorer.js";
import {mobileAnchor} from "./globe.js";
import {course} from "./places.js";
import {onboardPoint} from "./fleet.js";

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
export function visitorModels(world,trucks,camp){
  const models=new Map();
  function remove(id,m){
    m.skewer?.dispose();
    m.actor.root.parent.removeFromParent();m.actor.dispose();
    m.tag?.material.map.dispose();m.tag?.material.dispose();models.delete(id);
  }
  return {update(s,t,dt){
    for(const [id,m] of models)if(!s.visitors.has(id))remove(id,m);
    for(const p of s.visitors.values()){
      let m=models.get(p.id);
      if(course(s,p).distance>55){if(m)remove(p.id,m);continue}
      if(!m){
        const actor=traveler();m={actor,anchor:mobileAnchor(world,actor.root)};
        models.set(p.id,m);
      }
      if(m.name!==p.name){
        if(m.tag){m.tag.removeFromParent();m.tag.material.map.dispose();m.tag.material.dispose()}
        m.name=p.name;m.tag=nameTag(p.name);m.tag.position.y=2.25;m.actor.root.add(m.tag);
      }
      const v=s.fleet[p.vehicle];
      const pose={...p,...(v?onboardPoint(v,p.seat):{}),driving:v?.kind==="jeep",rowing:v?.kind==="boat",
        riding:v?.kind==="balloon",boat:v,balloon:v,swimming:p.mode==="swim",camp:p.camp??(p.mode==="sit"),grounded:p.mode!=="jump",
        yaw:p.facing,facing:v?.heading??p.facing};
      m.actor.update(pose,p.speed||0,dt);m.anchor();
      m.actor.tossPose(pose,t);
      if(p.camp){
        m.skewer??=camp.createSkewer();
        m.actor.nod(m.skewer.hold(p,t,m.actor.mouth(hand)));
        m.actor.reachOar(0,m.skewer.grip.getWorldPosition(hand));
      }else if(m.skewer){m.skewer.dispose();m.skewer=null}
      if(pose.driving){
        seatExplorer(m.actor.root,trucks[v.id].root,p.seat);
        if(p.seat===0)for(let i=0;i<2;i++)m.actor.reachOar(i,trucks[v.id].grip(i,hand));
      }
    }
  }};
}
