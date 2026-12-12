import * as T from "three";
import {assembly} from "./assembly.js";
import {colonies} from "./reef.js";
import {plotPoint} from "./places.js";
import {ground} from "./island.js";
import {radius} from "./planet.js";

function colony(kind,material){
  const a=assembly();
  // The keel extends into the terrain even on the steep sides of the trench.
  a.shell([[-1.48,.25,0x213f47],[-.74,.94,0x355558],[-.18,1,0x4c6764],[.19,.71,0x759078],[.29,.05,0x857f63]],
    12,([y,r,c],u)=>{
      const irregular=r*(1+.094*Math.sin(u*3+y)+.067*Math.cos(u*5+y*2));
      return [.93*irregular*Math.cos(u),y+.063*r*Math.sin(4*u),.81*irregular*Math.sin(u),c];
    },true);
  a.oval(-.37,-.17,.21,.48,.49,.42,0x718373,8);
  a.oval(.46,-.09,-.19,.54,.39,.47,0x5f7469,8);
  for(let i=0;i<11;i++){
    const u=i*2.4,r=.53+.17*Math.sin(i*1.4);
    a.oval(r*Math.cos(u),.15+.042*Math.sin(u),r*Math.sin(u),.128,.092,.122,
      [0x6b9276,0xb69b81,0x628a80][i%3],5);
  }
  if(kind===0){
    // Forked sea fans with pale new growth at the tips.
    function branch(x,y,z,angle,len,thickness,depth){
      const dx=x+Math.sin(angle)*len,dy=y+Math.cos(angle)*len,dz=z+.043*Math.sin(angle*6+y*4);
      a.rod([x,y,z],[dx,dy,dz],thickness,[0x9c414b,0xdc5852,0xff7560,0xffac74][depth],thickness*.71,5);
      if(depth<3){
        for(const side of [-1,1])branch(dx,dy,dz,angle*.64+side*(.39+.16*Math.cos(11*dx)),len*.73,thickness*.72,depth+1);
      }else a.oval(dx,dy,dz,.031,.038,.029,0xffcc95,5);
    }
    for(const angle of [-1.14,-.47,.15,.91])branch(0,.22,0,angle,.44,.063,0);
  }else if(kind===1){
    // The pink lips curve into a hollow rather than closing over a tube.
    for(let i=0;i<7;i++){
      const u=2.4*i,r=.093+.026*Math.sin(3*u),h=.51+.26*Math.sin(u+1);
      const x=Math.cos(u)*.085*i,z=Math.sin(u)*.085*i;
      a.shell([[0,.69,0xa75368],[.49,.88,0xd16168],[.88,1,0xff8a78],[.97,1.08,0xffbf92],
        [1,.84,0xffdea1],[.96,.67,0xe9866e],[.72,.55,0x632b48],[.68,0,0x332443]],10,([t,w,c],theta)=>
        [x*(1+.21*t)+Math.cos(theta)*r*w,.18+t*h,z*(1+.21*t)+Math.sin(theta)*r*w,c],true);
      for(let j=0;j<4;j++){
        const theta=j*2.4;
        a.oval(x*1.12+r*.88*Math.cos(theta),.27+h*(.23+.13*j),z*1.12+r*.88*Math.sin(theta),
          .018,.026,.019,0xffac80,5);
      }
    }
  }else if(kind===2){
    for(let i=0;i<15;i++){
      const u=i*2.39996, h=.59+1.21*(.5+.5*Math.cos(u*2.81)), w=.04+.026*(i%3);
      const x=.37*Math.sin(u),z=.37*Math.cos(u);
      a.shell([0,.17,.34,.51,.68,.85,1],4,(t,theta)=>{
        const span=w*Math.sin(Math.PI*t)**.6+.002, twist=u+1.28*t;
        const side=Math.cos(theta)*span;
        const drift=t*.28+.096*Math.sin(7*t+u);
        return [x+side*Math.cos(twist)+drift*Math.sin(u),.14+h*t+.009*Math.sin(theta),
          z+side*Math.sin(twist)+drift*Math.cos(u),t>.81?0xc9d76c:i%2?0x409e72:0x62ae6b];
      });
    }
  }else{
    // Overlapping tables, each with a lighter ruffled growing edge.
    for(let i=0;i<6;i++){
      const u=i*2.4,r=.32+.1*Math.sin(i*1.8),x=.36*Math.cos(u),z=.38*Math.sin(u);
      const top=.37+i*.102;
      a.rod([x*.74,.12,z*.74],[x,top,z],.081,0x794966,.15,6);
      a.shell([[0,-.097,0x753f5d],[.92,-.034,0xc47189],[1,0,0xffad95],[.88,.01,0xffc4aa],[.43,-.015,0xd88088],[0,0,0xe28b82]],
        17,([f,h,c],angle)=>{
          const d=f*r*(1+.14*Math.sin(angle*5+u));
          return [x+d*Math.cos(angle),top+h+.043*f*Math.sin(angle*4+u),z+d*Math.sin(angle),c];
        },true);
    }
  }
  return a.mesh(material).geometry;
}

