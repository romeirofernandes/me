import * as T from "three";
import {cabinPose} from "./jet-transfer.js";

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
    const grip=pose.hand*(far?1:1-smooth(u,.48,.63));
    if(grip>0){
      target.set(side*.393,.389,far?1.281:.786);
      actor.reachOar(i,jet.localToWorld(target),grip,10);
    }
    const folded=smooth(u,.684,.821);
    if(folded>0)actor.reachOar(i,jet.localToWorld(target.set(i?.238:-.238,.181,1.024)),folded,10);
    // Plant the leading boot on the footplate. Bring the other over the
    // sill after shifting weight, with both knees tucked inside on descent.
    const lift=smooth(u,far?.221:.323,far?.347:.482);
    const over=smooth(u,far?.357:.465,far?.605:.712);
    const lower=smooth(u,far?.535:.623,.812);
    const weight=smooth(u,.151,.235);
    if(weight<=0)continue;
    const x=mix(mix(side*1.087,side*.65,lift),i?.167:-.167,over);
    const y=mix(-.594,-.162,lift)+.76*over-.719*lower+.097*Math.sin(Math.PI*lift);
    target.set(x,y,mix(far?1.386:1.101,1.13,over));
    actor.reachFoot(i,jet.localToWorld(target),weight,true);
  }
}

// Keep the explorer and sliding canopy together in the frame and ease
// back to the exact on-foot framing before returning camera control.
export function pilotView(s,aspect,first){
  const f=s.flight;
  if(!f||first||s.zoom>0)return;
  const step=f.transfer,q=f.final;
  if(!step&&!q&&(!f.departing||!f.side))return;
  const side=f.side||-1,portrait=Math.min(1,aspect*1.24);
  const lift=step?0:q?1-smooth(q.elapsed/q.duration,.14,.9):smooth(s.y,f.departureHeight??8,23);
  const walking=step?1-smooth(step.progress,0,.39):0;
  const look=-side*1.36;
  const yaw=step?turn(s.yaw+look,s.yaw+step.view,walking):
    q?turn(q.yaw,q.yaw+q.turn+look,1-lift):s.yaw+look*(1-lift);
  const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
  const offset=step?step.x*walking:0,along=step?step.z*walking:0;
  return {yaw,x:offset*cs+along*sn,z:offset*sn-along*cs,
    height:mix(.524,1.41,lift)+walking*(.236+(step?.height||0)),
    back:mix(mix(6.28/Math.min(1,aspect),(9.45+f.speed*.046)/portrait,lift),5.1,walking),
    pitch:mix(mix(-.247,-.58,lift),-.18+(step?.pitch||0),walking)};
}
