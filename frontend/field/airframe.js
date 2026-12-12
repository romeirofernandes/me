import * as T from "three";
import {assembly} from "./assembly.js";
import {gearHeight} from "./flight.js";

// A two-tone island courier. Local +Z points towards the long cream nose.
const teal=0x145158,paint=0x1f676a,midnight=0x13363f,offWhite=0xffedc8;
const orange=0xd65028,honey=0xf0a94e,metal=0x9aaba5,brass=0xc58b4f;
const leather=0x885738,charcoal=0x252f32,bronze=0x72523e,black=0x101c25;
const finish=()=>new T.MeshPhongMaterial({vertexColors:true,shininess:41,specular:0x514b42});
export const wingtip={x:2.826,y:.193,z:-1.504};
export const sockets=[-.536,.536],nozzleZ=-2.66,nozzleY=-.028;

function foils(a,side){
  function foil(rows){
    a.shell(rows,22,([span,y,leading,trailing,r,c],angle)=>{
      const f=(1-Math.cos(angle))*.5;
      const camber=r*Math.sin(angle)*(1.36-.96*f);
      const edge=f>.973?midnight:f<.024?metal:c;
      return [side*span,y+camber+.011*f,leading+(trailing-leading)*f,edge];
    },side>0);
  }
  foil([
    [.27,-.007,.424,-1.66,.158,teal],
    [.69,.007,.428,-1.57,.147,teal],[.91,.009,.568,-1.558,.128,paint],
    [1.13,.017,.47,-1.526,.116,paint],
    [1.46,.035,.12,-1.487,.093,paint],
    [1.87,.054,-.283,-1.486,.074,teal],
    [1.875,.054,-.288,-1.486,.074,offWhite],
    [2.19,.077,-.589,-1.504,.055,offWhite],
    [2.196,.077,-.594,-1.505,.055,orange],
    [2.31,.086,-.708,-1.517,.051,orange],
    [2.316,.086,-.714,-1.518,.051,offWhite],
    [2.384,.09,-.773,-1.522,.049,offWhite],
    [2.39,.09,-.781,-1.522,.049,teal],
    [2.672,.12,-1.048,-1.571,.035,paint],
    [2.748,.139,-1.12,-1.581,.032,teal],
    [2.781,.161,-1.164,-1.59,.025,orange],
    [2.824,.217,-1.284,-1.57,.016,orange],
    [2.845,.247,-1.496,-1.538,.004,honey],
  ]);
  // Inlaid panel joints, a brushed leading edge and two inspection covers.
  for(const [x0,x1,z0,z1,y0,y1] of [
    [.79,1.78,-1.16,-1.19,.082,.106],[1.79,2.66,-1.192,-1.362,.106,.148],
    [.83,1.856,.668,-.372,.141,.124],[1.88,2.65,-.39,-1.137,.124,.15],
    [1.74,1.74,-1.18,-1.475,.107,.074],[2.63,2.63,-1.358,-1.539,.144,.124],
  ])a.rod([side*x0,y0,z0],[side*x1,y1,z1],.0062,midnight,.0062,5);
  for(let i=0;i<11;i++){
    const f=i/10;
    a.oval(side*(.91+.8*f),.087+.023*f,-1.19-.027*f,.009,.006,.009,metal,5);
  }
  // A painted sunrise over a pair of peaks, like the badge on the rucksack.
  const x=side*1.396,y=.143,z=-.664;
  a.rod([x,y-.029,z],[x,y,z],.248,offWhite,.248,28);
  a.rod([x,y,z],[x,y+.003,z],.223,midnight,.223,28);
  a.oval(x+.061,y+.008,z+.076,.063,.005,.063,honey,14);
  for(const [dx,dz,l,r] of [[-.087,-.006,.183,-.98],[.007,-.023,.21,.92],[.094,-.031,.13,-.832]]){
    a.box(x+dx,y+.011,z+dz,l,.006,.036,offWhite,0,r);
  }
  a.box(x,y+.011,z-.111,.235,.006,.014,0x72b7ae);
  // Tapered stabilisers and swept, outward leaning fins.
  foil([
    [.65,.032,-1.526,-2.337,.074,teal],[.822,.065,-1.89,-2.694,.061,teal],
    [1.12,.093,-2.196,-2.97,.051,teal],[1.13,.096,-2.206,-2.971,.05,offWhite],
    [1.271,.105,-2.328,-2.981,.041,offWhite],[1.28,.105,-2.336,-2.982,.04,orange],
    [1.459,.137,-2.507,-3.015,.031,orange],[1.496,.149,-2.588,-2.978,.013,honey],
  ]);
  a.rod([side*.89,.096,-2.69],[side*1.466,.161,-2.855],.006,midnight,.006,5);
  a.shell([
    [.035,-1.105,-2.54,.088,midnight],[.278,-1.469,-2.622,.073,teal],
    [.694,-1.86,-2.754,.051,paint],[.7,-1.866,-2.755,.051,offWhite],
    [.858,-2.011,-2.819,.047,offWhite],[.865,-2.018,-2.823,.046,orange],
    [1.096,-2.223,-2.919,.028,orange],[1.123,-2.285,-2.88,.018,honey],
    [1.133,-2.467,-2.826,.003,brass],
  ],18,([alt,leading,trailing,r,c],q)=>[
    side*(.681+.369*alt)+r*Math.cos(q),alt,
    .5*(leading+trailing)+.5*(leading-trailing)*Math.sin(q),c
  ],true);
  for(const offset of [-1,1]){
    a.rod([side*.797+offset*.064,.317,-2.364],[side*1.088+offset*.024,1.101,-2.758],.007,midnight,.006,5);
  }
  a.oval(side*wingtip.x,wingtip.y,wingtip.z,.033,.032,.077,side<0?0xff5539:0x66ffaf,9);
}

