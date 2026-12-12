import { parkCycle, cycleExit } from "./cycling.js";
import { oceanTime } from "./waves.js";
// Taking a seat in a vehicle and leaving it again. The island session calls
// enter when the server grants a seat and exit when the seat is lost.
import { wheelPoint } from "./driving.js";
import { onboardPoint } from "./fleet.js";
import { startVehicleStep,startBasketStep } from "./actions.js";
import { ground } from "./island.js";

export function createBoarding(s,session){
  function enterVehicle(v,seat){
    const boarding=s.vehicle!==v;
    Object.assign(s,{vehicle:v,seat,driving:v.kind==="jeep",cycling:v.kind==="bike",rowing:v.kind==="boat",swimming:false,grounded:false,vx:0,vy:0,vz:0,camp:null});
    if(v.kind==="jeep"){s.jeep=v;if(seat===0 && Math.abs(v.speed)<.1)v.hold=true}
    if(v.kind==="balloon"){
      s.balloon=v;
      if(boarding)startBasketStep(s,true);
    }else{
      if(v.kind==="bike"){
        Object.assign(s,{bike:v,pitch:0,zoom:0,bikeLook:0,bikePace:0,bikeGrade:0,dismounting:false});
      }
      if(v.kind==="boat")s.boat=v;
      if(boarding){
        startVehicleStep(s,true);
        if(v.kind==="boat"){s.pitch=0;s.zoom=0}
      }else Object.assign(s,onboardPoint(v,seat),{facing:v.heading});
    }
    if(seat!==0)s.route=null;
  }
  function exitVehicle(lost=false,atExit=false){
    const v=s.vehicle;if(!v)return;
    const side=s.seat===0?-1:1;
    if(v.kind==="bike")parkCycle(v,oceanTime(s,performance.now()/1000));
    const outside=!atExit&&v.kind==="bike"?cycleExit(s):null;
    if(!lost)session().release();
    if(s.seat===0)v.speed=v.spin=v.vx=v.vz=0;
    Object.assign(s,{vehicle:null,seat:-1,dismounting:false,cycling:false,driving:false,riding:false,rowing:false,basketStep:null,vehicleStep:null,burner:false,route:null});
    if(atExit){
      s.swimming=s.y<(s.surface||0)-.7;
      s.grounded=!s.swimming;
      return;
    }
    Object.assign(s,outside||wheelPoint(v,side*(v.kind==="balloon"?2:1.65),0));
    s.y=ground(s.x,s.z);s.vx=s.vy=s.vz=0;s.grounded=false;
    s.y=Math.max(-.72,s.y);
  }
  return {enter:enterVehicle,exit:exitVehicle};
}
