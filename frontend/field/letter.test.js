import test from "node:test";
import assert from "node:assert/strict";
import { mountLetter } from "./letter.js";

for (const edited of [false, true]) {
  test(`reopening a pending letter protects against duplicates and ${edited ? "keeps edits" : "clears sent text"}`, async t => {
    const fields = new Map();
    const get = id => {
      if (!fields.has(id)) fields.set(id, {
        value: "", classList: { remove() {}, toggle() {}, contains: () => false },
        focus() {}, addEventListener() {}, setAttribute() {}, removeAttribute() {},
        showModal() { this.open = true; }, close() { this.open = false; },
        checkValidity: () => true,
      });
      return fields.get(id);
    };
    globalThis.document = { querySelector: get };
    t.after(() => { delete globalThis.document; });
    const form = get("#letter"), message = get("#letter-message");
    form.reset = () => { message.value = ""; };
    const pending = Promise.withResolvers();
    const send = t.mock.fn(() => pending.promise);
    const letter = mountLetter({ clear() {}, touch: {}, send });
    letter.open();
    message.value = "first";
    get("#letter-email").value = "a@example.com";
    const submit = () => form.onsubmit({ preventDefault() {} });
    const first = submit();
    get("#letter-cancel").onclick();
    letter.open();
    const duplicate = submit();
    if (edited) message.value = "second";
    pending.resolve();
    await Promise.all([first, duplicate]);
    assert.equal(send.mock.callCount(), 1);
    assert.equal(message.value, edited ? "second" : "");
    assert.equal(letter.isOpen, true);
  });
}
