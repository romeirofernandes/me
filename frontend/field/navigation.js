import { ground } from "./island.js";
import {
  course,
  destinations,
  houses,
  plotPoint,
  winterGround,
} from "./places.js";
import { circuit, travel } from "./planet.js";
export function flyRoute(s, dt) {
  const b = s.balloon,
    route = s.route,
    { distance, bearing } = course(b, route);
  const floor = Math.max(0, ground(b.x, b.z)),
    landing = Math.max(0, ground(route.x, route.z));
  const target = Math.max(floor, landing) + Math.min(14, distance * 0.72);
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
  travel(b, b.vx * dt, b.vz * dt);
  s.burner = b.vy > 0.1;
  if (distance < 0.45 && Math.abs(b.y - landing) < 0.6) {
    Object.assign(b, {
      x: route.x,
      z: route.z,
      y: landing,
      vx: 0,
      vy: 0,
      vz: 0,
      temp: 349,
    });
    s.landingHouse = houses.find((h) => h.name === route.name);
    s.route = null;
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
  const px = (x) => (x / circuit + 0.5) * w,
    py = (z) => (0.5 - z / (circuit / 2)) * h;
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
  function expanded(on) {
    if(on&&!dialog.open){dialog.append(panel);dialog.showModal()}
    else if(!on&&dialog.open){dialog.close();dialog.before(panel);toggle.focus()}

    atlas.hidden = !on;
    toggle.setAttribute("aria-expanded", String(on));
    toggle.textContent = on ? "Close · Esc" : "World map · M";
    if (on) document.exitPointerLock?.();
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
    if (atlas.hidden) {
      expanded(true);
      return;
    }
    const b = c.getBoundingClientRect(),
      x = ((e.clientX - b.left) / b.width) * w,
      y = ((e.clientY - b.top) / b.height) * h;
    const near = [...destinations, ...controls.pins].find(
      (d) => Math.hypot(px(d.x) - x, py(d.z) - y) < 12,
    );
    controls.select(
      near || {
        name: "Pin " + (controls.pins.length + 1),
        x: (x / w - 0.5) * circuit,
        z: ((0.5 - y / h) * circuit) / 2,
      },
    );
  };
  return () => {
    if (
      s.marker &&
      ((s.trail?.length && course(s, s.trail[0]).distance > 7) ||
        (!s.trail?.length && course(s, s.marker).distance > 3))
    )
      s.trail = walkingTrail(s, s.marker);
    g.filter=document.documentElement.dataset.theme==="day"?"saturate(.85)":"brightness(.68) saturate(.78)";
    g.drawImage(base, 0, 0);g.filter="none";
    if (s.route) {
      const p = { ...s.balloon };
      g.strokeStyle = "#f8cf83";
      g.setLineDash([4, 3]);
      g.beginPath();
      g.moveTo(px(p.x), py(p.z));
      for (let i = 0; i < 100; i++) {
        const { distance, bearing } = course(p, s.route);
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
    const labels=[], labelScale=atlas.hidden?1:Math.max(1, .85*w/Math.max(1,c.clientWidth));
    for (const d of [...destinations, ...controls.pins]) {
      if (!atlas.hidden) {
        g.font='500 '+(13*labelScale)+'px "Geist Variable",sans-serif';
        const width=g.measureText(d.name).width+8*labelScale, x=px(d.x),y=py(d.z);
        for(const [dx,dy] of [[5,-18*labelScale],[-width-5,-18*labelScale],[5,3],[-width-5,3],[5,20*labelScale],[-width-5,-38*labelScale]]){
          const l=Math.max(1,Math.min(w-width-1,x+dx)),top=Math.max(1,Math.min(h-19*labelScale,y+dy));
          if(labels.some(r=>l<r.l+r.width+2&&l+width+2>r.l&&top<r.top+19*labelScale&&top+19*labelScale>r.top))continue;
          labels.push({l,top,width});g.fillStyle="#1a272be8";g.beginPath();g.roundRect(l,top,width,17*labelScale,3);g.fill();
          g.fillStyle="#f0f3ef";g.fillText(d.name,l+4*labelScale,top+13*labelScale);break;
        }
      }
      g.fillStyle = d === s.route ? "#ffbc68" : "#f1ebca";
      g.fillRect(px(d.x) - 2, py(d.z) - 2, 4, 4);
    }
    if (!s.riding) {
      const x = px(s.balloon.x),
        y = py(s.balloon.z);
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
    status.textContent = s.route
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
  };
}
