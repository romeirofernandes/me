import * as T from 'three';
import {model} from './landscape.js';
import {ground} from './island.js';
import {plotPoint,roomPoint,obstacle} from './places.js';
import {radius} from './planet.js';
export function cottage(h){
 const root=new T.Group(),y=ground(h.x,h.z),scale=1+y/radius;
 root.position.set(h.x,y,h.z);root.scale.set(scale,1,scale);
 function solid(x,z,w,d,height,base=0){
   const center=plotPoint(h,x,z);obstacle(center.x,center.z,y+base,w,d,height,{house:h,x,z});
 }
 const wood="#725442",trim="#d9b998",floor="#aa815e";
 root.add(model(p=>{
 function box(x,b,z,w,height,d,ink,block=false){p("box",x,b+height*.5,z,w,height,d,ink);if(block)solid(x,z,w,d,height,b)}
 // Ground floor, upstairs landing and projecting balcony. Leave a stairwell on the left.
 for(let i=0;i<23;i++){
   const x=(i-11)*.4;
   box(x,-.12,0,.397,.19,9,floor);
   if(x>-2.9)box(x,3.08,0,.397,.18,9,i%3?floor:trim);
   else box(x,3.08,3.64,.397,.18,1.7,floor);
   box(x,3.08,-5.2,.397,.18,1.55,wood);
 }
 for(let n=0;n<16;n++){const top=(n+1)*3.26/16;box(-3.70,0,-2.8+n*.36,1.45,top,.365,n%2?floor:trim)}
 // Horizontal siding cut around the doorway and the two levels of windows.
 const walls=[h.tone,new T.Color(h.tone).multiplyScalar(.93),h.tone,new T.Color(h.tone).multiplyScalar(1.04)];
 for(let i=0;i<26;i++){
   const b=i*.246,level=b%3.2,window=level>1.06&&level<2.37;
   const ink=walls[i%4];
   for(const side of [-1,1]){
     if(window){for(const z of [-3,3])box(side*4.52,b,z,.19,.247,3.0,ink)}
     else box(side*4.52,b,0,.19,.247,9,ink);
     if(window){
       box(side*1.34,b,-4.46,.63,.247,.19,ink);
       box(side*3.88,b,-4.46,1.29,.247,.19,ink);
     }else box(side*2.78,b,-4.46,3.51,.247,.19,ink);
   }
   if(level>2.36)box(0,b,-4.46,2.12,.247,.19,ink);
   box(0,b,4.46,9.18,.247,.19,ink);
 }
 for(const side of [-1,1]){
   solid(side*4.52,0,.2,9,6.5);solid(side*2.78,-4.46,3.5,.2,6.5);
   for(const b of [1.17,4.37]){
     box(side*2.45,b,-4.60,1.85,.12,.31,trim);
     box(side*2.45,b+.56,-4.5,1.58,.055,.09,trim);
     box(side*2.45,b,-4.5,.085,1.32,.09,trim);
   }
   for(const z of [-4.5,4.5])box(side*4.54,0,z,.28,6.52,.3,wood);
   for(const b of [1.05,4.25]){box(side*4.52,b,0,.34,.12,3.14,trim);box(side*4.52,b,0,.11,1.4,.09,wood)}
   p("box",side*2.35,7.37,0,5.2,.24,9.85,h.winter?"#e5efed":"#59514a",0,0,-side*.37);
 }
 solid(0,4.46,9.18,.19,6.5);
 for(const z of [-4.46,4.46])for(let i=0;i<19;i++){
   const x=(i-9)*.48;box(x,6.37,z,.485,Math.max(.12,1.91-Math.abs(x)*.39),.22,h.tone);
 }
 for(let i=0;i<19;i++)box((i-9)*.46,3.26,-5.95,.065,.96,.065,wood);
 box(0,4.2,-5.95,9,.1,.14,trim);
 for(const x of [-4.45,4.45]){box(x,4.2,-5.18,.14,.1,1.58,trim);solid(x,-5.18,.14,1.58,1.05,3.22)}
 solid(0,-5.95,9,.16,1.05,3.22);
 // Ceiling joists, skirting and an enamel pendant over the writing desk.
 for(const z of [-3.8,-1.85,.1,2.05,4])box(.79,2.91,z,7.33,.17,.14,wood);
 for(const side of [-1,1])box(side*4.37,.09,0,.13,.22,8.85,trim);
 p("rod",.35,2.88,1.42,.02,.4,.02,wood);
 p("cone",.35,2.64,1.42,.31,.23,.31,"#757763");
 p("oval",.35,2.55,1.42,.1,.095,.1,"#fff0c9");
 // Bookcase with open bays, individual bindings, gold spine rules and shelf lips.
 for(const x of [1.15,3.68])box(x,.08,3.82,.14,2.5,.72,wood,true);
 for(let j=0;j<4;j++){const b=.1+j*.62;box(2.41,b,3.82,2.63,.10,.78,trim);
 for(let k=0;k<11;k++){const x=1.32+k*.209,ht=.36+.13*Math.sin(k*2+j);
 box(x,b+.10,3.78,.17,ht,.45,["#48746e","#995849","#42546c","#c29155"][(k+j)%4]);
 box(x,b+.16,3.547,.125,.022,.012,trim);box(x,b+ht,3.547,.13,.018,.012,trim)}}
 solid(2.42,3.82,2.6,.8,2.5);
 // Writing desk downstairs, quilted bed and reading lamp upstairs.
 box(0,.88,2.65,3.25,.13,1.15,wood,true);
 for(const x of [-1.44,1.44])for(const z of [2.18,3.11])box(x,0,z,.12,.9,.12,wood);
 solid(.8,2.2,2.12,2.97,.9,3.3);
 box(.8,3.31,2.2,2.12,.37,2.97,wood);box(.8,3.35,3.7,2.18,1.17,.15,wood);
 p("oval",.8,3.86,2.18,1.08,.23,1.52,"#d5c6aa");
 for(const x of [.32,1.29])p("oval",x,4.08,3.08,.47,.14,.33,"#eee4d4",-.12);
 for(let j=0;j<6;j++)for(let k=0;k<5;k++)p("box",-.05+.42*k,4+.024*Math.sin(j+k),.83+j*.31,.425,.13,.318,["#5f8280","#859b90","#b6aa8e"][(j+k)%3]);
 box(2.5,3.27,3.1,.78,.59,.71,wood);p("rod",2.5,4.06,3.1,.055,.45,.055,trim);p("cone",2.5,4.32,3.1,.28,.38,.28,"#e9ca92");
 box(0,.07,-1.1,3.15,.035,2.22,"#587772");
 for(const z of [-2.08,-1.96,-.23,-.13])box(0,.11,z,3.1,.014,.035,trim);
 // Mooring: a flush gravel circle, painted landing ring and low marker lamps.
 p("rod",10,.025,-6,3.25,.06,3.25,h.winter?"#bfcfcf":"#c9bda1");
 for(let i=0;i<32;i++){const a=i*Math.PI/16;
 p("box",10+2.35*Math.cos(a),.07,-6+2.35*Math.sin(a),.12,.03,.46,"#eee4c9",0,-a)}
 for(const dx of [-2.75,2.75])for(const dz of [-1.85,1.85]){
 p("rod",10+dx,.30,-6+dz,.09,.58,.09,wood);p("oval",10+dx,.63,-6+dz,.13,.11,.13,"#ffd49a")}
 if(h.collection==="projects"){
 box(0,1.02,2.83,3.06,1.76,.12,"#414542");box(0,1.03,2.16,1.4,.06,.46,"#596569");
 for(let j=0;j<4;j++)for(let k=0;k<12;k++)box(-.62+k*.111,1.095,2.02+j*.087,.086,.022,.065,"#aeb9b4");
 }else if(h.collection==="achievements"){
 for(const side of [-1,1]){box(side*1.48,1.02,2.25,.28,.10,.26,wood);p("rod",side*1.48,1.26,2.25,.055,.29,.055,trim);p("oval",side*1.48,1.46,2.25,.15,.15,.15,"#c8a45d")}
 }else if(h.collection==="experience"){
 for(let i=0;i<5;i++)box(-1.1+i*.05,1.04+.032*i,2.25,.62,.032,.43,i%2?trim:"#e6daba")
 }
 if(h.winter){
 solid(-6.3,-2,1,1,2.3);solid(6.6,-1.8,.9,.9,3.3);
 for(let j=0;j<9;j++){
 const a=j*.75,xx=-6.35+Math.sin(a)*.75,zz=-2+Math.cos(a)*.8;
 p("oval",xx,.08,zz,.7,.13,.4,"#dfe9e6",0,a)}
 for(let k=0;k<13;k++){const f=k/12,x=8-8*f,z=-6-1.3*Math.sin(f*Math.PI);
 p("oval",x,.055,z,.38,.055,.25,k%2?"#a3a59c":"#bec0b6",0,f*1.7)}
 for(let i=0;i<26;i++){const x=(i-12.5)*.25;const top=8.15-Math.abs(x)*.39;p("oval",x,top-.25,-4.65,.064,.091,.068,["#ffbd59","#e27863","#9ac59b"][i%3]);}
 for(let i=0;i<13;i++){const a=i*.483;p("oval",2.08+.39*Math.cos(a),2.2+.39*Math.sin(a),-4.65,.17,.16,.1,"#42694c")}
 p("oval",2.08,1.84,-4.73,.21,.09,.06,"#c85145");
 for(const [b,r] of [[.56,.58],[1.29,.43],[1.9,.32]])p("oval",-6.3,b,-2,r,r,r,"#ecf1e6");
 p("cone",-6.3,1.9,-2.34,.09,.36,.09,"#d38b45",-1.57);
 for(const side of [-1,1]){p("oval",-6.3+side*.11,1.99,-2.27,.036,.04,.03,"#44423d");p("rod",-6.3+side*.55,1.36,-2,.038,.75,.035,wood,0,0,side*1.1)}
 p("rod",-6.3,2.22,-2,.32,.07,.32,"#46444d");p("rod",-6.3,2.35,-2,.22,.26,.22,"#46444d");
 p("rod",6.6,1.34,-1.8,.16,2.7,.16,wood);
 for(let j=0;j<7;j++)for(let k=0;k<9;k++){const a=k*.698+j*2.41,r=(1-j/8)*.86;
 p("rock",6.6+Math.sin(a)*r,.7+j*.39,-1.8+Math.cos(a)*r,r*.55,.25,r*.94,k%2?"#395e49":"#50745a",.34,a);
 if(k%3===0)p("oval",6.6+Math.sin(a)*r,.9+j*.39,-1.8+Math.cos(a)*r,r*.47,.085,r*.74,"#d5e4df",.22,a)}
 for(let i=0;i<22;i++){const f=i/22,a=i*2.4;p("oval",6.6+Math.sin(a)*(1-f),.7+2.3*f,-1.8+Math.cos(a)*(1-f),.08,.09,.08,i%2?"#d59446":"#c35c48")}
 }
 }));
 if(h.winter){
 const lamps=model(p=>{for(let i=0;i<25;i++){const x=(i-12)*.25;p("oval",x,7.9-Math.abs(x)*.39,-4.65,.077,.10,.074,["#ffc26c","#ef7772","#b4e7c4"][i%3])}
 for(let k=0;k<22;k++){const f=k/22,a=k*2.4;p("oval",6.6+Math.sin(a)*(1-f),.72+2.3*f,-1.8+Math.cos(a)*(1-f),.085,.094,.086,k%2?"#ffd785":"#f17d73")}});
 lamps.material=new T.MeshBasicMaterial({vertexColors:true});root.add(lamps)
 }
 // Translucent panes catch daylight but keep a view through the sash.
 const glass=new T.MeshStandardMaterial({color:0xb8d9df,transparent:true,opacity:.24,roughness:.17,metalness:.15,depthWrite:false,side:T.DoubleSide});
 for(const side of [-1,1])for(const y of [1.8,5]){
   const front=new T.Mesh(new T.PlaneGeometry(1.6,1.22),glass);front.position.set(side*2.45,y,-4.49);root.add(front);
   const flank=new T.Mesh(new T.PlaneGeometry(3,1.22),glass);flank.rotation.y=Math.PI/2;flank.position.set(side*4.54,y,0);root.add(flank);
 }
 const hinge=new T.Group();hinge.position.set(-1.02,.02,-4.49);
 hinge.add(model(p=>{p("box",1,.99,0,1.98,2.02,.13,wood);
 for(const x of [.54,1.46])for(const b of [.49,1.51])p("box",x,b,-.082,.77,.81,.045,h.tone);
 p("oval",1.8,1,-.13,.077,.077,.063,"#d5ad69")}));
 const balconyDoor=hinge.clone();balconyDoor.position.y+=3.26;
 root.add(hinge,balconyDoor);root.userData.update=(s,dt)=>{
 const [x,z]=roomPoint(h,s.x,s.z);
 const open=Math.abs(x)<2&&Math.abs(z+4.46)<2.9&&s.y<y+2.8;
 hinge.rotation.y=T.MathUtils.damp(hinge.rotation.y,open?-1.58:0,9,dt);
 const upper=Math.abs(x)<2&&Math.abs(z+4.46)<2.9&&s.y>=y+2.8;
 balconyDoor.rotation.y=T.MathUtils.damp(balconyDoor.rotation.y,upper?-1.58:0,9,dt)};
 return root;
}
export function pageDisplay(h,items){
 const root=new T.Group(),c=document.createElement("canvas");c.width=768;c.height=410;
 const g=c.getContext("2d"),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(2.85,1.52),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
 panel.scale.x=-1;panel.rotation.y=Math.PI;panel.position.set(0,1.88,2.72);root.add(panel);
 root.position.set(h.x,ground(h.x,h.z),h.z);
 const photos=new Map();
 let last=-1;
 function paint(){
   const item=items[last],photo=photos.get(last);
   g.fillStyle="#f8f9fa";g.fillRect(0,0,c.width,c.height);
   g.fillStyle="#57616d";g.font='23px "Geist Variable",sans-serif';
   g.fillText(h.name+"  /  "+(last+1)+" of "+items.length,28,43);
   g.fillStyle="#202731";g.font='600 39px "Schibsted Grotesk Variable",sans-serif';g.fillText(item.name,28,102,700);
   const width=photo?.naturalWidth?382:704;
   if(photo?.naturalWidth){const fit=Math.min(322/photo.width,248/photo.height);g.drawImage(photo,423,139,photo.width*fit,photo.height*fit)}
   g.font='24px "Geist Variable",sans-serif';let line="",y=153;
   for(const word of item.text.split(" ")){if(g.measureText(line+word).width>width){g.fillText(line,28,y);y+=29;line=""}line+=word+" "}
   g.fillText(line,28,y);texture.needsUpdate=true;
 }
 return {root,update(index){
   if(index===last)return;last=index;
   const src=items[index].image;
   if(src&&!photos.has(index)){const img=new Image();photos.set(index,img);img.onload=()=>{if(last===index)paint()};img.src=src}
   paint();
 }}
}
