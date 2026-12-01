import * as T from "three";
import { jetty, deckHeight, obstacle, plotPoint } from "./places.js";
import { model } from "./landscape.js";

const bronze = "#a98450", iron = "#414c49";

function casting(shape, depth, color) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth, curveSegments: 18, bevelThickness: .008, bevelSize: .008, bevelSegments: 2,
  });
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ color, metalness: .22, roughness: .64 }));
}

// Local -Z faces the visitor. The scene's north-axis reflection restores the lettering.
export function enamelPlate(title, width, height, color = "#364e4b") {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round(canvas.width * height / width);
  const ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
  const map = new T.CanvasTexture(canvas);
  function paint() {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#c1ad83";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#f5e9ca";
    ctx.font = '550 ' + Math.round(h * .52) + 'px "Geist Variable", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, w / 2, h * .53, w * .85);
    for (const x of [17, w - 17]) {
      ctx.beginPath();
      ctx.arc(x, h * .5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    map.needsUpdate = true;
  }
  paint();
  document.fonts.load('550 40px "Geist Variable"').then(paint);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const plate = new T.Mesh(new T.PlaneGeometry(width, height),
    new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .13 }));
  plate.rotation.y = Math.PI;
  plate.scale.x = -1;
  return plate;
}

export function markerObstacles(site, y) {
  function box(north, base, width, depth, height) {
    const point = plotPoint(site, 0, north);
    obstacle(point.x, point.z, y + base, width, depth, height,
      {house: site, x: 0, z: north, support: true});
  }
  if (site.kind === "dial") {
    box(0, -.18, 1.4, 1.4, 1.26);
    box(0, 1.08, .13, .52, .42);
  } else if (site.kind === "mailbox") {
    box(0, -.17, .84, .78, .37);
    box(0, 0, .18, .18, 1.36);
    box(0, 1.095, .84, .76, .89);
  } else {
    box(0, -.055, .15, .15, 1.67);
    box(-.062, 1.185, 2.18, .16, .449);
  }
}

export function trailMarker(site) {
  const root = new T.Group();
  if (site.kind === "dial") {
    // Turned limestone base with a bronze rim and engraved half-hour marks.
    const profile = [[.70,-.18],[.70,.11],[.63,.16],[.60,.22],[.44,.24],
      [.38,.31],[.32,.73],[.38,.83],[.52,.85],[.56,.91],[.65,.95],[.68,1.03]];
    root.add(new T.Mesh(new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 40),
      new T.MeshStandardMaterial({color: "#a6a392", roughness: .95})));
    root.add(model(p => {
      p("rod",0,1.041,0,.68,.032,.68,bronze);
      p("rod",0,1.065,0,.61,.018,.61,"#778e80");
      for (let i=0; i<25; i++) {
        const a=(i-12)*Math.PI/24, r=i%2 ? .501 : .47;
        p("box",Math.sin(a)*r,1.079,Math.cos(a)*r,.014,.011,i%2 ? .058 : .127, "#ead4a0",0,a);
      }
      p("box",0,1.085,-.01,.13,.032,.52,bronze);
    }));
    const triangle = new T.Shape();
    triangle.moveTo(-.24,0); triangle.lineTo(.25,0); triangle.lineTo(.25,.39); triangle.closePath();
    const gnomon=casting(triangle,.038,bronze);
    gnomon.rotation.y=-Math.PI/2;
    gnomon.position.set(.019,1.102,0);
    root.add(gnomon);
  } else if (site.kind === "mailbox") {
    root.add(model(p => {
      p("rock",0,.015,0,.42,.19,.39,"#929187");
      p("box",0,.68,0,.18,1.36,.18,"#86654e");
      p("box",0,1.14,0,.81,.09,.71,iron);
      p("box",0,1.28,-.365,.50,.055,.036,"#bda785");
    }));
    const arch = new T.Shape();
    arch.moveTo(-.39,1.19); arch.lineTo(-.39,1.59);
    arch.absarc(0,1.59,.39,Math.PI,0,true);
    arch.lineTo(.39,1.19); arch.closePath();
    const shell=casting(arch,.66,"#a94735");
    shell.position.z=-.33;
    root.add(shell,model(p=>{
      p("box",0,1.69,-.358,.51,.071,.02,"#453c33");
      p("box",0,1.743,-.374,.57,.035,.08,"#c07150",-.14);
      for(const x of [-.33,.33])p("oval",x,1.29,-.348,.021,.021,.013,bronze);
      p("box",.415,1.68,.14,.035,.34,.048,bronze);
      p("box",.415,1.82,.069,.035,.11,.17,"#dc9061");
    }));
    const plate=enamelPlate(site.name,.56,.164,"#5f4438");
    plate.position.set(0,1.46,-.349);
    root.add(plate);
  } else {
    root.add(model(p=>{
      p("box",0,.78,0,.15,1.67,.15,"#795f47");
      p("box",0,1.39,-.062,2.12,.41,.12,"#9d8060");
      p("box",0,1.61,-.062,2.18,.047,.16,"#78634e");
    }));
    const plate=enamelPlate("Campfire ↑     Studio ↑",2.02,.32);
    plate.position.set(0,1.39,-.126);
    root.add(plate);
  }
  return root;
}

