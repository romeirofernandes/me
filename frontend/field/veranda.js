import * as T from "three";
import { assembly } from "./assembly.js";

const dark=0x533c32, cedar=0x996947, maple=0xc69665, honey=0xdba369, ivory=0xf0d6a2;
const paint={
  projects:[0x375d55,0xcd6145,0xf3b946],
  experience:[0x294b60,0xfff5cf,0x8ebee1],
  achievements:[0x68413b,0xae78ab,0xf7d7ba],
  journal:[0x315749,0xf7cec2,0xf1b661],
  post:[0x953f3c,0xda7158,0xf7cf86],
};

// Folded leaves catch highlights along the midrib. A whole flower box is
// batched with the railing so dozens of stems cost no additional draws.
function leaf(a,x,y,z,u,w,h,c,slope=.22){
  const dx=Math.cos(u),dz=Math.sin(u);
  const shape=new T.BufferGeometry();
  shape.setAttribute("position",new T.Float32BufferAttribute([
    x,y,z, x+.44*h*dx-w*dz,y+(slope*.44+.14)*h,z+.44*h*dz+w*dx,
    x+.54*h*dx,y+(slope*.54+.24)*h,z+.54*h*dz, x+.44*h*dx+w*dz,y+(slope*.44+.14)*h,z+.44*h*dz-w*dx,
    x+dx*h,y+slope*h,z+dz*h,
  ],3));
  shape.setIndex([0,1,2,2,1,4,0,2,3,3,2,4]);shape.computeVertexNormals();
  a.add(shape,c);
}

function flower(a,x,y,z,blossom,u){
  const r=.057+.014*Math.sin(u*8.3);
  a.shell([[0,.013,0xb75c2d],[.42,.038,blossom],[1,.007,blossom]],12,([f,h,c],theta)=>{
    const l=r*f*(.8+.21*Math.cos(theta*6));
    const dy=l*Math.cos(theta+u);
    return [x+l*Math.sin(theta+u),y+h+dy*.64,z+dy*.77-h*.55,c];
  });
  a.oval(x,y+.023,z-.018,.023,.018,.02,0xffce54,5);
}

function windowBox(a,side,z,h){
  const [shade,rose,gold]=paint[h.collection],x=side*2.45;
  a.box(x,.98,z,1.61,.33,.35,shade);
  a.box(x,1.146,z,1.66,.064,.404,honey);
  a.box(x,.838,z,1.62,.056,.375,cedar);
  a.box(x,1.168,z,1.54,.045,.31,0x3d3625);
  for(let i=-4;i<=4;i++){
    const t=x+i*.174;
    a.box(t,.985,z-.18,.162,.234,.027,shade);
    a.oval(t,1.063,z-.199,.012,.012,.007,honey,4);
    const phase=t*16.18;
    for(let k=0;k<6;k++){
      const u=k*2.4+phase;
      leaf(a,t,1.19+.027*Math.sin(phase),z-.055,u,.053,.19+.06*Math.cos(k+phase),
        [0x40613d,0x618342,0x849543][k%3]);
    }
    for(let k=0;k<2;k++){
      const top=1.334+.1*Math.cos(phase+k*4),fx=t+.064*(k?1:-1);
      a.rod([t,1.17,z],[fx,top,z-.09*k],.008,0x537536,.005,3);
      flower(a,fx,top,z-.09*k,(i+k)%3?rose:gold,phase);
    }
    if(i%2===0){
      let last=[t,1.201,z-.1];
      for(let k=0;k<4;k++){
        const end=[t+.031*Math.sin(phase+k*.8),1.191-.087*k,z-.235];
        a.rod(last,end,.009,0x507034,.006,3);
        last=end;
        leaf(a,...end,k%2?-.58:-2.6,.047,.12,[0x598346,0x739a44][k%2],-.71);
      }
    }
  }
}

// Ivy growing on one or both ends of the verandah. Keep the threshold,
// sightlines to the writing desk and the player's path along the porch free.
function vine(a,x,y,z,length,rose){
  let last=[x,y,z];
  for(let i=0;i<28;i++){
    const t=i/27,u=i*2.39997+x;
    const end=[x+.105*Math.sin(u*.42),y+t*length,z-.063*Math.sin(u)];
    a.rod(last,end,.014,0x426038,.011,4);
    for(let j=0;j<3;j++){
      const side=u+j*2.09;
      leaf(a,...end,side,.059,.223-.046*t,j?0x456d3a:0x739643);
    }
    if(i%4===2)flower(a,end[0]-.076*Math.sin(u),end[1],z-.146,rose,u);
    last=end;
  }
}

