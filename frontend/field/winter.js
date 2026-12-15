import * as T from "three";
import { assembly } from "./assembly.js";
import { spruce } from "./evergreen.js";

const snow=0xeaf4ff, ice=0xc7dfed, coal=0x312c30, wool=0xb42930, gold=0xffc064;
const tau=Math.PI*2;

function pack(a,x,y,z,w,h,d,c){
  const g=new T.SphereGeometry(1,20,13);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),r=p.getZ(i);
    const bump=1+.016*Math.sin(12*u+v*4)*Math.cos(12*r)+.026*Math.sin(4.2*v+r*3);
    p.setXYZ(i,x+w*u*bump,y+h*v*bump,z+d*r*bump);
  }
  g.computeVertexNormals();
  a.add(g,c);
}

function snowman(){
  const a=assembly();
  pack(a,0,.022,0,.86,.143,.75,0xe2f0fa);
  pack(a,0,.468,0,.566,.506,.534,0xe1edf4);
  pack(a,-.047,1.06,-.013,.43,.421,.394,0xeaf2f9);
  pack(a,-.106,1.631,-.055,.315,.31,.312,0xf1f6fb);
  for(let i=0;i<12;i++){
    const t=i*2.4;
    a.oval(.71*Math.cos(t),.053,.57*Math.sin(t),.085,.064,.096,snow,7);
  }
  for(const side of [-1,1]){
    const x=-.108+.123*side;
    a.oval(x,1.714+.017*side,-.332,.036,.039,.029,coal,8);
    a.oval(x+.012,1.726+.017*side,-.357,.009,.01,.006,0xfff2d5,6);
    a.oval(x+side*.051,1.601,-.307,.054,.027,.024,0xeaa599,8);
  }
  for(let i=-3;i<=3;i++){
    const x=i*.035;
    a.oval(-.108+x,1.514+3.5*x*x+.088*x,-.339+1.32*x*x,.014,.016,.017,coal,6);
  }
  a.rod([-.106,1.63,-.333],[-.066,1.591,-.586],.056,0xe88126,.007,9);
  for(const t of [.09,.33,.54,.72]){
    const y=1.63-.039*t,z=-.333-.253*t,x=-.106+.04*t;
    a.rod([x,y,z],[x+.002,y-.001,z-.008],.058-.05*t,0xb55020,.054-.05*t,9);
  }
  for(const [x,y,z] of [[-.073,1.203,-.385],[-.037,1.026,-.406],[-.01,.852,-.371]]){
    a.rod([x,y,z+.027],[x,y,z-.031],.048,0x403132,.049,9);
    for(const side of [-1,1])a.oval(x+.016*side,y,z-.033,.007,.012,.007,0xc5a178,5);
  }
  const twigs=[
    [[-.38,1.12,0],[-.649,1.245,.03],.046], [[-.649,1.245,.03],[-.897,1.477,-.063],.036],
    [[-.849,1.44,-.052],[-.944,1.547,-.068],.017], [[-.722,1.321,0],[-.783,1.52,.089],.021],
    [[-.812,1.398,-.039],[-1.012,1.418,-.11],.024],
    [[.264,1.05,0],[.542,1.104,-.12],.048], [[.54,1.104,-.12],[.878,1.225,-.134],.034],
    [[.723,1.173,-.12],[.752,1.304,-.087],.019], [[.849,1.212,-.13],[.939,1.32,-.135],.019],
    [[.821,1.209,-.13],[.992,1.23,-.22],.018],
  ];
  for(const [p,q,r] of twigs)a.rod(p,q,r,0x684029,r*.54,6);
  // A small redbreast has found a perch on the upturned hand.
  a.oval(-.863,1.57,-.086,.101,.092,.088,0x775242);
  a.oval(-.83,1.551,-.124,.081,.078,.068,0xd9612b);
  a.oval(-.805,1.636,-.098,.079,.077,.075,0x946546);
  a.oval(-.77,1.65,-.156,.013,.013,.009,0x151516,6);
  a.rod([-.747,1.628,-.123],[-.688,1.633,-.149],.022,0xeeaf3b,.001,6);
  a.rod([-.932,1.587,-.07],[-1.077,1.637,-.029],.039,0x573e33,.016,6);
  for(const [y,r,h,c] of [[1.36,.348,.102,wool],[1.436,.334,.083,0xcf3a31],[1.4,.343,.018,0xe6a558]]){
    a.add(new T.SphereGeometry(1,26,9).scale(r,h,r*.968).rotateZ(-.082).translate(-.065,y,-.041),c);
  }
  const hat=(y,h,w,r,color)=>a.add(new T.CylinderGeometry(w,r,h,20)
    .rotateZ(.203).rotateX(.092).translate(-.128-.204*(y-1.891),y,-.031),color);
  hat(1.874,.053,.359,.362,0x233746);
  hat(2.006,.25,.237,.207,0x253442);
  hat(1.941,.069,.229,.22,wool);
  hat(2.132,.026,.233,.24,ice);
  pack(a,-.165,2.154,-.053,.204,.052,.181,snow);
  for(let i=0;i<3;i++){
    a.oval(.005+.031*i,1.95+Math.sin(i*2)*.024,-.236,.024,.024,.026,0xc62828,6);
    a.rod([.01,1.96,-.213],[.1+i*.036,2.08-i*.046,-.209],.031,0x42734f,.008,5);
  }
  const root=a.mesh(new T.MeshLambertMaterial({vertexColors:true}));
  root.position.set(-6.3,0,-2);
  const scarf=assembly();
  for(let i=0;i<2;i++){
    const x=.13*i,h=i?.298:.412,z=i?.006:0;
    scarf.box(x,-h*.5,z,.131,h,.041,i?0xd0342a:wool);
    for(const row of [.047,.102])scarf.box(x,-h+row,z,.137,.021,.047,0xf3c583);
    for(let j=0;j<6;j++)scarf.rod([x-.056+j*.022,-h,z],[x-.064+j*.023,-h-.072+.01*Math.cos(j),z],.008,wool,.007,5);
  }
  const tail=scarf.mesh();tail.position.set(.021,1.402,-.338);root.add(tail);
  return {root,tail};
}

