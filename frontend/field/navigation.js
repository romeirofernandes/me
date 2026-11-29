import {ground} from './island.js';
import {course,destinations} from './places.js';
import {circuit,travel} from './planet.js';
export function flyRoute(s,dt){
 const b=s.balloon,route=s.route,{distance,bearing}=course(b,route);
 const floor=Math.max(0,ground(b.x,b.z)),landing=Math.max(0,ground(route.x,route.z));
 const target=Math.max(floor,landing)+Math.min(14,distance*.72);
 const desired=Math.min(s.cruise,Math.sqrt(distance*3),Math.max(0,b.y-floor)*2.5+.1);
 b.vy+=(Math.max(-3,Math.min(3,(target-b.y)*.68))-b.vy)*(1-Math.exp(-dt*2.1));
 b.y=Math.max(floor,b.y+b.vy*dt);b.vx+=(Math.sin(bearing)*desired-b.vx)*(1-Math.exp(-dt*2));b.vz+=(Math.cos(bearing)*desired-b.vz)*(1-Math.exp(-dt*2));
 travel(b,b.vx*dt,b.vz*dt);s.burner=b.vy>.1;
 if(distance<.45&&Math.abs(b.y-landing)<.6){Object.assign(b,{x:route.x,z:route.z,y:landing,vx:0,vy:0,vz:0,temp:349});s.route=null;s.burner=false}
 Object.assign(s,{x:b.x,z:b.z,y:b.y+.3});
}
export function chart(s){
 const c=document.querySelector("#chart"),g=c.getContext("2d"),w=c.width,h=c.height,base=document.createElement("canvas");base.width=w;base.height=h;
 const bg=base.getContext("2d"),img=bg.createImageData(w,h);
 const px=x=>(x/circuit+.5)*w,py=z=>(.5-z/(circuit/2))*h;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const z=(.5-j/h)*circuit/2,y=ground((i/w-.5)*circuit,z);
 const rgb=y<0?[47,84,95]:Math.abs(z)>74?[208,225,219]:y<1?[194,176,130]:[114+y*2,143+y,105];img.data.set([...rgb,255],(i+j*w)*4)}
 bg.putImageData(img,0,0);
 const sel=document.querySelector("#destination"),speed=document.querySelector("#speed"),status=document.querySelector("#route-status");
 destinations.forEach((d,i)=>sel.add(new Option(d.name,i)));sel.selectedIndex=1;
 const set=()=>{s.route=destinations[Number(sel.value)];s.balloon.vx??=0;s.balloon.vz??=0;document.querySelector("#atlas").open=false};
 document.querySelector("#plot").onclick=set;document.querySelector("#cancel-route").onclick=()=>{s.route=null};speed.oninput=()=>{s.cruise=Number(speed.value);document.querySelector("#knots").textContent=s.cruise+" m/s"};
 c.onclick=e=>{const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*w,y=(e.clientY-b.top)/b.height*h;let best=0;destinations.forEach((d,i)=>{if(Math.hypot(px(d.x)-x,py(d.z)-y)<Math.hypot(px(destinations[best].x)-x,py(destinations[best].z)-y))best=i});sel.value=best;document.querySelector("#atlas").open=true};
 return ()=>{g.drawImage(base,0,0);if(s.route){const p={...s.balloon};g.strokeStyle="#f8cf83";g.setLineDash([4,3]);g.beginPath();g.moveTo(px(p.x),py(p.z));for(let i=0;i<100;i++){const {distance,bearing}=course(p,s.route);if(distance<1)break;const prev=p.x;travel(p,Math.sin(bearing)*Math.min(distance,2.8),Math.cos(bearing)*Math.min(distance,2.8));g[Math.abs(prev-p.x)>circuit/2?"moveTo":"lineTo"](px(p.x),py(p.z))}g.stroke();g.setLineDash([])}
 for(const d of destinations){g.fillStyle=d===s.route?"#ffbc68":"#f1ebca";g.fillRect(px(d.x)-2,py(d.z)-2,4,4)}
 if(!s.riding){
   const x=px(s.balloon.x),y=py(s.balloon.z);
   g.fillStyle="#ffc477";g.strokeStyle="#60412e";g.beginPath();g.arc(x,y-3,3.5,0,Math.PI*2);g.fill();g.stroke();
   g.fillRect(x-1.5,y+.5,3,2);
 }
 g.save();g.translate(px(s.x),py(s.z));g.rotate(s.yaw);g.beginPath();g.moveTo(0,-6);g.lineTo(4,5);g.lineTo(0,3);g.lineTo(-4,5);g.closePath();g.fillStyle="white";g.fill();g.strokeStyle="#293f44";g.stroke();g.restore();
 status.textContent=s.route?s.route.name+" · "+Math.ceil(course(s.balloon,s.route).distance)+" m"+(s.riding?"":" · Balloon "+Math.ceil(course(s,s.balloon).distance)+" m away"):"";
 }
}
