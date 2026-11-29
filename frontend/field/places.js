import {radius,wrap} from './planet.js';
export const houses=[
 {name:"Studio",x:1,z:1,tone:"#b97052",collection:"projects"},
 {name:"Harbour archive",x:145,z:-12,tone:"#668688",collection:"experience"},
 {name:"Exhibition hall",x:-91,z:-22,tone:"#b99a65",collection:"achievements"},
 {name:"North lodge",x:88,z:80,tone:"#9b4b42",winter:true},
 {name:"South lodge",x:-65,z:-80,tone:"#4d766a",winter:true}
];
export const destinations=[{name:"Balloon meadow",x:-10,z:11},{name:"Koi pond",x:18,z:5},...houses.map(h=>({...h,z:h.z-4.2})),{name:"Lighthouse",x:24,z:55},{name:"Jetty",x:6,z:69}];
export function course(from,to){
 const a=from.z/radius,b=to.z/radius,dl=wrap(to.x-from.x)/radius;
 const e=Math.cos(b)*Math.sin(dl),n=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(dl);
 return {bearing:Math.atan2(e,n),distance:radius*Math.atan2(Math.hypot(e,n),Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(dl))}
}
export const solids=[];
export function obstacle(x,z,y,w,d,h){solids.push({x,z,y,w,d,h})}
export function offsets(h,x,z){return [wrap(x-h.x)*Math.cos(h.z/radius),(z-h.z)]}
export function insideHouse(x,z){return houses.find(h=>{const [a,b]=offsets(h,x,z);return Math.abs(a)<3.3&&Math.abs(b)<2.85})}
export function resolveBody(s,r=.28,height=1.78){
 for(const o of solids){
 if(s.y+height<o.y||s.y>o.y+o.h)continue;
 const [x,z]=offsets(o,s.x,s.z),px=o.w/2+r-Math.abs(x),pz=o.d/2+r-Math.abs(z);
 if(px<=0||pz<=0)continue;
 if(px<pz){s.x=wrap(s.x+(Math.sign(x)||1)*px/Math.max(.05,Math.cos(o.z/radius)));s.vx=0}
 else{s.z+=(Math.sign(z)||1)*pz;s.vz=0}
 }
}
