import * as T from "three";
import { assembly } from "./assembly.js";
import { firelight } from "./firelight.js";

const brass=0xe0ab64,ash=0x292525,oak=0x754733,amber=0xa26b43;
const stone=[0x947768,0x7c624f,0xa78575,0x775c54,0x9a7b63];
const iron=0x383033;

function mantel(a){
  // A brass clock and two candle sticks on a carved oak mantel.
  a.box(0,1.57,-.019,1.92,.136,.879,oak);
  a.box(0,1.649,-.019,1.96,.038,.91,amber);
  a.box(0,1.491,-.02,1.787,.061,.781,0x4c3528);
  a.box(0,1.727,-.226,.628,.117,.237,oak);
  a.box(0,1.867,-.226,.447,.217,.192,amber);
  a.rod([0,1.976,-.355],[0,1.976,-.134],.236,oak,.236,22);
  a.rod([0,1.976,-.382],[0,1.976,-.353],.193,0xffe6b0,.193,22);
  a.loop(0,1.976,-.382,.189,.016,brass);
  for(let j=0;j<12;j++){
    const t=j*Math.PI/6;
    a.box(.151*Math.sin(t),1.976+.151*Math.cos(t),-.385,.009,.028,.009,iron,0,0,-t);
  }
  for(const s of [-1,1]){
    a.box(s*.182,1.836,-.34,.044,.17,.034,brass);
    a.rod([s*.655,1.659,-.17],[s*.655,1.722,-.17],.091,brass,.035);
    a.rod([s*.655,1.72,-.17],[s*.655,1.856,-.17],.025,brass,.055);
    a.rod([s*.655,1.847,-.17],[s*.655,2.066,-.17],.043,0xf6d79e,.04);
    a.rod([s*.655,2.066,-.17],[s*.655,2.097,-.17],.005,ash);
  }
  a.oval(0,1.976,-.417,.019,.019,.012,brass,7);
}

function grate(a){
  a.box(0,.332,.02,1.08,.071,.453,ash);
  for(const side of [-1,1]){
    const x=side*.458;
    a.box(x,.379,-.274,.035,.285,.036,iron);
    a.oval(x,.54,-.274,.039,.051,.039,brass,7);
    a.box(x,.278,-.009,.047,.059,.52,iron);
  }
  for(let i=-4;i<=4;i++){
    a.box(i*.097,.38,-.264,.013,.222,.019,iron);
  }
  for(const y of [.29,.459])a.box(0,y,-.274,.949,.029,.037,iron);
  for(let i=0;i<4;i++){
    const z=i<2?-.139:.111;
    const x=(i%2?1:-1)*.2;
    a.rod([x-.225,.382+.065*(i%2),z-.005],[x+.225,.425+.018*(i%3),z-.083],.073,0x4e362a,.059,8);
  }
}

let shared;
function masonry(){
  if(shared)return shared.clone();
  const a=assembly();
  a.box(0,.133,-.115,1.85,.152,.999,0x69564f);
  for(let j=0;j<6;j++)a.box((j-2.5)*.313,.219,-.131,.304,.053,1.039,stone[j%5]);
  a.box(0,.767,.28,1.56,1.221,.16,ash);
  for(let row=0;row<7;row++){
    for(let j=0;j<5;j++){
      a.box((j-2)*.289+(row%2)*.09,.297+row*.156,.189,.277,.149,.041,
        [0x492927,0x5e3630,0x56322e][(j+row)%3]);
    }
    for(const s of [-1,1]){
      a.box(.708*s,.356+row*.166,0,.285,.16,.692,stone[(row+(s>0?1:3))%5]);
      a.box(.664*s,.343+row*.166,-.346,.208,.147,.091,stone[(row+(s>0?1:3)+1)%5]);
    }
  }
  // Wedge-shaped stones line the arch, with a deeper central keystone.
  for(let i=0;i<15;i++){
    const t=(i/14-.5)*2.88;
    a.box(.631*Math.sin(t),.948+.377*Math.cos(t),-.356,.14,i===7?.341:.241,.163,
      stone[(3*i)%5],0,0,-t*.91);
  }
  a.box(0,1.402,.024,1.669,.162,.653,stone[0]);
  for(let row=0;row<8;row++){
    const width=Math.max(.86,1.58-row*.153);
    for(let j=0;j<4;j++){
      a.box((j-1.5)*width*.25,1.739+row*.176,.131,width*.25-.008,.17,.531,stone[(j*3+row)%5]);
    }
  }
  a.box(0,5.493,.095,.87,4.441,.613,0x865e4d);
  for(let i=0;i<22;i++){
    a.box(0,3.391+i*.19,-.217,.882,.012,.035,0x634a3e);
    a.box(i%2?-.132:.113,3.486+i*.19,-.213,.011,.191,.037,0x634a3e);
  }
  grate(a);mantel(a);
  shared=a.mesh();
  return shared;
}

