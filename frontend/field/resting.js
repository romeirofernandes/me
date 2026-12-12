import {campSeat,course,houses,plotPoint} from "./places.js";
import {ground} from "./island.js";

function point(origin,east,north,lift){
  const p=plotPoint(origin,east,north);
  return {...p,y:ground(p.x,p.z)+lift};
}

// The chair clip places the hips behind its root. These marks put the
// hips on the log and leave enough elbow room to reach the fire.
export const logPlaces=[0,-.72,.72].map(east=>point(campSeat,east,.5,.045));
export const offLog=point(campSeat,0,-.72,0);
export const beds=new Map(houses.map(h=>[h,{
  sides:[.32,1.28].map((east,i)=>({name:i?"right":"left",east,...point(h,east,2.85,4.08)})),
  exit:point(h,-.65,2.1,3.26)
}]));

export function available(spots,people,mode){
  return spots.filter(spot=>people.every(p=>p.mode!==mode||course(spot,p).distance>.57));
}

export function restingArea(p){
  if(p.mode==="sit"&&course(p,campSeat).distance<3)return {sides:logPlaces,exit:offLog};
  if(p.mode==="sleep"){
    for(const [h,bed] of beds)if(Math.abs(h.z-p.z)<6&&course(p,bed.sides[0]).distance<2.4)return bed;
  }
}
