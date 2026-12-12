import {nearestPad} from "./flight.js";
import { ground,flightFloor,moveBalloon } from "./island.js";
import {
  course,
  destinations,
  houses,
  plotPoint,
  winterGround,
} from "./places.js";
import { bearingChange, circuit, travel,transportView } from "./planet.js";
function landingFor(route) {
  const clear=p=>ground(p.x,p.z)>.2 && flightFloor(p.x,p.z)<=ground(p.x,p.z)+.02;
  if(clear(route))return route;
  for(let metres=1;metres<=24;metres++)
    for(let i=0;i<16;i++){
      const p=plotPoint(route,metres*Math.sin(i*Math.PI/8),metres*Math.cos(i*Math.PI/8));
      if(clear(p))return p;
    }
  return null;
}
export function flyRoute(s, dt) {
  const b = s.balloon,
    destination=s.route;
  if(s.approachFor!==destination){
    s.approachFor=destination;s.landing=landingFor(destination);
  }
  const route=s.landing;
  if(!route){s.route=null;return}
  const
    { distance, bearing } = course(b, route);
  const floor = Math.max(0, ground(b.x, b.z)),
    landing = Math.max(0, ground(route.x, route.z));
  const ahead = {...b};
  travel(ahead, Math.sin(bearing)*Math.min(5,distance), Math.cos(bearing)*Math.min(5,distance));
  const target = Math.max(flightFloor(ahead.x,ahead.z),flightFloor(b.x,b.z),floor, landing) + Math.min(14, distance * 0.72);
  const desired = Math.min(
    s.cruise,
    Math.sqrt(distance * 3),
    Math.max(0, b.y - floor) * 2.5 + 0.1,
  );
  b.vy +=
    (Math.max(-3, Math.min(3, (target - b.y) * 0.68)) - b.vy) *
    (1 - Math.exp(-dt * 2.1));
  b.y = Math.max(floor, b.y + b.vy * dt);
  b.vx += (Math.sin(bearing) * desired - b.vx) * (1 - Math.exp(-dt * 2));
  b.vz += (Math.cos(bearing) * desired - b.vz) * (1 - Math.exp(-dt * 2));
  transportView(s,moveBalloon(b, b.vx * dt, b.vz * dt));
  s.burner = b.vy > 0.1;
  if (distance < 0.45 && Math.abs(b.y - landing) < 0.6) {
    const turn=bearingChange(b.x,b.z,route.x,route.z);
    transportView(s,turn);
    Object.assign(b, {
      heading:(b.heading??0)+turn,
      x: route.x,
      z: route.z,
      y: landing,
      vx: 0,
      vy: 0,
      vz: 0,
      temp: 349,
    });
    s.landingHouse = houses.find((h) => h.name === destination.name);
    s.route = null;
    s.approachFor=null;
    s.burner = false;
  }
  Object.assign(s, { x: b.x, z: b.z, y: b.y + 0.3 });
}
export function chart(s, mountControls, walkingTrail) {
  const c = document.querySelector("#chart"),
    g = c.getContext("2d"),
    w = 720,
    h = 360,
    base = document.createElement("canvas");
  const density=Math.min(2,devicePixelRatio||1);
  c.width=w*density;c.height=h*density;g.scale(density,density);
  base.width = w;
  base.height = h;
  const bg = base.getContext("2d"),
    img = bg.createImageData(w, h);
  let zoom=1, left=0, top=0, drag=null, moved=false;
  const px=x=>((x/circuit+.5)*w-left)*zoom;
  const py=z=>((.5-z/(circuit/2))*h-top)*zoom;
  function constrain(){
    left=Math.max(0,Math.min(w-w/zoom,left));
    top=Math.max(0,Math.min(h-h/zoom,top));
  }
  function magnify(next,u=.5,v=.5){
    const old=zoom;
    zoom=Math.max(1,Math.min(8,next));
    left+=u*w*(1/old-1/zoom); top+=v*h*(1/old-1/zoom);
    constrain();
    document.querySelector("#zoom-level").textContent=zoom+"×";
    document.querySelector("#zoom-in").disabled=zoom===8;
    document.querySelector("#zoom-out").disabled=zoom===1;
  }
  document.querySelector("#zoom-in").onclick=()=>magnify(zoom*2);
  document.querySelector("#zoom-out").onclick=()=>magnify(zoom/2);
  magnify(1);
  c.addEventListener("wheel",e=>{
    if(atlas.hidden)return;
    e.preventDefault();const r=c.getBoundingClientRect();
    magnify(zoom*(e.deltaY<0?2:.5),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  },{passive:false});
  c.onpointerdown=e=>{
    moved=false;
    if(atlas.hidden||zoom===1)return;
    c.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,left,top};
  };
  c.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<4&&!moved)return;
    moved=true;left=drag.left-dx*w/(zoom*c.clientWidth);top=drag.top-dy*h/(zoom*c.clientHeight);constrain();
  };
  c.onlostpointercapture=()=>drag=null;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const z = ((0.5 - j / h) * circuit) / 2,
        y = ground((i / w - 0.5) * circuit, z);
      const rgb =
        y < 0
          ? [47, 84, 95]
          : winterGround((i / w - 0.5) * circuit, z)
            ? [208, 225, 219]
            : y < 1
              ? [194, 176, 130]
              : [114 + y * 2, 143 + y, 105];
      img.data.set([...rgb, 255], (i + j * w) * 4);
    }
  bg.putImageData(img, 0, 0);
  const status = document.querySelector("#route-status"),
    atlas = document.querySelector("#atlas"),
    toggle = document.querySelector("#expand");
  const panel=toggle.closest(".map-panel"),dialog=document.querySelector("#map-dialog");
  const labels=[];
  function expanded(on) {
    if(on&&s.flight?.transfer)return;
    document.querySelector("#atlas p").textContent=s.flight?"Choose one of the five landing pads.":"Choose a landmark or click the map to drop a pin.";
    if(on && !s.flight && panel.dataset.flight)controls.reset();
    if(on)panel.dataset.flight=s.flight?"1":"";
    if(on && s.flight)controls.select(destinations.find(d=>d.name===(s.flight.target||nearestPad(s)).house.name));
    if(on&&!dialog.open){dialog.append(panel);dialog.showModal()}
    else if(!on&&dialog.open){dialog.close();dialog.before(panel);toggle.focus()}

    if(!on)magnify(1);
    atlas.hidden = !on;
    toggle.setAttribute("aria-expanded", String(on));
    toggle.textContent = on ? "Close" : "World map";
    toggle.setAttribute("aria-keyshortcuts",on?"Escape":"M");
    if (on) document.exitPointerLock?.();
    updateMap();
  }
  dialog.oncancel=e=>{e.preventDefault();expanded(false)};
  dialog.onclick=e=>{if(e.target===dialog)expanded(false)};
  toggle.onclick = () => expanded(atlas.hidden);
  const controls = mountControls(
    s,
    (target) => {
      const house = houses.find((h) => h.name === target.name);
      s.marker = house
        ? { name: house.name, ...plotPoint(house, 0, -5.1) }
        : target;
      s.route = null;
      s.trail = walkingTrail(s, s.marker);
    },
    () => expanded(false),
  );
  c.onclick = (e) => {
    if(moved){moved=false;return}
    if (atlas.hidden) {
      expanded(true);
      return;
    }
    const b = c.getBoundingClientRect(),
      x = ((e.clientX - b.left) / b.width) * w,
      y = ((e.clientY - b.top) / b.height) * h;
    // Hit-test the text that was actually drawn and keep the radius in
    // screen pixels. Tiny charts still need a usable target for a thumb.
    const label=labels.find(r=>r.item && x>=r.l && x<=r.l+r.width && y>=r.top && y<=r.bottom);
    let near=label?.item, best=(near?3:12)*w/b.width;
    for(const place of [...destinations,...controls.pins]){
      if(s.flight&&!place.collection)continue;
      const u=px(place.x),v=py(place.z);
      if(u<0||v<0||u>w||v>h)continue;
      const distance=Math.hypot(u-x,v-y);
      if(distance<best){near=place;best=distance}
    }
    if(s.flight){
      if(near?.collection)controls.select(near);
      return;
    }
    controls.select(
      near || {
        name: "Pin " + (controls.pins.length + 1),
        x: ((left+x/zoom) / w - 0.5) * circuit,
        z: ((0.5 - (top+y/zoom) / h) * circuit) / 2,
      },
    );
  };
  function updateMap(){
    // A shared approach can touch down while the chart is open. Return
    // to the pilot before the controls switch from landing to walking.
    if(!atlas.hidden && s.flight?.transfer)return expanded(false);
    if (
      s.marker &&
      ((s.trail?.length && course(s, s.trail[0]).distance > 7) ||
        (!s.trail?.length && course(s, s.marker).distance > 3))
    )
      s.trail = walkingTrail(s, s.marker);
    const routeLabel = s.route
      ? s.route.name +
        " · " +
        Math.ceil(course(s.balloon, s.route).distance) +
        " m" +
        (s.riding
          ? ""
          : " · Balloon " +
            Math.ceil(course(s, s.balloon).distance) +
            " m away")
      : s.marker
        ? s.marker.name +
          (s.trail?.length
            ? " · " + Math.ceil(course(s, s.marker).distance) + " m"
            : " · Arrived")
        : "";
    if(status.textContent!==routeLabel)status.textContent=routeLabel;
    labels.length=0;
    const displayWidth=c.clientWidth;
    if(!displayWidth)return;
    g.filter=document.documentElement.dataset.theme==="day"?"saturate(.85)":"brightness(.68) saturate(.78)";
    g.drawImage(base,left,top,w/zoom,h/zoom,0,0,w,h);g.filter="none";
    const route=s.flight?.target || s.route;
    if (route) {
      const p = s.flight ? {x:s.x,z:s.z} : { ...s.balloon };
      g.strokeStyle = "#f8cf83";
      g.setLineDash([4, 3]);
      g.beginPath();
      g.moveTo(px(p.x), py(p.z));
      for (let i = 0; i < 100; i++) {
        const { distance, bearing } = course(p, route);
        if (distance < 1) break;
        const prev = p.x;
        travel(
          p,
          Math.sin(bearing) * Math.min(distance, 2.8),
          Math.cos(bearing) * Math.min(distance, 2.8),
        );
        g[Math.abs(prev - p.x) > circuit / 2 ? "moveTo" : "lineTo"](
          px(p.x),
          py(p.z),
        );
      }
      g.stroke();
      g.setLineDash([]);
    }
    if (s.trail?.length) {
      g.strokeStyle = "#8fd9ff";
      g.lineWidth = 2;
      g.beginPath();
      let prev = s;
      g.moveTo(px(s.x), py(s.z));
      for (const q of s.trail) {
        g[Math.abs(q.x - prev.x) > circuit / 2 ? "moveTo" : "lineTo"](
          px(q.x),
          py(q.z),
        );
        prev = q;
      }
      g.stroke();
    }
    const labelScale=atlas.hidden?1:Math.max(1,.85*w/displayWidth);
    const details = !s.flight && zoom>=2 ? [
      ...houses.map(h=>({...h,name:h.name+" entrance",...plotPoint(h,0,-4.7)})),
      {x:18,z:13,name:"Pond basin"},{x:6,z:61,name:"Shore post"},
      ...Object.values(s.fleet).map(v=>({...v,name:v.kind==="bike"?v.name+" bicycle":v.name||v.id+" "+v.kind})),{x:34,z:60,name:"Jellyfish reef"},
    ] : [];
    const pins=new Set(controls.pins);
    for (const d of [...controls.pins, ...destinations,...details]) {
      if(s.flight && !d.collection)continue;
      if(px(d.x)<0||py(d.z)<0||px(d.x)>w||py(d.z)>h)continue;
      if (!atlas.hidden) {
        g.font='500 '+(13*labelScale)+'px "Geist Variable",sans-serif';
        const width=g.measureText(d.name).width+8*labelScale, x=px(d.x),y=py(d.z);
        for(const [dx,dy] of [[5,-18*labelScale],[-width-5,-18*labelScale],[5,3],[-width-5,3],[5,20*labelScale],[-width-5,-38*labelScale]]){
          const l=Math.max(1,Math.min(w-width-1,x+dx)),top=Math.max(1,Math.min(h-19*labelScale,y+dy));
          if(labels.some(r=>l<r.l+r.width+2&&l+width+2>r.l&&top<r.top+19*labelScale&&top+19*labelScale>r.top))continue;
          const item=pins.has(d)||destinations.includes(d)?d:null;
          labels.push({l,top,width,bottom:top+17*labelScale,item});
          g.fillStyle="#1a272be8";g.beginPath();g.roundRect(l,top,width,17*labelScale,3);g.fill();
          g.fillStyle="#f0f3ef";g.fillText(d.name,l+4*labelScale,top+13*labelScale);break;
        }
      }
      g.fillStyle = d === s.route || d.name===s.flight?.target?.house.name ? "#ffbc68" : "#f1ebca";
      if(s.flight){
        g.beginPath();g.arc(px(d.x),py(d.z),atlas.hidden?7:5,0,2*Math.PI);g.fill();
        g.strokeStyle="#172727";g.lineWidth=2;g.stroke();
      }else if(pins.has(d)){
        g.save();g.translate(px(d.x),py(d.z));g.scale(w/displayWidth,w/displayWidth);
        g.fillStyle="#ffbc73";g.strokeStyle="#2b231d";g.lineWidth=1.7;
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-11,-11,-4,-16,0,-16);g.bezierCurveTo(6,-16,10,-10,0,0);g.fill();g.stroke();
        g.fillStyle="#3a302b";g.beginPath();g.arc(0,-10,2,0,2*Math.PI);g.fill();g.restore();
      } else g.fillRect(px(d.x) - 2, py(d.z) - 2, 4, 4);
    }
    for(const other of s.visitors.values()){
      g.fillStyle="#9fdbc9";g.beginPath();g.arc(px(other.x),py(other.z),3,0,2*Math.PI);g.fill();
    }
    if(!s.flight&&!atlas.hidden)for(const bike of Object.values(s.fleet)){
      if(bike.kind!=="bike" || bike===s.vehicle)continue;
      g.save();g.translate(px(bike.x),py(bike.z));
      g.scale(labelScale,labelScale);
      g.lineWidth=1.6;g.lineJoin="round";
      g.fillStyle="#17352e";g.strokeStyle=bike.seats[0]?"#98afa6":"#fbe1ab";
      g.beginPath();g.arc(0,0,9,0,Math.PI*2);g.fill();
      for(const x of [-4,4]){
        g.beginPath();g.arc(x,1.8,2.75,0,Math.PI*2);g.stroke();
      }
      g.beginPath();g.moveTo(-4,2);g.lineTo(-2,-2);g.lineTo(2,-2);g.lineTo(4,2);
      g.moveTo(-2,-2);g.lineTo(-3,-4);g.moveTo(2,-2);g.lineTo(1,-4);g.lineTo(3,-4);
      g.stroke();g.restore();
    }
    if(!s.flight)for(const balloon of Object.values(s.fleet).filter(v=>v.kind==="balloon" && v!==s.vehicle)){
      const x=px(balloon.x),y=py(balloon.z);
      g.fillStyle = "#ffc477";
      g.strokeStyle = "#60412e";
      g.beginPath();
      g.arc(x, y - 3, 3.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillRect(x - 1.5, y + 0.5, 3, 2);
    }
    g.save();
    g.translate(px(s.x), py(s.z));
    const iconScale=w/displayWidth;
    g.scale(iconScale,iconScale);
    g.fillStyle="#172727";g.beginPath();g.arc(0,0,7.3,0,Math.PI*2);g.fill();
    g.strokeStyle="#f5f8e7";g.lineWidth=1.3;g.stroke();
    g.rotate(s.yaw);
    g.beginPath();
    g.moveTo(0, -6);
    g.lineTo(4, 5);
    g.lineTo(0, 3);
    g.lineTo(-4, 5);
    g.closePath();
    g.fillStyle = "white";
    g.fill();
    g.strokeStyle = "#293f44";
    g.stroke();
    g.restore();
  }
  return updateMap;
}
