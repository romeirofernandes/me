import * as T from "three";
import {assembly} from "./assembly.js";

const brass=0xe2b56d,linen=0xf3d9ac,leather=0x654533;
const tint=(color,f)=>new T.Color(color).multiplyScalar(f);

// A tiny enamel sunrise shared by the scouts' field gear.
function badge(a,x,y,z,r,face){
  const h=face*.003;
  a.rod([x,y,z],[x,y,z+h],r,brass,r,16);
  a.rod([x,y,z+h],[x,y,z+2*h],r*.88,0x204744,r*.88,16);
  a.oval(x+r*.26,y+r*.33,z+h*2.2,r*.201,r*.201,.002,0xffba5f,8);
  for(const [dx,dy,w,angle] of [[-.36,-.03,.827,.86],[.07,-.08,.94,-.83],[.42,-.146,.54,.77]]){
    a.box(x+dx*r,y+dy*r,z+h*2.4,r*w,.128*r,.0028,linen,0,0,angle);
  }
  a.box(x,y-r*.41,z+h*2.4,1.17*r,.093*r,.003,0x77beb5);
}

export function fieldPack(pack,who){
  if(who.pack==="satchel")return;
  const a=assembly();
  const hide=0x69442a;
  for(const s of [-1,1]){
    const x=s*.145;
    // Folded straps with keepers, holes and buckle tongues.
    a.box(x,.035,-.398,.045,.022,.003,0x513326);
    a.box(x,.031,-.403,.005,.024,.006,brass);
    a.box(x,.128,-.385,.043,.101,.012,hide);
    // Follow the shoulder from the lower ribs over to the pack.
    const webbing=[[-.19,.091,-.95],[-.135,.153,-.52],[-.056,.188,-.2],
      [.045,.202,0],[.13,.181,.47],[.184,.116,1.14],[.203,.024,1.5],
      [.194,-.076,1.8],[.139,-.191,2.3]];
    a.shell(webbing,12,([y,z,t],u)=>{
      const rounded=n=>Math.sign(n)*Math.sqrt(Math.abs(n));
      const depth=.015*rounded(Math.cos(u));
      return [s*.185+.031*rounded(Math.sin(u)),y+depth*Math.sin(t),z+depth*Math.cos(t),
        Math.abs(Math.sin(u))>.94?0x573923:0x896549];
    });
    a.box(s*.185,.04,.219,.069,.042,.017,brass,-.18);
    a.box(s*.185,.04,.228,.048,.022,.003,leather,-.18);
    for(let i=0;i<3;i++)a.box(x,.003-i*.021,-.381,.005,.005,.003,0x2e241d);
    for(const h of [.131,.204])a.box(s*h,.28,-.332,.008,.026,.005,0xb5b597);
    a.rod([s*.269,.28,-.25],[s*.276,.28,-.25],.084,0x405751,.084,16);
    for(const r of [.071,.043,.021]){
      a.rod([s*.276,.28,-.25],[s*(.28-.022*r),.28,-.25],r,r===.043?0x4f655d:0x87988a,r,16);
    }
    a.box(s*.087,-.137,-.399,.026,.089,.014,hide);
    a.oval(s*.087,-.158,-.408,.009,.009,.004,brass,6);
    for(let j=0;j<9;j++){
      a.box(s*(.011+j*.02),.097,-.383,.012,.003,.003,0xefe1bc);
      a.box(s*(.005+j*.013),-.205,-.395,.008,.003,.003,0xd3ae7c);
    }
  }
  a.box(0,-.112,-.396,.235,.016,.01,0x584237);
  a.box(0,-.102,-.399,.233,.006,.007,0xcea574);
  badge(a,0,.158,-.383,.048,-1);
  // Brushed aluminium canteen with a contrasting shoulder and screw cap.
  const x=-.261,z=-.266;
  a.oval(x,-.079,z,.054,.116,.083,0x577879,11);
  a.rod([x,-.129,z],[x,-.082,z],.064,hide,.064,12);
  a.rod([x,.018,z],[x,.042,z],.044,0xb7b9a2,.024,10);
  a.rod([x,.042,z],[x,.068,z],.031,0x40372d,.031,10);
  a.rod([x,.048,z],[x,.053,z],.032,brass,.032,10);
  a.rod([.266,.14,-.29],[.269,.16,-.29],.046,0xd7ab71,.043,14);
  a.rod([.269,.161,-.29],[.269,.162,-.29],.031,0x8a6945,.03,12);
  a.rod([.269,.162,-.29],[.269,.164,-.29],.024,linen,.024,12);
  a.box(.246,-.021,-.34,.028,.034,.008,brass,0,0,-.13);
  pack.add(a.mesh());
}

