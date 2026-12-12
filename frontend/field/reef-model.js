import * as T from "three";
import {model} from "./landscape.js";
import {colonies} from "./reef.js";

export function reefBed(cellSize){
  return model(p=>{
    for(const {x,y,z,angle,kind} of colonies){
      const c=Math.cos(angle),s=Math.sin(angle);
      p("rock",x,y+.06,z,.92,.43,.65,"#646e68",.1,angle);
      if(kind===0){
        // Flattened coral fan, branching in the same plane as its stem.
        function branch(a,b,h,tilt,length,width,level){
          const dx=Math.sin(tilt)*length,dy=Math.cos(tilt)*length;
          p("trunk",a+c*dx/2,h+dy/2,b+s*dx/2,width,length,width,
            ["#ac655e","#cf8171","#edaa89"][level],0,-angle,-tilt);
          if(level===2)return;
          for(const side of [-1,1])branch(a+c*dx,b+s*dx,h+dy,tilt+side*.55,length*.72,width*.62,level+1);
        }
        for(const tilt of [-.68,0,.68])branch(x,z,y+.23,tilt,.55,.062,0);
      }else if(kind===1){
        for(let k=0;k<6;k++){
          const a=angle+2.4*k, r=.11+.025*(k%3),h=.46+.25*Math.sin(a);
          const cx=x+Math.cos(a)*k*.10,cz=z+Math.sin(a)*k*.09;
          p("rod",cx,y+.18+h/2,cz,r,h,r,"#c79a60");
          p("rod",cx,y+.19+h,cz,r*1.09,.046,r*1.09,"#e6bc7c");
          p("rod",cx,y+.216+h,cz,r*.68,.012,r*.68,"#6a503c");
        }
      }else{
        for(let k=0;k<10;k++){
          const a=angle+k*2.4,height=.43+.32*(1+Math.cos(a));
          p("bud",x+Math.cos(a)*.48,y+.18+height*.52,z+Math.sin(a)*.36,
            .058,height*.64,.023,k%2?"#5b947a":"#8bad72",.26*Math.cos(a),a,.32*Math.sin(a));
        }
      }
    }
  },cellSize);
}

export function jellyHalo(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d"), glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,"rgba(155,255,240,.85)");
  glow.addColorStop(.32,"rgba(91,224,247,.45)");
  glow.addColorStop(.66,"rgba(102,134,237,.14)");
  glow.addColorStop(1,"rgba(86,135,232,0)");
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false});
}
