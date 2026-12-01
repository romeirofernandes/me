import * as T from "three";
import {koi,paintKoi} from "../src/components/art/scenes.js";

export function koiSchool(){
  const ink=new Map(), cols=27, rows=11, cell=10, frames=6;
  function atlas(theme,variant){
    const key=theme+variant;
    if(ink.has(key))return ink.get(key);
    const c=document.createElement("canvas");c.width=cols*cell*frames;c.height=rows*cell;
    const ctx=c.getContext("2d"),palette=koi.palettes[theme];
    ctx.font="10px monospace";ctx.textAlign="center";
    for(let f=0;f<frames;f++){
      paintKoi({t:f*Math.PI*2/frames,put(x,y,char,fg,bg){
        const left=(cols*f+x)*cell, top=y*cell;
        if(bg){ctx.fillStyle=palette[bg];ctx.fillRect(left,top,cell,cell)}
        ctx.fillStyle=palette[fg];ctx.fillText(char,left+5,top+8);
      }},{x:cols/2,y:rows/2,a:0,len:24,beat:1,phase:0,seed:variant*1.7});
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.repeat.x=1/frames;
    ink.set(key,map);return map;
  }
  const school=Array.from({length:10},(_,i)=>{
    const root=new T.Group(), mat=new T.MeshBasicMaterial({map:atlas("day",i%3),side:T.DoubleSide,alphaTest:.22});
    const body=new T.Mesh(new T.PlaneGeometry(1.3,.52),mat);
    body.rotation.set(-Math.PI/2,0,-Math.PI/2);
    root.add(body);return root;
  });
  return {school,update(hour,t){
    const theme=hour>=6&&hour<17?"day":hour>=17&&hour<20?"sunset":"night";
    school.forEach((fish,i)=>{
      const map=atlas(theme,i%3);map.offset.x=(Math.floor(t*6+i%3)%frames)/frames;
      fish.children[0].material.map=map;
    });
  }};
}
