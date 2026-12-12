import * as T from "three";
import { assembly } from "./assembly.js";

export function expression(skull,who){
  const eyes=assembly(),lips=assembly();
  for(const sign of [-1,1]){
    const x=sign*.061;
    eyes.oval(x,0,.144,.022,.017,.01,0xffe6c6,10);
    eyes.oval(x-.001,-.0005,.15,.0144,.0152,.009,who.glasses?0x39554d:0x553b2b,10);
    eyes.oval(x-.002,.0004,.156,.0094,.0114,.005,0x211d1a,8);
    eyes.oval(x-.005,.0061,.16,.0038,.0035,.0025,0xfff7de,6);
    eyes.rod([x-.018,.014,.148],[x+.018,.0155,.147],.0026,who.hair,.0031,5);
  }
  const lids=eyes.mesh();lids.position.y=.164;lids.name="eyes";
  const front=who.face==="beard"?.157:who.face==="moustache"?.149:.146;
  lips.oval(0,.001,0,.031,.014,.007,0x4a241f,12);
  lips.oval(0,-.006,.005,.023,.004,.004,who.lips??0xc87760,9);
  lips.oval(0,.009,.004,.026,.003,.003,0xf6dabd,8);
  const smile=lips.mesh();
  smile.name="smile";smile.position.set(0,.064,front);
  skull.add(lids,smile);
}

export function facialPose(eyes,smile,clock,phase,pose){
  if(!eyes)return;
  const blink=(clock+phase*1.71)%4.67;
  const close=Math.exp(-(((blink-2.31)/.063)**2));
  const savor=pose?.savor??0;
  eyes.scale.y=1-.935*Math.max(close,savor*(.49+.24*(pose?.chew??0)));
  const open=pose?.open??0,chew=pose?.chew??0;
  smile.scale.y=.36+1.43*open+.536*chew;
  smile.scale.x=1-.16*open+.083*chew;
  smile.position.y=.064-.011*open-.004*chew;
}
