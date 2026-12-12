import * as T from "three";
import { assembly } from "./assembly.js";
import { seededRandom } from "./landscape.js";

function canvas(size,height=size){
  const tile=document.createElement("canvas");tile.width=size;tile.height=height;
  const texture=new T.CanvasTexture(tile);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return {ctx:tile.getContext("2d"),texture};
}

// Soft contact under each leg and cabinet keeps the furniture grounded on
// frames where the moving shadow atlas does not cover an interior.
function contacts(upper){
  const size=384,m=size/9,{ctx:g,texture}=canvas(size);
  g.translate(size/2,size/2);g.scale(m,m);
  function shadow(x,z,w,d,strength){
    g.save();g.translate(x,z);g.scale(w,d);
    const shade=g.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,"rgba(38,19,9,"+strength+")");
    shade.addColorStop(.64,"rgba(39,22,13,"+(strength*.58)+")");
    shade.addColorStop(1,"rgba(28,14,9,0)");
    g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
  }
  if(upper){
    shadow(.8,2.2,1.7,2.02,.65);
    shadow(-1.96,-3.92,1.12,.63,.58);shadow(2.56,-3.92,1.36,.69,.72);
    shadow(2.5,3.1,.75,.669,.7);
    shadow(3.824,2.692,.41,.38,.73);
    for(const x of [-.18,1.78])for(const z of [.82,3.64])shadow(x,z,.188,.195,.78);
    for(const x of [1.88,3.25])for(const z of [-4.19,-3.62])shadow(x,z,.217,.212,.81);
  }else{
    shadow(-1.92,3.91,1.67,.997,.81);shadow(2.41,3.762,1.955,.842,.86);
    shadow(0,2.65,2.1,1.06,.43);shadow(2.57,-3.97,1.025,.537,.55);
    for(const x of [-1.44,1.44])for(const z of [2.18,3.11])shadow(x,z,.175,.165,.88);
    for(const x of [1.98,3.16])for(const z of [-4.17,-3.77])shadow(x,z,.134,.14,.81);
    shadow(3.35,1.954,.98,.891,.67);
    shadow(3.195,.61,.604,.52,.56);shadow(3.971,-2.706,.558,.488,.79);
    for(const side of [-1,1])for(const end of [-1,1]){
      shadow(3.35+.26*side+.269*end,1.954+.216*end-.322*side,.128,.119,.84);
    }
    for(let j=0;j<3;j++)shadow(3.195+.287*Math.sin(j*2.094),.61+.287*Math.cos(j*2.094),.109,.113,.81);
    for(let i=-2;i<=2;i++)shadow(-3.37,i*1.17,.875,1.66,.51);
  }
  for(const s of [-1,1]){
    for(let i=-4;i<=4;i++){
      shadow(i,4.436*s,1.96,.36,.29);
      shadow(4.432*s,i,.357,1.96,.31);
    }
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(9,9).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mesh.position.y=upper?3.265:.076;
  mesh.userData.noShadow=true;
  return mesh;
}

