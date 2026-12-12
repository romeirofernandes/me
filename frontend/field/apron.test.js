import test from "node:test";
import assert from "node:assert/strict";
import {startVehicleStep,advanceVehicleStep} from "./actions.js";
import {moorings,roomPoint} from "./places.js";
import {jetHeading,jetContact,groundJets,gearHeight,jetAtPad,onApron,fromApron} from "./jet-transfer.js";
import {parkCycle,pedal,cycleExit} from "./cycling.js";
import {drive,parkJeep,wheelPoint} from "./driving.js";
import {cameraReach} from "./follow-camera.js";
import {createFleet} from "./fleet.js";
import {ground} from "./island.js";
import {bearingChange} from "./planet.js";

function nearJet(pad,x,z,turn=0){
  const p=onApron(pad,x,z);
  return {...p,y:ground(p.x,p.z),heading:jetHeading(pad)+bearingChange(pad.x,pad.z,p.x,p.z)+turn};
}

test("a pad keeps one solid jet while pilots take turns, but a flyover has no footprint",()=>{
  for(const [i,pad] of moorings.entries()){
    const peer={...pad,mode:"jet",gearDown:true,y:ground(pad.x,pad.z)+gearHeight};
    const visitors=new Map([["pilot",peer]]);
    assert.deepEqual(groundJets(null,visitors),[pad]);
    visitors.set("friend",{mode:"walk",parked:i});
    assert.deepEqual(groundJets(pad,visitors),[pad]);
    visitors.delete("friend");
    peer.y=28;
    assert.equal(jetAtPad(peer,pad),false);
    assert.deepEqual(groundJets(null,visitors),[]);
  }
});

test("the chase camera and dismounts clear a visitor's parked airframe at every latitude",()=>{
  for(const [i,pad] of moorings.entries()){
    const fleet=createFleet(),visitors=new Map([["peer",{...nearJet(pad,-5,0),parked:i}]]);
    const p=nearJet(pad,2.34,1.1);
    const eye={x:0,y:ground(pad.x,pad.z)+.92,z:0};
    const end={...eye,x:-4*Math.cos(p.heading),z:-4*Math.sin(p.heading)};
    assert.equal(cameraReach(p,eye,end),1);
    const reach=cameraReach({...p,visitors},eye,end);
    assert.ok(reach>.2&&reach<.45);
    const bike=Object.assign(fleet.kingfisher,nearJet(pad,1.36,.94));
    parkCycle(bike);
    const exit=cycleExit({vehicle:bike,fleet:{bike},visitors});
    assert.equal(exit.side,1);
    assert.equal(jetContact(exit,pad),false);
    const car=Object.assign(fleet.jeep,nearJet(pad,2.62,.5));
    parkJeep(car);
    const s={...car,vehicle:car,seat:0,visitors,yaw:car.heading,facing:car.heading};
    startVehicleStep(s,false);
    assert.notEqual(s.vehicleStep.path[0].along,0);
    assert.ok(advanceVehicleStep(s,5,0));
    assert.equal(jetContact(s,pad),false);
  }
});

test("both tyres and bumpers stop at an occupied pad and can back out again",()=>{
  for(const [i,pad] of moorings.entries()){
    const visitors=new Map([["peer",{...nearJet(pad,-5,0),parked:i}]]);
    for(const occupied of [true,false]){
      const fleet=createFleet();
      const pilots=occupied?visitors:new Map(),pads=groundJets(null,pilots);
      const bike=Object.assign(fleet.kingfisher,nearJet(pad,0,5.2,Math.PI));
      parkCycle(bike);
      // Drive between the landing lamps from chart north, not across a post.
      const h=jetHeading(pad);
      const car=Object.assign(fleet.jeep,nearJet(pad,-5.9*Math.sin(h),5.9*Math.cos(h),Math.PI-h));
      parkJeep(car);
      function move(frames,gas){
        for(let n=0;n<frames;n++){
          pedal(bike,gas,0,false,1/60,n/60,[],pilots);
          drive(car,gas,0,false,1/60,null,n/60,pads);
        }
      }
      move(120,1);
      const stop=fromApron(pad,bike).z,bumper=roomPoint(pad,car.x,car.z)[1];
      if(!occupied){
        assert.ok(stop<0 && bumper<0);
        continue;
      }
      assert.ok(stop>4.14&&stop<4.28);
      assert.ok(bumper>2.3 && bumper<5.1);
      const wheel=wheelPoint(bike,0,.59);
      assert.equal(jetContact({...wheel,y:bike.y},pad,.29),false);
      move(75,-1);
      assert.ok(fromApron(pad,bike).z>stop+1);
      assert.ok(roomPoint(pad,car.x,car.z)[1]>bumper+2);
    }
  }
});
