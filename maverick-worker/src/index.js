import { Hono } from "hono";
import { packPilot } from "../../frontend/maverick/room/wire.js";
import { Match } from "./match.js";
import { STEP, neutral } from "../../frontend/maverick/room/flight.js";

export {IslandRoom} from "./island.js";
export {Visitors} from "./visitors.js";

const app = new Hono();
app.get("/ws/maverick/:code", (c) => {
  if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") return c.text("WebSocket required", 426);
  const code = c.req.param("code");
  if (!/^[A-Z0-9]{6}$/.test(code)) return c.text("Invalid room code", 400);
  return c.env.ROOMS.get(c.env.ROOMS.idFromName(code)).fetch(c.req.raw);
});
app.get("/ws/globe",c=>{
  if(c.req.header("Upgrade")?.toLowerCase()!=="websocket")return c.text("WebSocket required",426);
  return c.env.ISLAND.get(c.env.ISLAND.idFromName("paradise-falls")).fetch(c.req.raw);
});
// Hands each new browser the next visitor number (POST) and tells anyone the running total (GET). Only the site's own pages may ask.
const origins=/^(https:\/\/(www\.)?romeiro\.dev|https:\/\/romeirofernandes\.vercel\.app|http:\/\/localhost:\d+)$/;
app.on(["GET","POST","OPTIONS"],"/api/visitors",c=>{
  const origin=c.req.header("Origin")||"";
  // Same-origin GETs through the local Vite proxy can omit Origin.
  const localRead=c.req.method==="GET" && !c.req.raw.headers.has("Origin") &&
    ["localhost","127.0.0.1","[::1]"].includes(new URL(c.req.url).hostname);
  if(!localRead && !origins.test(origin))return c.text("Forbidden",403);
  const cors={"Vary":"Origin"};
  if(origin)Object.assign(cors,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST"});
  if(c.req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  const ip=c.req.header("CF-Connecting-IP")||"";
  return c.env.VISITORS.get(c.env.VISITORS.idFromName("romeiro.dev")).fetch("https://visitors/next",{method:c.req.method,headers:{"x-client":ip}})
    .then(r=>new Response(r.body,{status:r.status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}}));
});
export default app;

const GRACE = 25000;
export class FlightRoom {
  match = new Match();
  peers = new Map();
  tickets = new Map();
  timer = null;
  nextId = 1;

  fetch() {
    const { 0: client, 1: ws } = new WebSocketPair();
    ws.accept();
    if (this.peers.size >= 20) {
      ws.close(1008, "Room busy. Try again.");
    } else {
      const now = Date.now();
      const peer = { id: null, joined: now, seen: now, window: now, count: 0 };
      this.peers.set(ws, peer);
      ws.addEventListener("message", (e) => this.message(ws, peer, e.data));
      ws.addEventListener("close", () => this.drop(ws));
      ws.addEventListener("error", () => this.drop(ws));
      if (!this.timer) {
        this.lastTick = now;
        this.timer = setInterval(() => this.tick(), STEP * 1000);
      }
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  drop(ws, explicit = false) {
    const peer = this.peers.get(ws);
    if (!peer) return;
    this.peers.delete(ws);
    if (peer.id) {
      const ticket = this.tickets.get(peer.token);
      if (explicit) {
        this.match.remove(peer.id);
        this.tickets.delete(peer.token);
      } else if (ticket) {
        ticket.until = Date.now() + GRACE;
        this.match.players.get(peer.id).offline = true;
        this.match.seats.get(peer.id).input = neutral;
      }
    }
    try {
      ws.close(1000, "Disconnected");
    } catch {
      /* already closed */
    }
  }
  send(ws, data) {
    try {
      ws.send(JSON.stringify(data));
    } catch {
      this.drop(ws);
    }
  }
  broadcast(data) {
    const packet = JSON.stringify(data);
    for (const [ws, peer] of this.peers)
      if (peer.id) {
        try {
          ws.send(packet);
        } catch {
          this.drop(ws);
        }
      }
  }
  message(ws, peer, raw) {
    if (!this.peers.has(ws)) return;
    const now = Date.now();
    if (now - peer.window >= 1000) {
      peer.window = now;
      peer.count = 0;
    }
    if (typeof raw !== "string" || raw.length > 900 || ++peer.count > 75) {
      this.drop(ws);
      return;
    }
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object") return;
    peer.seen = now;
    if (!peer.id) {
      if (msg.type !== "join") return;
      try {
        if (msg.token) {
          const ticket = this.tickets.get(msg.token);
          if (!ticket || ticket.until < now) throw Error("Your reconnect window has ended.");
          // A refresh may arrive before the old socket's close event.
          for (const [old, p] of this.peers)
            if (p.id === ticket.id) {
              this.send(old, { type: "error", message: "Flight resumed in another tab." });
              this.drop(old);
            }
          ticket.until = Infinity;
          peer.token = msg.token;
          peer.id = ticket.id;
          this.match.players.get(peer.id).offline = false;
          this.match.seats.get(peer.id).seq = -1;
        } else {
          if (msg.create && this.match.players.size) throw Error("Room code in use. Create again.");
          if (!msg.create && !this.match.players.size)
            throw Error("Room not found. Check the six-character code.");
          const id = String(this.nextId++);
          this.match.join(id, msg.name, now);
          peer.id = id;
          peer.token = crypto.randomUUID();
          this.tickets.set(peer.token, { id, until: Infinity });
        }
        this.send(ws, {
          type: "welcome",
          id: peer.id,
          token: peer.token,
          at: now,
          players: this.match.roster().map(packPilot),
        });
      } catch (err) {
        this.send(ws, { type: "error", message: err.message });
        this.drop(ws);
      }
      return;
    }
    switch (msg.type) {
      case "input":
        this.match.input(peer.id, msg, now);
        break;
      case "roll":
        this.match.roll(peer.id, now);
        break;
      case "fire": {
        const shot = this.match.fire(peer.id, msg.target, now);
        if (shot) this.broadcast(shot);
        break;
      }
      case "ping":
        this.send(ws, { type: "pong", echo: msg.echo, at: now });
        break;
      case "leave":
        this.send(ws, { type: "ended", score: this.match.players.get(peer.id).score });
        this.drop(ws, true);
        break;
    }
  }
  tick() {
    const now = Date.now();
    for (const [ws, p] of this.peers) if (now - p.seen > (p.id ? 45000 : 5000)) this.drop(ws);
    for (const [token, t] of this.tickets)
      if (t.until < now) {
        this.match.remove(t.id);
        this.tickets.delete(token);
      }
    if (!this.peers.size && !this.tickets.size) {
      clearInterval(this.timer);
      this.timer = null;
      return;
    }
    const dt = Math.min(0.15, (now - this.lastTick) / 1000);
    this.lastTick = now;
    for (const shot of this.match.tick(dt, now)) this.broadcast(shot);
    if (this.peers.size)
      this.broadcast({ type: "state", at: now, players: this.match.roster().map(packPilot) });
  }
}