function nacelle(a,x){
  const side=Math.sign(x);
  // Turn the outer skin back into the recess. Both sides of the rim
  // need a face when the camera looks across one engine at the other.
  const rings=[
    [nozzleZ+.225,.155,.155,black],[nozzleZ+.188,.162,.162,0x36251f],
    [nozzleZ+.068,.174,.174,0x4c3c36],[nozzleZ+.018,.183,.183,charcoal],
    [nozzleZ,.184,.184,0x77665b],[nozzleZ-.006,.191,.191,metal],
    [nozzleZ,.204,.204,0x797773],[nozzleZ+.025,.217,.216,0x504949],
    [nozzleZ+.061,.233,.225,bronze],[-2.455,.263,.242,metal],
    [-2.439,.268,.25,0x535254],[-2.421,.268,.25,midnight],[-2.392,.277,.259,brass],
    [-2.367,.277,.262,midnight],[-2.331,.281,.266,teal],[-2.201,.291,.284,teal],
    [-1.71,.327,.306,paint],[-.729,.359,.327,teal],[.016,.354,.319,teal],
    [.53,.318,.276,teal],[.576,.305,.283,offWhite],[.757,.289,.261,offWhite],
    [.79,.294,.272,honey],[.848,.287,.256,orange],[.849,.244,.213,bronze],
    [.79,.236,.208,black],[.701,.209,.175,black]
  ];
  a.shell(rings,24,([z,rx,ry,c],angle)=>{
    const sx=Math.cos(angle),sy=Math.sin(angle);
    const flare=T.MathUtils.smoothstep(z,-.1,.802);
    const seam=z< -2.442 && Math.cos(12*angle)<0;
    const tint=seam && c===bronze?0x37373a:seam&&c===metal?0x69645b:c;
    return [x+side*.112*flare+rx*sx,nozzleY+sy*ry,z-flare*.122*sy+(seam?.008:0),
      (z<.576 && z>-2.331 && sy>.665)?offWhite:tint];
  });
  const lip=x+side*.112;
  a.rod([lip,nozzleY,.684],[lip,nozzleY,.732],.231,black,.224,18);
  a.oval(lip,nozzleY,.733,.184,.163,.033,0x17272b,14);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6,c=Math.cos(t),s=Math.sin(t);
    a.rod([lip+.046*c,nozzleY+.047*s,.771],[lip+.196*c,nozzleY+.176*s,.742],.006,0x485256,.009,5);
    a.rod([x+.211*c,nozzleY+.209*s,nozzleZ+.018],[x+.268*c,nozzleY+.248*s,-2.441],
      .006,0x413d3d,.011,5);
    a.rod([x+.038*c,nozzleY+.038*s,nozzleZ+.177],
      [x+.143*Math.cos(t+.26),nozzleY+.143*Math.sin(t+.26),nozzleZ+.196],
      .007,0x72513d,.014,5);
  }
  a.oval(lip,nozzleY,.771,.053,.048,.051,metal);
  a.rod([x,nozzleY,nozzleZ+.208],[x,nozzleY,nozzleZ+.24],.17,black,.164,24);
  a.loop(x,nozzleY,nozzleZ+.156,.142,.009,0x9c633d,0,0,24);
  a.loop(x,nozzleY,nozzleZ+.191,.093,.006,0x895436,0,0,16);
  a.rod([x,nozzleY,nozzleZ+.105],[x,nozzleY,nozzleZ+.214],.012,0x413d3a,.069,14);
  for(let j=0;j<6;j++){
    const z=-.672-j*.086,y=.302+j*.0005;
    a.box(x,y,z,.24,.013,.039,midnight,.17,-.139*side);
    a.box(x,y+.008,z+.016,.235,.01,.009,metal,0,-.139*side);
  }
}