export function fieldShirt(chest,hips,who){
  const a=assembly();
  // The placket follows the curve of the shirt, including the tucked hem.
  const row=[[-.275,.173],[-.205,.168],[-.121,.182],[-.046,.195],[.034,.211],[.111,.219],[.148,.192]];
  for(let i=1;i<row.length;i++){
    const [y,z]=row[i],[py,pz]=row[i-1];
    const length=Math.hypot(y-py,z-pz);
    a.box(0,(py+y)*.5,(pz+z)*.5,.036,length+.002,.015,who.collar,Math.atan2(z-pz,y-py));
    if(i<row.length-1)a.oval(0,y,z+.009,.01,.009,.004,brass,7);
  }
  a.box(0,-.309,.188,.057,.031,.003,0x573420);
  a.box(.013,-.307,.192,.036,.005,.005,brass);
  for(const s of [-1,1]){
    a.oval(s*.117,.059,.22,.011,.011,.005,brass,8);
    a.box(s*.112,.018,.21,.046,.007,.005,tint(who.coat,.7),0,s*.263);
    a.box(s*.091,-.308,.171,.026,.086,.026,tint(who.trousers,1.3),0,s*.272);
    for(let j=0;j<5;j++)a.box(s*(.083+j*.013),-.009,.219-j*.003,.008,.003,.002,0xd6b488);
  }
  if(who.pack==="satchel"){
    for(let i=0;i<3;i++)a.box(.057+.001*i,-.033+i*.011,.23,.064,.006,.007,linen,0,0,-.128);
    a.box(.152,.085,.229,.068,.049,.012,0xc2b28a);
    const latch=assembly();
    latch.box(.267,.023,.04,.012,.072,.033,brass);
    latch.box(.274,.016,.04,.004,.046,.021,leather);
    hips.add(latch.mesh());

  }else{
    badge(a,-.094,.09,.223,.026,1);
  }
  chest.add(a.mesh());
}

export function fieldHands(hand,wrist,side,who){
  const a=assembly();
  const skin=who.skin,warm=tint(skin,.83);
  // Cup the palm around the same grip point as the oars and handlebars.
  a.shell([[0,.043,.034],[.032,.05,.036],[.076,.054,.032],[.095,.049,.025],[.104,0,0]],12,
    ([y,w,d],angle)=>[w*Math.sin(angle),y,d*Math.cos(angle)-.004,skin]);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.025*side,tip=[.139,.147,.14,.124][i],r=.0135-i*.0006;
    const knuckle=[x,.085,-.002],bend=[x,tip-.013,-.019],end=[x*.94,tip-.032,-.051];
    a.rod(knuckle,bend,r*1.14,skin,r,8);
    a.oval(...bend,r,r,r,7);
    a.rod(bend,end,r,skin,r*.89,8);
    a.oval(...end,r*.9,r*.93,r*.9,warm,7);
  }
  a.oval(-.033*side,.044,-.022,.023,.035,.021,skin,9);
  a.rod([-.044*side,.044,-.024],[-.047*side,.08,-.052],.019,skin,.015,9);
  a.oval(-.044*side,.084,-.053,.016,.018,.016,skin,8);
  hand.add(a.mesh());
  const band=assembly();
  band.rod([0,-.026,0],[0,.03,0],.074,leather,.061,16);
  band.rod([0,.022,0],[0,.028,0],.064,0xb5824e,.063,16);
  if(side===1){
    band.rod([0,.002,.047],[0,.002,.071],.043,brass,.042,12);
    band.rod([0,.002,.07],[0,.002,.074],.033,0x254d50,.033,12);
    band.box(0,.002,.076,.009,.051,.004,linen,0,0,.41);
    band.box(-.004,.013,.078,.009,.029,.004,0xe96541,0,0,.41);
  }
  wrist.add(band.mesh());
}

