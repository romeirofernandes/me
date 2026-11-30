import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {model} from "./landscape.js";

// A window seat and a linen press flank the route between the stairs and balcony.
export function landingFurniture(){
  const room=new T.Group();
  const oak="#8c674c", dark="#604738", brass="#c5a166";
  const frame=model(p=>{
    const box=(x,y,z,w,h,d,color)=>p("box",x,y,z,w,h,d,color);
    // Downstairs, boots tuck under a narrow hall table beside the entrance.
    for(const x of [1.98,3.16])for(const z of [-4.17,-3.77])
      box(x,.45,z,.085,.76,.085,oak);
    box(2.57,.85,-3.97,1.39,.09,.57,oak);
    box(2.57,.22,-3.97,1.22,.046,.42,dark);
    for(const x of [2.23,2.49]){
      p("oval",x,.32,-3.90,.094,.077,.161,"#68503e");
      p("rod",x,.42,-3.99,.082,.20,.082,"#745842");
      p("oval",x,.52,-3.99,.065,.012,.065,"#392d28");
    }
    box(2.62,1.10,-4.06,.38,.41,.045,dark);
    box(2.62,1.10,-4.03,.32,.35,.016,"#d5c6a6");
    p("oval",2.62,1.12,-4.015,.115,.118,.008,"#77938a");
    p("oval",2.65,1.10,-4.006,.083,.082,.005,"#9baf98");
    // Lift the bench off the floor on four legs with a low stretcher.
    for(const x of [-2.54,-1.38])for(const z of [-4.14,-3.69])
      box(x,3.41,z,.086,.32,.086,dark);
    box(-1.96,3.39,-3.91,1.19,.065,.08,oak);
    box(-1.96,3.59,-3.92,1.38,.095,.63,oak);
    // Chest of drawers with a projecting top, drawer reveals and turned pulls.
    for(const x of [1.88,3.25])for(const z of [-4.19,-3.62])
      p("oval",x,3.36,z,.10,.12,.10,dark);
    box(2.56,3.77,-3.92,1.62,.79,.66,dark);
    box(2.56,4.20,-3.92,1.72,.092,.74,oak);
    for(let i=0;i<3;i++){
      const y=3.53+i*.25;
      box(2.56,y,-3.575,1.49,.21,.065,oak);
      box(2.56,y,-3.532,1.34,.151,.025,"#987554");
      for(const x of [2.16,2.96])
        p("oval",x,y,-3.488,.032,.034,.042,brass);
    }
    // Stoneware pitcher on the dresser, with a flared lip and hollow mouth.
    p("oval",2.99,4.42,-3.98,.15,.195,.15,"#879d95");
    p("rod",2.99,4.59,-3.98,.093,.12,.093,"#96aaa0");
    p("rod",2.99,4.65,-3.98,.113,.034,.113,"#b8c3ac");
    p("rod",2.99,4.668,-3.98,.085,.005,.085,"#495953");
    for(let k=0;k<7;k++){
      const a=k*Math.PI/6;
      p("oval",3.10+.095*Math.sin(a),4.47+.097*Math.cos(a),-3.98,.032,.045,.025,"#96aaa0");
    }
    for(let i=0;i<2;i++){
      const z=-3.91+i*.035,y=4.257+i*.069;
      box(2.12,y,z,.43,.016,.30,"#505c54");
      box(2.12,y+.032,z,.415,.048,.28,"#dacfaf");
      box(2.12,y+.063,z,.43,.014,.30,"#505c54");
    }
    // The sconce sits beside the lintel, within reach of the latch.
    box(1.04,5.00,-4.32,.16,.30,.06,dark);
    box(1.04,4.94,-4.21,.045,.047,.22,brass);
    for(const y of [4.98,5.26])p("rod",1.04,y,-4.10,.115,.038,.115,brass);
    for(const x of [.965,1.115])box(x,5.12,-4.035,.019,.26,.021,dark);
  });
  room.add(frame);
  const cushion=new T.Mesh(new RoundedBoxGeometry(1.32,.15,.60,4,.065),
    new T.MeshStandardMaterial({color:0x88968a,roughness:1}));
  cushion.position.set(-1.96,3.70,-3.92);room.add(cushion);
  const lantern=new T.Mesh(new T.CylinderGeometry(.091,.087,.25,16),
    new T.MeshStandardMaterial({color:0xffe5b0,emissive:0xffc278,emissiveIntensity:1.1}));
  lantern.position.set(1.04,5.12,-4.10);room.add(lantern);
  return room;
}
