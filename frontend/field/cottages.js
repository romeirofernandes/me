import {interiorDetails} from "./interiors.js";
import {furnishings} from "./furnishings.js";
import {fireplace} from "./fireplace.js";
import {holidayGarden} from "./winter.js";
import {veranda,cottageGlass,cottageOutline} from "./veranda.js";
import {enamelPlate} from "./landmarks.js";
import {landingFurniture} from "./landing.js";
import {bedding} from "./bed.js";
import * as T from "three";
import { model } from "./landscape.js";
import { ground } from "./island.js";
import { plotPoint, roomPoint, obstacle, landingPosts, moorings } from "./places.js";
import { radius } from "./planet.js";
// One batch for the cloth, leather and paper so the timber grain stops at the shelf.
function shelfBooks() {
  const cloth=["#424d53","#834d43","#66705a","#b18c64","#5b6b75","#744c50","#797050"];
  return model(p=>{
    function volume(x,y,z,w,h,d,angle,index){
      const color=cloth[index%cloth.length], page=index%3?"#d9cfb4":"#c4b89f";
      const cs=Math.cos(angle),sn=Math.sin(angle);
      function piece(shape,dx,dy,dz,width,height,depth,ink){
        p(shape,x+cs*dx-sn*dy,y+sn*dx+cs*dy,z+dz,width,height,depth,ink,0,0,angle);
      }
      piece("box",0,h/2,.015,w-.018,h-.024,d-.045,page);
      for(const side of [-1,1])
        piece("box",side*(w/2-.005),h/2,0,.01,h,d,color);
      piece("oval",0,h/2,-d/2+.012,w*.51,h*.502,.032,color);
      piece("box",0,h/2,-d/2+.008,w*.92,h-.012,.032,color);
      if(index%3===0){
        piece("box",0,h*.67,-d/2-.018,w*.69,h*.17,.009,"#c4b088");
        piece("box",0,h*.67,-d/2-.024,w*.42,.008,.005,"#6c5943");
      }else{
        for(const f of [.15,.81])piece("box",0,h*f,-d/2-.015,w*.74,.008,.009,"#b59e79");
      }
    }
    for(let row=0;row<4;row++){
      const base=.2+row*.62;
      let x=1.24;
      for(let i=0;i<(row%2?8:10);i++){
        const index=row*11+i, w=.085+.017*((i*3+row)%6);
        const h=.35+.028*((i*5+row)%7), lean=i===0?-.09:0;
        volume(x+w/2,base+Math.abs(Math.sin(lean))*w/2,3.76+.025*Math.sin(index),
          w,h,.33+.024*(index%4),lean,index);
        x+=w+.014+(i===0?.046:0);
      }
      let stackHeight=0;
      for(let i=0;i<3;i++){
        const thickness=.085+.012*i;
        volume(3.52-.02*i,base+stackHeight+thickness/2,3.78,thickness,.48+.035*(i%2),.37,
          Math.PI/2,row*5+i+2);
        // A horizontal volume rests on the cover of the one below it.
        stackHeight+=thickness;
      }
    }
  });
}

