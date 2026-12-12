import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { assembly } from "./assembly.js";

const oak=0x86583c,walnut=0x56392e, maple=0xc99562, gilt=0xd6a358, enamel=0xf6e6c5;
const fabrics={
  projects:[0x42756c,0xce693f],experience:[0x3c5972,0xb96347],achievements:[0x874756,0xe4ae62],
  journal:[0x416759,0xa23d30],post:[0x923830,0x4b795f],
};

// A continuous folded sheet pinched into a narrower tieback below the sash.
function curtain(a,wide,sign,x,y,z,turn,c){
  const cols=18,rows=7,p=[],idx=[],color=[];
  for(let j=0;j<=rows;j++){
    const f=j/rows,fold=Math.exp(-((f-.67)**2)/.022);
    for(let i=0;i<=cols;i++){
      const u=i/cols,ridge=Math.cos(5.71*Math.PI*u+f*.46),amount=wide?.67:.463;
      const across=sign*(amount*u*(1-.57*fold)-.149+.045*Math.sin(f*5));
      const depth=.074*ridge*(1-.44*fold)-.11*fold;
      p.push(x+across*Math.cos(turn)+depth*Math.sin(turn),
        y+.626-1.51*f+.041*f*f*ridge,z+depth*Math.cos(turn)-across*Math.sin(turn));
      if(j&&i){
        const k=j*(cols+1)+i;
        idx.push(k-1,k,k-cols-2,k-cols-2,k,k-cols-1);
      }
      const base=new T.Color(i===1||i===cols-1||j===rows?0xeabf80:c);
      color.push(base.multiplyScalar(.842+.181*ridge));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  a.add(g,i=>color[i]);
  a.box(x,y-.386,z-.082*Math.cos(turn),wide?.366:.267,.064,.208,gilt,0,turn);
}

function drapery(a,trim){
  for(const y of [1.95,5.15]){
    for(const side of [-1,1]){
      const x=side*2.45;
      a.rod([x-1.12,y+.671,-4.127],[x+1.12,y+.671,-4.127],.031,walnut);
      a.rod([4.216*side,y+.678,-1.81],[4.216*side,y+.678,1.81],.033,walnut);
      for(const s of [-1,1]){
        curtain(a,false,-s,x+s*.729,y,-4.13,0,trim);
        curtain(a,true,-s,4.21*side,y,s*1.378,-Math.PI/2,trim);
        a.oval(x+s*1.12,y+.671,-4.127,.061,.065,.066,gilt,7);
        a.oval(4.216*side,y+.678,1.81*s,.061,.064,.062,gilt,7);
        for(let j=0;j<4;j++){
          a.loop(x+s*(.46+.124*j),y+.65,-4.127,.055,.009,gilt,0,Math.PI/2,8);
          a.loop(4.216*side,y+.651,s*(.94+.18*j),.055,.009,gilt,0,0,8);
        }
      }
    }
  }
}

function plant(a,x,y,z,scale,paint){
  const p=[x,y,z];
  const at=(dx,dy,dz)=>[x+dx*scale,y+dy*scale,z+dz*scale];
  a.rod(p,at(0,.374,0),.158*scale,paint,.234*scale,12);
  a.rod(at(0,.339,0),at(0,.385,0),.25*scale,enamel,.25*scale,14);
  a.rod(at(0,.387,0),at(0,.39,0),.217*scale,walnut,.216*scale,14);
  for(let k=0;k<13;k++){
    const u=k*2.4;
    const reach=.21+.106*Math.sin(k*3.68);
    const point=at(Math.sin(u)*reach,.744+.205*Math.cos(k*1.13),Math.cos(u)*reach);
    a.rod(at(0,.35,0),point,.011*scale,0x718540,.006*scale,4);
    a.add(new T.SphereGeometry(1,6,4).scale(.083*scale,.018*scale,.222*scale)
      .rotateX(-.614+.53*Math.sin(k)).rotateY(u).translate(...point),
      [0x31583b,0x578447,0x7d924a,0x448361][k%4]);
    if(k%3===1){
      for(let i=0;i<5;i++){
        const t=i*Math.PI*.4;
        a.oval(point[0]+.034*scale*Math.sin(t),point[1]+.041*scale,
          point[2]+.034*scale*Math.cos(t),.034*scale,.036*scale,.028*scale,k%2?0xffae69:enamel,5);
      }
    }
  }
}

function readingChair(a,x,z,ink,cushion){
  const yaw=.892,cs=Math.cos(yaw),sn=Math.sin(yaw);
  function part(w,h,d,r,dx,y,dz,c,slant=0){
    a.add(new RoundedBoxGeometry(w,h,d,2,r).rotateX(slant).translate(dx,y,dz)
      .rotateY(yaw).translate(x,0,z),c);
  }
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const dx=.414*side,dz=.344*end,px=x+dx*cs+dz*sn,pz=z+dz*cs-dx*sn;
      a.rod([px,.073,pz],[px,.379,pz],.054,walnut,.069,6);
    }
    part(.203,.443,.96,.096,side*.482,.582,-.023,ink);
    part(.219,.094,.981,.04,side*.482,.785,-.023,oak);
  }
  part(1.05,.195,.872,.064,0,.328,0,ink);
  part(.905,.205,.793,.095,0,.479,-.064,ink);
  part(1.02,.887,.244,.106,0,.856,.365,ink,.16);
  part(.62,.462,.15,.072,.03,.794,.144,cushion,.25);
  for(let k=-2;k<=2;k++){
    const px=x+k*.169*cs+.279*sn,pz=z+.279*cs-k*.169*sn;
    a.oval(px,1.083,pz,.021,.021,.021,gilt,6);
  }
}

