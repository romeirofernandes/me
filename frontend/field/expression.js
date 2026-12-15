import * as T from "three";
import { assembly } from "./assembly.js";

export function expression(skull,who){
  const eyes=assembly(),lips=assembly();
  for(const sign of [-1,1]){
    const x=sign*.061;
    const iris=who.glasses?0x39685e:who.slim?0x54715a:0x804526;
    eyes.oval(x,0,.138,.028,.023,.014,0xffefd6,14);
    eyes.oval(x-sign*.002,0,.146,.019,.022,.009,iris,14);
    eyes.oval(x-sign*.002,.002,.152,.013,.0165,.006,0x201b19,12);
    eyes.oval(x-.006,.01,.158,.005,.005,.003,0xfffced,8);
    eyes.oval(x+.005,-.007,.158,.002,.002,.002,0xffcf87,6);
    for(let j=-3;j<3;j++){
      const edge=t=>[x+sign*t*.009,.012+.01*(1-(t/3)**2),.147-.003*t];
      eyes.rod(edge(j),edge(j+1),.003,0x412825,.0035,6);
    }
  }
  const lids=eyes.mesh();lids.position.y=.162;lids.name="eyes";
  const front=.151;
  const mouth=new T.SphereGeometry(1,16,10).scale(.041,.016,.006);
  const vertices=mouth.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const t=vertices.getX(i)/.041;
    vertices.setY(i,vertices.getY(i)+.025*t*t);
    vertices.setZ(i,vertices.getZ(i)-.006*t*t);
  }
  mouth.computeVertexNormals();
  lips.add(mouth,0x492123);
  lips.oval(0,-.011,.004,.022,.005,.003,who.lips??0xc87760,10);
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
