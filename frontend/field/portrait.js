import * as T from "three";
import {assembly} from "./assembly.js";

// Cross sections from chin to crown. The jaw sits forward of the neck,
// while the brow and cheekbones frame a shallow recess around each eye.
const contours=[
  [-.006,.025,.037,.063],[.005,.074,.081,.042],[.024,.112,.115,.022],
  [.055,.139,.136,.011],[.085,.156,.148,.002],[.117,.167,.151,.001],
  [.139,.171,.153,0],[.166,.172,.15,0],[.193,.174,.155,0],
  [.219,.174,.158,-.002],[.264,.17,.157,-.006],[.301,.157,.145,-.007],
  [.338,.121,.113,-.009],[.363,.062,.06,-.01],[.37,.001,.001,-.01]
];
export function portrait(skull,who){
  const a=assembly(),skin=new T.Color(who.skin),hair=new T.Color(who.hair);
  const flush=skin.clone().multiply(new T.Color(1.22,.61,.54));
  const rings=contours.flatMap((row,i)=>i>0&&i<8
    ? [row.map((value,j)=>(value+contours[i-1][j])*.5),row] : [row]);
  a.shell(rings,40,([y,w,d,z0],u)=>{
    const x=w*Math.sin(u),front=Math.cos(u);
    const spot=(cx,cy,rx,ry)=>Math.exp(-(((Math.abs(x)-cx)/rx)**2+((y-cy)/ry)**2));
    const cheek=spot(.093,.116,.047,.036),socket=spot(.061,.162,.046,.025);
    const bridge=spot(0,.137,.024,.052),tip=spot(0,.113,.027,.021);
    const z=z0+d*front+Math.max(front,0)*(.01*cheek-.009*socket+.022*bridge+.031*tip);
    const warm=front>0?.62*cheek+.43*tip:0;
    const shade=1-.2*socket-.19*T.MathUtils.smoothstep(y,.20,.29)-.17*(1-T.MathUtils.smoothstep(y,0,.058));
    const color=skin.clone().lerp(flush,warm).multiplyScalar(shade);
    if(who.face==="beard"){
      const edge=.036+.093*(1-Math.max(0,front)**5);
      color.lerp(hair,1-T.MathUtils.smoothstep(y-edge,-.017,.017));
    }
    return [x,y,z,color];
  });
  for(const s of [-1,1]){
    a.oval(s*.166,.142,-.004,.028,.046,.024,skin,12);
    a.oval(s*.178,.144,.012,.009,.024,.009,flush,9);
    a.oval(s*.014,.105,.176,.007,.003,.004,skin.clone().multiplyScalar(.48),7);
    const brow=who.glasses?0x776054:who.hair;
    const path=[[.027,.202,.153],[.05,.211,.149],[.072,.211,.14],[.096,.2,.128]];
    for(let i=1;i<path.length;i++){
      const point=([x,y,z])=>[x*s,y,z];
      a.rod(point(path[i-1]),point(path[i]),i===1?.006:.009,brow,i===3?.003:.009,8);
    }
    if(who.face==="clean"){
      for(const [x,y,z] of [[.077,.127,.145],[.094,.132,.137],[.088,.119,.14],[.106,.122,.13]])
        a.oval(s*x,y,z,.003,.003,.003,skin.clone().multiplyScalar(.56),6);
    }
  }
  if(who.face==="beard"){
    for(const sign of [-1,1])
      a.oval(sign*.152,.126,.054,.018,.057,.028,hair,11);
  }
  if(who.face!=="clean"){
    for(const s of [-1,1]){
      const tuft=new T.SphereGeometry(1,14,9).scale(.039,.013,.014)
        .rotateZ(-s*.25).rotateY(s*.23).translate(s*.032,.085,.153);
      a.add(tuft,hair);
    }
    if(who.glasses)a.oval(0,.019,.118,.042,.033,.021,hair,12);
  }
  skull.add(a.mesh());
}
