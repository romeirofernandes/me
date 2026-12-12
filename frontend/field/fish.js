import * as T from "three";
import { assembly } from "./assembly.js";
import { ground } from "./island.js";
import { course, plotPoint } from "./places.js";
import { bearingChange } from "./planet.js";
import { jellyfish } from "./reef.js";

const patterns={
  kohaku:[0xffebca,0xd95728,0xf4cdb1,0xffe7c6],
  sanke:[0xf4e9d5,0xe87232,0x2b3845,0xf0c990],
  ochiba:[0x718e92,0xeeb44b,0x5e7178,0xe7b980],
  tang:[0x3d85d2,0x223b6a,0x172d50,0xffd744],
  clown:[0xf77529,0xffefd2,0x3b2e36,0xf49236],
  snapper:[0x5faaa7,0xe5e7c1,0xe58e56,0x75b8ad],
};

function fin(a,points,base,edge){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points.flat(),3));
  const index=[];
  for(let k=1;k<points.length-1;k++)index.push(0,k,k+1);
  g.setIndex(index);g.computeVertexNormals();a.add(g,i=>i?edge:base);
}

function species(kind,clock){
  const a=assembly(),[base,patch,ink,tip]=patterns[kind];
  const koi=["kohaku","sanke","ochiba"].includes(kind);
  const tall=kind==="tang"?1.36:1;
  const rings=[
    [-.34,.017,.033],[-.286,.026,.044],[-.228,.044,.068],[-.161,.064,.098],
    [-.093,.086,.115],[-.027,.102,.124],[.04,.107,.128],[.111,.105,.119],
    [.175,.092,.099],[.231,.071,.077],[.277,.046,.05],[.31,.023,.019],[.316,.002,.001],
  ];
  a.shell(rings,16,([z,w,h],u)=>{
    const side=Math.cos(u),up=Math.sin(u);
    const d=z+.019*Math.cos(u*3+z*21);
    let color=base;
    if(koi){
      const spot=Math.sin(d*31+side*2.9)+.92*Math.cos(u*3+z*7);
      if(up>-.31 && (spot>.07||z>.158&&up>.25))color=patch;
      if(kind!=="kohaku" && spot<-.53&&z<.2&&up>-.47)color=ink;
    }else if(kind==="clown"){
      const width=Math.min(Math.abs(d+.224),Math.abs(d-.017),Math.abs(d-.177));
      if(width<.065)color=ink;
      if(width<.039)color=patch;
    }else if(kind==="tang"){
      if(Math.abs(up-.27-.43*Math.sin(8*d))<.21||d<-.235)color=patch;
      if(d<-.27)color=tip;
    }else if(up<-.32)color=patch;
    else if(Math.abs(up)<.22)color=ink;
    return [side*w,up*h*tall+.012*Math.cos(7*z),z,color];
  });
  for(const side of [-1,1]){
    const x=side*.082;
    a.oval(x,.046,.196,.017,.024,.025,0xf5d393,7);
    a.oval(x+side*.008,.046,.203,.014,.017,.017,0x162a32,7);
    a.oval(x+side*.018,.054,.206,.006,.006,.006,0xffffeb,5);
    fin(a,[[side*.091,.005,.13],[side*.148,.004,.093],[side*.206,-.032,.006],
      [side*.174,-.056,-.024],[side*.106,-.029,.04]],base,tip);
    a.rod([side*.105,.039,.115],[side*.102,-.038,.099],.005,patch,.003,4);
    if(koi)a.rod([side*.021,-.012,.304],[side*.044,-.034,.333],.0045,tip,.001,4);
    fin(a,[[0,0,-.291],[0,side*.039,-.289],[0,side*.118,-.396],[0,side*.129,-.468],
      [0,side*.096,-.448],[0,side*.018,-.393],[0,0,-.382]],patch,tip);
    for(let j=1;j<5;j++){
      a.rod([0,side*.021,-.3],[0,side*j*.025,-.384-j*.013],.0047,tip,.002,3);
    }
  }
  fin(a,[[0,.107*tall,.113],[0,.167*tall,.032],[0,.153*tall,-.074],
    [0,.094*tall,-.211],[0,.056*tall,-.23],[0,.103*tall,-.074]],base,tip);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.fishTime=clock;
    shader.vertexShader="uniform float fishTime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float phase=fishTime*6.25+dot(modelMatrix[3].xyz,vec3(.53,.88,.57));
      float tail=1.-smoothstep(-.49,.13,position.z);
      transformed.x+=sin(phase+position.z*6.4)*tail*tail*.156;
      transformed.y+=sin(phase*1.14)*smoothstep(.109,.213,abs(position.x))*.051;`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      diffuseColor.rgb*=vec3(1.14,1.12,1.06);
    `);
  };
  const fish=a.mesh(material);fish.userData.noShadow=true;
  return fish;
}

export function pondKoi(clock){
  const koi=["kohaku","sanke","ochiba"].map(kind=>species(kind,clock));
  return Array.from({length:10},(_,i)=>{
    const fish=koi[i%3].clone();fish.scale.setScalar(.68+(i%5)*.105);
    return fish;
  });
}

// A school follows a curved route around its home reef. Each fish has its
// own depth and lag. Check the local sea floor before each change of course.
export function shoalPoint(home,slot,time){
  const a=time*.43+home.phase*.91-slot*.26;
  const width=2.8+.62*Math.sin(slot*2.4),height=1.57+.51*Math.cos(slot*1.3);
  const east=width*Math.sin(a),north=height*Math.cos(a)+.34*Math.sin(a*2+slot);
  const {x,z}=plotPoint(home,east,north);
  const bed=ground(x,z), clearance=.38;
  const depth=home.depth+.44+Math.sin(slot*4.1)*.58+.32*Math.sin(a*1.5+slot);
  const y=Math.max(bed+clearance,depth);
  return {x,y,z,heading:bearingChange(home.x,home.z,x,z)+Math.atan2(width*Math.cos(a),-height*Math.sin(a)+.68*Math.cos(a*2+slot)),
    pitch:-.17*Math.cos(a*1.5+slot),size:T.MathUtils.smoothstep(-y,.65,1.28)};
}

export function reefSchools(clock){
  const kinds=["tang","clown","snapper"].map(kind=>species(kind,clock));
  const schools=jellyfish.filter((_,i)=>i%3===1).map((home,i)=>{
    const members=Array.from({length:6+i%4},()=>kinds[i%kinds.length].clone());
    return {home,members};
  });
  const fish=schools.flatMap(s=>s.members);
  function update(s,t,under){
    for(const {home,members} of schools){
      const nearby=under&&course(s,home).distance<23;
      for(const [k,obj] of members.entries()){
        obj.visible=nearby;
        if(!nearby)continue;
        const p=shoalPoint(home,k,t);
        obj.visible=p.size>0;
        obj.position.set(p.x,p.y,p.z);
        obj.rotation.set(p.pitch,p.heading,.1*Math.sin(t*1.73+k),"YXZ");
        obj.scale.setScalar((.55+.095*(k%4))*p.size);
      }
    }
  }
  return {fish,update};
}