export function hikingBoot(boot,ankleHeight){
  const a=assembly();
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const z=.05+i*.025,y=.177-i*.014-ankleHeight;
      a.oval(side*.044,y-.01,z,.011,.006,.011,brass,6);
      a.rod([side*.045,y-.008,z],[-side*.042,y-.02,z+.025],.0048,0xe0bb83,.0047,5);
    }
    for(let i=0;i<6;i++){
      const z=-.066+i*.05;
      a.box(side*.053,.007-ankleHeight,z,.082,.013,.029,0x332c26,0,.35*side);
    }
    a.rod([side*.102,.041-ankleHeight,-.017],[side*.104,.041-ankleHeight,.165],.004,0xad7750,.004,5);
  }
  boot.add(a.mesh());
}

export function trailHat(hat,who){
  const a=assembly(),rim=0x644831;
  // Pinch the side curls, dip the front against rain and bind the edge.
  const profile=[[.48,.003,who.felt],[.72,0,who.felt],[.96,0,who.felt],[1,.002,rim],
     [1.012,-.004,rim],[1,-.014,rim],[.974,-.017,who.felt],[.72,-.017,who.felt],[.47,-.017,who.felt]];
  a.shell(profile,36,([r,y,c],angle)=>{
    const x=Math.cos(angle),z=Math.sin(angle);
    return [x*r*.296,y+(.052*x**4-.027*z+.006*Math.sin(angle*3))*r**3,z*r*.299,c];
  });
  for(const h of [.01,.045]){
    a.shell([[.26,h-.003],[.26,h+.003]],32,([r,y],angle)=>[
      r*.77*Math.cos(angle),y,r*.72*Math.sin(angle),0xbc9058
    ],true);
  }
  a.box(.19,.031,.043,.013,.048,.06,brass,0,-.214);
  a.box(.197,.031,.042,.007,.032,.041,0x594032,0,-.214);
  a.rod([.195,.037,-.012],[.237,.187,-.089],.005,0xc6a583,.0016,6);
  for(let j=0;j<9;j++){
    const x=.196+.0047*j,y=.061+.014*j,z=-.026-.007*j;
    a.rod([x,y,z+.005],[x+.006,y+.02,z-.02],.014-j*.0008,j>6?0x944b31:0x367476,.003,6);
  }
  hat.add(a.mesh());
}

export function faceDetails(skull,who){
  const a=assembly(),hair=who.hair;
  if(who.style==="short"||who.style==="fringe"){
    // A scalloped hairline stays under the brim and leaves room for ears.
    for(let j=0;j<=12;j++){
      const q=-1.77+j*3.54/12,r=.15+.006*Math.sin(j*.8);
      const x=Math.sin(q)*r,z=-Math.cos(q)*r*.934;
      const y=.177+.057*Math.abs(Math.sin(q))-.009*Math.sin(j*2.3);
      a.oval(x,y,z,.042,.098,.045,tint(hair,.875+.16*Math.sin(j*2.1)),9);
    }
  }
  if(who.hat==="cap"){
    badge(a,0,.334,.151,.035,1);
    for(const s of [-1,1]){
      a.rod([s*.092,.272,.145],[s*.084,.35,.111],.0035,0xbba779,.0035,5);
      a.rod([s*.084,.35,.111],[0,.391,0],.0035,0xbba779,.0035,5);
    }
  }
  if(who.hat==="flat"){
    a.box(.172,.318,-.018,.018,.011,.092,brass);
    for(let i=0;i<3;i++)a.oval(-.159,.31,.095-i*.038,.009,.009,.009,brass,6);
  }
  skull.add(a.mesh());
}
