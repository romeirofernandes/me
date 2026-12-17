import {arcadeStick} from "./arcade-stick.js";
// Keep the stick's reference heading for the whole drag. Turning the camera
// must never feed back into the direction the thumb is requesting.
// `quickTap` (Maverick) counts any short, still touch as a tap wherever the thumb lands,
// since a flying thumb rarely finds the exact centre. The globe keeps centre-only taps.
export function mountJoystick(base, player, onTap, { quickTap = false } = {}) {
  const draw = arcadeStick(base);
  draw(0,0);
  const touch = matchMedia("(pointer: coarse), (max-width: 640px), (max-width: 960px) and (max-height: 500px)");
  const stick = { x: 0, y: 0, lift: 0, heading: 0, engaged: false };
  let pointer = null, bounds, timer, moved, vertical, start;

  function reset() {
    const id = pointer;
    pointer = null;
    clearTimeout(timer);
    if (id !== null && base.hasPointerCapture(id)) base.releasePointerCapture(id);
    Object.assign(stick, { x: 0, y: 0, lift: 0, engaged: false });
    delete base.dataset.active;
    delete base.dataset.vertical;
    draw(0,0);
  }
  function move(e) {
    if (e.pointerId !== pointer) return;
    const travel = bounds.width * .30;
    const x = vertical ? 0 : (e.clientX - bounds.left - bounds.width / 2) / travel;
    const y = ((vertical ? start.y : bounds.top + bounds.height / 2) - e.clientY) / travel;
    const radius = Math.hypot(x, y);
    const drift = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    // Give the visible red knob a thumb-sized tap target. A still thumb on
    // the knob should never steer while waiting for the lift gesture.
    if (!quickTap && !moved && !vertical && start.onKnob && drift < 8) return;
    if (quickTap ? drift > 12 : !vertical) { moved = true; clearTimeout(timer); }
    const magnitude = Math.min(1, Math.max(0, (radius - .17) / .83));
    const dx = x / (radius || 1), dy = y / (radius || 1);
    stick.x = vertical ? 0 : dx * magnitude;
    stick.y = vertical ? 0 : dy * magnitude;
    stick.lift = vertical ? dy * magnitude : 0;
    draw(dx*Math.min(1,radius),-dy*Math.min(1,radius));
  }
  base.onpointerdown = e => {
    if (pointer !== null || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    base.setPointerCapture(pointer);
    bounds = base.getBoundingClientRect();
    stick.heading = player.yaw - (player.frameTurn || 0);
    stick.engaged = true;
    moved = vertical = false;
    const onKnob = Math.hypot(e.clientX - bounds.left - bounds.width / 2,
      e.clientY - bounds.top - bounds.height * .40) <= bounds.width * .225;
    start = { x: e.clientX, y: e.clientY, at: performance.now(), onKnob };
    base.dataset.active = "";
    if (player.flight || player.riding || player.swimming) {
      timer = setTimeout(() => { vertical = true; base.dataset.vertical = ""; }, 320);
    }
    move(e);
  };
  base.onpointermove = move;
  base.onpointerup = e => {
    if (e.pointerId !== pointer) return;
    const tap = !moved && !vertical && (!quickTap || performance.now() - start.at < 320);
    reset();
    if (tap) onTap();
  };
  base.onlostpointercapture = base.onpointercancel = e => {
    if (e.pointerId === pointer) reset();
  };
  touch.addEventListener("change", reset);
  window.addEventListener("resize", reset);
  return {stick, reset, touch};
}

export function followTravel(s, dt, previousHeight) {
  const east = s.riding ? s.balloon.vx : s.vx;
  const north = s.riding ? s.balloon.vz : s.vz;
  const speed = s.rowing ? Math.abs(s.boat.speed) : Math.hypot(east || 0, north || 0);
  if (speed < .15 && !(s.rowing && Math.abs(s.boat.spin) > .1)) return;
  const heading = s.rowing ? s.boat.heading : Math.atan2(east, north);
  const difference = Math.atan2(Math.sin(heading - s.yaw), Math.cos(heading - s.yaw));
  const maxTurn = 2.8 * dt;
  s.yaw += Math.max(-maxTurn, Math.min(maxTurn, difference * (1 - Math.exp(-dt * 5))));
  const slope = Math.atan2((s.y - previousHeight) / dt, Math.max(1, speed));
  const pitch = s.swimming ? slope * .48 : s.grounded && !s.riding && !s.rowing ? slope * .26 : 0;
  s.pitch += (pitch - s.pitch) * (1 - Math.exp(-dt * 2.5));
}
