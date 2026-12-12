import {assembly} from "./assembly.js";
import {axles} from "./driving.js";

// Beyond the yard, keep the silhouette, seat colour, grille, roll bars,
// spare, roof and rear luggage in one draw. The close rig handles suspension.
export function distantJeep(spec){
  const a=assembly(),{paint,trim,seat}=spec,rubber=0x30322e,metal=0x434940;
  const roof=spec.id==="survey"||spec.id==="alpine",height=roof?2.29:1.91;
  const canvas=spec.id==="alpine"?0x545e60:0xab9c7d;
  a.box(0,.561,0,1.76,.286,3.476,metal);
  a.box(0,.754,-.22,1.78,.165,2.83,paint);
  a.box(0,1.045,1.079,1.532,.59,1.34,paint);
  a.box(0,1.048,1.758,1.382,.478,.042,paint);
  a.box(0,.641,1.854,1.96,.151,.189,metal);
  a.box(0,1.05,-1.127,1.764,.566,1.015,paint);
  a.rod([.22,1.101,-1.57],[.22,1.101,-1.929],.4,rubber,.4,16);
  a.rod([.22,1.101,-1.923],[.22,1.101,-1.945],.223,trim,.223,12);
  for(let row=-3;row<=3;row++)a.box(row*.142,1.05,1.784,.074,.349,.017,0x323630);
  for(const sign of [-1,1]){
    const x=sign*.837;
    a.box(x,.987,1.16,.386,.159,.905,paint);
    a.box(x,1.03,-1.11,.386,.124,.905,paint);
    a.box(x,.697,-.075,.402,.082,1.061,trim);
    a.box(sign*.655,1.041,-1.647,.18,.087,.031,0xb64830);
    a.rod([sign*.61,1.18,1.73],[sign*.61,1.18,1.848],.12,0xe7dabb,.12,10);
    a.rod([x,1.067,.418],[x,1.918,.248],.043,trim,.043,5);
    a.rod([x,1.228,-1.388],[x,height,-.746],.051,metal,.051,5);
    a.rod([x,height,-.746],[x,.822,-.697],.053,metal,.053,5);
    a.box(sign*.437,1.107,-.54,.614,.61,.147,seat,-.18);
    a.box(sign*.437,.878,-.201,.613,.158,.625,seat);
    a.box(sign*1.006,1.491,.281,.214,.163,.073,trim);
    if(roof)a.rod([x,1.918,.248],[x,height,.248],.042,trim,.042,5);
  }
  a.box(0,1.918,.248,1.725,.082,.08,trim);
  a.box(0,height,-.746,1.741,.087,.083,metal);
  if(roof)a.box(0,height+.06,-.191,1.819,.107,1.635,canvas);
  if(spec.id==="survey"||spec.id==="courier"){
    for(const x of [-.32,.32])a.box(x,1.394,-1.12,.571,.21,.466,0x967459);
  }else a.rod([-.54,1.355,-1.25],[.54,1.355,-1.25],.113,trim,.113,8);
  for(const [x,z] of axles){
    const sign=Math.sign(x);
    a.rod([x-sign*.157,.423,z],[x+sign*.157,.423,z],.413,rubber,.413,16);
    a.rod([x+sign*.15,.423,z],[x+sign*.192,.423,z],.221,trim,.216,12);
    a.rod([x+sign*.19,.423,z],[x+sign*.218,.423,z],.128,paint,.111,8);
  }
  const body=a.mesh();
  body.name="distantJeep";
  return body;
}
