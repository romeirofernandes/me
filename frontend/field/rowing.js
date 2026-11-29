import * as T from "three";
import {model} from "./landscape.js";
import {ground} from "./island.js";
import {travel} from "./planet.js";
export const mooring={x:6,z:73};
export function row(b,forward,turn,dt){
 b.phase+=dt*(forward||turn?3.5:.9);
 const stroke=.25+.75*Math.max(0,Math.sin(b.phase));
 b.speed+=(forward*4.8*stroke-.23*b.speed*Math.abs(b.speed)-.16*b.speed)*dt;
 b.spin+=(turn*2.9*stroke-1.9*b.spin)*dt;b.heading+=b.spin*dt;
 const next={x:b.x,z:b.z,y:0};
 const correction=travel(next,Math.sin(b.heading)*b.speed*dt,Math.cos(b.heading)*b.speed*dt);
 if(ground(next.x,next.z)<-.22){b.x=next.x;b.z=next.z;b.heading+=correction}else b.speed*=-.24;
}
export function skiff(){
 const root=new T.Group(),oars=[];
 const sections=20,verts=[],colors=[];
 function vertex(i,j,side){const z=i/sections*3.8-1.9,curve=Math.sin(Math.PI*i/sections)**.66;
 return [side*(.035+curve*(.3+.43*j)), -.22+j*.63+(1-curve)*.29,z]}
 for(let i=0;i<sections;i++)for(const side of [-1,1])for(let k=0;k<5;k++){
 const a=vertex(i,k/5,side),b=vertex(i+1,k/5,side),c=vertex(i,(k+1)/5,side),d=vertex(i+1,(k+1)/5,side);
 const col=new T.Color(["#76533e","#ab7951","#bc8a5e","#59827d","#d6b68c"][k]);
 for(const v of [a,b,c,b,d,c]){verts.push(...v);colors.push(col.r,col.g,col.b)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 root.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 root.add(model(p=>{for(const z of [-.85,0,.9])p("box",0,.29,z,1.01,.09,.24,"#b58c62");for(let j=-2;j<=2;j++)p("box",j*.12,-.08,0,.108,.06,2.5,"#96714f")}));
 for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.65,.43,0);arm.add(model(p=>{p("rod",side*.35,0,0,.034,1.6,.034,"#bd9567",0,0,Math.PI/2);p("oval",side*1.23,0,0,.37,.036,.12,"#bb8b5e")}));root.add(arm);oars.push(arm)}
 return {root,oars}
}
