import {grassTufts} from "./tuft.js";
import * as T from "three";
import { ground } from "./island.js";
import { path, seededRandom } from "./landscape.js";
import { bicycles } from "./cycling.js";
import { course, insideHouse, jetty, moorings, roomPoint, winterGround } from "./places.js";

const palettes = [
  // edge, throat, pollen, petal count
  [0xfffbe3,0xe9c995,0xef9822,10],
  [0x9cb8ff,0x6656ae,0xffd58a,6],
  [0xffd65e,0xec832e,0x894429,7],
  [0xf8816e,0xb43738,0x51212a,5],
  [0xe1bded,0xb26da5,0xffe288,5],
];

// A cell is one draw. The same stem, petal and blade vertices are used at
// every quality level. Distant patches shorten their draw range instead.
function patch() {
  const positions=[],colors=[],weights=[],indices=[];
  const paint=new T.Color();
  function vertex(x,y,z,color,weight){
    positions.push(x,y,z);
    paint.set(color);
    colors.push(paint.r,paint.g,paint.b);
    weights.push(weight);
    return weights.length-1;
  }
  function blade(x,y,z,a,h,w,bend,base,tip,offset=0){
    const dx=Math.sin(a),dz=Math.cos(a);
    const start=vertex(x-w*dz,y,z+w*dx,base,offset);
    vertex(x+w*dz,y,z-w*dx,base,offset);
    vertex(x+bend*dx,y+h,z+bend*dz,tip,offset+h);
    indices.push(start,start+1,start+2);
  }
  function bloom(x,y,z,h,a,kind,roll){
    const [petal,throat,pollen,count]=palettes[kind];
    const headX=x+Math.sin(a)*h*.23,headZ=z+Math.cos(a)*h*.23;
    const top=y+h, size=h*(.159+roll()*.078);
    // Cross-section stays readable when the viewer looks along the stem.
    for(let j=0;j<2;j++){
      const dx=.008*(1-j),dz=.008*j;
      const i=vertex(x-dx,y,z-dz,0x496334,0);
      vertex(x+dx,y,z+dz,0x506634,0);
      vertex(headX+.58*dx,top,headZ+.58*dz,0x899444,h);
      vertex(headX-.58*dx,top,headZ-.58*dz,0x899444,h);
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    for(let k=0;k<4;k++){
      const u=.18+.14*k;
      blade(x+(headX-x)*u,y+u*h,z+(headZ-z)*u,a+k*2.4,h*.14,.025,h*.29,0x527640,0xa7b756,u*h);
    }
    const tilt=.17+.83*roll(),yaw=a+roll()*.96;
    function disk(u,r,rise,c){
      const across=Math.cos(u)*r*size,along=Math.sin(u)*r*size;
      const lifted=along*Math.cos(tilt)-rise*size*Math.sin(tilt);
      return vertex(headX+across*Math.cos(yaw)+lifted*Math.sin(yaw),
        top+along*Math.sin(tilt)+rise*size*Math.cos(tilt),
        headZ+lifted*Math.cos(yaw)-across*Math.sin(yaw),c,h);
    }
    const heart=disk(0,0,.24,pollen);
    for(let k=0;k<count;k++){
      const u=k*2*Math.PI/count;
      const edge=.93+roll()*.21,lift=.13+roll()*.36;
      const i=disk(u-Math.PI/count,.22,0,throat);
      disk(u-2.05/count,edge,lift,petal);
      disk(u,edge*1.13,lift+.048,petal);
      disk(u+2.05/count,edge,lift,petal);
      disk(u+Math.PI/count,.22,0,throat);
      indices.push(i,i+1,i+2,i,i+2,i+4,i+2,i+3,i+4,heart,i,i+4);
    }
  }
  function mesh(material){
    if(!positions.length)return null;
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.setAttribute("flex",new T.Float32BufferAttribute(weights,1));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,material);
    mesh.userData.noShadow=true;
    return mesh;
  }
  return {roots:[],bloom,mesh};
}

export function meadow(clock) {
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const reach={value:34};
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=clock;
    shader.uniforms.reach=reach;
    shader.vertexShader="uniform float breeze,reach; attribute float flex;\n"+shader.vertexShader
      .replace("#include <beginnormal_vertex>",`
        #include <beginnormal_vertex>
        objectNormal=normalize(normalize(position)+objectNormal*.32);`)
      .replace("#include <begin_vertex>",`
        #include <begin_vertex>
        vec3 radial=normalize(position);
        vec3 wind=vec3(.77,-.35,.45);
        float gust=sin(dot(position,vec3(.23,.37,.19))+breeze*1.5);
        float wave=sin(position.z*1.74+position.x*.55+breeze*3.43);
        transformed+=(wind-radial*dot(radial,wind))*.28*flex*flex*(gust+.36*wave);
        float distanceToEye=length((modelViewMatrix*vec4(position,1.)).xyz);
        transformed-=radial*flex*smoothstep(.72*reach,reach,distanceToEye);`);
    // Light the two faces equally, as sunlight passes through a thin blade.
    shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\n normal *= faceDirection;");
  };
  const roll=seededRandom(631), patches=new Map();
  const grass=[0x99b451,0x91a856,0xbfc668,0x87ae5a,0xaba94e];
  for(let i=0;i<47500;i++){
    const island=i%7;
    const x=island<5?roll()*128-64:island===5?151+(roll()-.5)*52:-92+(roll()-.5)*94;
    const z=island<5?roll()*144-72:island===5?-15+(roll()-.5)*52:-22+(roll()-.5)*82;
    const y=ground(x,z);
    if(y<.86||winterGround(x,z)||insideHouse(x,z))continue;
    if(Math.abs(z)<45&&path(x,z)<1.14+roll()*.54)continue;
    if(moorings.some(m=>Math.abs(m.z-z)<6 && course(m,{x,z}).distance<4.75))continue;
    if(Math.abs(z-jetty.z)<4){
      const [east,north]=roomPoint(jetty,x,z);
      if(Math.abs(east)<jetty.halfWidth+.13 && north> -jetty.halfLength-.76)continue;
    }
    if(bicycles.some(b=>Math.abs(b.z-z)<1&&course(b,{x,z}).distance<.93))continue;
    const key=Math.round(x/16)+","+Math.round(z/16);
    if(!patches.has(key))patches.set(key,patch());
    const tile=patches.get(key);
    const drift=Math.sin(x*.38+Math.sin(z*.18)*1.6)+Math.cos(z*.4);
    const height=(.155+.21*roll())*(1+.21*drift);
    const leaf=grass[Math.floor(roll()*grass.length)];
    const phase=roll()*6.28;
    tile.roots.push([x,y,z,height,leaf,phase]);
    if(drift>.52 && roll()<.34){
      const kind=roll()<.28?0:Math.floor((2.4+Math.sin(x*.25+z*.05)*1.65+roll()*.95)%5);
      tile.bloom(x,y-.034,z,.32+.34*roll(),phase,kind,roll);
    }
  }
  const fields=[...patches.values()], tuft=grassTufts(clock,reach);
  const cells=fields.map(tile=>tile.mesh(material)).filter(Boolean);
  const tufts=fields.map(tile=>tuft(tile.roots));
  return {cells,tufts,reach};
}
