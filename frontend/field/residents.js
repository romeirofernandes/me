import * as T from "three";
import {model} from "./landscape.js";
export function balloon(){
 const group=new T.Group(),verts=[],colors=[];
 const profile=[[2.6,.44],[3.25,.82],[4.4,1.88],[6,3.05],[7.7,3.62],[9.25,3.44],[10.55,2.65],[11.3,1.45],[11.55,.12]]
 for(let k=0;k<64;k++)for(let j=0;j<profile.length-1;j++){
 function point(i,row){const [y,r]=profile[row],a=i*Math.PI/32,rib=r*(1+.038*Math.sin(i*Math.PI/4)**2);return [rib*Math.cos(a),y,rib*Math.sin(a)]}
 const shade=(Math.floor(k/4)%3===0?'#f3ca83':Math.floor(k/4)%3===1?'#d86f47':'#b84537');
 const color=new T.Color(j===1||j===6?'#e9ac6c':shade).multiplyScalar(k%4===0?.86:1)
 for(const v of [point(k,j),point(k,j+1),point(k+1,j),point(k+1,j),point(k,j+1),point(k+1,j+1)]){verts.push(...v);colors.push(color.r,color.g,color.b)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 group.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 group.add(model(p=>{
 for(const side of [-1,1]){
 p('box',side*.7,.53,0,.09,.95,1.35,'#8c5b38');p('box',0,.53,side*.65,1.42,.95,.09,'#b57d4c')
 for(const z of [-.63,.63])p('rod',side*.62,1.95,z,.031,2.15,.031,'#4a453d',z*.11,0,-side*.085)
 for(let n=0;n<5;n++)p('box',0,.18+n*.18,side*.71,1.48,.035,.045,'#d0a571')
 }
 p('box',0,.08,0,1.4,.15,1.35,'#9b724d');p('rod',0,2.55,0,.24,.3,.24,'#463d3d');
 }))
 return group
}
export function traveler(){
 const root=new T.Group(),limbs=[]
 root.add(model(p=>{
 p('box',0,1.08,0,.53,.56,.33,'#548488');p('box',0,1.41,0,.48,.1,.38,'#cf7243');
 p('box',0,1.63,0,.38,.38,.32,'#dbab82');p('box',0,1.83,-.02,.44,.16,.38,'#57433c')
 p('box',0,1.86,.02,.64,.07,.58,'#c79e68');p('box',0,1.97,0,.43,.18,.39,'#b89768');
 p('box',0,1.14,-.23,.4,.47,.23,'#ac7349');p('box',0,1.29,-.35,.41,.12,.07,'#d3ad76');
 for(const x of [-.13,.13])p('box',x,1.07,-.358,.036,.3,.02,'#664834')
 }))
 for(const side of [-1,1])for(const arm of [false,true]){
 const pivot=new T.Group();pivot.position.set(side*(arm?.33:.15),arm?1.32:.82,0)
 pivot.add(model(p=>{p('box',0,arm?-.18:-.32,0,arm?.15:.21,arm?.36:.64,.2,arm?'#679397':'#515669');p('box',0,arm?-.4:-.71,.035,arm?.14:.22,.17,arm?.16:.31,arm?'#d7a882':'#584941')}))
 root.add(pivot);limbs.push({pivot,sign:side*(arm?-1:1)})
 }
 return {root,limbs}
}
export function wildlife(){
 const fish=model(p=>{p('oval',0,0,0,.11,.12,.32,'#e9e1c7');p('oval',0,.055,.07,.10,.085,.12,'#c66e3d');p('tetra',0,0,-.32,.13,.12,.15,'#ddd8bb')})
 const jelly=model(p=>{p('oval',0,.34,0,.48,.28,.47,'#afbcf6');for(let j=0;j<7;j++){const a=j*.9;p('rod',Math.sin(a)*.24,-.16,Math.cos(a)*.23,.027,.83,.024,'#97dcd6',Math.sin(a)*.17)}})
 const sail=model(p=>{p('oval',0,.3,0,3,.65,1.15,'#744834');p('rod',0,2.8,0,.07,5,.07,'#7c644a');p('tetra',.65,2.8,0,1.5,2.2,.085,'#f5edd5',0,0,-.25)})
 return {fish,jelly,sail}
}
