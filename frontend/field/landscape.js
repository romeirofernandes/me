import { paintBlossom } from "../src/components/art/blossoms.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { circuit } from "./planet.js";
import {insideHouse,obstacle,winterGround} from "./places.js";
import { ground } from "./island.js";

let seed = 39182;
export function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function weatheredStone() {
  const geometry = new T.IcosahedronGeometry(1, 2);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const erosion = 1 + .13*Math.sin(5*x+2*z)*Math.cos(3*y-z) + .055*Math.sin(11*z+x);
    vertices.setXYZ(i,x*erosion+.16*y,Math.min(.76,y*erosion)+.08*x,z*erosion);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const shapes = {
  box: new T.BoxGeometry(1, 1, 1),
  rock: weatheredStone(),
  trunk: new T.CylinderGeometry(.52, 1, 1, 9),
  oval: new T.SphereGeometry(1, 12, 8),
  cone: new T.ConeGeometry(1, 1, 8),
  rod: new T.CylinderGeometry(1, 1, 1, 8),
  tetra: new T.TetrahedronGeometry(1),
};
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
const transform = new T.Object3D();
// Bake each rigid model into a single vertex-colored draw.
export function model(build) {
  const parts = [];
  function part(type, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
    const base = shapes[type],
      g = base.index ? base.toNonIndexed() : base.clone();
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    g.applyMatrix4(transform.matrix);
    g.deleteAttribute("uv");
    const rgb = new T.Color(color),
      a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) {
      rgb.toArray(a,i);
      if (type === "rock") {
        const pos = g.attributes.position;
        const band = Math.sin(21*pos.getY(i/3) + 3*pos.getZ(i/3) + Math.sin(pos.getX(i/3)*5));
        const grain = .9 + .11*band + (band>.89 ? .24 : 0);
        for (let channel=0; channel<3; channel++) a[i+channel] *= grain;
      }
    }
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  build(part);
  const mesh = new T.Mesh(mergeGeometries(parts), paint);
  parts.forEach((p) => p.dispose());
  return mesh;
}
function path(x, z) {
  return Math.abs(x - (2 + 3.5 * Math.sin(z * 0.105)));
}
export function terrain() {
  // Sample parallels at roughly metre spacing, with one vertex at each pole.
  const geo=new T.BufferGeometry(),points=[],indices=[];
  let lastStart=0,lastCount=0;
  for(let j=0;j<=180;j++){
    const lat=(j/180-.5)*Math.PI,z=circuit*lat/(2*Math.PI);
    const count=Math.max(1,Math.round(360*Math.cos(lat))),start=points.length/3;
    for(let i=0;i<count;i++)points.push((i/count-.5)*circuit,0,z);
    if(j){
      let a=0,b=0;
      while(a<lastCount||b<count){
        const south=lastStart+a%lastCount,north=start+b%count;
        if((a+1)/lastCount<(b+1)/count){
          if(lastCount>1)indices.push(south,north,lastStart+(a+1)%lastCount);
          a++;
        }else{
          if(count>1)indices.push(south,north,start+(b+1)%count);
          b++;
        }
      }
    }
    lastStart=start;lastCount=count;
  }
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));geo.setIndex(indices);
  const pos = geo.attributes.position,
    colors = [],
    color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = ground(x, z);
    pos.setY(i, h);
    const stripe =
      Math.sin(z * 0.43 + x * 0.12) * 0.5 + Math.sin(x * 0.24 - z * 0.1) * 0.5;
    color.set(
      winterGround(x,z)&&h>-.5 ? (h<.7?"#b9d8d8":"#e7eee3") : h < -0.6
        ? "#569087"
        : h < 1.15
          ? "#e6cf96"
          : path(x, z) < 1.25 && Math.abs(z) < 43
            ? "#c9ae79"
            : stripe > 0.3
              ? "#9cb779"
              : stripe < -0.25
                ? "#80a46a"
                : "#8ead70",
    );
    color.multiplyScalar(Math.abs(z)>74 ? .96+.035*Math.sin(8*Math.sin(x/58)*Math.cos(z/58)+2*Math.cos(z*.37)) : .96+random()*.08);
    colors.push(color.r, color.g, color.b);
  }
  geo.computeVertexNormals();
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const groundMaterial = paint.clone();
  groundMaterial.flatShading = false;
  groundMaterial.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec3 groundSample;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\ngroundSample=position;");
    shader.fragmentShader = `varying vec3 groundSample;
      float earthHash(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float earthNoise(vec3 p){
        vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        vec2 row=vec2(0.,1.);
        return mix(mix(mix(earthHash(i),earthHash(i+row.yxx),f.x),
                       mix(earthHash(i+row.xyx),earthHash(i+row.yyx),f.x),f.y),
                   mix(mix(earthHash(i+row.xxy),earthHash(i+row.yxy),f.x),
                       mix(earthHash(i+row.xyy),earthHash(i+1.),f.x),f.y),f.z);
      }
      `+shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      vec3 q=groundSample;
      float footprint=length(fwidth(q));
      float lo=earthNoise(q*.91)-.5;
      float mid=(earthNoise(q*6.7)-.5)*(1.-smoothstep(.05,.2,footprint));
      float grit=(earthNoise(q*47.)-.5)*(1.-smoothstep(.008,.05,footprint));
      diffuseColor.rgb *= 1.+.18*lo+.22*mid+.17*grit;`);
  };
  return new T.Mesh(geo, groundMaterial);
}
export function meadow() {
  const canvas=document.createElement("canvas");
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext("2d");
  const inks=["#41573e","#fff2ca","#85a9dc","#e7ad50","#d1a14c"];
  ctx.font="12px monospace";ctx.textAlign="center";
  for(let type=0;type<4;type++){
    const ox=type*128+64;
    if(type<3){
      ctx.strokeStyle="#668251";ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(ox,126);ctx.quadraticCurveTo(ox-6,95,ox,46);ctx.stroke();
      ctx.fillStyle="#77935e";
      for(const side of [-1,1]){
        ctx.beginPath();ctx.ellipse(ox+side*7,92-side*8,12,4,side*-.6,0,Math.PI*2);ctx.fill();
      }
      paintBlossom((x,y,char,fg,bg)=>{
        ctx.fillStyle=inks[bg];ctx.fillRect(ox+x*12-6,42+y*12,12,12);
        ctx.fillStyle=inks[fg];ctx.fillText(char,ox+x*12,52+y*12);
      },0,1,type,{ink:0,white:1,petalA:2,petalB:3,centre:4});
    } else {
      for(let k=0;k<23;k++){
        const x=ox+Math.sin(k*2.4)*36,y=35+((k*17)%53),lean=Math.sin(k*3.1+1)*19;
        ctx.fillStyle=["#94a97a","#849d68","#a4b486"][k%3];
        ctx.beginPath();ctx.moveTo(x-3,128);ctx.quadraticCurveTo(x-3,89,x+lean,y);
        ctx.quadraticCurveTo(x+4,92,x+4,128);ctx.fill();
      }
    }
  }
  const positions=[],uv=[],texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  for(let i=0;i<19000;i++){
    const x=random()*132-66,z=random()*144-72,y=ground(x,z);
    if(y<1.2||winterGround(x,z)||insideHouse(x,z)||path(x,z)<1.4)continue;
    const drift=Math.sin(x*.38+Math.sin(z*.18)*1.6)+Math.cos(z*.4);
    const kind=drift>.85&&i%3===0 ? Math.min(2,Math.floor((drift-.85)*3)) : 3;
    const h=kind===3?.12+random()*.19:.40+random()*.29;
    for(let j=0;j<2;j++){
      const a=i*2.4+j*Math.PI/2,dx=Math.cos(a)*h*.46,dz=Math.sin(a)*h*.46;
      for(const [side,up] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
        positions.push(x+side*dx,y-.035+up*h,z+side*dz);
        uv.push((kind+(side<0?.003:.997))/4,up);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  return new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,alphaTest:.45,side:T.DoubleSide}));
}

// A spray of folded leaves with open space between the tips.
function leafSpray(){
  const vertices=[];
  for(let i=0;i<48;i++){
    const a=i*2.39996,v=(i+.5)/48*2-1,r=Math.sqrt(1-v*v);
    const x=r*Math.cos(a),z=r*Math.sin(a);
    const tip=[x*1.17,v+.09,z*1.17],base=[x*.64,v-.18,z*.64];
    const l=[x*.9+.20*Math.sin(a),v-.03,z*.9-.20*Math.cos(a)];
    const right=[x*.9-.20*Math.sin(a),v+.02,z*.9+.20*Math.cos(a)];
    for(const point of [base,l,tip,tip,right,base,base,tip,l,tip,base,right])vertices.push(...point);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
  return geo;
}
shapes.foliage=leafSpray();
export function grove() {
  return model((part) => {
    for (let i = 0; i < 68; i++) {
      const angle = random() * Math.PI * 2,
        r = 33 + random() * 25,
        x = i === 0 ? 8 : i === 1 ? -12 : Math.cos(angle) * r,
        z = i === 0 ? -4 : i === 1 ? -1 : Math.sin(angle) * r,
        y = ground(x, z);
      if (y < 2 || (i > 1 && Math.abs(x) < 13)) continue;
      const h = 2 + random() * 3;
 obstacle(x,z,y,.6,.6,h);
 obstacle(x,z,y+h*.60,h*.88,h*.88,h*.7);
 if(i%4===0)for(let j=0;j<3;j++){const bx=x+Math.cos(j*2)*3,bz=z+Math.sin(j*2)*3,by=ground(bx,bz);
 if(by<1)continue;part("trunk",bx,by+1.1,bz,.12,2.3,.15,"#7d684e");obstacle(bx,bz,by,.32,.32,3);obstacle(bx,bz,by+1.95,2.4,2.4,1.3);
 for(let k=0;k<6;k++)part("foliage",bx+.57*Math.cos(k),by+2.55+.34*Math.sin(k),bz+.64*Math.sin(k),.92,.72,.89,k%2?"#749468":"#567c5b",0,k);
 }
 for(let j=0;j<5;j++){const bx=x+1.6+Math.sin(j)*.64,bz=z+Math.cos(j)*.58;part("foliage",bx,ground(bx,bz)+.32,bz,.58,.47,.54,j%2?"#85995b":"#648751",.2,j)}

      part("trunk", x, y+h*.38, z, .26, h*.82, .23, "#655445", .065, i, -.052);
      for(let root=0;root<5;root++){
        const a=root*1.257+i;
        part("trunk",x+.18*Math.cos(a),y+.12,z+.18*Math.sin(a),.12,.72,.11,
          "#625644",-Math.sin(a)*.94,0,Math.cos(a)*.94);
      }
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + i,
          reach = h * (0.12 + 0.24 * random()),
          bx = x + Math.cos(a) * reach,
          bz = z + Math.sin(a) * reach,
          by = y + h * (0.65 + random() * 0.42);
        const fork=y+h*(.43+.04*(j%4));
        const axis=new T.Vector3(bx-x,by-fork,bz-z);
        const angle=new T.Euler().setFromQuaternion(new T.Quaternion()
          .setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize()));
        part("trunk",(x+bx)/2,(fork+by)/2,(z+bz)/2,.105,axis.length(),.105,
          "#6a5949",angle.x,angle.y,angle.z);
        part(
          "foliage",
          bx,
          by,
          bz,
          h * 0.31,
          h * 0.24,
          h * 0.32,
          ["#56815d", "#729362", "#899d66", "#608769"][j % 4],
          0.2,
          a,
          0.2,
        );
        for (let k = 0; k < 2; k++)
          part(
            "foliage",
            bx + Math.sin(k * 2) * h * 0.19,
            by + 0.35,
            bz + Math.cos(k * 2) * h * 0.19,
            h * 0.19,
            h * 0.14,
            h * 0.17,
            "#839e6b",
            0,
            k,
          );
      }
    }
    // Granite ribs break through the turf in groups, with smaller fragments
    // descending the slope from the parent outcrop.
    for(const [cx,cz] of [[-7,-19],[12,-8],[-22,7],[29,19],[-34,-21],[21,43]]){
      for(let j=0;j<6;j++){
        const x=cx+j*.74,z=cz+.52*Math.sin(j*1.9),y=ground(x,z);
        if (y<1 || insideHouse(x,z))continue;
        const size=1.32/(1+j*.36);
        part("rock",x,y+.1,z,size,size*.83,size*.7,
          ["#80847b","#777d79","#929185"][j%3],.13,j*.78,.12);
        obstacle(x,z,y-.32,size*1.78*Math.cos(z/58),size*1.38,size*.73+.42);
        for(let tuft=0;tuft<3;tuft++){
          const tx=x+size*Math.cos(tuft*2.4),tz=z+size*.65*Math.sin(tuft*2.4);
          part("foliage",tx,ground(tx,tz)+.13,tz,.26,.24,.20,"#798457",.24,tuft);
        }
      }
    }
    // Reeds, lily pads and lotus cups mark the pond's shallows.
    for (let i = 0; i < 130; i++) {
      const a = random() * 6.28,
        r = 6 + random() * 2.3,
        x = 18 + Math.sin(a) * r,
        z = 13 + (Math.cos(a) * r) / 1.3,
        y = ground(x, z);
      if (y > -0.65) {
        part("rod", x, y + 0.32, z, 0.025, 0.85, 0.025, "#879757", 0.13);
        if (i % 3 === 0)
          part("oval", x, y + 0.73, z + 0.06, 0.05, 0.13, 0.05, "#8d6d46");
      } else if (i % 3 === 0) {
        part("oval", x, 0.045, z, 0.24, 0.027, 0.2, "#718e60");
        if (i % 4 === 0)
          for (let k = 0; k < 7; k++)
            part(
              "oval",
              x + 0.05 * Math.sin(k),
              0.13,
              z + 0.05 * Math.cos(k),
              0.045,
              0.085,
              0.047,
              "#f1c7bd",
              0.38,
              k,
            );
      }
    }
    // Salt-worn rock shelves and wind-bent trees on the far island.
    for (let i = 0; i < 75; i++) {
      const a = i * 2.39996,
        r = 14 + random() * 11,
        x = 151 + Math.sin(a) * r,
        z = -15 + Math.cos(a) * r,
        y = ground(x, z);
      if (y < -0.5) continue;
      const thickness=.68+random()*.55;
      obstacle(x,z,y-.4,1.95*Math.cos(z/58),1.68,thickness+.55);
      part(
        "rock",
        x,
        y + 0.12,
        z,
        1.25,
        thickness,
        0.9,
        "#8a897e",
        0.16,
        a,
        0.13,
      );
      if (i % 4 === 0 && y > 2) {
        obstacle(x,z,y,.5,.5,3.3);
        part(
          "rod",
          x + 0.2,
          y + 1.1,
          z,
          0.17,
          2.4,
          0.2,
          "#785e4e",
          0,
          0,
          -0.22,
        );
        for (let j = 0; j < 6; j++)
          part(
            "foliage",
            x + 0.52 + Math.cos(j) * 0.85,
            y + 2.38 + 0.25 * Math.sin(j),
            z + 0.62 * Math.sin(j),
            1.12,
            0.67,
            0.96,
            j % 2 ? "#70886b" : "#859877",
            0,
            j,
            0.16,
          );
      }
    }
    // The rails follow the launch field slope. A windsock marks its downwind edge.
    for (let i = 0; i < 10; i++) {
      const x = -16,
        z = 3 + i * 1.65,
        y = ground(x, z),
        dy = ground(x, z + 1.65) - y;
      part("box", x, y + 0.52, z, 0.11, 1.08, 0.12, "#9b7956");
      if (i < 9)
        for (const level of [0.38, 0.82])
          part(
            "box",
            x,
            y + level + dy * 0.5,
            z + 0.825,
            0.075,
            0.08,
            Math.hypot(1.65, dy),
            "#baa17c",
            -Math.atan2(dy, 1.65),
          );
    }
    // A short timber jetty links the shore footpath to the mooring.
    for (let j = 0; j < 23; j++) {
      const z = 68 + j * 0.22;
      part("box", 6, 0.56, z, 3.35, 0.13, 0.201, j % 3 ? "#ac8d6c" : "#977d63");
      if (j % 7 === 0)
        for (const side of [-1, 1])
          part("rod", 6 + side * 1.45, 0.03, z, 0.13, 1.45, 0.13, "#786653");
    }
    obstacle(-16,10.4,ground(-16,10)-.6,.22,15.6,2.4);
    const pole = ground(-7, 14);
    part("rod", -7, pole + 2, 14, 0.045, 4, 0.045, "#8f816e");
    const x = 26,
      z = 58,
      y = ground(x, z);
    part("rod", x, y + 2, z, 1.25, 4, 1.25, "#eee3c7");
    part("rod", x, y + 4.7, z, 1.18, 1.5, 1.18, "#b75c48");
    part("rod", x, y + 6, z, 1, 1.25, 1, "#eee3c7");
    part("rod", x, y + 7, z, 0.8, 0.9, 0.8, "#d4ad66");
    obstacle(x,z,y,2.6,2.6,8);
 for(let k=0;k<12;k++){const a=k*Math.PI/6;part("rod",x+Math.cos(a)*1.08,y+6.87,z+Math.sin(a)*1.08,.035,.81,.035,"#535657");part("rod",x+Math.cos(a)*.82,y+7.13,z+Math.sin(a)*.82,.035,1,.035,"#5a594f")}
 part("rod",x,y+6.48,z,1.36,.13,1.36,"#6e6c60");part("oval",x,y+7.1,z,.41,.47,.41,"#ffe19b");
 for(let j=0;j<3;j++)part("box",x,y+1.4+j*1.7,z-1.17,.3,.49,.09,"#505f63");
 part("box",x,y+.68,z-1.21,.68,1.35,.12,"#644f42");
    part("cone", x, y + 7.8, z, 1.1, 0.9, 1.1, "#644d47");
  });
}