function book(a,x,y,z,c,w=.315,d=.25){
  a.box(x,y+.032,z,w,.046,d,0xeed8b0);
  for(const v of [.005,.061])a.box(x,y+v,z,w+.016,.012,d+.01,c);
  a.box(x-w*.51,y+.036,z,.017,.063,d+.009,c);
}

function cup(a,x,y,z,paint){
  a.rod([x,y,z],[x,y+.013,z],.134,enamel,.14,14);
  a.rod([x,y+.014,z],[x,y+.159,z],.064,paint,.091,14);
  a.rod([x,y+.16,z],[x,y+.164,z],.084,0x4b271e,.081,14);
  a.loop(x-.094,y+.084,z,.046,.012,paint,0,0,10);
  a.loop(x,y+.163,z,.089,.006,enamel,Math.PI/2,0,14);
}

// Bind a faded, stepped diamond pattern in wool and cut a fringe on both ends.
function rug(a,x,y,z,w,d,c,trim){
  a.box(x,y,z,w,.024,d,c);
  for(const sign of [-1,1]){
    for(let j=0;j<34;j++){
      const dx=x+w*(j/35-.468);
      a.rod([dx,y,z+d*.49*sign],[dx+.014*Math.sin(j),y-.008,z+sign*(d*.5+.078+.027*Math.cos(j*7))],
        .009,enamel,.006,3);
    }
    for(const [off,line,ink] of [[.046,.017,enamel],[.134,.092,trim],[.219,.017,enamel]]){
      a.box(x,y+.014,z+sign*(d*.5-off),w-off*2+.016,.007,line,ink);
      a.box(x+sign*(w*.5-off),y+.014,z,line,.007,d-2*off+.018,ink);
    }
    for(let j=-5;j<=5;j++){
      a.box(x+j*w*.069,y+.016,z+sign*(d*.5-.131),.06,.008,.06,enamel,0,.785);
    }
  }
  for(let i=-2;i<=2;i++){
    const span=i===0?.56:i%2?.232:.272;
    const center=x+i*.164*w;
    for(const [j,size] of [1,.81,.54,.28].entries()){
      a.box(center,y+.018+.0025*j,z,span*size,.005,span*size,[enamel,trim,c,gilt][j],0,Math.PI/4);
    }
  }
}

