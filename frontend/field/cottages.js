import * as T from 'three';
import {model} from './landscape.js';
import {ground} from './island.js';
import {houses,obstacle} from './places.js';
import {radius} from './planet.js';
export function cottage(h){
 const root=new T.Group(),y=ground(h.x,h.z),cos=Math.cos(h.z/radius),scale=1+y/radius;
 root.position.set(h.x,y,h.z);
 function solid(x,z,w,d,height,base=0){obstacle(h.x+x/(scale*cos),h.z+z/scale,y+base,w/scale,d/scale,height)}
 root.add(model(p=>{
 const wood="#795d47",trim="#ecdfb9",floor="#ac8761";
 function box(x,b,z,w,height,d,ink,block=false){p("box",x,b+height*.5,z,w,height,d,ink);if(block)solid(x,z,w,d,height,b)}
 for(let i=0;i<17;i++)box((i-8)*.4,-.18,0,.39,.26,5.7,i%3===0?"#bc9975":floor);
 box(0,0,2.8,6.8,3.45,.16,h.tone,true);
 for(const side of [-1,1]){
 box(side*3.32,0,0,.18,1.05,5.7,h.tone,true);box(side*3.32,2.25,0,.18,1.2,5.7,h.tone,true);
 for(const z of [-1.98,1.98])box(side*3.32,1.05,z,.18,1.3,1.68,h.tone,true);
 box(side*3.32,1.06,0,.26,.11,2.5,trim);box(side*3.32,1.05,0,.19,1.2,.08,trim);
 box(side*2.18,0,-2.8,2.31,3.43,.18,h.tone,true);
 for(const z of [-2.8,2.8])box(side*3.31,0,z,.23,3.5,.24,wood);
 p("box",side*1.78,4.12,0,4.06,.23,6.35,h.winter?"#e8f2ec":"#635753",0,0,-side*.39);
 for(let j=0;j<11;j++)p("box",side*1.78,4.25,-2.9+j*.58,4.04,.06,.055,h.winter?"#c8dada":"#947460",0,0,-side*.39)
 }
 box(0,2.65,-2.8,2.1,.78,.19,h.tone,true);box(0,2.58,-2.8,2.1,.12,.28,trim);
 box(0,.08,.65,3,.04,1.55,h.winter?"#a7463c":"#5f8a87");
 box(-2.57,.08,1.72,1.04,1.85,.56,wood,true);
 for(let j=0;j<3;j++)for(let i=0;i<6;i++)box(-2.95+i*.14,.24+j*.47,1.38,.11,.33+(i%2)*.09,.22,["#597975","#aa6345","#baa46f"][i%3]);
 box(0,.91,1.78,2.92,.14,.99,wood);solid(0,1.78,2.9,.96,1.04);
 for(const x of [-1.29,1.29])for(const z of [1.4,2.12])box(x,0,z,.12,.92,.12,wood);
 box(2.37,.1,.35,1.12,.58,2.15,wood,true);box(2.37,.68,.35,1.13,.18,2.14,"#c8b59a");box(2.37,.86,1.01,.88,.14,.45,trim);box(2.37,.84,-.08,1.15,.09,1.25,h.tone);
 for(let i=0;i<6;i++)box(-3+i*.18,3.56,1.5,.2,1.18,.72,"#8e7466");
 if(h.winter){
 solid(-4.2,-2,1,1,2.3);solid(4.45,-1.8,.9,.9,3.3);
 for(let i=0;i<26;i++){const x=(i-12.5)*.25;const top=4.85-Math.abs(x)*.39;p("oval",x,top-.25,-3.14,.064,.091,.068,["#ffbd59","#e27863","#9ac59b"][i%3]);}
 for(let i=0;i<13;i++){const a=i*.483;p("oval",2.08+.39*Math.cos(a),2.2+.39*Math.sin(a),-2.94,.17,.16,.1,"#42694c")}
 p("oval",2.08,1.84,-3.03,.21,.09,.06,"#c85145");
 for(const [b,r] of [[.56,.58],[1.29,.43],[1.9,.32]])p("oval",-4.2,b,-2,r,r,r,"#ecf1e6");
 p("cone",-4.2,1.9,-2.34,.09,.36,.09,"#d38b45",-1.57);
 for(const side of [-1,1]){p("oval",-4.2+side*.11,1.99,-2.27,.036,.04,.03,"#44423d");p("rod",-4.2+side*.55,1.36,-2,.038,.75,.035,wood,0,0,side*1.1)}
 p("rod",-4.2,2.22,-2,.32,.07,.32,"#46444d");p("rod",-4.2,2.35,-2,.22,.26,.22,"#46444d");
 for(let i=0;i<3;i++)p("cone",4.45,1+i*.77,-1.8,1.12-i*.24,2.05-i*.22,1.12-i*.24,"#49705b");
 for(let i=0;i<22;i++){const f=i/22,a=i*2.4;p("oval",4.45+Math.sin(a)*(1-f),.7+2.3*f,-1.8+Math.cos(a)*(1-f),.08,.09,.08,i%2?"#d59446":"#c35c48")}
 }
 }));
 if(h.winter){
 const lamps=model(p=>{for(let i=0;i<25;i++){const x=(i-12)*.25;p("oval",x,4.58-Math.abs(x)*.39,-3.18,.077,.10,.074,["#ffc26c","#ef7772","#b4e7c4"][i%3])}
 for(let k=0;k<22;k++){const f=k/22,a=k*2.4;p("oval",4.45+Math.sin(a)*(1-f),.72+2.3*f,-1.8+Math.cos(a)*(1-f),.085,.094,.086,k%2?"#ffd785":"#f17d73")}});
 lamps.material=new T.MeshBasicMaterial({vertexColors:true});root.add(lamps)
 }
 return root;
}
export function pageDisplay(h,items){
 const root=new T.Group(),c=document.createElement("canvas");c.width=768;c.height=410;
 const g=c.getContext("2d"),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(2.85,1.52),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
 panel.scale.x=-1;panel.rotation.y=Math.PI;panel.position.set(0,1.88,1.88);root.add(panel);
 root.position.set(h.x,ground(h.x,h.z),h.z);
 let last=-1;
 return {root,update(index){if(index===last)return;last=index;const item=items[index%items.length];g.fillStyle="#f3e8cc";g.fillRect(0,0,c.width,c.height);g.fillStyle="#775b43";g.font="22px sans-serif";g.fillText(h.name.toUpperCase()+"   /   "+(index%items.length+1)+" OF "+items.length,35,52);g.fillStyle="#253f3c";g.font="bold 46px Georgia";g.fillText(item.name,35,124,698);g.font="29px Georgia";let line="",y=184;for(const word of item.text.split(" ")){if(g.measureText(line+word).width>690){g.fillText(line,35,y);y+=39;line=""}line+=word+" "}g.fillText(line,35,y);texture.needsUpdate=true}}
}
