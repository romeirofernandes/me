import * as T from "three";
import {assembly} from "./assembly.js";

// Camp kettle. The bail hangs from the crossbar, with steam escaping the
// rolled lip of the spout and the tiny vent next to the wooden lid knob.
export function kettle(){
  const a=assembly(),enamel=0x225674,iron=0x383a36,chrome=0xbdbfb0,brass=0xc79a57;
  const rings=[[0,-.157,iron],[.147,-.157,iron],[.178,-.143,0x303d43],
    [.193,-.11,enamel],[.195,-.062,enamel],[.195,.063,enamel],
    [.186,.092,enamel],[.148,.117,enamel],[.147,.132,0x152f42],
    [.154,.137,chrome],[.154,.145,chrome],[0,.145,iron]];
  a.shell(rings,24,([r,y,c],q)=>[Math.cos(q)*r,y,Math.sin(q)*r,c],true);
  for(const y of [-.091,-.076,.065])a.loop(0,y,0,.194,.0034,0xefe4c7,Math.PI/2,0,24);
  a.rod([0,.146,0],[0,.168,0],.149,0xb9c5ba,.101,20);
  a.rod([0,.166,0],[0,.176,0],.105,0xd8d8c5,.047,18);
  a.rod([0,.172,0],[0,.201,0],.025,brass,.021,10);
  a.oval(0,.205,0,.048,.021,.048,0x754b31,12);
  a.rod([.078,.157,.021],[.078,.173,.021],.009,iron,.01,8);
  // The spout rises above the water level.
  a.rod([0,-.052,-.144],[0,.022,-.237],.081,enamel,.048,14);
  a.rod([0,.013,-.224],[0,.142,-.303],.05,enamel,.034,14);
  a.rod([0,.129,-.295],[0,.151,-.309],.037,chrome,.037,14);
  a.rod([0,.15,-.308],[0,.152,-.31],.027,iron,.027,14);
  for(const s of [-1,1]){
    a.rod([s*.161,.056,0],[s*.218,.056,0],.024,iron,.024,9);
    a.oval(s*.219,.056,0,.007,.016,.016,brass,8);
  }
  for(let i=0;i<16;i++){
    const point=k=>[.21*Math.cos(k*Math.PI/16),.062+.284*Math.sin(k*Math.PI/16),0];
    a.rod(point(i),point(i+1),.008,iron,.008,6);
  }
  a.loop(0,.357,0,.031,.008,iron,0,Math.PI/2,14);
  a.rod([0,.379,0],[0,.48,0],.009,iron,.009,8);
  a.loop(0,.468,0,.038,.01,iron);
  const pot=a.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.19}));
  pot.position.set(.58,.56,.20);
  return pot;
}

// One batched particle system for rising cinders and the two steam trails.
export function campAir(clock){
  const n=61,geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(new Float32Array(n*3),3));
  geometry.setAttribute("id",new T.Float32BufferAttribute(Array.from({length:n},(_,i)=>i),1));
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.7);
  const points=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,
    vertexShader:`attribute float id;
      varying vec3 vapour;
      uniform float clock;
      void main(){
        float f=fract(id*.7139),phi=id*2.4;
        vec3 p;float size;
        if(id<32.){
          float u=fract(clock*(.38+.43*f)+id*.381);
          float r=.07+.23*fract(id*.28)+.08*u;
          p=vec3(r*cos(phi+1.8*u)+.27*u*u,.27+u*(.79+1.01*f),
            r*sin(phi+1.7*u)+.07*u*sin(6.*u+phi));
          size=.018+.026*f;
          vapour=vec3(1.,(1.-smoothstep(.51,1.,u))*(.6+.4*sin(11.*u+phi)),f);
        }else{
          float u=fract(.635*clock+id*.381966);
          p=id<50.?vec3(.58,.711,-.11):vec3(.658,.732,.221);
          float drift=u*(.12+.08*f);
          p.x+=drift*(1.1+.39*sin(5.*u+clock*2.+phi*.13));
          p.z+=u*.061*sin(5.*u+phi);
          p.y+=u*(.44+f*.18);
          size=.049+.203*u;
          vapour=vec3(0.,sin(3.14159*u)*.207,f);
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(420.*projectionMatrix[1][1]*size/max(.4,-v.z),1.,116.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec3 vapour;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float spark=vapour.x;
        uv.x*=1.+.48*spark;
        float r=2.*length(uv);
        vec3 c=mix(vec3(.92,.946,.954),mix(vec3(1.,.28,.049),vec3(1.,.89,.57),
          1.-smoothstep(.03,.64,r)),spark);
        float light=mix(.11,.43,spark);
        gl_FragColor=vec4(c,vapour.y*(1.-smoothstep(.0,1.,r))*mix(1.,1.45,light));
      }`
  }));
  points.userData.noShadow=true;
  points.renderOrder=5;
  return points;
}