function gift(a,x,y,z,size,paper,ribbon){
  a.box(x,y+size*.434,z,size,.85*size,size,paper);
  a.box(x,y+size*.836,z,size*1.08,size*.139,size*1.08,paper);
  for(const side of [-1,1]){
    a.box(x,y+.48*size,z,size*(side<0?.18:1.087),.934*size,size*(side>0?.18:1.087),ribbon);
    a.loop(x+.105*size*side,y+1.035*size,z,.122*size,.028*size,ribbon,0,.33*side,10);
  }
}

function wreath(a,x,y,z,r){
  a.loop(x,y,z,r,.071,0x214a35,0,0,18);
  for(let j=0;j<24;j++){
    const t=j*tau/24;
    const base=[x+r*Math.cos(t),y+r*Math.sin(t),z];
    for(let k=-1;k<=1;k++){
      const end=t+.39;
      a.rod(base,[x+(r+.094*k)*Math.cos(end),y+(r+.094*k)*Math.sin(end),z-.081],
        .046,k===1?0x428355:0x316346,.01,5);
    }
    if(j%2===0)a.oval(base[0],base[1],z-.094,.032,.032,.033,j%3?0xd33628:gold,6);
  }
  for(const sign of [-1,1]){
    a.loop(x+sign*.077,y-r,z-.121,.072,.027,wool,0,sign*.38,12);
    a.box(x+.041*sign,y-r-.083,z-.108,.06,.186,.033,wool,0,0,sign*.52);
  }
}

