import * as T from "three";
import { assembly } from "./assembly.js";
import { course, plotPoint } from "./places.js";
import { bearingChange } from "./planet.js";

// Spread primaries taper back from the wrist. The same mesh carries the
// beak, folded feet, tail fan and the pale leading edge of both wings.
function gull(){
  const a=assembly();
  const cream=0xfff7dd,pearl=0xebe9da,blue=0x98acbd,slate=0x627588,ink=0x23343e;
  a.shell([[-.297,.017,.026,.024],[-.183,.078,.062,.009],[-.026,.103,.098,0],
    [.111,.084,.091,.011],[.18,.068,.075,.045],[.23,.001,.008,.061]],10,([z,w,h,y],u)=>
    [w*Math.cos(u),y+h*Math.sin(u),z,Math.sin(u)>.42&&z<.12?blue:pearl]);
  a.oval(0,.09,.203,.079,.084,.094,cream,10);
  a.rod([0,.086,.261],[0,.074,.382],.035,0xf2b137,.009,7);
  a.rod([0,.073,.347],[0,.065,.375],.014,0xcf572a,.009,5);
  for(let i=-3;i<=3;i++){
    const turn=i*.123;
    a.add(new T.SphereGeometry(1,6,4).scale(.027,.009,.116).rotateY(turn).translate(-.024*i,.022,-.295+.002*i*i),
      Math.abs(i)===3?blue:pearl);
  }
  for(const side of [-1,1]){
    a.oval(.065*side,.112,.24,.013,.015,.014,0xf7c349,6);
    a.oval(.071*side,.112,.243,.011,.011,.01,ink,6);
    a.rod([side*.036,-.059,-.074],[side*.042,-.064,-.213],.009,0xeb9d35,.006,4);
    a.oval(side*.045,-.064,-.229,.022,.007,.039,0xe8a248,5);
    const sections=[[.033,.052,0,.127],[.19,.041,-.056,.125],[.32,.049,-.027,.113],
      [.44,.087,.003,.096],[.525,.071,-.05,.092],[.623,.036,-.12,.057],[.719,.011,-.177,0]];
    a.shell(sections,10,([x,y,z,w],u)=>{
      const v=Math.sin(u);
      const color=x>.54?ink:v<-.34?pearl:Math.cos(u)<-.24?cream:x>.32?slate:blue;
      return [side*x,y+v*(.006+w*.179),z+w*Math.cos(u),color];
    },side>0);
    for(let i=0;i<10;i++){
      const edge=i>=5,span=.123+.052*i,tip=.061+.044*Math.max(0,i-5);
      const z=i<5?-.079+i*.007:-.036-(i-5)*.036;
      const end=.043+(edge?.024-.012*(i-5):-.013);
      a.shell([[0,.003],[.44,.036],[.83,.027],[.88,.023],[1,0]],6,([f,w],u)=>{
        const c=edge?(f>.84?pearl:ink):f>.84?pearl:blue;
        return [side*(span+tip*f+w*Math.cos(u)),end+.01*Math.sin(u)-f*.042,z-.146*f+.4*w*Math.cos(u),c];
      },side<0);
    }
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const bird=a.mesh(material);
  bird.userData.noShadow=true;
  return bird;
}

const colonies=[
  {x:11,z:25,height:16,width:18,length:12,count:3,rate:.21},
  {x:49,z:56,height:8.9,width:11,length:14,count:3,rate:.29},
  {x:4,z:74,height:8.2,width:13,length:6,count:3,rate:.33},
  {x:162,z:5,height:12,width:15,length:19,count:3,rate:.23},
];
export const flock=colonies.flatMap(group=>Array.from({length:group.count},(_,i)=>({
  ...group, phase:i*2.57+group.x, height:group.height+i*.84, width:group.width+i*1.64, rate:group.rate-i*.02,
})));

export function gullPath(home,t){
  const a=home.rate*t+home.phase;
  const east=home.width*Math.sin(a),north=home.length*Math.cos(a);
  const {x,z}=plotPoint(home,east,north);
  const dx=home.width*Math.cos(a),dz=-home.length*Math.sin(a);
  const climb=2.4*Math.cos(a*2)*home.rate+.64*Math.cos(4*a)*home.rate;
  const y=home.height+1.2*Math.sin(2*a)+.16*Math.sin(4*a);
  const speed=home.rate*Math.hypot(dx,dz);
  const heading=Math.atan2(dx,dz)+bearingChange(home.x,home.z,x,z);
  const bank=-Math.atan2(speed*home.rate*home.width*home.length,9.81*(dx*dx+dz*dz));
  return {x,y,z,heading,pitch:-Math.atan2(climb,speed),bank};
}

export function gulls(){
  const template=gull();
  const birds=flock.map((_,i)=>{
    const bird=template.clone();
    const stroke={value:0},tip={value:0};
    const mat=bird.material=template.material.clone();
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{stroke,tip});
      shader.vertexShader="uniform float stroke,tip;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        float span=abs(position.x);
        float wrist=max(0.,span-.43);
        float shoulder=clamp(span-.077,0.,.353);
        float blend=smoothstep(.08,.145,span);
        transformed.x+=sign(position.x)*blend*(shoulder*(cos(stroke)-1.)+wrist*(cos(tip)-1.));
        transformed.y+=blend*(shoulder*sin(stroke)+wrist*sin(tip));
      `);
    };
    bird.userData.flap=t=>{
      const beat=t*(15.1+i*.64)+i*3.41;
      const effort=T.MathUtils.smoothstep(Math.sin(t*1.67+i*2.6),-.55,.42);
      stroke.value=.1+.59*Math.sin(beat)*effort;
      tip.value=-.093+.69*Math.sin(beat-.84)*effort;
    };
    return bird;
  });
  function update(s,t,under){
    birds.forEach((bird,i)=>{
      const path=flock[i];
      bird.visible=!under&&s.zoom<30&&course(s,path).distance<62;
      if(!bird.visible)return;
      const p=gullPath(path,t);
      bird.position.set(p.x,p.y,p.z);
      bird.rotation.set(p.pitch,p.heading,p.bank,"YXZ");
      bird.userData.flap(t);
    });
  }
  return {birds,update};
}
