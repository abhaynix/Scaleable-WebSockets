import assert from "node:assert/strict";
import { test } from "node:test";
import { createMessage, parseMessage } from "./message";
import { createRateLimiter } from "./rate-limit";

test("creates a trimmed message with an id", () => {
  const m = createMessage({ username: " abhay ", message: " hi " });
  assert.ok(typeof m !== "string");
  assert.equal(m.username, "abhay");
  assert.equal(m.text, "hi");
  assert.ok(m.id);
});

test("rejects bad input", () => {
  for (const input of [undefined, null, 5, "hi", {}, { username: "a" }, { message: "hi" }]) {
    assert.equal(typeof createMessage(input), "string");
  }
  assert.equal(typeof createMessage({ username: "a", message: "x".repeat(1001) }), "string");
  assert.equal(typeof createMessage({ username: "a", message: "\u0000" }), "string");
});

test("parseMessage ignores invalid data", () => {
  assert.equal(parseMessage("not json"), null);
  assert.equal(parseMessage("null"), null);
  assert.equal(parseMessage('{"message":"old format"}'), null);
  const m = createMessage({ username: "a", message: "hi" });
  assert.deepEqual(parseMessage(JSON.stringify(m)), m);
});

test("rate limiter resets after the window", () => {
  let time = 0;
  const allow = createRateLimiter(2, 1000, () => time);
  assert.deepEqual([allow(), allow(), allow()], [true, true, false]);
  time = 1000;
  assert.equal(allow(), true);
});
