import {bicycles,parkCycle} from "./cycling.js";
import {motorpool} from "./motorpool.js";
import {parkJeep} from "./driving.js";
import {ground} from "./island.js";
import {course,plotPoint} from "./places.js";
import {bearingChange,radius} from "./planet.js";

export function createFleet(){
  const places=[
    ...bicycles.map(c=>[c.id,"bike",c.x,c.z,c.heading]),
    ...motorpool.map(c=>[c.id,"jeep",c.x,c.z,c.heading]),
    ["reed","boat",12,74,1.57],["heron","boat",20,71,2.35],["tern","boat",4,76,-1.57],
    ["amber","balloon",-10,11,0],["saffron","balloon",-24,14,0],["copper","balloon",-19,-2,0],
  ];
  const fleet=Object.fromEntries(places.map(([id,kind,x,z,heading])=>[id,{
    id,kind,x,z,heading,y:kind==="boat"?0:ground(x,z),seats:Array(kind==="boat"||kind==="bike"?1:2).fill(null),
    temp:354,vy:0,vx:0,vz:0,speed:0,spin:0,phase:0,steer:0,pitch:0,roll:0,heave:0,
  }]));
  for(const bike of bicycles){const v=fleet[bike.id];v.name=bike.name;parkCycle(v)}
  for(const car of motorpool){const v=fleet[car.id];v.name=car.name;v.revision=0;parkJeep(v)}
  return fleet;
}

export function onboardPoint(v,seat){
  if(v.kind==="bike")return {x:v.x,z:v.z,y:v.y+.233};
  const jeep=v.kind==="jeep", side=v.kind==="boat"?0:(seat===0?-1:1)*(jeep?.43:.41);
  const forward=v.kind==="boat"?0:.16, h=v.heading, scale=1+v.y/radius;
  return {...plotPoint(v,(side*Math.cos(h)+forward*Math.sin(h))/scale,
    (forward*Math.cos(h)-side*Math.sin(h))/scale),y:v.y+(jeep?.47:v.kind==="boat"?v.heave:.30)};
}

// Controls and steering are relative to the vehicle centre. At a pole a
// seat just 40 cm away can already be on a very different meridian.
export function seatTurn(v,p){
  return v&&(v.kind==="jeep"||v.kind==="balloon")?bearingChange(v.x,v.z,p.x,p.z):0;
}

export function separate(a,b,distance,tie=1){
  if(Math.abs(a.z-b.z)>distance+1 || a.y>b.y+1.7 || b.y>a.y+1.7)return false;
  const q=course(b,a), reach=distance/(1+Math.max(0,a.y)/radius);
  if(q.distance>=reach)return false;
  const angle=q.distance>.0001?q.bearing:tie;
  Object.assign(a,plotPoint(b,reach*Math.sin(angle),reach*Math.cos(angle)));
  return true;
}
