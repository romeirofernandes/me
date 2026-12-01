import {
  COOLDOWN,
  DWELL,
  REENTRY,
  clamp,
  fly,
  neutral,
  sight,
  spawn,
} from "../../frontend/maverick/room/flight.js";

export class Match {
  players = new Map();
  seats = new Map();
  sequence = 0;

  join(id, name, now) {
    if (typeof name !== "string" || !/^[\p{L}\p{N} _-]{1,16}$/u.test(name.trim()))
      throw Error("Use 1–16 letters, numbers, spaces, dashes or underscores.");
    name = name.trim();
    if ([...this.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase()))
      throw Error("That callsign is already flying.");
    if (this.players.size >= 8) throw Error("This room has eight pilots.");
    const taken = new Set([...this.players.values()].map((p) => p.color));
    const player = {
      color: [0, 1, 2, 3, 4, 5, 6, 7].find((c) => !taken.has(c)),
      id,
      name,
      score: 0,
      lock: null,
      tracking: null,
      ...spawn(this.roster(), this.sequence++, now),
    };
    this.players.set(id, player);
    this.seats.set(id, {
      input: neutral,
      lastInput: now,
      seq: -1,
      lastShot: -Infinity,
      since: 0,
      lastLock: null,
      lockUntil: 0,
    });
    return player;
  }
  roster() {
    return [...this.players.values()].filter((p) => !p.offline);
  }
  remove(id) {
    this.players.delete(id);
    this.seats.delete(id);
  }
  input(id, msg, now) {
    const seat = this.seats.get(id);
    if (
      !seat ||
      !Number.isSafeInteger(msg.seq) ||
      msg.seq <= seat.seq ||
      ![msg.turn, msg.climb, msg.boost].every(Number.isFinite)
    )
      return;
    seat.seq = msg.seq;
    seat.lastInput = now;
    seat.input = {
      turn: clamp(msg.turn, -1, 1),
      climb: clamp(msg.climb, -1, 1),
      boost: clamp(msg.boost, 0, 1),
    };
  }
  roll(id, now) {
    const p = this.players.get(id);
    if (p && !p.downAt && (!p.rolledAt || now - p.rolledAt >= 2400)) p.rolledAt = now;
  }
  tick(dt, now) {
    const roster = this.roster();
    for (const p of roster) {
      const s = this.seats.get(p.id);
      if (p.downAt && now - p.downAt >= REENTRY) {
        Object.assign(
          p,
          spawn(
            roster.filter((other) => other !== p),
            this.sequence++,
            now,
          ),
        );
        s.input = neutral;
      }
      fly(p, now - s.lastInput < 450 ? s.input : neutral, dt);
    }
    for (const p of roster) {
      const s = this.seats.get(p.id),
        target = sight(p, roster, now)?.id ?? null;
      if (p.tracking !== target) {
        p.tracking = target;
        s.since = now;
      }
      p.lock = target && now - s.since >= DWELL ? target : null;
      // Allow one short network crossing after the pilot saw a confirmed lock.
      if (p.lock) {
        s.lastLock = p.lock;
        s.lockUntil = now + 140;
      }
    }
    // Guns fire on their own while a lock holds; the lock already proves the angle and range.
    const shots = [];
    for (const p of roster) {
      if (!p.lock) continue;
      const shot = this.fire(p.id, p.lock, now);
      if (shot) shots.push(shot);
    }
    return shots;
  }
  fire(id, requested, now) {
    const p = this.players.get(id),
      seat = this.seats.get(id);
    if (!p || p.downAt || p.shield > now || now - seat.lastShot < COOLDOWN) return null;
    seat.lastShot = now;
    const target =
      requested && (requested === p.lock || (requested === seat.lastLock && now <= seat.lockUntil))
        ? this.players.get(requested)
        : null;
    const hit =
      target &&
      !target.offline &&
      !target.downAt &&
      target.shield <= now &&
      (!target.rolledAt || now - target.rolledAt >= 550);
    if (hit && --target.hp === 0) {
      target.downAt = now;
      target.lock = target.tracking = null;
      p.score++;
    }
    return {
      type: "shot",
      from: id,
      to: hit ? target.id : null,
      at: now,
      down: !!(hit && target.downAt),
    };
  }
}
