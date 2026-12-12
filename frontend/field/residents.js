import * as T from "three";
import {assembly} from "./assembly.js";
import {envelope,silkShape} from "./balloon-cloth.js";
import {course,envelopeProfile} from "./places.js";

const brass=0xe2b160, hide=0x7a3c25, wicker=0xb57e42, dark=0x493328, hemp=0xd9af72;
const copper=0xb76535,iron=0x3a4444;
const shared={};

function weave(){
  if(shared.weave)return shared.weave;
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=320;
  const g=canvas.getContext("2d");
  g.fillStyle="#643716";g.fillRect(0,0,512,320);
  // Cane stakes with a pair of willow strands alternating in front and behind.
  for(let i=0;i<16;i++){
    const x=i*32;
    const tint=g.createLinearGradient(x,0,x+18,0);
    tint.addColorStop(0,"#965425");tint.addColorStop(.37,"#d29249");tint.addColorStop(1,"#854b26");
    g.fillStyle=tint;g.fillRect(x,0,17,320);
  }
  for(let i=0;i<20;i++){
    const y=i*16;
    for(let j=-1;j<9;j++){
      const x=j*64+(i%2)*32;
      const tint=g.createLinearGradient(x-15,0,x+33,0);
      tint.addColorStop(0,"#824321");
      tint.addColorStop(.42,(i+j)%3?"#d39950":"#cc8440");
      tint.addColorStop(.78,"#bf7d3f");tint.addColorStop(1,"#783a18");
      g.fillStyle=tint;g.fillRect(x-15,y+1,47,14);
      g.fillStyle="#ffda8d85";g.fillRect(x-13,y+2,43,2);
      g.fillStyle="#4120176e";g.fillRect(x-13,y+12,43,2);
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;
  const wall=new T.BoxGeometry(1.435,.824,1.391);
  const p=wall.attributes.position;
  for(let i=0;i<p.count;i++){
    const k=p.getY(i)>0?1:.922;
    p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);
  }
  // Leave the wicker basket open at the top. Draw from inside too.
  wall.setIndex([...wall.index.array].filter((_,i)=>i<12||i>=24));
  wall.translate(0,.531,0);
  const mesh=new T.Mesh(wall,new T.MeshLambertMaterial({map:texture,side:T.DoubleSide}));
  shared.weave=mesh;
  return mesh;
}

function basket(fine){
  const key=fine?"basket":"distant";
  if(shared[key])return shared[key].clone();
  const a=assembly();
  if(fine){
    a.box(0,.098,0,1.399,.16,1.32,dark);
    for(let i=0;i<9;i++)a.box((i-4)*.148,.166,0,.144,.048,1.289,i%2?wicker:0xa8693b);
  }else a.box(0,.532,0,1.435,.977,1.374,wicker);
  const [height,rad]=envelopeProfile[1];
  for(const sign of [-1,1]){
    for(const side of [-1,1]){
      const base=[side*.674,.78,sign*.644];
      const top=[side*rad/Math.SQRT2,height+1.05,sign*rad/Math.SQRT2];
      const junction=[side*.638,2.413,sign*.616];
      a.rod(base,junction,.035,hide,.029,6);
      a.rod(junction,top,.022,hemp,.016,5);
      if(!fine)continue;
      a.rod([side*.625,.132,sign*.603],[side*.681,1.06,sign*.647],.086,hide,.082,8);
      a.rod([side*.662,.899,sign*.637],[side*.656,1.62,sign*.630],.056,0x614734,.049);
      for(const y of [.214,.829,1.049,1.573,2.415]){
        const u=(y-.78)/1.633;
        a.loop((.674-.036*u)*side,y,(.644-.028*u)*sign,y<1.06?.084:.056,.014,brass,Math.PI/2,0,9);
      }
      for(const point of [[.445,.045],[.045,.445]])
        a.rod(junction,[side*point[0],3.664,sign*point[1]],.011,0x715c41,.014,5);
      a.oval(...top,.04,.098,.04,brass,6);
    }
    a.rod([sign*.708,.999,-.676],[sign*.708,.999,.676],.079,hide,.079);
    a.rod([-.699,.999,sign*.676],[.699,.999,sign*.676],.079,hide,.079);
    a.rod([sign*.638,2.413,-.615],[sign*.638,2.413,.615],.026,iron,.026,6);
    a.rod([-.64,2.413,sign*.214],[.64,2.413,sign*.214],.022,iron,.022,6);
    if(!fine)continue;
    for(const y of [.174,.239,.882,.927]){
      const spread=.653+.064*y;
      a.rod([sign*spread,y,-.66],[sign*spread,y,.66],.025,hemp,.025,6);
      a.rod([-.68,y,sign*(spread-.016)],[.68,y,sign*(spread-.016)],.025,hemp,.025,6);
    }
    // Leather load straps, brass buckles and a pair of knotted sandbags.
    for(const x of [-.478,.478]){
      a.box(x,.554,sign*.69,.077,.87,.038,hide,-.048*sign);
      a.box(x,.725,sign*.718,.114,.108,.026,brass);
      a.box(x,.725,sign*.741,.073,.067,.026,dark);
      a.oval(x,.539,sign*.721,.014,.014,.008,brass,6);
    }
    a.loop(0,.729,sign*.707,.084,.017,brass,0,0,13);
    a.box(0,.874,sign*.712,.054,.191,.042,dark);
    a.box(sign*.724,.53,0,.039,.854,.08,hide,0,0,-sign*.062);
    const x=sign*.823;
    for(const dz of [-.047,.047])a.rod([x,.617,dz],[sign*.72,1.043,2.2*dz],.016,hemp,.015,5);
    a.shell([[.18,.062],[.215,.128],[.406,.161],[.532,.113],[.574,.047],[.658,.083]],10,
      ([y,r],q)=>[x+r*Math.cos(q),y,r*Math.sin(q)*1.27,0xc59965],true);
    a.loop(x,.577,0,.055,.014,dark,Math.PI/2,0,9);
    for(let i=-1;i<=1;i++)a.rod([sign*.663,2.311+i*.048,.556],[sign*.604,2.46+i*.048,.556],.016,brass,.017);
  }
  // Basket bench, double-stitched coaming and the burner frame.
  a.box(0,.696,-.322,1.3,.083,.424,0x986439);
  a.rod([0,2.439,0],[0,2.682,0],.191,iron,.222,14);
  if(fine){
    for(const x of [-.339,.339]){
      a.box(x,.748,-.309,.625,.062,.394,0x774331);
      a.rod([x-.299,.762,-.113],[x+.299,.762,-.113],.012,hemp,.012,5);
    }
    for(const y of [2.448,2.491,2.538,2.587,2.633,2.688])
      a.loop(0,y,0,.223,.017,y>2.64?brass:copper,Math.PI/2,0,16);
    for(const side of [-1,1]){
      a.rod([side*.193,2.388,.063],[side*.167,2.587,.063],.037,brass);
      a.rod([side*.19,2.371,-.069],[side*.19,2.371,.163],.024,0xa63822);
      a.rod([side*.617,1.027,-.576],[side*.61,2.32,-.574],.012,copper,.012,6);
      a.rod([side*.61,2.32,-.574],[side*.179,2.451,-.054],.013,copper,.013,6);
      a.rod([side*.38,2.415,.219],[side*.38,2.263,.219],.008,hemp);
      a.loop(side*.38,2.217,.219,.057,.011,0xc45131,0,0,12);
    }
    a.loop(0,3.665,0,.452,.022,iron,Math.PI/2);
  }
  const mesh=a.mesh();
  shared[key]=mesh;
  return mesh;
}

// One shaded plume per visible burner. The blue pilot flame broadens to
// a bright core when the valve opens and the lower envelope catches light.
function burner(time,power){
  const material=new T.ShaderMaterial({
    uniforms:{time,power},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,power;
      varying float h,glow;
      void main(){
        h=uv.y;
        float phase=uv.x*6.283185;
        float swirl=sin(phase*4.+h*9.-time*8.);
        float wave=sin(phase*7.+h*16.-time*13.);
        glow=.5+.32*swirl+.18*wave;
        float length=mix(.165,1.48,power);
        vec3 p=position;
        p.y=length*h*(.76+.38*glow);
        p.xz*=mix(.053,.151,power)*(.85+.2*glow)*(1.-h*h);
        p.xz+=h*h*vec2(.067*sin(time*8.+h*4.),.054*cos(time*5.+h*2.))*power;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float h,glow;
      uniform float power;
      void main(){
        vec3 flame=mix(vec3(.24,.6,1.),vec3(1.,.948,.7),smoothstep(.015,.224,h)*power);
        flame=mix(flame,vec3(.998,.421,.038),smoothstep(.24,.7,h)*power);
        float a=(1.-smoothstep(.46,1.,h))*(.55+.45*glow);
        gl_FragColor=vec4(flame,a);
      }`
  });
  const plume=new T.Mesh(new T.CylinderGeometry(1,1,1,21,12,true),material);
  plume.position.y=2.684;plume.userData.noShadow=true;
  return plume;
}

export function balloon(id,time){
  const root=new T.Group(),{mesh,heat}=envelope(id);
  const near=basket(true),far=basket(false),reed=weave().clone(),plume=burner(time,heat);
  root.add(mesh,near,reed,far,plume);
  root.userData.update=(v,s,dt,clock,quality)=>{
    const distance=Math.hypot(course(v,s).distance,s.y-v.y,s.zoom);
    root.position.set(v.x,v.y,v.z);
    const close=distance<quality.flora*.81;
    near.visible=reed.visible=close;
    far.visible=!close;
    plume.visible=distance<35;
    mesh.geometry=distance<quality.houseRange?silkShape(true):silkShape(false);
    const lit=s.vehicle===v&&s.seat===0?s.burner:v.burner;
    heat.value=T.MathUtils.damp(heat.value,lit?.922+.078*Math.sin(clock*21):.017,10,dt);
    const floating=T.MathUtils.smoothstep(Math.abs(v.vy),0,.47);
    root.rotation.set(0,v.heading,.012*Math.sin(clock*.79+v.z)*floating,"YXZ");
    return heat.value;
  };
  return root;
}