function trimRoom(a,ink){
  for(const s of [-1,1]){
    a.box(4.363*s,3.428,0,.109,.296,8.867,oak);
    a.box(4.354*s,3.604,0,.146,.058,8.873,maple);
    for(const z of [-4.344,4.344]){
      a.box(4.357*s,3.176,z,.168,6.34,.146,walnut);
    }
    for(const z of [-4.288,-2.142,0,2.142,4.29]){
      a.box(s*2.158,7.212,z,4.773,.217,.202,oak,0,0,-s*.37);
      a.box(s*4.226,6.033,z,.152,.987,.201,walnut,0,0,-s*.56);
    }
    for(const side of [-1,1]){
      a.box(side*2.501,3.422,4.297*s,3.782,.292,.129,oak);
      a.box(side*2.501,3.589,4.285*s,3.782,.056,.148,maple);
    }
    for(const y of [.41,1.015,3.781]){
      for(const side of [-1,1])a.box(side*2.487,y,s*4.333,3.77,.06,.091,maple);
    }
  }
  a.box(0,8.013,0,.268,.243,8.91,walnut);
  // The landing guard follows the cutout. Leave the far end clear to turn.
  for(let i=0;i<=14;i++){
    const z=-2.899+i*.393;
    a.box(-2.837,3.71,z,.069,.877,.069,i%7===0?walnut:oak);
    a.box(-2.837,4.069,z,.087,.064,.087,maple);
    a.box(-2.837,3.402,z,.087,.064,.087,ink);
  }
  a.box(-2.837,4.192,-.151,.121,.105,5.695,walnut);
  a.box(-2.837,4.251,-.151,.124,.027,5.695,maple);
  for(let i=0;i<16;i++){
    const y=(i+1)*3.26/16;
    a.box(-3.693,y+.008,-2.96+i*.36,1.453,.035,.052,maple);
    a.box(-2.963,y-.061,-2.811+i*.36,.039,.066,.335,walnut);
  }
  // Bookshelf crown and a paneled desk apron, leaving space for a chair.
  a.box(2.417,2.602,3.808,2.96,.126,.851,oak);
  a.box(2.417,2.687,3.802,3.031,.056,.861,maple);
  a.box(0,.797,2.157,3.17,.173,.077,oak);
  for(const side of [-1,1]){
    a.box(side*.927,.807,2.109,1.037,.135,.044,maple);
    a.oval(side*.927,.807,2.06,.041,.044,.049,gilt,7);
    a.box(side*1.435,.221,2.643,.066,.067,.946,walnut);
    for(const z of [2.176,3.106]){
      a.box(side*1.435,.153,z,.159,.156,.169,walnut);
      a.box(side*1.435,.632,z,.15,.077,.15,maple);
    }
  }
}

export function furnishings(h,solid){
  const a=assembly(),[ink,accent]=fabrics[h.collection];
  drapery(a,h.winter?0xe7c29a:0xe9dbc0);
  readingChair(a,3.35,1.954,ink,accent);
  solid(3.35,1.954,1.306,1.305,1.32);
  a.rod([3.195,.462,.61],[3.195,.537,.61],.464,oak,.464,18);
  for(let j=0;j<3;j++){
    const u=j*2.094;
    const x=3.195+.287*Math.sin(u),z=.61+.287*Math.cos(u);
    a.rod([x,.072,z],[x,.479,z],.04,walnut,.064,6);
  }
  solid(3.195,.61,.883,.88,.55);
  book(a,3.289,.538,.708,ink);
  book(a,3.246,.604,.69,accent,.303,.218);
  cup(a,3.015,.538,.488,enamel);
  plant(a,3.971,.092,-2.706,1.446,accent);
  solid(3.971,-2.706,.595,.594,1.256);
  for(const side of [-1,1])plant(a,4.22,1.181,.913*side,.46,0xb87350);
  plant(a,3.824,3.277,2.692,1.04,ink);
  solid(3.824,2.692,.45,.464,.857,3.26);
  solid(2.5,3.1,.78,.71,.65,3.26);
  book(a,1.907,.898,-3.904,ink,.301,.272);
  cup(a,3.099,.898,-3.91,accent);
  rug(a,.23,.091,-.983,3.46,2.383,ink,accent);
  rug(a,.644,3.278,-1.263,3.69,2.494,accent,ink);
  trimRoom(a,ink);
  solid(-2.836,-.18,.126,5.618,.982,3.26);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 fiber;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nfiber=position;");
    shader.fragmentShader="varying vec3 fiber;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
        float fade=1.-smoothstep(.005,.044,length(fwidth(fiber)));
        float weave=sin(fiber.x*304.+fiber.y*82.)*sin(fiber.z*278.+fiber.y*192.);
        diffuseColor.rgb*=1.+fade*weave*.141;`);
  };
  return a.mesh(material);
}
