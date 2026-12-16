import { angle, clamp, COOLDOWN, delta, fly, neutral, wrap } from "./flight.js";

import { unpackPilot } from "./wire.js";

function interpolate(a, b, t) {
  return {
    ...b,
    x: wrap(a.x + delta(b.x - a.x) * t),
    y: wrap(a.y + delta(b.y - a.y) * t),
    z: a.z + (b.z - a.z) * t,
    yaw: angle(a.yaw + angle(b.yaw - a.yaw) * t),
    roll: a.roll + (b.roll - a.roll) * t,
    pitch: a.pitch + (b.pitch - a.pitch) * t,
  };
}
function readResume() {
  try {
    return JSON.parse(sessionStorage.getItem("maverick.flight"));
  } catch {
    return null;
  }
}
export const previousFlight = readResume;
function persist(value) {
  try {
    if (value) sessionStorage.setItem("maverick.flight", JSON.stringify(value));
    else sessionStorage.removeItem("maverick.flight");
  } catch {
    /* browsers with storage disabled can still fly */
  }
}

// A room lives for one visit. Opening the solo route never opens a socket.
export class RoomClient {
  constructor({ code, name, create, token }, onEvent) {
    Object.assign(this, { code, name, create, token, onEvent });
    this.frames = [];
    this.commands = [];
    this.seq = 0;
    this.input = neutral;
    this.ping = null;
    this.offset = Date.now() - performance.now();
    this.sent = -Infinity;
    this.lastFire = -Infinity;
    this.retry = 0;
    this.connect();
  }
  get now() {
    return performance.now() + this.offset;
  }
  send(msg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }
  connect() {
    const url = new URL(
      "/ws/maverick/" + this.code,
      import.meta.env.VITE_MAVERICK_SERVER || location.origin,
    );
    url.protocol = ["https:", "wss:"].includes(url.protocol) ? "wss:" : "ws:";
    const ws = (this.ws = new WebSocket(url));
    this.watch = setTimeout(() => ws.close(), 7000);
    ws.onopen = () =>
      this.send({ type: "join", name: this.name, token: this.token, create: this.create });
    ws.onmessage = (e) => {
      if (this.closed || this.ws !== ws) return;
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      const time = performance.now();
      this.lastMessage = time;
      if (m.type === "error") {
        this.finish(m.message);
        return;
      }
      if (m.type === "welcome") {
        clearTimeout(this.watch);
        this.id = m.id;
        this.token = m.token;
        this.create = false;
        this.retry = 0;
        this.disconnectedAt = 0;
        this.frames = [];
        this.self = null;
        this.commands = [];
        this.offset = m.at - time;
        this.sent = -Infinity;
        this.ready = true;
        persist({ name: this.name, code: this.code, token: this.token });
        this.state(m);
        this.onEvent("ready");
        this.probe();
        this.heartbeat = setInterval(() => this.probe(), 2000);
      } else if (m.type === "state") this.state(m);
      else if (m.type === "pong") {
        const rtt = time - m.echo;
        if (rtt >= 0 && rtt < 5000) {
          this.ping = Math.round(this.ping === null ? rtt : this.ping * 0.7 + rtt * 0.3);
          this.offset += (m.at + rtt / 2 - time - this.offset) * 0.3;
        }
      } else if (m.type === "shot") this.onEvent("shot", m);
      else if (m.type === "ended") {
        this.score = m.score;
        this.finish();
      }
    };
    ws.onclose = () => {
      clearTimeout(this.watch);
      clearInterval(this.heartbeat);
      this.ready = false;
      if (this.closed) return;
      if (this.leaving) {
        this.finish();
        return;
      }
      this.disconnectedAt ||= performance.now();
      if (!this.id || performance.now() - this.disconnectedAt > 21000) {
        this.finish("Connection lost.");
        return;
      }
      this.onEvent("retry");
      this.retryTimer = setTimeout(() => this.connect(), Math.min(3000, 350 * 2 ** this.retry++));
    };
  }
  probe() {
    if (performance.now() - this.lastMessage > 8000) {
      this.ws.close(4000, "Connection timed out");
      return;
    }
    this.send({ type: "ping", echo: performance.now() });
  }
  state(m) {
    m.players = m.players.map(unpackPilot);
    const own = m.players.find((p) => p.id === this.id);
    if (!own) return;
    this.score = own.score;
    // Rebase the local prediction at the server timestamp, then replay recent
    // controls to the present. Fade a small visual correction over a few frames.
    const next = { ...own },
      end = clamp(this.now, m.at, m.at + 190);
    let cursor = m.at,
      input = neutral;
    for (const c of this.commands) {
      if (c.at <= m.at) input = c.input;
      else if (c.at <= end) {
        fly(next, input, (c.at - cursor) / 1000);
        cursor = c.at;
        input = c.input;
      }
    }
    fly(next, input, (end - cursor) / 1000);
    const old = this.drawn;
    const continuous =
      old &&
      old.life === own.life &&
      old.downAt === own.downAt &&
      Math.hypot(delta(old.x - next.x), delta(old.y - next.y)) < 50;
    this.error = continuous
      ? {
          x: delta(old.x - next.x),
          y: delta(old.y - next.y),
          z: old.z - next.z,
          yaw: angle(old.yaw - next.yaw),
        }
      : { x: 0, y: 0, z: 0, yaw: 0 };
    this.self = next;
    this.frames.push(m);
    if (this.frames.length > 8) this.frames.shift();
    this.onEvent("state", m);
  }
  update(dt, input) {
    if (!this.self) return null;
    const now = this.now,
      t = performance.now();
    if (
      this.ready &&
      !this.leaving &&
      (t - this.sent >= 50 ||
        (t - this.sent >= 15 &&
          (this.input.turn !== input.turn ||
            this.input.climb !== input.climb ||
            this.input.boost !== input.boost)))
    ) {
      this.sent = t;
      this.commands.push({ at: now, input: { ...input } });
      if (this.commands.length > 32) this.commands.shift();
      this.send({ type: "input", seq: ++this.seq, ...input });
    }
    this.input = input;
    if (this.ready) fly(this.self, input, dt);
    const ease = Math.exp(-dt * 14),
      e = this.error;
    for (const k of ["x", "y", "z", "yaw"]) e[k] *= ease;
    const p = (this.drawn = {
      ...this.self,
      x: wrap(this.self.x + e.x),
      y: wrap(this.self.y + e.y),
      z: this.self.z + e.z,
      yaw: this.self.yaw + e.yaw,
    });
    const latest = this.frames.at(-1),
      renderAt = now - 85;
    const b = this.frames.find((f) => f.at >= renderAt) || latest,
      a = this.frames[Math.max(0, this.frames.indexOf(b) - 1)];
    const tMix = clamp((renderAt - a.at) / Math.max(1, b.at - a.at), 0, 1.65);
    const others = latest.players
      .filter((o) => o.id !== this.id)
      .map((live) => {
        const end = b.players.find((o) => o.id === live.id),
          start = a.players.find((o) => o.id === live.id);
        return start &&
          end &&
          start.life === live.life &&
          end.life === live.life &&
          end.downAt === live.downAt &&
          start.downAt === end.downAt
          ? interpolate(start, end, tMix)
          : live;
      });
    return { self: p, others, at: now };
  }
  fire() {
    const now = performance.now();
    if (
      !this.ready ||
      this.leaving ||
      !this.self ||
      this.self.downAt ||
      this.self.lock ||
      this.self.shield > this.now ||
      now - this.lastFire < COOLDOWN
    )
      return false;
    this.lastFire = now;
    this.send({ type: "fire" });
    return true;
  }
  roll() {
    if (this.ready) this.send({ type: "roll" });
  }
  leave() {
    if (this.leaving || this.closed) return;
    this.leaving = true;
    if (this.ready) {
      this.send({ type: "leave" });
      this.leaveTimer = setTimeout(() => this.finish(), 900);
    } else this.finish();
  }
  finish(reason) {
    if (this.closed) return;
    this.closed = true;
    this.ready = false;
    clearTimeout(this.retryTimer);
    clearTimeout(this.watch);
    clearInterval(this.heartbeat);
    clearTimeout(this.leaveTimer);
    persist(null);
    this.ws?.close();
    this.onEvent("end", reason);
  }
}
