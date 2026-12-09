// A running total of everyone who has opened romeiro.dev. The browser keeps its
// number, so a refresh or a return visit is never counted twice. Addresses are
// hashed and held in memory for a few minutes only, to stop one connection
// from running the total up. They are never stored.
const WINDOW = 10 * 60 * 1000, LIMIT = 3;

export class Visitors {
  recent = new Map();
  constructor(ctx) {
    this.ctx = ctx;
  }
  async fetch(request) {
    // A returning browser already has its number and only wants the total.
    if (request.method === "GET") return Response.json({ total: (await this.ctx.storage.get("total")) || 0 });
    const now = Date.now();
    const key = await hash(request.headers.get("x-client") || "");
    for (const [k, t] of this.recent) if (now - t.since > WINDOW) this.recent.delete(k);
    // Two people sharing a connection still count twice. A burst does not.
    const seen = this.recent.get(key);
    if (seen && seen.count >= LIMIT) return Response.json({ number: seen.number, total: (await this.ctx.storage.get("total")) || seen.number });
    const number = ((await this.ctx.storage.get("total")) || 0) + 1;
    await this.ctx.storage.put("total", number);
    this.recent.set(key, { since: seen?.since ?? now, count: (seen?.count ?? 0) + 1, number });
    return Response.json({ number, total: number });
  }
}

async function hash(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("romeiro.dev:" + text));
  return btoa(String.fromCharCode(...new Uint8Array(bytes).slice(0, 12)));
}
