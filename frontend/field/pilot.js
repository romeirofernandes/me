import * as T from "three";
import {ground} from "./island.js";
import {cabinPose,gearHeight} from "./jet-transfer.js";

const mount=new T.Matrix4(),frame=new T.Matrix4(),target=new T.Vector3();
const {smoothstep:smooth,lerp:mix}=T.MathUtils;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

export function posePilot(actor,jet,step){
  const root=actor.root,pose=cabinPose(step);
  root.visible=pose.visible;
  if(!pose.visible)return;
  jet.updateWorldMatrix(true,false);
  root.parent.updateWorldMatrix(true,false);
  mount.makeRotationY(pose.facing).setPosition(pose.x,pose.y,pose.z);
  frame.copy(root.parent.matrixWorld).invert().multiply(jet.matrixWorld).multiply(mount);
  frame.decompose(root.position,root.quaternion,root.scale);
  const side=step.side,u=step.progress;
  for(const i of [0,1]){
    const far=(i?1:-1)!==side;
    // Hands brace on the coaming, then release it as the shoulders turn.
    const grip=pose.hand*(far?1-smooth(u,.467,.63):1);
    if(grip>0){
      target.set(side*.393,.389,far?.941:mix(1.37,.832,smooth(u,.524,.679)));
      actor.reachOar(i,jet.localToWorld(target),grip,10);
    }
    const folded=smooth(u,.668,.782);
    if(folded>0)actor.reachOar(i,jet.localToWorld(target.set(i?.122:-.122,.129,1.121)),folded,10);
    // Plant the leading boot on the footplate. Bring the other over the
    // sill after shifting weight, with both knees tucked inside on descent.
    const weight=smooth(u,.187,.246);
    if(weight<=0)continue;
    const up=smooth(u,far?.24:.313,far?.314:.421);
    const plant=smooth(u,far?.267:.338,far?.332:.437);
    const lift=smooth(u,far?.431:.479,far?.553:.624);
    const across=smooth(u,far?.507:.568,far?.614:.682);
    const lower=smooth(u,far?.578:.645,.816);
    const x=mix(mix(side*1.012,side*.697,plant),i?.156:-.156,across);
    const y=mix(-.588,-.14,up)+.117*Math.sin(Math.PI*up)+.718*lift-.724*lower;
    target.set(x,y,mix(far?1.092:1.384,.962,across));
    actor.reachFoot(i,jet.localToWorld(target),weight,true);
  }
}

// Look down far enough to see over the gauges on a tall phone. Ease
// back to the horizon as the wheels settle, following the same arc up
// if the pilot goes around and the ground gets further away again.
export function cockpitPitch(s,aspect){
  const f=s.flight;
  const cruise=-.49-.229*(1-smooth(aspect,.59,1.57));
  if(!f.final&&!f.departing)return cruise;
  const clearance=s.y-(f.final?.floor??(ground(s.x,s.z)+gearHeight));
  return mix(-.116,cruise,smooth(clearance,.08,8.6));
}

export function flightDistance(speed,framing){
  return (9.45+speed*.046)/Math.min(1,framing*1.26);
}

// Keep the explorer and raised canopy together in the frame and ease
// back to the exact on-foot framing before returning camera control.
export function pilotView(s,framing,first){
  const f=s.flight;
  if(!f||first||s.zoom>0)return;
  const step=f.transfer;
  if(!step&&!f.viewSide)return;
  const orbit=smooth(Math.abs(f.viewSide),0,1);
  const lift=step?0:1-orbit;
  const walking=step?1-smooth(step.progress,0,.39):0;
  // The jet yaw is already transported into the current tangent frame.
  const look=s.yaw-1.36*Math.sign(f.viewSide)*orbit;
  const yaw=step?turn(look,s.yaw+step.view,walking):look;
  const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
  // Pull in as the wheels settle. A portrait camera far enough back to
  // include both wingtips would swing through the trees around the Studio.
  const tight=1-smooth(framing,.45,.95);
  const pullback=mix(lift,lift*lift,tight);
  const offset=step?step.x*walking:0;
  const along=mix(.73*tight*orbit,step?.z??0,walking);
  return {yaw,x:offset*cs+along*sn,z:offset*sn-along*cs,
    height:mix(mix(.524,1.41,lift),1.55-gearHeight+(step?.height||0),walking),
    back:mix(mix(6.28+.62*tight,flightDistance(f.speed,framing),pullback),5.1,walking),
    pitch:mix(mix(-.247,-.58,lift),-.18+(step?.pitch||0),walking)};
}
