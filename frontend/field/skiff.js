import * as T from "three";
import { assembly } from "./assembly.js";
import { boatDesigns } from "./rowing.js";
import { plotPoint } from "./places.js";

const lampOffset=new T.Vector3();
export function lightForedeck(model,boat,light,brightness){
  // The light travels with the pitched hull, including on the longer skiff.
  lampOffset.copy(model.lamp.position).multiply(model.hull.scale).applyEuler(model.root.rotation);
  const p=plotPoint(boat,lampOffset.x,lampOffset.z);
  light.position.set(p.x,boat.heave+lampOffset.y+.13,p.z);
  light.color.setHex(0xffbc67);
  light.intensity=brightness*2.36;
}

export function skiff(id = "reed") {
  const look = boatDesigns[id] || boatDesigns.reed;
  const root = new T.Group(), hull = new T.Group(),
    oars = [];
  hull.scale.set(look.beam, 1, look.length);
  root.add(hull);
  const sections = 24,
    verts = [],
    colors = [];
  function vertex(i, j, side) {
    const u = i / sections, z = u * 3.8 - 1.9,
      // A transom keeps the stern wide and squares it off.
      curve = look.transom && u < .5 ? Math.max(.62, Math.sin(Math.PI * u) ** 0.66) : Math.sin(Math.PI * u) ** 0.66;
    const end = Math.abs(z) / 1.9;
    return [
      side * (0.035 + curve * (0.3 + 0.43 * j)),
      -0.22 + j * 0.63 + (1 - curve) * 0.29 + look.sheer * j * end ** 2.4,
      z,
    ];
  }
  for (let i = 0; i < sections; i++)
    for (const side of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const a = vertex(i, k / 5, side),
          b = vertex(i + 1, k / 5, side),
          c = vertex(i, (k + 1) / 5, side),
          d = vertex(i + 1, (k + 1) / 5, side);
        // Lapstrake planks: each strake is a touch darker at its lower edge.
        const col = new T.Color(look.bands[k]).multiplyScalar(.94 + .06 * ((i % 2) ? 1 : .96));
        const low = col.clone().multiplyScalar(.82);
        for (const [v, shade] of [[a, low], [b, low], [c, col], [b, low], [d, col], [c, col]]) {
          verts.push(...v);
          colors.push(shade.r, shade.g, shade.b);
        }
      }
  for (let i = 0; i < sections; i++) {
    const a = vertex(i, 0, -1), b = vertex(i, 0, 1), c = vertex(i + 1, 0, -1), d = vertex(i + 1, 0, 1);
    const col = new T.Color(look.floor);
    for (const v of [a, c, b, b, c, d]) { verts.push(...v); colors.push(col.r, col.g, col.b) }
  }
  if (look.transom) {
    const col = new T.Color(look.bands[1]);
    for (let k = 0; k < 5; k++) {
      const a = vertex(0, k / 5, -1), b = vertex(0, k / 5, 1), c = vertex(0, (k + 1) / 5, -1), d = vertex(0, (k + 1) / 5, 1);
      for (const v of [a, b, c, b, d, c]) { verts.push(...v); colors.push(col.r, col.g, col.b) }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  hull.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .62 })));
  const kit=assembly();
  const brass="#d5ad66",cork="#e1c697",iron="#39494b",walnut="#633f29",rope="#dec599";
  // The thwarts sit on short cleats. Slats leave the dark bilge visible between them.
  for(const z of [-.85,0,.9]){
    for(const side of [-1,1]){
      kit.box(side*.45,.213,z,.135,.095,.28,walnut);
      kit.rod([side*.47,.339,z],[side*.47,.346,z],.018,brass);
    }
    for(const offset of [-.066,.066])kit.box(0,.29,z+offset,1.05,.09,.127,look.seat);
    kit.box(0,.26,z-.125,1.04,.04,.018,walnut);
  }
  for(let j=-2;j<=2;j++)kit.box(j*.12,-.08,0,.108,.06,2.5,look.floor);
  for(const side of [-1,1]){
    for(let i=0;i<sections;i++){
      // A continuous rounded rubbing strake, fine pinstripe and bronze fastenings.
      const [x,y,z]=vertex(i,1,side);
      kit.rod([x,y,z],vertex(i+1,1,side),.038,look.bands[0],.038,6);
      const accent=vertex(i,.54,side),end=vertex(i+1,.54,side);
      kit.rod(accent,end,.014,id==="heron"?brass:"#eed6a2",.014,5);
      if(i%3===1){
        kit.rod([x,y+.029,z],[x,y+.042,z],.018,brass,.014,6);
        const a=vertex(i,.04,side),b=vertex(i,.978,side);
        kit.rod([a[0]-side*.024,a[1],a[2]],[b[0]-side*.024,b[1],b[2]],.033,walnut,.026,5);
      }
    }
    kit.rod([side*.71,.36,0],[side*.71,.49,0],.03,brass);
    kit.loop(side*.71,.48,0,.058,.013,brass,0,Math.PI/2,10);
    // Knotted fenders hang just clear of the water.
    const at=vertex(7,1,side),fx=at[0]+side*.063;
    kit.rod(at,[fx,.29,at[2]],.012,rope);
    kit.rod([fx,.1,at[2]],[fx,.33,at[2]],.064,id==="tern"?iron:"#f2eada",.052);
    kit.rod([fx,.24,at[2]],[fx,.268,at[2]],.064,look.bands[3]);
  }
  const stem=vertex(sections,1,1);
  kit.box(0,stem[1]-.25,1.92,.07,.62,.07,look.bands[0],-.25);
  kit.rod([0,stem[1],1.85],[0,stem[1]+.075,1.84],.055,brass);
  // Split foredeck, lamp and a real coil with a loose tail to the cleat.
  for(let i=0;i<6;i++){
    const z=1.135+i*.096;
    kit.box(0,.348,z,vertex((z+1.9)*sections/3.8,.68,1)[0]*1.89,.054,.092,look.seat);
  }
  for(let i=0;i<4;i++)kit.loop(0,.4+(i%2)*.008,1.31,.069+i*.035,.018,i%2?rope:cork,Math.PI/2,0,15);
  kit.rod([.16,.4,1.31],[.03,.476,1.64],.016,rope);
  kit.rod([-.11,.463,1.64],[.11,.463,1.64],.026,iron);
  kit.rod([0,.31,1.64],[0,.64,1.64],.034,walnut);
  kit.rod([0,.57,1.64],[0,.62,1.64],.09,brass);
  const lamp=new T.Mesh(new T.CylinderGeometry(.067,.067,.14,10),
    new T.MeshBasicMaterial({color:0xffe999}));
  lamp.position.set(0,.69,1.64);
  lamp.userData.noShadow=true;
  hull.add(lamp);
  for(const side of [-1,1]){
    kit.rod([side*.068,.613,1.64],[side*.068,.767,1.64],.009,brass,.009,5);
  }
  kit.rod([0,.76,1.64],[0,.816,1.64],.095,iron,.03);
  kit.loop(0,.846,1.64,.037,.009,brass,0,0,9);
  // A leather-strapped locker aft and a lifebuoy on the wider transom.
  const locker=id==="tern"?"#e6e1bc":id==="heron"?"#386578":"#537568";
  kit.box(0,.165,-1.17,.48,.37,.33,locker);
  kit.box(0,.357,-1.17,.51,.064,.36,look.seat);
  for(const side of [-1,1]){
    kit.box(side*.165,.39,-1.17,.042,.015,.36,walnut);
    kit.box(side*.165,.222,-1.346,.042,.34,.019,walnut);
    kit.box(side*.165,.31,-1.36,.06,.055,.015,brass);
  }
  if(look.transom){
    kit.loop(0,.292,-1.955,.185,.049,"#cc5033");
    for(const side of [-1,1]){
      kit.box(side*.186,.292,-1.955,.101,.087,.097,"#fbe5c5");
      kit.box(0,.292+side*.186,-1.955,.087,.101,.097,"#fbe5c5");
    }
  }
  hull.add(kit.mesh());
  // Follow the hull curvature so the painted names never float off or clip.
  if(typeof document!=="undefined"){
    const plate=document.createElement("canvas");plate.width=256;plate.height=64;
    const ink=plate.getContext("2d");
    ink.fillStyle=look.ink;ink.font="bold 44px monospace";ink.textAlign="center";ink.fillText(look.name,128,47);
    const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;
    const label=new T.MeshBasicMaterial({map,alphaTest:.38,side:T.DoubleSide});
    for(const side of [-1,1]){
      const shape=new T.PlaneGeometry(1,1,6,1),pos=shape.attributes.position;
      for(let i=0;i<pos.count;i++){
        const [x,y,z]=vertex(17.5-side*pos.getX(i)*5,.753+pos.getY(i)*.21,side);
        pos.setXYZ(i,x+side*.009,y,z);
      }
      const name=new T.Mesh(shape,label);name.userData.noShadow=true;hull.add(name);
    }
  }
  for(const side of [-1,1]){
    const arm=new T.Group(),shaft=assembly();
    arm.position.set(side*.68*look.beam,.475,0);
    const point=x=>[side*x,0,0];
    shaft.rod(point(-.46),point(1.23),.037,look.oar,.028);
    shaft.rod(point(-.48),point(-.256),.045,walnut,.042);
    shaft.rod(point(-.12),point(.19),.046,iron,.046);
    for(const x of [-.12,.19,.91])shaft.rod(point(x),point(x+.034),.049,brass);
    shaft.oval(side*1.27,0,0,.365,.029,.125,look.blade,12);
    for(const x of [1.14,1.23])shaft.box(side*x,0,0,.044,.058,.225,id==="heron"?"#e5cfa4":look.bands[3]);
    arm.add(shaft.mesh());root.add(arm);oars.push(arm);
  }
  return { root, hull, oars, lamp };
}

export function gripOars(actor,oars,hand,weight=1){
  for(const [index,oar] of oars.entries()){
    hand.set(index?-.39:.39,0,0);
    actor.reachOar(index,oar.localToWorld(hand),weight);
  }
}
