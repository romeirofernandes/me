import { test } from "node:test";
import assert from "node:assert/strict";
import { RoomClient } from "./client.js";
import { mountRooms } from "./ui.js";

function rejoin(t) {
  let client;
  t.mock.method(RoomClient.prototype, "connect", function () { client = this; });
  const nodes = [];
  function element(tag, textContent = "") {
    const node = {
      tag, textContent, isConnected: true, classList: { add() {} },
      addEventListener(type, fn) { this[type] = fn; },
      setAttribute(key, value) { this[key] = value; },
      append(child) { child.parentElement = this; },
      prepend() {}, select() {},
      getContext: () => ({ drawImage() {}, fillRect() {}, fillText() {}, measureText: () => ({ width: 20 }) }),
      toBlob: fn => fn(new Blob()),
    };
    nodes.push(node);
    return node;
  }
  const ids = new Map();
  const globals = {
    document: {
      createElement: element,
      getElementById(id) {
        if (!ids.has(id)) ids.set(id, element(id));
        return ids.get(id);
      },
    },
    sessionStorage: { getItem: () => JSON.stringify({ token: "resume", code: "ABC123", name: "Ace" }), removeItem() {} },
    history: { replaceState() {} },
    location: new URL("https://example.org/maverick/"),
    matchMedia: () => ({ matches: false }),
    navigator: { canShare: () => true, share: async () => { throw Error("Sharing denied"); } },
  };
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key]);
  }
  const panel = element("dialog");
  const closePanel = () => { panel.open = false; panel.close(); };
  const rooms = mountRooms({
    panel, element, closePanel, world: { width: 320, height: 200 }, start() {}, stop() {},
    openPanel(title) { panel.title = title; panel.open = true; },
  });
  rooms.boot();
  assert.equal(panel.title, "Rejoining room");
  return { panel, closePanel, rooms, client, nodes, find: label => nodes.find(n => n.textContent === label) };
}

test("dismissing a pending rejoin keeps the lobby closed", t => {
  const { panel, closePanel, client } = rejoin(t);
  closePanel();
  assert.ok(client.closed);
  assert.equal(panel.open, false);
});

test("failed invite copies reuse one field and failed sharing preserves the flight record", async t => {
  const { client, rooms, nodes, find, closePanel } = rejoin(t);
  client.id = "pilot";
  client.onEvent("ready");
  rooms.open();
  await find("Copy invite").onclick();
  await find("Copy invite").onclick();
  assert.equal(nodes.filter(n => n.tag === "input").length, 1);
  assert.equal(nodes.find(n => n.tag === "input").value, "https://example.org/maverick/?room=ABC123");
  client.score = 2;
  client.finish();
  await Promise.resolve();
  await find("Share snapshot").onclick();
  assert.ok(find("Ace · 2 takedowns"));
  assert.match(nodes.find(n => n.role === "status").textContent, /Save PNG/);
  closePanel();
});