// The gravel landing circle beside a cottage: painted ring and four low marker
// lamps, set level on its own ground rather than on the house floor.
export function mooringPad(h) {
  const m = moorings.find(m => m.house === h), y = ground(m.x, m.z), scale = 1 + y / radius;
  const root = new T.Group(), wood = "#725442";
  root.add(model(p => {
    // A thick disc sunk into the ground so no edge shows where the hillside blends in.
    p("disc", 0, -.03, 0, 3.25, .16, 3.25, h.winter ? "#bfcfcf" : "#c9bda1");
    // Landing cross and four amber alignment marks share the pad's draw call.
    for(const side of [-1,1]){
      p("box",side*.62,.065,0,.21,.018,2.05,"#f6f4dd");
      p("box",side*2.81,.065,0,.55,.018,.17,"#e99843");
      p("box",0,.065,side*2.81,.17,.018,.55,"#e99843");
    }
    p("box",0,.065,0,1.05,.018,.21,"#f6f4dd");
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      p("box", 2.35 * Math.cos(a), .065, 2.35 * Math.sin(a), .12, .03, .46, "#eee4c9", 0, -a);
    }
    for (const post of landingPosts.filter(post => post.mooring === m)) {
      p("rod", post.east, .17, post.north, .09, .84, .09, wood);
      p("oval", post.east, .63, post.north, .13, .11, .13, "#ffd49a");
      // Explorers walk around the lamp posts rather than through them.
      obstacle(post.x, post.z, y - .25, .2, .2, 1.05, { house: m, x: post.east, z: post.north });
    }
  }));
  root.position.set(m.x, y, m.z);
  root.scale.set(scale, 1, scale);
  return root;
}
export function cottage(h) {
  const root = new T.Group(),
    y = ground(h.x, h.z),
    scale = 1 + y / radius;
  root.position.set(h.x, y, h.z);
  root.scale.set(scale, 1, scale);
  function solid(x, z, w, d, height, base = 0, support = false) {
    const center = plotPoint(h, x, z);
    obstacle(center.x, center.z, y + base, w, d, height, { house: h, x, z, level:y, support });
  }
  const doorWidth = 1.12, doorHeight = 2.14, upstairs = 3.26;
  const wood = "#725442",
    trim = "#d9b998",
    floor = "#aa815e";
  root.add(
    model((p) => {
      function box(x, b, z, w, height, d, ink, block = false) {
        p("box", x, b + height * 0.5, z, w, height, d, ink);
        if (block) solid(x, z, w, d, height, b);
      }
      // Ground floor, upstairs landing and projecting balcony. Leave a stairwell on the left.
      const boards = ["#aa8361", "#a57d5e", "#af8665", "#a78061", "#ac8160"];
      for (let i = 0; i < 23; i++) {
        const x = (i - 11) * 0.4;
        const ends=[-4.5,-3.13+(i*7%6)*.354,.51+(i*5%7)*.339,4.5];
        for(let j=1;j<ends.length;j++){
          const start=ends[j-1],end=ends[j];
          box(x,-.12,(start+end)*.5,.397,.19,end-start-.008,boards[(i+j*3)%5]);
        }
        if (x > -2.9) {
          const joints = [-4.5, -2.8 + (i % 4) * .53, .68 + (i % 3) * .58, 4.5];
          for (let j = 1; j < joints.length; j++) {
            const start = joints[j - 1], end = joints[j];
            box(x, 3.08, (start + end) / 2, .397, .18, end - start - .009,
              boards[(i * 3 + j) % boards.length]);
          }
        }
        else box(x, 3.08, 3.64, 0.397, 0.18, 1.7, floor);
        box(x, 3.08, -5.2, 0.397, 0.18, 1.55, wood);
      }
      for (let n = 0; n < 16; n++) {
        const top = ((n + 1) * 3.26) / 16;
        box(-3.7, 0, -2.8 + n * 0.36, 1.45, top, 0.365, boards[n % boards.length]);
      }
      // The stairwell is solid from the side and the back. Its high end
      // stays below the final tread so the landing remains accessible.
      solid(-3.021,-.106,.082,5.726,2.58);
      solid(-3.7,2.672,1.46,.154,2.855);
      // Rail follows the pitch of the sixteen treads.
      for(let step=0;step<16;step+=2){
        const rise=(step+1)*3.26/16;
        box(-2.99,rise,-2.8+step*.36,.07,.83,.07,trim);
        solid(-2.99,-2.8+step*.36,.07,.68,.83,rise);
      }
      p("box",-2.99,2.56,-.10,.12,.11,6.35,wood,-Math.atan2(3.26,5.76));
      box(0,-.018,0,9.13,.067,8.97,"#534132");
      // Horizontal siding cut around the doorway and the two levels of windows.
      const walls = [
        h.tone,
        new T.Color(h.tone).multiplyScalar(0.93),
        h.tone,
        new T.Color(h.tone).multiplyScalar(1.04),
      ];
      for (let i = 0; i < 26; i++) {
        const b = i * 0.246,
          level = b % 3.2,
          window = level > 1.06 && level < 2.37;
        const ink = walls[i % 4];
        for (const side of [-1, 1]) {
          if (window) {
            for (const z of [-3, 3])
              box(side * 4.52, b, z, 0.19, 0.247, 3.0, ink);
          } else box(side * 4.52, b, 0, 0.19, 0.247, 9, ink);
          const inner = doorWidth / 2, outer = window ? 1.655 : 4.535;
          box(side * (outer + inner) / 2, b, -4.46, outer - inner, 0.247, 0.19, ink);
          if (window) {
            box(side * 3.88, b, -4.46, 1.29, 0.247, 0.19, ink);
          }
        }
        for (const [bottom, top] of [[doorHeight, upstairs], [upstairs + doorHeight, 6.5]]) {
          const start = Math.max(b, bottom), end = Math.min(b + .247, top);
          if (end > start) box(0, start, -4.46, doorWidth, end - start, .19, ink);
        }
        box(0, b, 4.46, 9.18, 0.247, 0.19, ink);
      }
      for (const side of [-1, 1]) {
        solid(side * 4.52, 0, 0.2, 9, 6.5);
        const inner = doorWidth / 2, outer = 4.535;
        solid(side * (inner + outer) / 2, -4.46, outer - inner, .2, 6.5);
        for (const floor of [0, upstairs])
          box(side * (inner + .04), floor, -4.56, .08, doorHeight, .15, wood);
        for (const b of [1.17, 4.37]) {
          box(side * 2.45, b, -4.6, 1.85, 0.12, 0.31, trim);
          box(side * 2.45, b + 0.56, -4.5, 1.58, 0.055, 0.09, trim);
          box(side * 2.45, b, -4.5, 0.085, 1.32, 0.09, trim);
        }
        for (const z of [-4.5, 4.5])
          box(side * 4.54, 0, z, 0.28, 6.52, 0.3, wood);
        for (const b of [1.05, 4.25]) {
          box(side * 4.52, b, 0, 0.34, 0.12, 3.14, trim);
          box(side * 4.52, b, 0, 0.26, 1.4, 0.09, wood);
          box(side * 4.58, b+.71, 0, .17, .065, 3.1, trim);
          box(side * 4.58, b+1.36, 0, .25, .11, 3.22, wood);
          for(const z of [-1.53,1.53])box(side*4.57,b,z,.21,1.4,.1,trim);
        }
        p(
          "box",
          side * 2.35,
          7.37,
          0,
          5.2,
          0.24,
          9.85,
          h.winter ? "#e5efed" : "#59514a",
          0,
          0,
          -side * 0.37,
        );
      }
      // Stagger the slate courses and expose the rafter tails below the eaves.
      for (const side of [-1,1]) {
        for (let row=0; row<9; row++) {
          const run=.29+row*.55;
          for(let tile=0; tile<16; tile++){
            const z=-4.62+tile*.605+(row%2)*.16;
            const variation=(tile*7+row*5)%4;
            const slate=h.winter?["#c0ccc9","#d9ded5","#cbd4ce","#d3dad3"]:["#575d60","#606565","#666968","#52595c"];
            p("box",side*run,8.46-run*.389,z,.68,.075,.595,slate[variation],0,0,-side*.37);
          }
        }
        for(let i=0;i<12;i++)
          p("box",side*4.59,6.46,i*.83-4.56,.76,.17,.14,wood,0,0,-side*.37);
        for(const base of [1.15,4.35]){
          for(const edge of [-1,1]){
            const x=side*2.45+edge*1.08;
            box(x,base,-4.60,.42,1.32,.10,wood);
            for(let slat=0;slat<8;slat++)p("box",x,base+.1+slat*.16,-4.68,.38,.12,.07,slat%2?"#758375":"#67776a",-.2);
          }
        }
        for(let i=0;i<9;i++){
          const x=side*(1.33+i*.39);
          p("rock",x,.08,-4.76,.26,.18,.1,i%2?"#898880":"#a29b8b",0,i);
        }
        p("box",side*1.09,2.78,-5.09,.115,.129,1.55,wood,-.56);
        box(side*1.09,2.32,-4.63,.157,.739,.168,wood);
      }
      // A vent under the ridge, bargeboards and a bonded brick chimney give
      // the roof its own silhouette even from the balloon.
      for(const side of [-1,1]){
        p("box",side*2.36,7.44,-4.99,5.25,.20,.14,trim,0,0,-side*.37);
        p("box",side*.86,6.99,-4.63,1.95,.12,.12,wood,0,0,-side*.47);
      }
      box(0,6.43,-4.65,8.96,.14,.14,wood);
      box(0,6.52,-4.66,.15,1.68,.14,wood);
      p("rod",0,7.31,-4.73,.41,.095,.41,trim,Math.PI/2);
      p("rod",0,7.31,-4.79,.32,.05,.32,"#363f3e",Math.PI/2);
      for(let k=-2;k<=2;k++)
        box(0,7.29+k*.10,-4.83,Math.sqrt(.10-(k*.10)**2)*2,.045,.04,wood);
      for(let row=0;row<12;row++){
        const high=7.30+row*.13;
        box(-1.92,high,3.72,.77,.13,.80,"#b6a895");
        for(let brick=0;brick<3;brick++){
          const joint=(brick+.5)*.255-.385;
          box(-1.92+joint,high,3.72,.243,.116,.821,
            ["#946856","#a37460","#8c6053"][(brick+row)%3]);
        }
      }
      box(-1.92,8.85,3.72,.91,.13,.91,"#756959");
      box(-1.92,8.99,3.72,.48,.025,.49,"#403b36");
      for (const floor of [0, upstairs]) {
        box(0, floor + doorHeight, -4.56, doorWidth + .20, .12, .15, wood);
        solid(0, -4.46, doorWidth, .2, upstairs - doorHeight, floor + doorHeight);
      }
      solid(0, 4.46, 9.18, 0.19, 6.5);
      for (const z of [-4.46, 4.46])
        for (let i = 0; i < 19; i++) {
          const x = (i - 9) * 0.48;
          box(
            x,
            6.37,
            z,
            0.485,
            Math.max(0.12, 1.91 - Math.abs(x) * 0.39),
            0.22,
            h.tone,
          );
        }
      for (let i = 0; i < 19; i++)
        box((i - 9) * 0.46, 3.26, -5.95, 0.065, 0.96, 0.065, wood);
      box(0, 4.2, -5.95, 9, 0.1, 0.14, trim);
      for (const x of [-4.45, 4.45]) {
        box(x, 4.2, -5.18, 0.14, 0.1, 1.58, trim);
        solid(x, -5.18, 0.14, 1.58, 1.05, 3.22);
      }
      solid(0, -5.95, 9, 0.16, 1.05, 3.22);
      // Ceiling joists, skirting and an enamel pendant over the writing desk.
      for (const z of [-3.8, -1.85, 0.1, 2.05, 4])
        box(0.79, 2.91, z, 7.33, 0.17, 0.14, wood);
      for (const side of [-1, 1])
        box(side * 4.37, 0.09, 0, 0.13, 0.22, 8.85, trim);
      p("rod", 0.35, 2.88, 1.42, 0.02, 0.4, 0.02, wood);
      p("cone", 0.35, 2.64, 1.42, 0.31, 0.23, 0.31, "#757763");
      p("oval", 0.35, 2.55, 1.42, 0.1, 0.095, 0.1, "#fff0c9");
      // Bookcase with open bays, individual bindings, gold spine rules and shelf lips.
      for (const x of [1.15, 3.68])
        box(x, 0.08, 3.82, 0.14, 2.5, 0.72, wood, true);
      for (let j = 0; j < 4; j++) {
        const b = 0.1 + j * 0.62;
        box(2.41, b, 3.82, 2.63, 0.1, 0.78, trim);

      }
      solid(2.42, 3.82, 2.6, 0.8, 2.5);
      // Writing desk downstairs, quilted bed and reading lamp upstairs.
      box(0, 0.88, 2.65, 3.25, 0.13, 1.15, wood);
      solid(0,2.65,3.25,1.15,1.08);
      solid(0,2.61,2.43,.76,1.486,.948);
      for (const x of [-1.44, 1.44])
        for (const z of [2.18, 3.11]) box(x, 0, z, 0.12, 0.9, 0.12, wood);
      solid(0.8, 2.2, 2.12, 2.97, 0.82, 3.26, true);
      for(const x of [-.18,1.78]){
        for(const z of [.82,3.64])box(x,3.26,z,.115,.43,.115,wood);
        box(x,3.49,2.2,.12,.24,2.94,wood);
        box(x,3.60,3.66,.14,.95,.14,wood);
      }
      box(.8,3.51,.78,2.05,.22,.11,wood);
      for(const y of [3.83,4.08,4.33])box(.8,y,3.67,1.93,.21,.085,"#94745a");
      box(.8,4.52,3.67,2.15,.075,.16,wood);
      box(2.5, 3.27, 3.1, 0.78, 0.59, 0.71, wood);
      p("rod", 2.5, 4.06, 3.1, 0.055, 0.45, 0.055, trim);

      // A book within reach of the pillow.
      box(2.58,3.87,2.94,.26,.046,.33,"#ad8256");
      box(2.58,3.917,2.94,.24,.018,.31,"#deceb3");
      box(2.58,3.935,2.94,.26,.012,.33,"#94694c");
      for(const side of [-1,1]){
        const z=side*.91;
        box(4.27,1.13,z,.48,.09,.69,trim);
      }
      if (h.collection === "achievements") {
        for (const side of [-1, 1]) {
          box(side * 1.48, 1.02, 2.25, 0.28, 0.1, 0.26, wood);
          p("rod", side * 1.48, 1.26, 2.25, 0.055, 0.29, 0.055, trim);
          p("oval", side * 1.48, 1.46, 2.25, 0.15, 0.15, 0.15, "#c8a45d");
        }
      } else if (h.collection === "experience") {
        // Loose papers sit at the end of the table, clear of the reading page.
        for (let i = 0; i < 5; i++)
          box(
            -1.34 + i * 0.03,
            1.04 + 0.032 * i,
            2.25,
            0.62,
            0.032,
            0.43,
            i % 2 ? trim : "#e6daba",
          );
      }
      if (h.winter) {
        for (let k = 0; k < 13; k++) {
          const f = k / 12,
            x = 8 - 8 * f,
            z = -6 - 1.3 * Math.sin(f * Math.PI);
          // Each stone follows the ground, which bends down to the level landing circle.
          const at = plotPoint(h, x, z), up = roomPoint(h, at.x, at.z)[2];
          p(
            "oval",
            x,
            (radius + ground(at.x, at.z)) * up - radius - y - 0.035,
            z,
            0.38,
            0.105,
            0.25,
            k % 2 ? "#a3a59c" : "#bec0b6",
            0,
            f * 1.7,
          );
        }

      }
    }),
  );
  const timber=root.children[0].material.clone();
  timber.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 timberPos;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\ntimberPos=position;");
    shader.fragmentShader="varying vec3 timberPos;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec3 p=timberPos;
      float timber=step(abs(p.x),5.1)*step(abs(p.z),6.12);
      float along=p.x+p.z;
      float ring=p.y*133.+3.*sin(along*1.8+4.*p.y)+1.3*sin(4.5*along+p.y);
      float knot=2.7*sin(7.1*p.y+1.8*along)+1.64*sin(10.7*p.y-3.7*along);
      ring+=1.96*sin(knot)+.6*cos(3.14*knot);
      float grain=sin(ring)+.45*sin(2.*ring+3.*sin(along));
      float filterWidth=1.-smoothstep(.4,3.,fwidth(ring));
      float floorboards=1.-smoothstep(.005,.08,min(abs(p.y-.07),abs(p.y-3.26)));
      float growth=3.*sin(4.*p.z+3.1*p.x)+1.56*sin(5.*p.z+6.*p.x);
      float ring2=.51*sin(137.*p.x+growth+1.8*sin(growth*1.61))+.26*cos(66.*p.x-1.61*growth);
      ring2+=.25*cos(361.*p.x+4.1*growth);
      grain=mix(grain,ring2,floorboards);
      filterWidth=mix(filterWidth,1.-smoothstep(.4,3.,151.*fwidth(p.x)),floorboards);
      diffuseColor.rgb*=1.+.101*grain*filterWidth*timber;
      // Shade the reveal and weathered lip between overlapping clapboards.
      float siding=step(min(abs(abs(p.x)-4.615),abs(abs(p.z)-4.555)),.004);
      float plank=fract(p.y/.246);
      float fade=1.-smoothstep(.025,.13,fwidth(p.y));
      float reveal=1.-smoothstep(.015,.16,plank);
      float lip=smoothstep(.84,1.,plank);
      diffuseColor.rgb*=1.+siding*fade*(.12*lip-.38*reveal);
      float rafters=1.-smoothstep(5.98,6.46,p.y)*.22;
      float eaves=1.-smoothstep(2.46,3.16,p.y)*(1.-smoothstep(3.16,3.29,p.y))*.28;
      diffuseColor.rgb*=mix(.69,1.,smoothstep(.0,.45,p.y))*mix(1.,rafters*eaves,timber);
      float corner=1.-smoothstep(4.05,4.39,max(abs(p.x),abs(p.z)));
      float inside=step(abs(p.x),4.43)*step(abs(p.z),4.39);
      float weathered=.89+.044*knot;
      diffuseColor.rgb*=mix(1.,weathered,.31*timber);
      diffuseColor.rgb*=1.-.27*inside*(1.-corner);
      diffuseColor.rgb+=vec3(.019,.012,.004)*timber;
      `);
  };
  root.children[0].material=timber;
  const furniture=new T.Group();
  furniture.add(shelfBooks(),bedding(h.collection),landingFurniture(),furnishings(h,solid),interiorDetails(h));
  const porch=veranda(h,solid);
  const hearth=fireplace(solid,h.winter);
  root.add(furniture,porch,hearth.root);
  // A fixed nameplate on the balcony fascia can be read from the approach.
  root.add(model(p => {
    p("box",0,2.98,-5.99,2.28,.39,.115,wood);
    p("box",1.02,1.93,-4.64,.15,.20,.10,"#52615b");
    p("box",1.02,2.00,-4.76,.045,.049,.24,"#52615b");
    for (const y of [1.71,1.97]) p("rod",1.02,y,-4.86,.123,.038,.123,"#685e49");
    for (const side of [-1,1]) p("box",1.02+side*.076,1.84,-4.927,.018,.24,.019,"#625944");
  }));
  const nameplate = enamelPlate(h.name,2.20,.325);
  nameplate.position.set(0,2.98,-6.05);
  const porchLight = new T.Mesh(new T.CylinderGeometry(.095,.084,.24,16),
    new T.MeshStandardMaterial({color:0xffe4ad,emissive:0xffc47a,emissiveIntensity:1.1}));
  porchLight.position.set(1.02,1.84,-4.86);
  root.add(nameplate,porchLight);
  solid(2.57,-3.97,1.39,.57,.90);
  solid(-1.96,-3.92,1.38,.63,.52,3.26);
  solid(2.56,-3.92,1.72,.74,1.00,3.26);
  const bedsideShade=new T.Mesh(new T.CylinderGeometry(.13,.255,.28,24,1,true),
    new T.MeshStandardMaterial({color:0xf2dbaf,emissive:0xe7ac69,emissiveIntensity:.42,
      roughness:1,side:T.DoubleSide}));
  bedsideShade.position.set(2.5,4.28,3.1);furniture.add(bedsideShade);
  const winter=h.winter?holidayGarden(h,solid):null;
  if(winter)root.add(winter.root);
  // Translucent panes catch daylight but keep a view through the sash.
  const panes=cottageGlass();
  root.add(panes);
  root.add(model(p=>{
    for(const base of [0,upstairs]){
      for(const sign of [-1,1]){
        p("box",sign*(doorWidth/2+.066),base+doorHeight/2,-4.32,.13,doorHeight,.11,trim);
        p("box",sign*(doorWidth/2+.119),base+doorHeight/2,-4.251,.032,doorHeight,.045,wood);
        p("box",sign*(doorWidth/2+.068),base+.10,-4.28,.15,.20,.15,wood);
      }
      p("box",0,base+doorHeight+.071,-4.32,doorWidth+.28,.142,.13,trim);
      p("box",0,base+doorHeight+.15,-4.30,doorWidth+.34,.042,.17,wood);
    }
  }));
  const hinge = new T.Group();
  hinge.position.set(-doorWidth / 2, 0, -4.49);
  hinge.add(model(p => {
    const middle = doorWidth / 2;
    p("box", middle, doorHeight / 2, 0, doorWidth, doorHeight, .10, wood);
    for(const face of [-1,1]){
      // Stepped mouldings catch the light on either face of this single leaf.
      for(const [cy,height] of [[.52,.73],[1.56,.87]]){
        p("box",middle,cy,face*.058,.84,height,.028,"#554033");
        p("box",middle,cy,face*.075,.79,height-.05,.024,"#aa8760");
        p("box",middle,cy,face*.090,.73,height-.11,.022,"#765a43");
        p("box",middle,cy,face*.104,.66,height-.18,.018,"#947451");
      }
      const latch=doorWidth-.108;
      p("box",latch,1.04,face*.067,.090,.225,.024,"#ba965c");
      p("oval",latch,.983,face*.082,.010,.021,.006,"#463829");
      p("oval",latch,1.075,face*.103,.028,.032,.042,"#ddc18b");
      p("box",latch-.052,1.075,face*.14,.139,.027,.034,"#cfa96d");
      for(const y of [.30,1.07,1.84]){
        p("rod",.025,y,face*.064,.021,.13,.021,"#9c805c");
        p("box",.073,y,face*.058,.086,.09,.015,"#887158");
      }
    }
  }));
  const balconyDoor = hinge.clone();
  balconyDoor.position.y = upstairs;
  root.add(hinge, balconyDoor);
  const near=new T.Group(),distant=cottageOutline(h);
  near.add(...root.children.slice());
  root.add(near,distant);
  root.userData.update = (s, dt, distance, day, time, quality, hour) => {
    const close=distance<quality.houseRange;
    near.visible=close;distant.visible=!close;
    if(!close)return;
    hearth.update(time,hour,distance,quality);
    furniture.visible=distance<quality.rooms;
    porch.visible=distance<quality.houseRange-5;
    const indoors=distance<6.35&&s.y-y<7;
    panes.material.opacity=.165+(1-day)*(indoors?.085:.51);
    panes.material.emissive.setHex(0xffb259).multiplyScalar((1-day)*(indoors?.18:1.09));

    winter?.update(time,day);
    const [x, z] = roomPoint(h, s.x, s.z);
    const openAt=upper=>{
      const inside=(east,north,height)=>Math.abs(east)<1.68&&Math.abs(north+4.46)<2.21&&
        height>=y+(upper?2.8:-.76)&&height<y+(upper?6.35:2.8);
      if(!s.flight&&inside(x,z,s.y))return true;
      for(const peer of s.visitors.values()){
        if(peer.mode==="jet"||peer.vehicle||Math.abs(peer.z-h.z)>12)continue;
        const [e,n]=roomPoint(h,peer.x,peer.z);
        if(inside(e,n,peer.y))return true;
      }
      return false;
    };
    const open = openAt(false);
    hinge.rotation.y = T.MathUtils.damp(
      hinge.rotation.y,
      open ? -1.58 : 0,
      9,
      dt,
    );
    const upper = openAt(true);
    balconyDoor.rotation.y = T.MathUtils.damp(
      balconyDoor.rotation.y,
      upper ? -1.58 : 0,
      9,
      dt,
    );
  };
  return root;
}
export function pageDisplay(h, items) {
  const root = new T.Group(),
    c = document.createElement("canvas");
  const density=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4?1.5:2;
  c.width = 768*density;
  c.height = 410*density;
  const g = c.getContext("2d"),
    texture = new T.CanvasTexture(c);
  g.scale(density,density);
  texture.anisotropy=8;
  texture.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(2.85, 1.52),
    new T.MeshLambertMaterial({ map: texture, side: T.DoubleSide, emissive: 0x392f23 }),
  );
  panel.scale.x = -1;
  panel.rotation.y = Math.PI;
  const isStudio=h.collection==="projects";
  const isAward=h.collection==="achievements";
  const display=new T.Group();
  display.position.set(0,isStudio||isAward?1.77:1.43,2.65);
  display.rotation.x=.39;
  if(!isStudio&&!isAward){
    display.scale.setScalar(.76);
    display.rotation.x=.84;
  }
  display.add(panel,model(p=>{
    const material=isStudio?"#685338":isAward?"#795538":"#6d4435";
    p("box",0,0,.082,2.98,1.65,.09,material);
    if(!isStudio&&!isAward){
      for(let i=0;i<5;i++)p("box",0,0,.012+i*.013,2.88,1.54,.009,i%2?"#cbbda2":"#e2d3ae");
      p("box",-1.4,0,-.014,.055,1.53,.02,"#9b7152");
    } else {
      for(const x of [-1.37,1.37])for(const y of [-.70,.70])p("oval",x,y,-.022,.026,.026,.016,"#c99c59");
    }
  }));
  root.add(display,model(p=>{
    for(const side of [-1,1]){
      // The flatter archive desks sit lower, so their posts stop under the page.
      if(isStudio||isAward)p("box",side*.87,1.32,2.95,.12,.70,.12,"#79583e",-.29);
      else p("box",side*.87,1.2,2.9,.12,.36,.12,"#79583e",-.29);
      p("box",side*.87,1.035,2.65,.13,.09,.86,"#72513a");
    }
    // The archive rail drops below the page edge so it never hides the last line.
    if(isStudio||isAward)p("box",0,1.08,2.31,2.96,.09,.12,"#956e48");
    else p("box",0,.95,2.2,2.19,.09,.12,"#956e48");
  }));
  root.position.set(h.x, ground(h.x, h.z), h.z);
  root.userData.maxDistance=18;
  const photos = new Map();
  let last = -1;
  function paint() {
    const item = items[last],
      photo = photos.get(last);
    // Brushed brass plates and deckled paper share the same physical reading desk.
    const metal=isStudio||isAward;
    const surface=g.createLinearGradient(0,0,768,410);
    surface.addColorStop(0,metal?"#b99967":"#e2cda9");
    surface.addColorStop(.42,metal?"#deca97":"#f3e6c9");
    surface.addColorStop(1,metal?"#b3a07a":"#dbc59d");
    g.fillStyle=surface;
    g.fillRect(0,0,768,410);
    for(let i=0;i<820;i++){
      const x=(i*193)%768, y=(i*73.83)%410;
      g.fillStyle=i%2?"#513a2412":"#fffae318";
      g.fillRect(x,y,12+(i%59),.55);
    }
    const family='"Geist Variable", sans-serif';
    const margin=38, right=768-margin;
    g.fillStyle="#493e2c";
    g.font='500 18px '+family;
    g.fillText(h.name,margin,52);
    g.textAlign="right";
    g.fillText((last+1)+" / "+items.length,right,52);
    g.textAlign="left";
    g.fillStyle="#796a4e";
    g.fillRect(margin,69,right-margin,1);

    const illustrated=Boolean(photo?.naturalWidth);
    // Give prose-heavy entries a wider measure. Screenshots get the larger
    // column on project plates, where the descriptions are short.
    const textWidth=illustrated ? (item.text.length>110 ? 404 : 286) : right-margin;
    function lines(text,width){
      const rows=[];
      let line="";
      for(const word of text.split(/\s+/)){
        const candidate=line ? line+" "+word : word;
        if(line && g.measureText(candidate).width>width){rows.push(line);line=word}
        else line=candidate;
      }
      rows.push(line);
      return rows;
    }
    g.font='600 38px '+family;
    const heading=lines(item.name,textWidth);
    let size=23,body,height;
    do {
      size--;
      g.font='400 '+size+'px '+family;
      body=lines(item.text,textWidth);
      height=heading.length*44+14+body.length*size*1.44;
    }while(height>300 && size>13);
    // Anything that still does not fit ends on a full word and an ellipsis.
    while(height>300 && body.length>1){
      body.pop();
      height=heading.length*44+14+body.length*size*1.44;
      body[body.length-1]=body.at(-1).replace(/[\s,.;:–-]+\S*$/,"")+"…";
    }
    const middle=238, top=middle-height/2;
    g.textBaseline="top";
    g.fillStyle="#28251f";
    g.font='600 38px '+family;
    heading.forEach((line,i)=>g.fillText(line,margin,top+i*44));
    g.font='400 '+size+'px '+family;
    body.forEach((line,i)=>g.fillText(line,margin,top+heading.length*44+14+i*size*1.44));
    g.textBaseline="alphabetic";
    if(illustrated){
      const left=margin+textWidth+30;
      const scale=Math.min((right-left)/photo.naturalWidth,265/photo.naturalHeight);
      const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;
      g.drawImage(photo,left+(right-left-w)/2,middle-h/2,w,h);
    }
    texture.needsUpdate = true;
  }
  document.fonts.load('600 38px "Geist Variable"').then(()=>{if(last>=0)paint()});
  return {
    root,
    update(index) {
      if (index === last) return;
      last = index;
      const src = items[index].image;
      if (src && !photos.has(index)) {
        const img = new Image();
        photos.set(index, img);
        img.onload = () => {
          if (last === index) paint();
        };
        img.src = src;
      }
      paint();
    },
  };
}