export function veranda(h,solid){
  const a=assembly();
  const [shade,rose]=paint[h.collection];
  for(const side of [-1,1]){
    // Chamfered caps, deep beam ends, pegged diagonal knee braces.
    const x=side*4.19,z=-5.77;
    a.box(x,1.55,z,.209,3.14,.212,cedar);
    solid(x,z,.24,.25,3.18,-.12);
    for(const sign of [-1,1]){
      a.box(x+.063*sign,1.41,z-.114,.024,2.18,.02,honey);
      a.box(x-.04*sign,1.49,z+.109,.016,2.19,.015,maple);
    }
    for(const [y,w,height,c] of [[.04,.33,.36,dark],[.24,.37,.075,maple],[.314,.254,.084,shade],
      [2.67,.272,.094,shade],[2.78,.307,.135,honey],[2.89,.363,.102,cedar],[3,.4,.1,dark]]){
      a.box(x,y,z,w,height,w,c);
    }
    a.rod([x,2.17,z],[x-side*.79,3.05,z],.092,cedar,.092,4);
    a.rod([x,2.17,z],[x,3.06,-4.74],.086,cedar,.086,4);
    for(const [xx,yy] of [[x,2.22],[x-side*.63,2.9]]){
      a.rod([xx,yy,z-.134],[xx,yy,z-.092],.028,0x463730,.032,6);
    }
    for(const level of [0,3.26]){
      const bx=2.45*side,mid=level+1.81;
      for(const s of [-1,1]){
        a.box(bx+s*.807,mid,-4.582,.094,1.399,.112,ivory);
        a.box(bx+s*.781,mid,-4.644,.027,1.286,.017,maple);
        a.box(bx+s*.387,mid,-4.527,.033,1.218,.077,ivory);
        a.box(bx+s*.586,mid-.778,-4.705,.109,.241,.25,cedar);
      }
      a.box(bx,mid+.68,-4.623,1.85,.104,.192,ivory);
      a.box(bx,mid+.767,-4.66,1.94,.085,.276,shade);
      a.box(bx,mid-.588,-4.634,1.82,.084,.263,ivory);
      for(const dz of [-.73,.73]){
        a.box(side*4.55,mid-.053,dz,.18,1.38,.054,ivory);
        a.box(side*4.644,mid-.053,dz,.039,1.32,.014,honey);
      }
      a.box(side*4.618,mid+.657,0,.32,.099,3.28,ivory);
      a.box(side*4.66,mid+.733,0,.34,.085,3.39,shade);
      for(const s of [-1,1]){
        const px=bx+s*1.075;
        for(const y of [mid-.45,mid+.397]){
          a.box(px,y,-4.739,.39,.041,.034,0x4a4841);
          a.oval(px+s*.116,y,-4.765,.023,.023,.012,0xd9a060,5);
        }
      }
    }
    // Fascia brackets, iron tie ends, rafter tails and deep corner boards.
    for(const z of [-4.46,4.46]){
      a.box(4.688*side,3.21,z,.058,6.43,.29,maple);
      for(let k=0;k<6;k++)a.box(4.721*side,k*1.17+.19,z,.073,.17,.34,cedar);
    }
    for(let j=0;j<12;j++){
      const z=j*.83-4.56;
      a.box(4.844*side,6.303,z,.185,.135,.185,maple,0,0,-side*.37);
    }
    a.box(side*4.952,6.476,0,.15,.285,10.04,shade,0,0,-side*.37);
    a.box(side*2.389,7.424,-5.074,5.31,.085,.057,honey,0,0,-side*.37);
    for(let j=0;j<8;j++){
      const x=side*(.77+j*.492);
      a.box(x,8.18-Math.abs(x)*.389,-4.81,.094,.16,.48,cedar,0,0,-side*.37);
    }
    a.box(side*3.498,6.98,-4.622,.141,.923,.13,cedar);
    a.box(side*2.442,7.21,-4.627,.12,1.28,.136,cedar);
    a.box(side*3.11,6.91,-4.63,1.2,.106,.145,cedar,0,0,-side*.71);
    for(const x of [side*.65,side*4.22]){
      a.box(x,3.763,-5.959,.132,1.036,.14,shade);
      a.box(x,4.324,-5.959,.18,.116,.177,maple);
      a.oval(x,4.398,-5.959,.067,.103,.067,ivory,7);
    }
    // Foundations fill the gap where the terrace drops toward the landing pad.
    a.box(side*4.447,-.29,0,.36,.69,9,0x746c59);
    for(let k=0;k<14;k++){
      a.box(side*4.615,-.17,-4.23+k*.65,.124,.445,.636,
        [0x908471,0xa69680,0x9b8d7c][k%3],.022*Math.sin(k));
    }
    if(!h.winter){
      windowBox(a,side,-4.83,h);
      if(h.collection!=="experience"||side<0)vine(a,x,.04,z-.104,2.56,rose);
    }
    if(h.collection==="experience"&&side>0){
      a.loop(2.38,3.744,-6.03,.321,.087,0xb94331);
      for(let i=0;i<4;i++){
        const u=i*Math.PI/2;
        a.box(2.38+.322*Math.cos(u),3.744+.322*Math.sin(u),-6.034,.181,.106,.171,ivory,0,0,u);
      }
      a.loop(2.38,3.744,-6.03,.442,.012,honey);
    }
  }
  for(let j=-4;j<=4;j++){
    const x=j*.92;
    for(const sign of [-1,1])a.box(x,3.79,-5.94,.033,.986,.047,maple,0,0,.835*sign);
  }
  a.box(0,3.313,-5.951,8.862,.122,.144,shade);
  a.box(0,3.105,-5.961,9.28,.165,.136,shade);
  a.box(0,2.994,-5.956,9.244,.058,.128,honey);
  a.box(0,4.279,-5.95,9.084,.056,.196,shade);
  a.box(0,6.449,-4.713,9.426,.096,.085,maple);
  a.box(0,8.428,0,.226,.183,10.14,shade);
  for(const x of [-.671,.671])a.box(x,1.144,-4.607,.092,2.234,.164,ivory);
  a.box(0,2.24,-4.64,1.55,.118,.243,ivory);
  a.box(0,2.337,-4.652,1.641,.078,.264,shade);
  a.box(0,.069,-4.682,1.41,.129,.42,maple);
  a.box(0,.023,-5.06,1.71,.125,.379,cedar);
  const mesh=a.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  return mesh;
}