const views=new Map();
function watercolour(winter){
  if(views.has(winter))return views.get(winter);
  const {ctx:g,texture}=canvas(512,304);
  const random=seededRandom(winter?1713:1937);
  const sky=g.createLinearGradient(0,0,0,234);
  sky.addColorStop(0,winter?"#365066":"#699397");
  sky.addColorStop(.56,winter?"#f5a588":"#ffd69a");sky.addColorStop(1,"#fff4c7");
  g.fillStyle=sky;g.fillRect(0,0,512,304);
  g.fillStyle="#ffe9ad";g.beginPath();g.arc(359,102,47,0,2*Math.PI);g.fill();
  for(let j=0;j<3;j++){
    g.fillStyle=(winter?["#98879a","#706b80","#304751"]:["#c7966d","#8d7558","#426151"])[j];
    g.beginPath();g.moveTo(0,304);
    for(let x=0;x<=512;x++){
      const t=x/512;
      const ridge=63*Math.abs(Math.sin(t*6+j*1.1))+18*Math.abs(Math.cos(t*17-2*j));
      const y=155+41*j+Math.sin(t*18)*8-ridge-random()*(j===2?18:4);
      g.lineTo(x,y);
    }
    g.lineTo(512,304);g.fill();
  }
  g.fillStyle=winter?"#8fadb5":"#6b9690";g.fillRect(0,222,512,82);
  for(let i=0;i<140;i++){
    g.fillStyle=i%3?"#e4cc9a":"#fff4c3";
    g.globalAlpha=.19+random()*.41;
    g.fillRect(318+random()*89,222+random()*82,7+random()*44,1+random()*3);
  }
  g.globalAlpha=1;
  for(let i=0;i<29;i++){
    const x=i*7+random()*24,y=248+random()*66,height=(.5+random()*.6)*(213-x*.27);
    g.fillStyle=i%3?"#233d3b":"#385349";g.fillRect(x-2,y-height,5,height);
    for(let j=0;j<7;j++){
      const w=height*(.03+j*.017),top=y+height*(.112*j-1);
      g.beginPath();g.moveTo(x,top);g.lineTo(x-w,top+height*.23);
      g.lineTo(x,top+height*.2);g.lineTo(x+w,top+height*.23);g.fill();
    }
  }
  for(let i=0;i<3;i++){
    const x=250+i*27,y=53+i%2*21;
    g.strokeStyle="#47473d";g.lineWidth=3;g.beginPath();g.moveTo(x-12,y);
    g.quadraticCurveTo(x-4,y,x,y+6);g.quadraticCurveTo(x+5,y,x+13,y);g.stroke();
  }
  for(let i=0;i<15900;i++){
    g.fillStyle=i%2?"#7d593c21":"#efe4bd25";g.fillRect(512*random(),304*random(),1+3*random(),1+random());
  }
  views.set(winter,texture);
  return texture;
}

let downstairs,upstairs;
export function interiorDetails(h){
  const group=new T.Group();
  downstairs??=contacts(false);upstairs??=contacts(true);
  group.add(downstairs.clone(),upstairs.clone());
  const a=assembly(),brass=0xd19f5d;
  for(const s of [-1,1]){
    a.box(.8+s*1.094,5.657,4.295,.099,1.468,.093,0x68412a);
    a.box(.8+s*1.012,5.657,4.277,.049,1.364,.079,brass);
    a.box(.8,5.657+s*.682,4.296,2.13,.103,.097,0x68412a);
    a.box(.8,5.657+s*.609,4.273,2.027,.05,.084,brass);
  }
  a.box(.8,5.657,4.31,2.19,1.379,.052,0xe7d6b6);
  // Brass gallery, shade lip and a white enamel reflector.
  a.rod([.35,2.721,1.42],[.35,2.793,1.42],.075,brass,.076);
  a.loop(.35,2.536,1.42,.296,.014,brass,Math.PI/2);
  a.rod([.35,2.52,1.42],[.35,2.541,1.42],.286,0xffe5b3,.283,18);
  for(const side of [-1,1]){
    a.box(.8+side*.573,4.263,3.573,.086,.426,.063,0xb08458);
    for(const z of [.821,3.64])a.oval(.8+side*.978,3.542,z,.09,.113,.087,0xbb9666,8);
  }
  group.add(a.mesh());
  const print=new T.Mesh(new T.PlaneGeometry(1.854,1.069).rotateY(Math.PI),
    new T.MeshLambertMaterial({map:watercolour(!!h.winter)}));
  print.position.set(.8,5.657,4.27);print.userData.noShadow=true;
  const bulb=new T.Mesh(new T.SphereGeometry(.113,12,8),new T.MeshBasicMaterial({color:0xffedc1}));
  bulb.position.set(.35,2.495,1.42);bulb.userData.noShadow=true;
  group.add(print,bulb);
  return group;
}
