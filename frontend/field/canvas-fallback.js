import { decodeJet, JET_PALETTE, JET_W, JET_L } from "../maverick/fighter/jet-model.js";
import { course, moorings } from "./places.js";
import {impactFrame,flashDuration} from "./impact-flash.js";
import {hearth,houses,plotPoint} from "./places.js";
import {foodPosition,seatBlend} from "./actions.js";
import {colonies,jellyfish,jellyHeight,jellyPulse} from "./reef.js";
import { radius } from "./planet.js";
import { ground, pond } from "./island.js";

const art = {
  lodge:[
    "       mmm       ",
    "     mmrrrmm     ",
    "   mmrrrrrrrmm   ",
    " mmrrrmmmmmrrrmm ",
    "mmmmmmmmmmmmmmmmm",
    " maaaaaaaaaaaaam ",
    " maAAmmaammaAAam ",
    " maAAmmaammaAAam ",
    " mmmmmmmmmmmmmmm ",
    " maaaaammmaaaaam ",
    " maAAamBBBmaAAam ",
    " maAAamBBBmaAAam ",
    " mmmmmmmwmmmmmmm ",
  ],
  balloon: [
    "    aaabbbaaa",
    "  aaccbbbbbccaa",
    " aacccbbbbbcccaa",
    "aaccccbbbbbccccaa",
    "aaccccbbbbbccccaa",
    " aacccbbbbbcccaa",
    "  aaccbbbbbccaa",
    "   aacbbbbbcaa",
    "     accbcca",
    "      k   k",
    "      k   k",
    "      hhhhh",
    "      hHhHh",
  ],
  lighthouse: ["   k","  hhh"," kkkkk","  kAk","  kAk"," kkkkk","  www","  www","  bbb","  bbb"," wwwww"," wwwww"," wwBww"," wwwww"," wwHww"," lllll"],
  skiff: [" h    h", "hHHhhHHh", " hhhhh", "  HHH"],
  swimmer: ["   hhh", "   ppm", "lbbbrbl", "   k k"],
  explorer: [
    "   hhh",
    "  hhhhh",
    "   ppm",
    "   rrrr",
    "  lbbbl",
    "  pbBb p",
    "   bbb",
    "   k k",
    "  kk kk",
  ],
  stepping:["   hhh","  hhhhh","   ppm","   rrrr","  lbbblp","  pbBbb","   bb kk","   k","  kk"],
  tumbling:["       kk","  hhh bbkk"," hhhhbb p","  ppprbl","  p   l"],
  snowman:["     kk","    kkkk","   wwkk","   wkwk","   wwa"," h rrww  h","  hwwwrrh","   wwkww","  wwwkwww"," wwwwwwwww"],
  seated:["   hhh","  hhhhh","   ppm","   rrrr","  lbbblp","   bBbb","   k  k","  kk kk"],
  windingUp:["   hhh","  hhhhh"," A ppm"," p rrrr","  lbbbl","   bBb p","   bbb","   k k","  kk kk"],
  throwing:["   hhh","  hhhhh","   ppm    p","   rrrr ll","  lbbbll","  pbBb","   bbb","   k k","  kk kk"],
  roasting:["   hhh","  hhhhh","   ppm","   rrrr","  lbbblp   w","   bBbb hhh","   k  k","  kk kk"],
  biting:["   hhh","  hhhhh","   ppmw","   rrrrh","  lbbblph","   bBbb","   k  k","  kk kk"],
  flower: [" a a", " aAa", "  a", "  g g", " ggg", "  g"],
  boat: [
    "     k",
    "    wk",
    "   wwk",
    "  wwwk",
    " wwwwk",
    "     k",
    "hhhhhhhhhh",
    " HHHHHHHH",
  ],
  jeep:["    llllll","    l    l","  hlllllll"," lllllllAl"," llBllllBl","  kk   kk"],
  campfire:["    A","  r A","  rAA r"," rAAAr"," lhhhhl","llBBBlll"],
  koi: ["  a   w", "waaaaww", " aaaaw", "  w"],
  fan: ["p p p p"," pp pp","  ppp","   p","  lll"],
  sponge: [" A  AA"," AAA A","  AAAA","  llll"],
  kelp: [" g  g"," gg g g","  g gg","  ggg","  lll"],
  pellet: ["AA","Ah"],
  jelly: ["  iii", " ijjji", "ijjjjji", " iiiii", " i i i", "i  i  i"],
  planter: ["  w   a", "  g g g", " ggggggg", "hhhhhhhhh", " hHHHHHh"],
  cairn: ["   B", "  lBB", "  lllB", " BBlll", "lBBllll"],
  pennant: [" hrrrrr", " hrrr", " hr", " h", " h", " h", "lll"],
  mailbox: ["  rrrr", " rrrrrr", " kkrrrr", " rrrrrr", "   hh", "   hh"],
  dial: ["   A", "  AAk", " lBBBB", "   ll", "  llll"],
  board: [" hhhhhhh", " hHHHHHh", " hhhhhhh", "    h", "    h"],
  bird: ["kk   kk", "  k k", "   k"],
};
const colors = {
  a: "#db8061",
  b: "#bf513f",
  c: "#f3c18d",
  k: "#343849",
  h: "#94654a",
  H: "#573f3c",
  p: "#e9bc8f",
  m: "#463531",
  r: "#e5834c",
  l: "#65858a",
  B: "#a9c6c0",
  g: "#537748",
  A: "#ffdf84",
  w: "#fcf2cf",
  i: "#8ae1db",
  j: "#bfa5e0",
};
function sprite(type, petal) {
  const rows = art[type],
    c = document.createElement("canvas");
  const scale = 4;
  c.width = Math.max(...rows.map((s) => s.length)) * scale;
  c.height = rows.length * scale;
  const g = c.getContext("2d");
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== " ") {
        g.fillStyle = ch === "a" && petal ? petal : colors[ch];
        g.fillRect(x * scale, y * scale, scale, scale);
        g.fillStyle = "rgba(34,40,53,.16)";
        g.fillRect(x * scale + 1, y * scale + 2, 2, 1);
      }
    }),
  );
  return c;
}
const sprites = Object.fromEntries(Object.keys(art).map((k) => [k, sprite(k)]));
const flowers = ["#edd3c4", "#eab55c", "#a79cc9", "#f6e6a0"].map((c) =>
  sprite("flower", c),
);
let seed = 917;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const plants = [];
for (let i = 0; i < 180; i++) {
  const x = rand() * 120 - 60,
    z = rand() * 130 - 65,
    flower = flowers[i % 4];
  for (let j = 0; j < 12; j++) {
    const a = x + rand() * 7,
      b = z + rand() * 7,
      y = ground(a, b);
    if (y > 1)
      plants.push({ x: a, y, z: b, img: flower, size: 0.35 + rand() * 0.55 });
  }
}
const tiles = [];
for (let x = -220; x < 220; x += 4)
  for (let z = -220; z < 220; z += 4) {
    const corners = [
      [x, z],
      [x + 4, z],
      [x + 4, z + 4],
      [x, z + 4],
    ].map(([a, b]) => [a, ground(a, b), b]);
    const h = ground(x + 2, z + 2),
      shade = Math.round(46 + (corners[1][1] - corners[3][1]) * 2 + rand() * 2);
    tiles.push({
      x: x + 2,
      z: z + 2,
      corners,
      h,
      color: h < 0 ? "#275861" : h < 1.7 ? "#c4b485" : `hsl(82 24% ${shade}%)`,
    });
  }