export function timberJetty() {
  const {halfWidth,halfLength}=jetty, count=25, spacing=2*halfLength/count;
  const root=model(p=>{
    for(let i=0;i<count;i++){
      const north=-halfLength+(i+.5)*spacing;
      const low=deckHeight(north+spacing/2), high=deckHeight(north-spacing/2);
      const pitch=Math.atan2(high-low,spacing);
      p("box",0,(low+high)/2-.055,north,halfWidth*2,.11,Math.hypot(spacing,high-low)-.012,
        ["#937960","#9e8267","#a2866a","#997f65"][i%4],pitch);
      for(const side of [-1,1])
        p("rod",side*.88,deckHeight(north)+.004,north,.015,.009,.015,"#564f42",pitch);
    }
    const posts=[-2.4,-.88,.68,2.32];
    for(const side of [-1,1]){
      for(const north of posts){
        const west=side<0, top=deckHeight(north)+(west?.87:.17), bottom=-1.8;
        const east=side*.98;
        p("rod",east,(top+bottom)/2,north,.095,top-bottom,.095,"#746451");
        p("rod",east,top-.06,north,.099,.054,.099,"#505852");
        const point=plotPoint(jetty,east,north);
        obstacle(point.x,point.z,bottom,.19,.19,top-bottom,{house:jetty,x:east,z:north,support:true});
      }
    }
    for(let j=1;j<posts.length;j++){
      const a=posts[j-1],b=posts[j];
      const mid=(a+b)/2, point=plotPoint(jetty,-.98,mid);
      obstacle(point.x,point.z,Math.min(deckHeight(a),deckHeight(b)),.09,b-a,
        .84+Math.abs(deckHeight(b)-deckHeight(a)),{house:jetty,x:-.98,z:mid});
      let prev=deckHeight(a)+.76;
      for(let k=1;k<=6;k++){
        const f=k/6, next=(1-f)*deckHeight(a)+f*deckHeight(b)+.76-.14*Math.sin(Math.PI*f);
        const dz=(b-a)/6,dy=next-prev;
        p("rod",-.98,(prev+next)/2,a+(k-.5)*dz,.026,Math.hypot(dz,dy),.026,
          "#b4a080",Math.atan2(dz,dy));
        prev=next;
      }
    }
    for(const east of [-.26,.26])p("box",east,.749,2.34,.085,.13,.11,iron);
    p("oval",0,.824,2.34,.40,.051,.065,iron);
  });
  root.position.set(jetty.x,0,jetty.z);
  return root;
}
