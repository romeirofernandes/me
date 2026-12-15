import {distantFoliage,foliageFaces} from "./foliage.js";
import { groundDetail, terrainDetail, rockMaterial } from "./underfoot.js";
import { growOak, oakShoot, oakWood, oakMaterial, barkMaterial } from "./oaks.js";

import { scenerySolid } from "./scenery-solid.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { surfaceGrid } from "./surface-grid.js";
import {motorpool} from "./motorpool.js";
import {plotPoint,hearth,insideHouse,solids,winterGround,moorings,course} from "./places.js";
import {pondPoint} from "./pond.js";
import { ground } from "./island.js";

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function weatheredStone(kind=0) {
  const geometry = new T.IcosahedronGeometry(1, 2);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const erosion = 1 + .13*Math.sin(5*x+2*z)*Math.cos(3*y-z) + .055*Math.sin(11*z+x);
    const seam=Math.sin(7*y+2*z+.8*x);
    if(kind===1)vertices.setXYZ(i,x*(.95+.13*seam)+.25*y,Math.min(.68,y)+.18*x,z*(1+.10*seam));
    else if(kind===2)vertices.setXYZ(i,Math.sign(x)*Math.abs(x)**.78*erosion,
      Math.min(.92,Math.sign(y)*Math.abs(y)**.8)+.04*z,Math.sign(z)*Math.abs(z)**.81*erosion);
    else vertices.setXYZ(i,x*erosion+.16*y,Math.min(.76,y*erosion)+.08*x,z*erosion);
  }
  geometry.computeVertexNormals();
  return geometry;
}
function packedSnow(){
  const geometry=new T.IcosahedronGeometry(1,2),vertices=geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const packed=1+.038*Math.sin(6*x+2*y)*Math.cos(5*z-y)+.019*Math.cos(11*y+4*z);
    vertices.setXYZ(i,x*packed,y*packed,z*packed);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const shapes = {
  box: new T.BoxGeometry(1, 1, 1),
  snowball: packedSnow(),
  rock: weatheredStone(), shale: weatheredStone(1), granite: weatheredStone(2),
  oakLeaves: oakShoot(),
  oakWood: oakWood(),
  oakLimb: oakWood(9,2),
  oakTwig: oakWood(6,1),
  berry: new T.IcosahedronGeometry(1),
  bud: new T.SphereGeometry(1,6,4),
  trunk: new T.CylinderGeometry(.52, 1, 1, 9),
  oval: new T.SphereGeometry(1, 12, 8),
  cone: new T.ConeGeometry(1, 1, 8),
  rod: new T.CylinderGeometry(1, 1, 1, 8),
  disc: new T.CylinderGeometry(1, 1, 1, 64),
  tetra: new T.TetrahedronGeometry(1),
};
// Expand each template once. Instances still own their transformed vertices.
const templates = {};
function template(type) {
  if (templates[type]) return templates[type];
  const base = shapes[type];
  const geometry = base.index ? base.toNonIndexed() : base;
  const wood = type === "oakWood" || type === "oakLimb" || type === "oakTwig";
  let grain;
  if (wood) {
    const pos = geometry.attributes.position;
    grain = new Float64Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const angle = Math.atan2(pos.getX(i), pos.getZ(i));
      grain[i] = .85 + .15*Math.sin(angle*7 + .3*pos.getY(i)) + .073*Math.cos(angle*13);
    }
  }
  return templates[type] = { geometry, grain };
}
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
const transform = new T.Object3D();
// Bake each rigid model into a single vertex-colored draw.
export function model(build, groveOptions) {
  const {cellSize,clock}=groveOptions??{};
  const cells=new Map();
  function part(type, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
    // Grove outlines address individual triangle corners. Rigid props
    // can keep the original shared vertices in both colour and depth passes.
    const { geometry, grain } = groveOptions ? template(type) : {geometry:shapes[type]};
    const g = geometry.clone();
    // The merge requires a consistent index layout, including split rocks.
    if(!groveOptions && !g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    g.applyMatrix4(transform.matrix);
    const wood = !!grain;
    const stone=type==="rock"||type==="shale"||type==="granite";
    const layer=wood?1:type==="oakLeaves"?2:cellSize&&stone?3:0;
    if(!layer||layer===3)g.deleteAttribute("uv");
    if(wood){
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(.4,w*3.8),uv.getY(i)*h*.6+x*.37);
    }
    const rgb = new T.Color(color),
      a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) {
      rgb.toArray(a,i);
      if(wood){
        for(let c=0;c<3;c++)a[i+c]*=grain[i/3];
      }
      if (stone) {
        const pos = g.attributes.position;
        const band = Math.sin(21*pos.getY(i/3) + 3*pos.getZ(i/3) + Math.sin(pos.getX(i/3)*5));
        const basePos=geometry.attributes.position, v=i/3;
        const n=Math.sin(53*basePos.getX(v)+31*basePos.getZ(v));
        const grain=type==="granite" ? .90+.13*n+(n>.92?.23:0) : .93+.08*band+(band>.93?.14:0);
        const moss=.6*Math.sin(4*pos.getX(v))+Math.cos(pos.getZ(v)*5)+n*.42;
        if(basePos.getY(v)>.22 && moss>.34){
          a[i]*=.67;a[i+1]*=.94;a[i+2]*=.425;
        }
        if(type==="shale" && band<-.87){a[i]*=.66;a[i+1]*=.69;a[i+2]*=.76}
        if(basePos.getY(v)<-.03){a[i]*=.65;a[i+1]*=.61;a[i+2]*=.55}
        for (let channel=0; channel<3; channel++) a[i+channel] *= grain;
      }
    }
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    // Keep nearby objects together so the renderer can cull entire patches
    // before issuing the colour and shadow passes, including over the horizon.
    const id=cellSize?Math.round(x/cellSize)+","+Math.round(z/cellSize):"all";
    if(!cells.has(id))cells.set(id,[[],[],[],[]]);
    if(cellSize)g.userData.faces=foliageFaces(type,shapes[type]);
    cells.get(id)[layer].push(g);
    return g;
  }
  build(part);
  const materials=[paint], patches=[];
  for(const layers of cells.values()){
    const groups=[],palette=[];
    layers.forEach((parts,index)=>{
      if(!parts.length)return;
      materials[index]??=index===1?barkMaterial():index===2?oakMaterial(clock):rockMaterial();
      const geo=mergeGeometries(parts);
      parts.forEach(part=>part.dispose());
      if(!geo.attributes.uv&&(layers[1].length||layers[2].length)){
        geo.setAttribute("uv",new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
      }
      groups.push(geo);palette.push(materials[index]);
    });
    const mesh=groups.length===1?new T.Mesh(groups[0],palette[0]):
      new T.Mesh(mergeGeometries(groups,true),palette);
    if(groups.length>1)groups.forEach(g=>g.dispose());
    if(cellSize)mesh.userData.distant=distantFoliage(mesh.geometry,layers);
    patches.push(mesh);
  }
  return cellSize?patches:patches[0];
}
export function path(x, z) {
  const trail=Math.abs(x-(2+3.5*Math.sin(z*.105)));
  if(Math.abs(z-hearth.z)>7 || Math.abs(x-hearth.x)>7)return trail;
  // A short, worn spur leaves the main trail and opens into the fire clearing.
  const f=Math.max(0,Math.min(1,((x+1)*3.6+(z+15)*5.8)/(3.6**2+5.8**2)));
  const spur=Math.hypot(x+1-3.6*f,z+15-5.8*f);
  const clearing=Math.hypot(x-hearth.x,(z-hearth.z)*.92)-1.12;
  return Math.min(trail,spur+.56,clearing);

}
export function terrain(clock) {
  const random=seededRandom(2981);
  const geo=surfaceGrid(180);
  const pos = geo.attributes.position,
    colors = [],
    color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = ground(x, z, false);
    pos.setY(i, h);
    const stripe =
      Math.sin(z * 0.43 + x * 0.12) * 0.5 + Math.sin(x * 0.24 - z * 0.1) * 0.5;
    color.set(
      winterGround(x,z)&&h>-.5 ? (h<.7?"#b9d8d8":"#e5eaf1") : h < -0.6
        ? "#569087"
        : h < 1.15
          ? "#e6cf96"
          : path(x, z) < 1.25 && Math.abs(z) < 43
            ? "#bd9a6d"
            : stripe > 0.3
              ? "#8aac59"
              : stripe < -0.25
                ? "#527a48"
                : "#66944d",
    );
    color.multiplyScalar(Math.abs(z)>74 ? .96+.035*Math.sin(8*Math.sin(x/58)*Math.cos(z/58)+2*Math.cos(z*.37)) : .96+random()*.08);
    colors.push(color.r, color.g, color.b);
  }
  geo.computeVertexNormals();
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const groundMaterial = paint.clone();
  groundMaterial.flatShading = false;
  const detail=groundDetail(clock);
  groundMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,detail);
    shader.vertexShader = "varying vec3 groundSample;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\ngroundSample=position;");
    shader.fragmentShader = `varying vec3 groundSample;
      uniform sampler2D turf,soil; uniform float weather;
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
      float patchiness=earthNoise(q*.28+lo*.38)-.5;
      float meadow=smoothstep(.01,.09,diffuseColor.g-diffuseColor.r);
      ${terrainDetail}`).replace("#include <opaque_fragment>", `
      vec3 radial=normalize(vViewPosition-viewMatrix[1].xyz*58.+(viewMatrix*vec4(0.,0.,0.,1.)).xyz);
      float limb=1.-clamp(dot(-radial,normalize(vViewPosition)),0.,1.);
      float haze=smoothstep(24.,100.,length(vViewPosition))*limb*limb;
      outgoingLight=mix(outgoingLight,vec3(.32,.65,.94)*length(outgoingLight),haze*.76);
      #include <opaque_fragment>`);
  };
  return new T.Mesh(geo, groundMaterial);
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
export function grove(cellSize,clock) {
  const random=seededRandom(29913);
  return model((part) => {
    const solid=(geometry,material="wood")=>solids.push({...scenerySolid(geometry),material});

    for (let i = 0; i < 68; i++) {
      const angle = random() * Math.PI * 2,
        r = 33 + random() * 25,
        east = i === 0 ? 9 : i === 1 ? -12 : Math.cos(angle) * r,
        north = i === 0 ? -13 : i === 1 ? -1 : Math.sin(angle) * r;
      // Keep the trunk and exposed roots outside the parking spaces.
      // Moving the whole tree preserves its roots and the seeded grove.
      let x=east,z=north;
      for(const car of motorpool){
        const {bearing,distance}=course(car,{x,z});
        if(distance<3.6)({x,z}=plotPoint(car,3.7*Math.sin(bearing),3.7*Math.cos(bearing)));
      }
      const y = ground(x, z);
      if (y < 2 || (i > 1 && Math.abs(x) < 13)) continue;
      const h=4.6+random()*2.7;
      growOak(part,solid,x,y,z,h,i);
      for(let j=0;j<5;j++){
        const bx=x+1.6+Math.sin(j)*.64,bz=z+Math.cos(j)*.58;
        const soil=ground(bx,bz), turn=i*2.4+j*1.35;
        if(insideHouse(bx,bz)||soil<.6)continue;
        for(let k=0;k<7;k++){
          const angle=turn+k*2.4;
          if(k<3){
            part("trunk",bx+.08*Math.sin(angle),soil+.16,bz+.08*Math.cos(angle),.024,.39,.024,"#68533e",.47,angle);
            if((i+j)%3===1)for(let n=0;n<4;n++){
              const f=angle+n*1.75;
              part("berry",bx+.29*Math.sin(angle)+.04*Math.cos(f),soil+.31+.052*Math.sin(f),
                bz+.27*Math.cos(angle)+.04*Math.sin(f),.033,.036,.034,"#994a3f");
            }
          }
          part("oakLeaves",bx+.16*Math.sin(angle),soil-.025,bz+.16*Math.cos(angle),
            .74+.16*Math.cos(k),.62+.13*Math.sin(j+k),.65,0xc4ccaa,.55+.4*Math.sin(angle),angle,.3*Math.cos(angle));
        }
      }
    }
    const weather=seededRandom(8819);
    // Loose chips collect in gravel bars and at the foot of the outcrops.
    function chips(cx,cz,reach,count){
      for(let i=0;i<count;i++){
        const a=i*2.4+weather(),r=reach*(.42+weather()*.84);
        const x=cx+r*Math.sin(a), z=cz+r*Math.cos(a);
        const size=.03+.118*weather()**2;
        part("berry",x,ground(x,z)+.012,z,size,size*.59,size*.76,
          ["#92887a","#655c4d","#aaa592","#d3c5a9"][i%4],weather()*.4,a,.23);
      }
    }
    for(let i=0;i<72;i++){
      const a=i*2.4;
      const x=(63+weather()*1.65)*Math.sin(a),z=(63+weather()*1.65)*Math.cos(a)/.88;
      const y=ground(x,z);
      if(y>1||y<-.7||winterGround(x,z)||Math.abs(z-71)<3)continue;
      chips(x,z,.55+weather()*1.8,14);
      if(i%3===0){
        const tilt=a+.35;
        part("oakTwig",x,y+.045,z,.088,1.22,.076,"#c4b497",Math.PI*.49,tilt);
        part("oakTwig",x,y+.15,z,.04,.41,.034,"#af9f7b",.86,tilt+.48);
      }else{
        for(let j=0;j<3;j++){
          const px=x+Math.cos(j)*.48,pz=z+Math.sin(j)*.44;
          part("bud",px,ground(px,pz)+.038,pz,.095,.046,.075,
            j===0?"#e9b19a":"#ede0bd",.14,a+j,.19);
        }
      }
    }
    for(let i=0;i<95;i++){
      const z=i*.53-30;
      const x=2+3.5*Math.sin(z*.105)+(weather()>.5?1:-1)*(.67+.72*weather());
      if(ground(x,z)>1.2&&!insideHouse(x,z))chips(x,z,.24,3);
    }
    // Granite ribs break through the turf in groups, with smaller fragments
    // descending the slope from the parent outcrop.
    for(const [cx,cz] of [[-7,-19],[17,-10],[-22,7],[29,19],[-34,-21],[21,43]]){
      chips(cx,cz,1.56,32);
      for(let j=0;j<6;j++){
        const x=cx+j*.74,z=cz+.52*Math.sin(j*1.9),y=ground(x,z);
        if (y<1 || insideHouse(x,z))continue;
        const size=1.32/(1+j*.36);
        const kind=["rock","granite","shale"][(j+Math.abs(cx))%3];
        solid(part(kind,x,y+.1,z,size,size*(kind==="shale"?.46:.83),size*(kind==="granite"?.84:.7),
          ["#83877d","#787b78","#919081"][j%3],.13,j*.78,.12),"stone");
        for(let tuft=0;tuft<3;tuft++){
          const tx=x+size*Math.cos(tuft*2.4),tz=z+size*.65*Math.sin(tuft*2.4);
          part("oakLeaves",tx,ground(tx,tz),tz,.42,.38,.34,0xb5c398,.67,tuft*2.4,.22);
        }
      }
    }
    // Cattails grow in colonies, leaving open stretches of bank between them.
    for (const [angle, count] of [[.32,9],[1.18,14],[2.63,11],[3.57,6],[4.48,14],[5.52,7]]) {
      for (let i = 0; i < count; i++) {
        const a = angle + Math.sin(i*2.4)*.21, r = .95 + .12*Math.cos(i*1.7);
        const {x,z} = pondPoint(a,r), y = ground(x,z);
        const h = .72 + .52*(.5+.5*Math.sin(i*4.2+a)), lean = .09*Math.sin(i);
        part("rod",x,y+h/2,z,.018,h,.018,"#817b44",0,0,lean);
        part("bud",x-Math.sin(lean)*h/2,y+h,z,.041,.123,.041,"#805834",0,0,lean);
        for (const side of [-1,1])
          part("bud",x+side*.075,y+h*.29,z+.025,.028,h*.34,.041,
            side<0 ? "#778b46" : "#97a761",.11,0,-side*.35);
      }
    }
    // Overlapping rafts of lily pads follow the protected eastern shallows.
    for (const a of [.67,1.54,2.42,4.85]) {
      for(let i=0;i<9;i++) {
        const r=.67+.09*Math.sin(i*2.3), arc=a+(i-4)*.083;
        const {x,z}=pondPoint(arc,r);
        if (ground(x,z)>-.18) continue;
        const size=.20+.09*(.5+.5*Math.cos(3*i));
        part("oval",x,.04+i*.001,z,size,.017,size*.84,i%2?"#7c9d65":"#65865e",0,i);
        if(i!==1 && i!==6)continue;
        for(let k=0;k<8;k++){
          const petal=k*Math.PI/4;
          part("bud",x+Math.sin(petal)*.084,.10,z+Math.cos(petal)*.084,
            .043,.041,.088,k%2?"#f3d8ca":"#e2adac",-.36,petal);
        }
        part("oval",x,.134,z,.051,.034,.051,"#e8bf68");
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
      if(moorings.some(m=>course(m,{x,z}).distance<5.5))continue;
      solid(part(i%3?"shale":"granite",x,y+.12,z,1.25,thickness*(i%3?.66:1),.90,
        i%3?"#818079":"#969389",.16,a,.13),"stone");
      if(i%4===0 && y>2)growOak(part,solid,x+.7,ground(x+.7,z),z,3.6+random()*1.7,i+68);
    }
    // The rails follow the launch field slope. A windsock marks its downwind edge.
    for (let i = 0; i < 10; i++) {
      const x = -16,
        z = 3 + i * 1.65,
        y = ground(x, z),
        dy = ground(x, z + 1.65) - y;
      solid(part("box", x, y + 0.52, z, 0.11, 1.08, 0.12, "#9b7956"));
      if (i < 9)
        for (const level of [0.38, 0.82])
          solid(part(
            "box",
            x,
            y + level + dy * 0.5,
            z + 0.825,
            0.075,
            0.08,
            Math.hypot(1.65, dy),
            "#baa17c",
            -Math.atan2(dy, 1.65),
          ));
    }
    const pole = ground(-7, 14);
    solid(part("rod", -7, pole + 2, 14, 0.045, 4, 0.045, "#8f816e"),"metal");
 },{cellSize,clock});
}