const clouds = Array.from({ length: 14 }, (_, i) => {
  const c = document.createElement("canvas");
  c.width = 150;
  c.height = 42;
  const g = c.getContext("2d");
  g.font = "7px monospace";
  for (let y = 0; y < 42; y += 5)
    for (let x = 0; x < 150; x += 4) {
      const edge =
        Math.sin((x / 150) * Math.PI) ** 0.7 *
        (12 + 6 * Math.sin(x * 0.09 + i));
      if (Math.abs(y - 23) > edge || rand() < 0.09) continue;
      g.fillStyle = y < 24 ? "#fff3d9" : "#c4d8db";
      g.fillText(y < 24 ? "░" : "▒", x, y);
    }
  return c;
});
// Precompute the terrain once. Rotating the globe then needs one table
// lookup per visible texel instead of evaluating ground thousands of times.
const heights=new Float32Array(512*256);
for(let y=0;y<256;y++)for(let x=0;x<512;x++)
  heights[y*512+x]=ground((x-256)*Math.PI*radius/256,(y-128)*Math.PI*radius/256);

const plane=document.createElement("canvas");
plane.width=JET_W;plane.height=JET_L;
const paint=plane.getContext("2d"), palette=[];
for(const [i,r,g,b] of JET_PALETTE)palette[i]="rgb("+r+","+g+","+b+")";
for(const layer of decodeJet())layer.forEach((index,i)=>{
  if(!index)return;
  paint.fillStyle=palette[index];
  paint.fillRect(i%JET_W,Math.floor(i/JET_W),1,1);
});