export function airframe(){
  const a=assembly();
  // Cut the cockpit well into the upper shell between the headrest and the dash.
  a.shell([
    [-2.782,.077,.018,.02,.02,bronze],[-2.689,.086,.119,.107,.115,teal],
    [-2.389,.09,.237,.166,.191,teal],[-1.974,.109,.303,.203,.236,teal],
    [-1.316,.087,.397,.258,.353,offWhite],[-.458,.06,.468,.278,.407,offWhite],
    [-.165,.051,.491,.237,.44,offWhite],[.016,.038,.502,.12,.461,midnight],
    [.091,.036,.505,.109,.463,midnight],[.356,.025,.518,.098,.463,midnight],
    [1.235,.022,.456,.111,.415,midnight],[1.365,.018,.441,.13,.408,midnight],
    [1.624,.009,.404,.19,.37,teal],[1.822,0,.376,.311,.347,offWhite],
    [2.281,-.012,.282,.263,.28,offWhite],[2.745,-.027,.191,.196,.199,offWhite],
    [2.752,-.027,.19,.196,.198,orange],[2.985,-.054,.126,.132,.143,orange],
    [2.991,-.055,.125,.131,.142,midnight],[3.237,-.079,.039,.044,.044,midnight],
    [3.303,-.083,.003,.003,.003,honey]
  ],32,([z,y,w,top,bottom,c],angle)=>{
    const dy=Math.sin(angle);
    const paint=z<2.743?(dy<-.25?teal:dy<-.12?orange:dy<.05?midnight:dy<.39?offWhite:c):c;
    const well=z>=.091&&z<=1.235?T.MathUtils.smoothstep(dy,.63,.93):0;
    return [w*Math.cos(angle),y+dy*(dy>0?top:bottom)-.441*well,z,well>.4?black:paint];
  });
  const saddle=[
    [-.624,.32,.05,.327],[-.175,.423,.034,.356],[.063,.43,.034,.348]
  ];
  const dashboard=[
    [1.29,.394,.035,.347],[1.429,.371,.031,.351],[1.653,.295,.021,.344],
    [1.812,.195,.032,.334],[1.964,.132,.074,.262]
  ];
  for(const deck of [saddle,dashboard])a.shell(deck,28,([z,w,base,top],q)=>{
    const c=Math.cos(q),v=Math.sin(q);
    const x=w*Math.sign(c)*Math.abs(c)**.64;
    const y=(top+base)*.5+.5*(top-base)*Math.sign(v)*Math.abs(v)**.68;
    return [x,y,z,v>.76&&z>-.26&&z<1.66?midnight:v<-.71?teal:offWhite];
  });
  for(const side of [-1,1]){
    foils(a,side);
    nacelle(a,side*.536);
    // Padded shoulders and a narrow hand rail line the open well.
    a.box(side*.354,.165,.669,.115,.324,1.304,offWhite);
    a.box(side*.301,.134,.669,.026,.385,1.299,midnight);
    a.rod([side*.308,.295,-.103],[side*.294,.286,1.307],.043,leather,.036);
    a.rod([side*.37,.289,-.226],[side*.35,.303,1.257],.073,offWhite,.074,10);
    // The narrow footplate sits just forward of the intake, below the sill.
    for(const z of [1.014,1.393]){
      a.rod([side*.383,-.108,z],[side*.697,-.315,z],.029,bronze);
    }
    a.box(side*.69,-.322,1.231,.257,.038,.49,midnight);
    for(let i=0;i<6;i++)a.box(side*.696,-.297,1.036+i*.077,.191,.014,.021,metal);
    // Side stripes continue over the curved shoulder to the intake.
    a.rod([side*.371,.148,1.569],[side*.45,.143,.744],.007,bronze,.009,6);
    a.rod([side*.421,.236,1.131],[side*.418,.227,1.264],.012,bronze,.011,5);
    a.rod([side*.35,.303,1.257],[side*.165,.302,1.828],.073,offWhite,.027,10);
    a.rod([side*.382,.346,-1.199],[side*.38,.351,1.224],.017,brass,.017,6);
    a.rod([side*.382,.32,-1.193],[side*.383,.321,1.229],.025,midnight,.027,7);
    a.box(side*.187,-.37,.516,.142,.061,1.262,midnight,-.013);
    a.rod([side*.61,-.26,-.97],[side*.61,-.322,.26],.058,bronze,.052);
    for(let i=0;i<9;i++)a.oval(side*.438,.32,.11+.136*i,.008,.011,.009,bronze,5);
  }
  // An actual seat below the lip leaves a clear path for the pilot's legs.
  a.oval(0,-.296,.467,.282,.042,.339,leather,16);
  a.box(0,.127,.149,.532,.899,.144,0x4c3429,-.167);
  for(let row=0;row<6;row++){
    const y=-.136+.111*row;
    a.oval(0,y,.241-.17*y,.25,.077,.041,leather,12);
  }
  a.oval(0,.521,.119,.239,.102,.091,0x71442f,16);
  for(const side of [-1,1]){
    const x=side*.176;
    a.rod([side*.139,.506,.199],[x,-.01,.265],.023,midnight,.03,7);
    a.rod([x,-.01,.265],[side*.233,-.213,.376],.029,midnight,.025,7);
    a.box(x,.184,.255,.069,.066,.021,brass,-.16);
    a.box(x,.183,.268,.041,.034,.011,charcoal,-.16);
    a.rod([side*.243,.425,.118],[side*.248,-.256,.251],.022,leather);
  }
  a.box(0,.125,1.357,.579,.438,.146,midnight);
  a.oval(0,.328,1.449,.323,.132,.21,midnight);
  for(const x of [-.155,0,.155]){
    a.rod([x,.338,1.313],[x,.338,1.269],.057,brass,.057,12);
    a.rod([x,.338,1.272],[x,.338,1.264],.046,black,.046,12);
    a.rod([x,.337,1.258],[x+.019,.359,1.258],.005,offWhite,.003,5);
  }
  // Dorsal fairing and underside cooling slots.
  a.oval(0,.284,-1.336,.132,.106,.842,teal,18);
  for(let i=0;i<8;i++)a.box(0,-.385,-.341+i*.093,.174,.062,.032,bronze);
  a.oval(0,-.319,1.512,.128,.091,.37,teal,14);
  for(const side of [-1,1]){
    const x=side*.317;
    a.rod([x,-.209,-.539],[x,-.302,.167],.09,midnight,.102,10);
    a.rod([x,-.375,.277],[x,-.326,1.139],.034,bronze,.027,6);
    a.rod([x,-.37,.443],[x,-.325,1.061],.029,metal,.021,6);
    a.box(side*.092,-.408,.826,.102,.03,.457,offWhite,-.066);
    a.box(side*.599,-.335,-.64,.223,.036,.549,midnight,-.035);
    a.box(side*.599,-.354,-.64,.175,.009,.487,metal,-.035);
  }
  const body=a.mesh(finish());
  body.name="courier";
  return body;
}

