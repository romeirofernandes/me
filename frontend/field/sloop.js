import * as T from "three";
import { assembly } from "./assembly.js";
import { course, solids } from "./places.js";
import { floatBoat, anchorage } from "./rowing.js";

// A gaff-rigged day sailer lying to a mooring off the lighthouse.
const coast=0x215666, deep=0x193e4b, oak=0x8b4d31, brass=0xe1ad62;
const canvas=0xffeaca, linen=0xddc7a4, red=0xc54b32, rope=0x654832;
function loft(a,jib){
  const rows=18,cols=10;
  function point(i,j){
    const u=i/rows,v=j/cols;
    const f=jib ? (1-u)*2.36 : 2.39*(1-u)+.82*u;
    const z=jib ? .44+v*f : .22-v*f;
    const y=jib ? 1.12+4.18*u+.12*(1-v) : 1.74+4.25*u+v*(.12-.42*u);
    const x=.043*Math.sin(u*7.1)*Math.sin(v*Math.PI)+f*(.19*v+.14*Math.sin(v*Math.PI));
    return [x,y,z];
  }
  for(let i=0;i<rows;i++){
    const p=[],idx=[];
    for(let j=0;j<=cols;j++){
      p.push(...point(i,j),...point(i+1,j));
      const k=2*j;
      if(j)idx.push(k-2,k-1,k,k,k-1,k+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setIndex(idx);g.computeVertexNormals();
    const color=jib ? (i===3||i===5?canvas:red) : i===11||i===12?coast:i===2?red:canvas;
    a.add(g,k=>k<2||k>=cols*2?linen:color);
    a.rod(point(i,cols),point(i+1,cols),.013,linen,.013,4);
    if(!jib&&[4,8,14].includes(i)){
      for(let j=3;j<cols;j++)a.rod(point(i,j),point(i,j+1),.014,linen,.014,4);
    }
  }
  if(!jib){
    a.rod([.01,1.72,.36],point(0,cols),.05,oak,.045);
    a.rod([.01,6,.31],point(rows,cols),.038,oak,.033);
    a.rod(point(0,cols),[0,.72,-2.19],.013,rope,.013,5);
  }
}

export function sailboat(){
  const a=assembly();
  const section=(z,y)=>{
    const r=z/3.02;
    const width=1.073*Math.sqrt(Math.max(.001,1-r*r))*(1-.28*r);
    const sheer=.23*r*r+.07*r;
    return [width,y+sheer,z];
  };
  const stations=Array.from({length:23},(_,i)=>-2.96+i*5.98/22);
  // Closed, carvel-built hull with an antifouling coat and a boot stripe.
  const bands=[[0,-.6,deep],[.51,-.38,deep],[.79,-.08,red],[.84,.028,red],[.88,.041,canvas],
    [.91,.139,canvas],[.94,.153,coast],[1,.481,coast],[1.02,.497,brass],[1.02,.567,oak],[1,.586,linen],[0,.586,0xbb8154]];
  a.shell(stations,bands.length*2,(z,u)=>{
    const n=Math.round(u*bands.length/Math.PI);
    const [f,h,c]=bands[n<bands.length?n:bands.length*2-n-1];
    const [w,y]=section(z,h);
    return [w*f*(n<bands.length?1:-1),y,z,c];
  });
  a.box(0,.15,-2.96,.48,.84,.08,deep,-.13);
  a.box(0,-.52,-.27,.135,1.16,1.24,coast,.07);
  for(const side of [-1,1]){
    let previous;
    for(let i=0;i<stations.length;i+=2){
      const [w,y,z]=section(stations[i],.59);
      const base=[side*w*.975,y,z],post=[side*w*.975,y+.39,z];
      if(i%4===0 || i===22)a.rod(base,post,.019,brass);
      if(previous)a.rod(previous,post,.009,linen,.009,4);
      previous=post;
    }
    for(let n=1;n<7;n++){
      const x=side*n*.161;
      for(let i=0;i<stations.length-1;i++){
        const [w,y,z]=section(stations[i],.588),[w1,y1,z1]=section(stations[i+1],.588);
        if(x*side>Math.min(w,w1))continue;
        a.rod([x,y,z],[x,y1,z1],.008,oak,.008,3);
      }
    }
    a.rod([side*.94,.67,-.32],[0,5.73,.31],.012,rope,.012,5);
    a.rod([side*.77,3.82,.31],[side*.94,.67,-.32],.011,linen,.011,4);
    a.rod([side*.77,3.82,.31],[0,6.14,.31],.011,linen,.011,4);
    for(const z of [-.75,-.22,.31]){
      a.rod([side*.57,.869,z],[side*.619,.869,z],.132,brass,.132,12);
      a.rod([side*.619,.869,z],[side*.626,.869,z],.101,deep,.101,12);
    }
    for(const z of [-1.52,.83]){
      const [x,y]=section(z,.44);
      a.rod([x*side,y+.53,z],[1.09*x*side,y+.02,z],.012,linen,.012,4);
      a.oval(1.09*x*side,y-.046,z,.086,.248,.095,canvas,8);
      a.rod([1.09*x*side,y+.039,z],[1.09*x*side,y+.097,z],.089,red);
    }
    for(const z of [-2.17,1.91]){
      const [x,y]=section(z,.625);
      a.rod([.77*x*side,y,z],[.77*x*side,y+.069,z],.036,brass);
      a.rod([.77*x*side,y+.06,z-.082],[.77*x*side,y+.06,z+.082],.028,brass);
    }
  }
  a.box(0,.814,-.24,1.16,.477,1.73,canvas);
  a.box(0,1.07,-.24,1.28,.09,1.87,oak);
  a.box(0,1.126,-.24,1.22,.056,1.81,0xf0e6c8);
  a.box(0,.829,-1.121,.65,.46,.055,oak);
  for(let i=-2;i<3;i++)a.box(i*.115,.829,-1.16,.106,.40,.041,0xb17750);
  a.box(0,1.179,-.59,.59,.064,.52,oak);
  a.box(0,1.22,-.59,.47,.031,.4,0x4f7976);
  a.box(0,.73,-1.91,1.38,.094,.42,oak);
  a.loop(0,.984,-2.63,.245,.064,red);
  for(let i=0;i<4;i++){
    const w=i%2===0;
    a.box(Math.sin(i*Math.PI/2)*.246,.984+Math.cos(i*Math.PI/2)*.246,-2.63,w?.11:.143,w?.143:.11,.128,canvas);
  }
  a.rod([0,.61,3.01],[0,5.389,.315],.016,rope,.016,5);
  a.rod([0,.83,-2.77],[0,6.24,.315],.012,rope,.012,5);
  a.rod([0,.42,.315],[0,6.42,.315],.077,oak,.044);
  a.rod([-.78,3.82,.315],[.78,3.82,.315],.028,oak);
  a.oval(0,6.419,.315,.063,.067,.062,brass,8);
  loft(a,false);loft(a,true);
  const hull=a.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  const pennant=new T.Mesh(new T.PlaneGeometry(.92,.295,9,1),
    new T.MeshLambertMaterial({color:red,side:T.DoubleSide}));
  const flag=pennant.geometry.attributes.position;
  for(let i=0;i<flag.count;i++)flag.setY(i,flag.getY(i)*(.5-flag.getX(i)));
  pennant.rotation.y=Math.PI/2;pennant.position.set(0,6.23,-.145);
  hull.add(pennant);
  const boat={...anchorage,heading:0,speed:0,spin:0};
  const hullVolume={...anchorage,y:-.58,w:2.12,d:5.72,h:1.75};
  const rig={...anchorage,y:.79,w:.43,d:1.9,h:5.69};
  solids.push(hullVolume,rig);
  hull.userData.update=(s,tide,nature)=>{
    hull.visible=s.zoom>15||course(s,boat).distance<68;
    if(!hull.visible)return;
    floatBoat(boat,tide,2.21,.86);
    hull.position.set(boat.x,boat.heave,boat.z);
    hullVolume.y=boat.heave-.56;rig.y=boat.heave+.84;
    hull.rotation.set(boat.pitch,.022*Math.sin(nature*.86),boat.roll*.88,"YXZ");
    for(let i=0;i<flag.count;i++){
      const f=flag.getX(i)+.46;
      flag.setZ(i,.096*f*Math.sin(nature*8.4-f*6.41));
    }
    flag.needsUpdate=true;
  };
  return hull;
}
