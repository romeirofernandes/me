import { unpackPilot } from "../../frontend/maverick/room/wire.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test(
  "two independent sockets share authoritative scores, reconnect and leave an empty room",
  { timeout: 30000 },
  async (t) => {
    const probe = createServer();
    probe.listen(0, "127.0.0.1");
    await once(probe, "listening");
    const port = probe.address().port;
    await new Promise((r) => probe.close(r));
    const dir = await mkdtemp(join(tmpdir(), "maverick-room-"));
    const proc = spawn(
      process.execPath,
      [
        "node_modules/wrangler/bin/wrangler.js",
        "dev",
        "--local",
        "--port",
        String(port),
        "--persist-to",
        dir,
      ],
      {
        cwd: fileURLToPath(new URL("..", import.meta.url)),
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
      },
    );
    let log = "";
    for (const s of [proc.stdout, proc.stderr])
      s.on("data", (b) => {
        log = (log + b).slice(-3000);
      });
    const sockets = [];
    t.after(async () => {
      for (const s of sockets) s.close();
      const done = once(proc, "exit");
      proc.kill();
      await Promise.race([done, delay(2000)]);
      await rm(dir, { recursive: true, force: true });
    });
    const path = "127.0.0.1:" + port + "/ws/maverick/FLIGHT";
    let ready = false;
    for (let i = 0; i < 80; i++) {
      try {
        if ((await fetch("http://" + path)).status === 426) {
          ready = true;
          break;
        }
      } catch {}
      await delay(100);
    }
    assert.ok(ready, log);
    async function connect(join, code = "FLIGHT") {
      const s = new WebSocket("ws://" + path.replace("FLIGHT", code));
      sockets.push(s);
      const events = [];
      s.addEventListener("message", (e) => {
        const m = JSON.parse(e.data);
        if (m.players) m.players = m.players.map(unpackPilot);
        events.push(m);
      });
      const send = (data) => s.send(JSON.stringify(data));
      const wait = async (fn) => {
        for (let i = 0; i < 400; i++) {
          const n = events.findIndex(fn);
          if (n !== -1) return events.splice(n, 1)[0];
          await delay(15);
        }
        throw Error("Timed out waiting for room message");
      };
      await once(s, "open");
      send({ type: "join", ...join });
      const ack = await wait((m) => m.type === "welcome" || m.type === "error");
      return { s, send, wait, ack };
    }
    const host = await connect({ name: "Orion", create: true });
    const guest = await connect({ name: "Kestrel" });
    assert.equal(host.ack.type, "welcome");
    assert.equal(guest.ack.players.length, 2);
    assert.equal((await connect({ name: "orion" })).ack.type, "error");
    assert.equal((await connect({ name: "Stranger" }, "ABSENT")).ack.type, "error");
    await guest.wait(
      (m) =>
        m.type === "state" && m.players.some((p) => p.id === guest.ack.id && p.lock === host.ack.id),
    );
    // The guest never presses fire: the worker shoots while the lock holds.
    for (let i = 0; i < 3; i++) {
      const shot = await host.wait((m) => m.type === "shot" && m.from === guest.ack.id);
      assert.equal(shot.to, host.ack.id);
      if (i === 2) assert.ok(shot.down);
    }
    const impact = await host.wait((m) => m.type === "state" && m.players.some((p) => p.downAt));
    assert.equal(impact.players.find((p) => p.id === guest.ack.id).score, 1);
    const restored = await connect({ token: guest.ack.token });
    assert.equal(restored.ack.id, guest.ack.id);
    assert.equal(
      (await guest.wait((m) => m.type === "error")).message,
      "Flight resumed in another tab.",
    );
    await restored.wait(
      (m) =>
        m.type === "state" &&
        m.players.some((p) => p.id === host.ack.id && p.hp === 3 && p.life !== host.ack.players[0].life),
    );
    restored.s.close();
    await once(restored.s, "close");
    const again = await connect({ token: guest.ack.token });
    assert.equal(again.ack.id, guest.ack.id);
    const squad = await Promise.all(Array.from({ length: 6 }, (_, i) => connect({ name: "Wing " + i })));
    await host.wait((m) => m.type === "state" && m.players.length === 8);
    assert.equal((await connect({ name: "Ninth" })).ack.type, "error");
    await Promise.all(
      squad.map(async (peer) => {
        peer.send({ type: "leave" });
        await peer.wait((m) => m.type === "ended");
      }),
    );
    again.send({ type: "leave" });
    assert.equal((await again.wait((m) => m.type === "ended")).score, 1);
    host.send({ type: "leave" });
    await host.wait((m) => m.type === "ended");
    assert.equal((await connect({ token: guest.ack.token })).ack.type, "error");
    assert.equal((await connect({ name: "Late" })).ack.type, "error");
  },
);