const mounts=[[0,1.591],[-.703,-.662],[.703,-.662]];
const pivot=-.105;
export function undercarriage(){
  const wheels=new T.Group(),material=finish();
  wheels.name="wheels";
  for(const [x,z] of mounts){
    const a=assembly(),y=-gearHeight+.221;
    a.rod([x*.829,pivot,z+.155],[x,y,z],.032,metal);
    a.rod([x*.829,pivot,z+.155],[x*.924,y+.151,z+.068],.051,midnight);
    a.rod([x,y+.058,z+.017],[x*.896,-.284,z-.236],.019,brass);
    for(const dx of [-.029,.029])a.loop(x+dx,y,z,.137,.034,charcoal,0,Math.PI/2,16);
    a.rod([x-.063,y,z],[x+.063,y,z],.117,0x171c1c,.117,16);
    a.rod([x-.069,y,z],[x+.069,y,z],.082,metal,.082,14);
    a.rod([x-.074,y,z],[x+.074,y,z],.051,bronze,.051,12);
    const leg=a.mesh(material);
    leg.geometry.translate(0,-pivot,-z-.155);
    wheels.add(leg);
  }
  return wheels;
}

// Fold the complete struts into the belly. At touchdown, hold the tyres
// against the pad while the last 9 cm of travel load the suspension.
export function lowerGear(model,gear,clearance,pitch){
  const wheels=model.getObjectByName("wheels");
  wheels.visible=gear>.015;
  const shade=model.getObjectByName("contact");
  shade.visible=gear>.98&&clearance<.63;
  if(!wheels.visible)return;
  for(let i=0;i<mounts.length;i++){
    const leg=wheels.children[i],z=mounts[i][1];
    const load=T.MathUtils.clamp(clearance+z*Math.sin(pitch),-.035,.09);
    const extension=T.MathUtils.smoothstep(gear,i===0?.06:0,i===0?1:.91);
    leg.position.set(0,pivot-load*extension,z+.155);
    leg.rotation.x=1.58*(1-extension);
  }
  if(shade.visible){
    shade.position.y=.056-gearHeight-clearance;
    shade.rotation.x=pitch;
    shade.scale.y=1-T.MathUtils.smoothstep(clearance,0,.63);
  }
}

// Screen-sized shadow maps cannot resolve the last centimetres of
// contact under a wheel. A single soft decal fills that small gap.
export function padContact(){
  const g=new T.PlaneGeometry(3.72,4.9).rotateX(-Math.PI/2);
  const shade=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`
      varying vec2 ground;
      varying float weight;
      void main(){
        weight=length(modelMatrix[1].xyz);
        ground=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 ground;
      varying float weight;
      void main(){
        vec2 p=ground*vec2(1.19,.76);
        vec2 front=(ground-vec2(0.,1.591))*vec2(6.1,4.1);
        vec2 mainGear=(vec2(abs(ground.x),ground.y)-vec2(.703,-.662))*vec2(6.,4.);
        float occlusion=.212*exp(-dot(p,p))+.52*weight*(exp(-dot(front,front))+exp(-dot(mainGear,mainGear)));
        gl_FragColor=vec4(.089,.059,.047,occlusion*weight);
      }`
  }));
  shade.userData.noShadow=true;
  shade.name="contact";
  return shade;
}