export function fireplace(solid,winter){
  const root=new T.Group(),stonework=masonry();
  root.position.set(-1.92,0,3.952);
  solid(-1.92,3.952,1.735,.753,3.01);
  solid(-1.92,4.073,.87,.554,3.15,3.26);
  root.add(stonework);
  const fire=firelight();
  fire.flame.position.set(0,.832,-.076);
  fire.flame.scale.set(.91,.675,.392);
  fire.plume.position.set(0,8.53,-.23);
  fire.plume.scale.set(1.45,.59,1.45);
  root.add(fire.flame,fire.plume);

  const embers=assembly();
  for(let i=0;i<31;i++){
    const t=i*1.237;
    embers.oval(.427*Math.sin(t),.372+.066*Math.sin(t*3),-.141+.113*Math.cos(t),.049,.021,.037,
      [0xfb631b,0xffb72b,0xbc2921][i%3],5);
  }
  for(const side of [-1,1])embers.oval(side*.655,2.134,-.17,.019,.047,.021,0xffdf99,7);
  const coals=embers.mesh(new T.MeshBasicMaterial({vertexColors:true}));
  coals.userData.noShadow=true;
  root.add(coals);
  const hands=[.106,.145].map(length=>{
    const hand=new T.Mesh(new T.BoxGeometry(.015,length,.012).translate(0,length*.5,0),
      new T.MeshBasicMaterial({color:iron}));
    hand.position.set(0,1.976,-.397);
    hand.userData.noShadow=true;
    root.add(hand);
    return hand;
  });
  if(winter){
    const a=assembly();
    for(const s of [-1,1]){
      const x=s*.642,c=s<0?0xb33232:0x48735a;
      a.loop(x,1.487,-.49,.063,.012,brass);
      a.box(x,1.441,-.49,.235,.111,.104,0xffedd1,0,0,.11*s);
      a.box(x+.035*s,1.262,-.481,.177,.316,.083,c,0,0,.231*s);
      a.oval(x+.014*s,1.112,-.481,.149,.098,.069,c,9);
      a.oval(x-.087*s,1.112,-.492,.074,.089,.072,0xf3e3c4,9);
      for(const angle of [0,Math.PI/3,-Math.PI/3])a.box(x+.024*s,1.288,-.529,.016,.098,.01,0xdfd3bc,0,0,angle);
    }
    root.add(a.mesh());
  }
  function update(time,hour,distance,quality){
    fire.clock.value=time;
    fire.samples.value=quality.fireSamples;
    fire.flame.visible=coals.visible=distance<14;
    fire.plume.visible=distance>6.8;
    coals.material.color.setScalar(.84+.14*Math.sin(time*11.12));
    hands[0].rotation.z=-hour*Math.PI/6;
    hands[1].rotation.z=-hour*2*Math.PI;
  }
  return {root,update};
}
