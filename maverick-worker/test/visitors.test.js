import { test } from "node:test";
import assert from "node:assert/strict";
import app, { Visitors } from "../src/index.js";

test("returning visitors can read the local total without an Origin header", async () => {
  const storage = new Map();
  const counter = new Visitors({ storage: { get: key => storage.get(key), put: (key, n) => storage.set(key, n) } });
  const env = { VISITORS: { idFromName: name => name, get: () => ({
    fetch: (url, init) => counter.fetch(new Request(url, init)),
  }) } };
  const request = (host, method, origin) => app.request(host + "/api/visitors", {
    method, headers: origin ? { Origin: origin } : {},
  }, env);
  const local = "http://127.0.0.1:8791";
  const site = "http://localhost:5173";
  const created = await request(local, "POST", site);
  assert.equal(created.headers.get("Access-Control-Allow-Origin"), site);
  assert.deepEqual(await created.json(), { number: 1, total: 1 });
  for (const host of [local, site]) {
    const read = await request(host, "GET");
    assert.equal(read.status, 200);
    assert.equal(read.headers.has("Access-Control-Allow-Origin"), false);
    assert.deepEqual(await read.json(), { total: 1 });
  }
  for (const method of ["POST", "OPTIONS"]) assert.equal((await request(local, method)).status, 403);
  assert.equal((await request(local, "GET", "https://other.example")).status, 403);
  assert.equal((await request("https://worker.example", "GET")).status, 403);
});