const atlas=document.createElement("canvas");
atlas.width=atlas.height=200;
const surface=atlas.getContext("2d"), pixels=surface.createImageData(200,200);
let atlasKey="";
function globe(canvas,s) {
  const wide=s.zoom>24 && !s.first;
  const scale=wide?1:Math.max(.32,s.y/70);
  const key=[s.x,s.z,s.yaw*radius,scale*100].map(v=>Math.round(v*5)).join("/");
  if(key!==atlasKey){
    atlasKey=key;
    const lat=s.z/radius, sl=Math.sin(lat),cl=Math.cos(lat);
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    pixels.data.fill(0);
    for(let j=0;j<200;j++)for(let i=0;i<200;i++){
      const a=(i-100)*scale/95,b=(100-j)*scale/95,d=1-a*a-b*b;
      if(d<0)continue;
      const n=Math.sqrt(d),east=a*cs+b*sn,north=b*cs-a*sn;
      const v=Math.asin(Math.max(-1,Math.min(1,n*sl+north*cl)));
      const u=s.x/radius+Math.atan2(east,n*cl-north*sl);
      const x=Math.round(u*256/Math.PI+256)&511;
      const y=Math.max(0,Math.min(255,Math.round(v*256/Math.PI+128)));
      const offset=x+y*512, height=heights[offset];
      const slope=heights[(offset+1)%heights.length]-height;
      const grain=Math.sin(offset*741.75)*.035+Math.sin(x*.29+y*.4)*.036;
      const light=(.64+.36*n)*Math.max(.6,Math.min(1.3,1+slope*.42+grain));
      const tint=height< -5 ? [25,75,110] : height<0 ? [39,151,160] :
        Math.abs(v)>1.23 ? [216,230,236] : height<1.5 ? [221,202,153] :
        height<6 ? [81,135,87] : [147,173,94];
      const o=4*(j*200+i);
      pixels.data[o]=tint[0]*light;pixels.data[o+1]=tint[1]*light;
      pixels.data[o+2]=tint[2]*light;pixels.data[o+3]=255;
    }
    surface.putImageData(pixels,0,0);
  }
  const g=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  const size=wide?Math.min(w,h)*.87:Math.max(w,h);
  g.fillStyle="#101c32";g.fillRect(0,0,w,h);
  g.drawImage(atlas,(w-size)/2,(h-size)/2,size,size);
  for(const pad of moorings){
    const {distance,bearing}=course(s,pad);
    if(distance>Math.PI*radius/2)continue;
    const r=.475*size*Math.sin(distance/radius)/scale;
    const x=w/2+r*Math.sin(bearing-s.yaw),y=h/2-r*Math.cos(bearing-s.yaw);
    g.strokeStyle="#193038";g.fillStyle=pad===s.flight?.target?"#ff9d30":"#fff2bb";
    g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill();g.stroke();
    if(!wide){
      g.font="bold 8px sans-serif";g.textAlign="center";
      g.strokeText(pad.house.name,x,y-8);g.fillText(pad.house.name,x,y-8);
    }
  }
  if(s.flight && !s.first){
    const zoom=wide?.36:Math.min(w,h)/220;
    g.save();g.translate(w/2,h/2);g.rotate(-s.flight.bank*.3);
    g.scale(zoom,zoom);g.imageSmoothingEnabled=false;
    g.strokeStyle="#ffffff80";
    for(const x of [-15,15]){
      g.beginPath();g.moveTo(x,9);g.lineTo(x,9+s.flight.speed*1.7);g.stroke();
    }
    g.shadowColor="#10223888";g.shadowOffsetX=3;g.shadowOffsetY=5;
    g.drawImage(plane,-JET_W/2,-JET_L/2);g.restore();
  }
}
export function render(canvas, s, sites, t, hour) {
  if (s.flight || !s.first && s.zoom > 24) {
    globe(canvas, s);
    return;
  }
  const g = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    f = Math.min(w * 0.88, h * 1.15);
  const sn = Math.sin(s.yaw),
    cs = Math.cos(s.yaw),
    back = s.first ? 0 : 7+12*(s.basketStep?.flightView??Number(s.riding));
  const cx = s.x - sn * back,
    cz = s.z - cs * back,
    cy = Math.max(ground(cx, cz) + 0.5, s.y + (s.first ? 1.55 : 3.3));
  const underwater = cy < 0,
    horizon = h * ((s.first ? 0.46 : 0.32) + s.pitch),
    day = (1 + Math.cos(((hour - 13) * Math.PI) / 12)) / 2;
  g.imageSmoothingEnabled = false;
  g.fillStyle = underwater ? "#224956" : "#9fc7d7";
  g.fillRect(0, 0, w, h);
  if (!underwater) {
    const gradient = g.createLinearGradient(0, 0, 0, Math.max(1, horizon));
    gradient.addColorStop(0, day < 0.3 ? "#233458" : "#709bb8");
    gradient.addColorStop(1, day < 0.3 ? "#586186" : "#f7e4bc");
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, Math.max(0, horizon));
    if (day < 0.35) {
      g.fillStyle = "#eaeace";
      for (let i = 0; i < 150; i++) {
        const angle = i * 2.39996 - s.yaw;
        if (Math.cos(angle) < 0) continue;
        const y = horizon - f * (0.05 + (i % 23) * 0.042);
        g.globalAlpha=.73+.24*Math.sin(t*(1+i%5*.17)+i);
        g.fillRect(w / 2 + f * Math.tan(angle), y, i % 8 === 0 ? 2 : 1, 1);
      }
      g.globalAlpha=1;
      const age=t%21-3, angle=Math.floor(t/21)*2.39996-s.yaw;
      if(age>0 && age<1 && Math.cos(angle)>.45){
        const x=w/2+f*(Math.tan(angle)+age*.23), y=horizon-f*(.55-age*.08);
        g.strokeStyle=`rgba(238,236,220,${Math.sin(age*Math.PI)})`;
        g.beginPath();g.moveTo(x-f*.055,y-f*.019);g.lineTo(x,y);g.stroke();
      }
    }
    for (let i = 0; i < clouds.length; i++) {
      const period = f * 7,
        offset =
          ((i * period) / 14 - (s.yaw * f * 7) / (2 * Math.PI) + t * 0.6) %
          period;
      const x = ((offset + period * 1.5) % period) - period / 2 + w / 2;
      g.drawImage(
        clouds[i],
        x,
        horizon - f * (0.24 + 0.19 * Math.sin(i * 8)),
        f * 0.42,
        f * 0.11,
      );
    }
  }
  function camera(x, y, z) {
    return [
      (x - cx) * cs - (z - cz) * sn,
      y - cy,
      (x - cx) * sn + (z - cz) * cs,
    ];
  }
  function project(p) {
    return [w / 2 + (p[0] * f) / p[2], horizon - (p[1] * f) / p[2]];
  }
  const queue = [];
  for (const tile of tiles) {
    const p = camera(tile.x, 0, tile.z);
    if (
      p[2] < -3 ||
      p[2] > 150 ||
      Math.abs(p[0]) > (Math.max(0, p[2]) * w) / (2 * f) + 5
    )
      continue;
    let pts = tile.corners.map(([x, y, z]) =>
      camera(x, underwater ? y : Math.max(0, y), z),
    );
    if (pts.some((v) => v[2] < 0.2)) {
      const out = [];
      pts.forEach((v, i) => {
        const b = pts[(i + 1) % 4];
        if (v[2] >= 0.2) out.push(v);
        if (v[2] >= 0.2 !== b[2] >= 0.2) {
          const k = (0.2 - v[2]) / (b[2] - v[2]);
          out.push([v[0] + k * (b[0] - v[0]), v[1] + k * (b[1] - v[1]), 0.2]);
        }
      });
      pts = out;
    }
    if (pts.length < 3) continue;
    queue.push([
      p[2],
      () => {
        g.fillStyle = tile.h < 0 && !underwater ? "#669fa6" : tile.color;
        g.beginPath();
        pts.forEach((v, i) => g[i ? "lineTo" : "moveTo"](...project(v)));
        g.closePath();
        g.fill();
        g.strokeStyle = g.fillStyle;
        g.lineWidth = 0.65;
        g.stroke();
        if (p[2] > 1) {
          const [x, y] = project(
            camera(
              tile.x,
              underwater ? tile.h : Math.max(0, tile.h) + 0.02,
              tile.z,
            ),
          );
          g.fillStyle = tile.h < 0 ? "#9fc2bf" : "#788e58";
          g.fillRect(
            x + (tile.h < 0 ? Math.sin(t + tile.x) : 0),
            y,
            Math.min(9, f / p[2]) * (tile.h < 0 ? 1 : 0.25),
            1,
          );
        }
      },
    ]);
  }
  function add(x, y, z, img, size, label, glow = 0) {
    const p = camera(x, y, z);
    if (p[2] < 0.35 || Math.abs(p[0]) > (p[2] * w) / (2 * f) + size) return;
    const [a, b] = project(p),
      height = (f * size) / p[2],
      width = (height * img.width) / img.height;
    queue.push([
      p[2] - 0.12,
      () => {
        if(glow){
          g.save();g.shadowColor="rgba(114,245,232,"+glow+")";
          g.shadowBlur=Math.min(22,height*.5);
        }
        g.drawImage(img, a - width / 2, b - height, width, height);
        if(glow)g.restore();
        if (label && p[2] < 26) {
          g.font = "10px monospace";
          g.textAlign = "center";
          g.fillStyle = "#263e39";
          g.fillRect(
            a - g.measureText(label).width / 2 - 3,
            b - height - 13,
            g.measureText(label).width + 6,
            13,
          );
          g.fillStyle = "#fff3cf";
          g.fillText(label, a, b - height - 3);
        }
      },
    ]);
  }
  for (const p of plants) add(p.x, p.y, p.z, p.img, p.size);
  sites.forEach((p) =>
    add(
      p.x,
      ground(p.x, p.z),
      p.z,
      sprites[p.kind ?? "board"],
      1.5,
      p.kind === "dial" ? "" : p.name,
    ),
  );
  for(const lodge of houses){
    add(lodge.x,ground(lodge.x,lodge.z),lodge.z,sprites.lodge,7.8,lodge.name);
    if(!lodge.winter)continue;
    const p=plotPoint(lodge,-6.3,-2);
    add(p.x,ground(p.x,p.z),p.z,sprites.snowman,2.13);
  }
  for(const event of s.impacts){
    const u=(t-event.start)/flashDuration;
    if(u>=0 && u<1)add(event.x,event.y-.35,event.z,impactFrame(u),1.5+.55*u);
  }
  const towerY=ground(26,58);
  add(26,towerY-.38,58,sprites.lighthouse,9.25);
  const lantern=camera(26,towerY+7.4,58);
  if(day<.35 && lantern[2]>.4){
    const [x,y]=project(lantern), sweep=Math.sin(t*.48-s.yaw)*f*16/lantern[2];
    queue.push([lantern[2]-.16,()=>{
      g.fillStyle="rgba(255,219,152,.23)";
      g.beginPath();g.moveTo(x,y);g.lineTo(x+sweep,y-2);g.lineTo(x+sweep,y+4);g.fill();
    }]);
  }
  for(const v of Object.values(s.fleet)){
    const balloon=v.kind==="balloon",jeep=v.kind==="jeep";
    add(v.x,v.y,v.z,balloon?sprites.balloon:jeep?sprites.jeep:sprites.skiff,balloon?12:jeep?2:1.25);
  }
  function explorer(p,label){
    if(p.mode==="jet"){add(p.x,p.y,p.z,plane,3.5,label);return}
    let img=sprites.explorer,height=1.7;
    if(p.swimming || p.mode==="swim"){img=sprites.swimmer;height=.8}
    const kind=(p===s?s.vehicle:s.fleet[p.vehicle])?.kind;
    if(kind==="jeep" || kind==="boat"){
      const u=p.vehicleStep?.progress??p.climb??1;
      img=u<.78?sprites.stepping:sprites.seated;height-=.45*seatBlend(u);
    }
    if(p.stumble && t-p.stumble.start<.65)img=sprites.tumbling;
    if(p.toss)img=p.toss.released?sprites.throwing:sprites.windingUp;
    if(p.camp){
      const bite=p.camp.bite;
      img=bite!==null && t-bite>.3 && t-bite<2.9?sprites.biting:sprites.roasting;height=1.4;
    }
    add(p.x,p.y+(img===sprites.swimmer?1:0),p.z,img,height,label);
  }
  for(const p of s.visitors.values())explorer(p,p.name);
  add(hearth.x,ground(hearth.x,hearth.z),hearth.z,sprites.campfire,1.4,"",.6);
  add(-28, 0.3, 94, sprites.boat, 10);
  for (let i = 0; i < 7; i++) {
    add(
      pond.x + Math.sin(t * 0.32 + i) * 3,
      underwater ? -1 : 0.13,
      pond.z + Math.cos(t * 0.3 + i) * 2,
      sprites.koi,
      0.38,
    );
    add(Math.sin(t * 0.14 + i) * 30, 22 + i, 30 + i * 3, sprites.bird, 0.6);
  }
  for(const food of s.food){
    const p=foodPosition(food,t);
    add(p.x,p.y,p.z,sprites.pellet,.16);
  }
  if (underwater) {
    const reefSprites=[sprites.fan,sprites.sponge,sprites.kelp];
    for(const colony of colonies)
      add(colony.x,colony.y,colony.z,reefSprites[colony.kind],1.2);
    for(const animal of jellyfish){
      const h=jellyHeight(animal,t), pulse=jellyPulse(animal,t);
      const darkness=1-day*(1-Math.min(1,-h/10));
      add(animal.x,h-.6,animal.z,sprites.jelly,1.22*(1+.1*pulse),"",darkness*(.8+.2*pulse));
    }
  }
  if(s.parked)add(s.parked.x,ground(s.parked.x,s.parked.z),s.parked.z,plane,2.4);
  if(!s.first)explorer(s);
  queue.sort((a, b) => b[0] - a[0]).forEach((entry) => entry[1]());
  g.fillStyle = `rgba(18,23,61,${(1 - day) * 0.62})`;
  g.fillRect(0, 0, w, h);
  if(day<.22){
    g.fillStyle = `rgba(4,8,19,${.48*(1-day/.22)})`;
    g.fillRect(0,0,w,h);
  }
}