// A single batch for distant silhouettes. Keep the roof pitch, window
// colours, rail, gable and chimney so overflights retain the architecture.
export function cottageOutline(h){
  const a=assembly(),shade=paint[h.collection][0];
  // At a distance a painted rectangle keeps the sash and shutter
  // divisions crisp for two triangles. Give each its outward normal.
  function panel(x,y,z,w,height,tint,side=0){
    a.add(new T.PlaneGeometry(w,height).rotateY(side?side*Math.PI/2:Math.PI).translate(x,y,z),tint);
  }
  a.box(0,3.11,0,9.22,6.68,9.14,h.tone);
  a.box(0,6.99,0,5.4,1.27,9.08,h.tone);
  for(const side of [-1,1]){
    a.box(side*2.37,7.37,0,5.23,.31,9.91,h.winter?0xe8f4fd:0x57595c,0,0,-side*.37);
    a.box(side*2.36,7.37,-5,5.26,.17,.102,ivory,0,0,-side*.37);
    a.box(side*4.19,1.55,-5.77,.228,3.22,.228,cedar);
    for(const y of [1.81,5.07]){
      const x=2.45*side;
      panel(x,y,-4.614,2.35,1.41,shade);
      panel(x,y,-4.63,1.79,1.42,ivory);
      panel(x,y,-4.65,1.61,1.24,0x596362);
      panel(x,y,-4.676,.084,1.36,ivory);
      panel(x,y,-4.676,1.68,.078,ivory);
      panel(side*4.625,y,0,3.25,1.48,ivory,side);
      panel(side*4.646,y,0,3.01,1.26,0x546568,side);
      panel(side*4.66,y,0,.117,1.32,cedar,side);
      panel(side*4.66,y,0,3.1,.091,ivory,side);
      if(side>0){
        panel(0,y-.71,-4.62,1.38,2.36,ivory);
        panel(0,y-.71,-4.64,1.16,2.25,dark);
        panel(0,y-.31,-4.655,.81,.76,shade);
      }
    }
  }
  for(const side of [-1,1]){
    a.box(4.55*side,3.08,-4.5,.21,6.68,.32,cedar);
    a.box(4.55*side,3.08,4.5,.21,6.68,.32,cedar);
    a.box(4.68*side,6.385,0,.39,.17,9.79,dark);
    a.box(2.45*side,1.07,-4.66,1.83,.237,.36,shade);
  }
  a.box(0,3.18,-5.3,9.25,.258,1.57,dark);
  a.box(0,4.25,-5.95,9.06,.135,.155,ivory);
  for(let i=-6;i<=6;i++)a.box(i*.721,3.7,-5.95,.10,1,.115,dark);
  a.box(-1.92,8.14,3.72,.85,1.74,.83,0x905f4d);
  if(h.winter){
    a.rod([6.6,-.09,-1.8],[6.6,3.96,-1.8],1.39,0x214c38,.016);
    for(let i=0;i<4;i++)a.rod([6.6,i+.27,-1.8],[6.6,i+.92,-1.8],1.17-i*.302,0xe0edeb,.042);
  }
  return a.mesh();
}

export function cottageGlass(){
  const panes=assembly();
  for(const side of [-1,1]){
    for(const y of [1.826,5.024]){
      panes.add(new T.PlaneGeometry(1.6,1.238).translate(side*2.45,y,-4.49),0xffffff);
      panes.add(new T.PlaneGeometry(3,1.238).rotateY(Math.PI/2).translate(side*4.54,y,0),0xffffff);
    }
  }
  const glass=new T.MeshPhongMaterial({color:0xadccc9,transparent:true,opacity:.19,shininess:86,
    specular:0xffe9ba,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
      float fresnel=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
      float sky=reflect(-normalize(vViewPosition),normal).y;
      outgoingLight+=vec3(.23,.38,.54)*(.47+sky*.34+fresnel*.45);
      diffuseColor.a+=.34*fresnel;
      #include <opaque_fragment>
    `);
  };
  const mesh=panes.mesh(glass);mesh.userData.noShadow=true;
  return mesh;
}