export function reefBed(cellSize,clock){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.current=clock;
    shader.vertexShader="uniform float current; varying vec3 reefPoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`
      #include <begin_vertex>
      reefPoint=(instanceMatrix*vec4(position,1.)).xyz;
      float sway=max(0.,position.y-.33);
      transformed.x+=.127*sway*sway*sin(current*1.47+position.y*1.64+instanceMatrix[3].x);
      transformed.z+=.072*sway*sin(current*.88+position.z*2.41+instanceMatrix[3].y);`);
    shader.fragmentShader="uniform float current; varying vec3 reefPoint;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`
      #include <color_fragment>
      vec3 p=reefPoint+sin(2.4*reefPoint.yzx+current*.74)*.18;
      float sheen=sin(p.x*6.+p.y*1.3+current)+cos(p.z*4.7-p.y*4.1-current);
      float stipple=fract(sin(dot(floor(reefPoint*71.),vec3(18.63,44.09,29.41)))*907.81);
      float grain=1.-smoothstep(.01,.045,length(fwidth(reefPoint)));
      diffuseColor.rgb*=1.+.42*(stipple-.5)*grain;
      diffuseColor.rgb*=vec3(1.15,1.12,1.14)*(1.+.18*sheen);`);
  };
  const templates=Array.from({length:4},(_,kind)=>colony(kind,material));
  const areas=new Map();
  for(const p of colonies){
    const key=Math.round(p.x/cellSize)+","+Math.round(p.z/cellSize)+","+p.kind;
    if(!areas.has(key))areas.set(key,[]);
    areas.get(key).push(p);
  }
  const angle=new T.Euler(),frame=new T.Matrix4(),place=new T.Vector3(),turn=new T.Matrix4();
  return [...areas.values()].map(group=>{
    const mesh=new T.InstancedMesh(templates[group[0].kind],material,group.length);
    mesh.userData.noShadow=true;
    group.forEach(({x,y,z,angle:a},i)=>{
      frame.makeRotationFromEuler(angle.set(z/radius,0,-x/radius,"ZXY"));
      place.set(0,radius+y-.067,0).applyMatrix4(frame);
      // Seat each colony into the shelf normal, retaining an upright crown
      // on near-vertical walls where the polyps turn up toward the light.
      function height(east,north){
        const p=plotPoint({x,z},east,north);
        return ground(p.x,p.z);
      }
      const up=new T.Vector3(0,1,0);
      const normal=new T.Vector3(height(-.55,0)-height(.55,0),1.1,height(0,-.55)-height(0,.55)).normalize();
      normal.lerp(up,.21).normalize();
      turn.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,normal));
      frame.multiply(turn).multiply(turn.makeRotationY(a));
      frame.scale(new T.Vector3(.92+.33*Math.cos(a),.92+.19*Math.sin(a*2.8),.87+.19*Math.sin(a)));
      mesh.setMatrixAt(i,frame.setPosition(place));
    });
    mesh.computeBoundingSphere();
    return mesh;
  });
}

export function jellyHalo(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d"), glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,"rgba(155,255,240,.85)");
  glow.addColorStop(.32,"rgba(91,224,247,.45)");
  glow.addColorStop(.66,"rgba(102,134,237,.14)");
  glow.addColorStop(1,"rgba(86,135,232,0)");
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false});
}