export function holidayGarden(h,solid){
  const root=new T.Group(),a=assembly(),lit=assembly(),points=[],colors=[];
  const man=snowman();root.add(man.root);
  solid(-6.3,-2,1.13,1.05,2.32);
  const cx=6.6,cy=-.125,cz=-1.8;
  solid(cx,cz,1.06,1.07,4.15,-.195);
  pack(a,cx,cy-.098,cz,1.33,.29,1.39,snow);
  const tips=spruce(a,cx,cy,cz,true);
  const palette=[0xffdb93,0xfd8d71,0xd43527,0xcfa643,0x42849e];
  for(const [i,[x,y,z]] of tips.entries()){
    const r=.061+.014*Math.sin(i*6.43);
    a.rod([x,y+.026,z],[x,y-.079,z],.008,0x795736,.008,4);
    a.rod([x,y-.058,z],[x,y-.079,z],.022,gold);
    a.oval(x,y-r-.071,z,r,r*1.12,r,palette[(i+2)%5],8);
    lit.oval(x+.021,y-r-.041,z-.047,.011,.015,.01,0xffe7bb,4);
  }
  function present(x,y,z,size,paper,ribbon){
    gift(a,x,y,z,size,paper,ribbon);
    solid(x,z,1.09*size,1.09*size,.95*size,y,true);
  }
  present(cx-.48,cy+.049,cz-1.01,.322,0x326e87,0xf6ca70);
  present(cx+.54,cy+.031,cz-.92,.396,0xb62e29,0xffcc6e);
  present(cx+.017,cy+.057,cz-1.166,.244,0xf6d798,0xb43732);
  function bulb(x,y,z,c,r=.044){
    lit.oval(x,y,z,r,r*1.24,r,c,6);
    points.push(x,y,z);colors.push(...new T.Color(c).toArray());
  }
  let prev;
  for(let i=0;i<93;i++){
    const f=i/92,y=.51+3.017*f,theta=5.37*tau*f,r=1.24-.992*f;
    const tip=[cx+Math.sin(theta)*r,cy+y+.054*Math.cos(theta*3),cz+Math.cos(theta)*r];
    if(prev)a.rod(prev,tip,.009,0x263f2b,.009,3);
    if(i%2===0)bulb(...tip,i%8>3?0xffaf59:0xffeca5);
    prev=tip;
  }
  const starY=cy+4.093;
  for(let i=0;i<5;i++){
    const t=i*tau/5;
    lit.rod([cx,starY,cz],[cx+.242*Math.sin(t),starY+.242*Math.cos(t),cz],.095,0xffce4f,.007,4);
  }
  bulb(cx,starY,cz,0xffee95,.071);
  // Snow rounds the slate eaves. Short icicles form along the drip edge.
  for(const s of [-1,1]){
    a.box(2.354*s,7.593,0,5.37,.157,10.07,snow,0,0,-s*.37);
    for(let j=0;j<26;j++){
      const t=(j+.5)/26;
      const x=t*4.87*s,y=8.53-Math.abs(x)*.387,z=9.86*t-4.93;
      const len=.09+.237*(.5+.5*Math.sin(j*3.44+s*2))**3;
      a.oval(x,y,-5.021,.219,.141+.033*Math.cos(j),.117,snow,8);
      a.oval(4.857*s,6.634,z,.232,.19,.272,ice,8);
      if(j%3!==2)a.rod([x,y-.055,-5.086],[x+.018,y-.134-len,-5.1],.038,ice,.002,5);
      a.rod([s*4.981,6.55,z],[s*4.987,6.418-1.38*len,z],.045,ice,.003,6);
    }
    for(const y of [1.195,4.395])a.oval(s*2.45,y+.099,-4.71,.922,.079,.206,snow,10);
    for(let j=0;j<6;j++){
      const x=s*(1.26+j*.584),z=-4.76+.116*Math.sin(j+1);
      a.oval(x,.022,z,.588,.178+.162*Math.sin(j*1.92)**2,.48,0xe1ebf4,9);
    }
  }
  a.box(0,4.349,-5.95,9.126,.08,.21,snow);
  // Roofline bulbs and a pine garland draped between three balcony bows.
  for(let i=0;i<=46;i++){
    const x=-4.348+8.696*i/46,y=8.216-.39*Math.abs(x);
    const tip=[x,y,-5.012];
    if(i)a.rod(prev,tip,.018,0x344635,.018,4);
    a.rod(tip,[x,y-.076,-5.046],.022,0x583e2a,.022,4);
    bulb(x,y-.11,-5.06,[0xffc466,0xee6558,0xb6ecb8,0xffe5ab][i%4],.055);
    prev=tip;
  }
  for(let j=0;j<=78;j++){
    const x=(j/78-.5)*8.6,y=4.16-.415*Math.abs(Math.sin(j*Math.PI/26));
    const tip=[x,y,-6.081];
    if(j)a.rod(prev,tip,.069,0x25513b,.064,6);
    for(const side of [-1,1]){
      a.rod(tip,[x+.14,y+.11*side,-6.172],.047,side<0?0x3e7652:0x2e583b,.003,4);
    }
    if(j%4===0)bulb(x,y-.024,-6.17,0xffd374);
    if(j%4===2)a.oval(x,y,-6.164,.059,.059,.059,j%3?0xb52528:gold,7);
    prev=tip;
  }
  wreath(a,0,3.809,-6.173,.373);
  wreath(a,-3.91,1.809,-4.751,.237);
  const garden=a.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  const bulbs=lit.mesh(new T.MeshBasicMaterial({vertexColors:true}));
  bulbs.userData.noShadow=true;
  const glints=new T.BufferGeometry();
  glints.setAttribute("position",new T.Float32BufferAttribute(points,3));
  glints.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const halos=new T.Points(glints,new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,uniforms:{dark:{value:0},clock:{value:0}},
    vertexShader:`
      uniform float clock,dark;
      varying vec3 glow;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        float pulse=.84+.15*sin(clock*2.35+position.y*3.25+position.x*7.34);
        glow=color*pulse*dark;
        eye.z+=.078;
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(295./max(.4,-eye.z),2.,86.);
      }`,
    fragmentShader:`
      varying vec3 glow;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float alpha=pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(glow,alpha*.82);
      }`,
  }));
  root.add(garden,bulbs,halos);
  const update=(time,day)=>{
    man.tail.rotation.set(.46+.17*Math.sin(2.2*time+h.x),.08,.29+.117*Math.sin(3.1*time+h.x));
    halos.material.uniforms.dark.value=1-day*.88;
    halos.material.uniforms.clock.value=time;
  };
  return {root,update};
}
