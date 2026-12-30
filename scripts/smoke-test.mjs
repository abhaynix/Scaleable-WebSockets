// End-to-end check of the running Docker stack. Run: node scripts/smoke-test.mjs
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { io } from "socket.io-client";

const URL = process.env.APP_URL || "http://localhost:3000";
const sh = (cmd) => execSync(cmd, { encoding: "utf-8" }).trim();
const sql = (query) => sh(`docker compose exec -T postgres psql -U chat -d chat -tAc "${query}"`);

async function connect() {
  const socket = io(URL, { transports: ["websocket"], forceNew: true });
  socket.received = [];
  socket.on("message", (raw) => socket.received.push(JSON.parse(raw)));
  await new Promise((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return socket;
}

const send = (socket, payload) => socket.timeout(10000).emitWithAck("event:message", payload);

async function waitFor(check, label, timeoutMs = 90000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await check()) return;
    await sleep(1000);
  }
  throw new Error(`Timed out: ${label}`);
}

const page = await fetch(URL);
assert.equal(page.status, 200, "web page loads");

// Several clients, so that they are spread across the server copies.
const clients = await Promise.all(Array.from({ length: 6 }, connect));
const text = `hello-${Date.now()}`;
assert.deepEqual(await send(clients[0], { username: "ci", message: text }), { ok: true });
await sleep(3000);
for (const c of clients) {
  assert.equal(c.received.filter((m) => m.text === text).length, 1, "each client gets it once");
}
console.log("ok - delivered exactly once to every client");

const count = (t) => Number(sql(`SELECT count(*) FROM messages WHERE text = '${t}'`));
await waitFor(() => count(text) > 0, "message saved");
await sleep(2000);
assert.equal(count(text), 1);
console.log("ok - saved exactly once");

const history = await clients[1].timeout(10000).emitWithAck("event:history");
assert.ok(history.messages.some((m) => m.text === text && m.username === "ci"));
console.log("ok - history returns it");

clients[2].emit("event:message");
clients[2].emit("event:message", null);
clients[2].emit("event:history", "not a function");
assert.equal((await send(clients[2], { username: "ci", message: "  " })).ok, false);
assert.equal((await send(clients[2], { username: "ci", message: "still alive" })).ok, true);
console.log("ok - bad input does not crash the server");

sh("docker compose stop postgres");
const offline = `db-down-${Date.now()}`;
assert.equal((await send(clients[3], { username: "ci", message: offline })).ok, true);
await sleep(15000);
sh("docker compose start postgres");
await waitFor(() => {
  try {
    return count(offline) === 1;
  } catch {
    return false;
  }
}, "message saved after database came back", 150000);
console.log("ok - message survives a database outage");

clients.forEach((c) => c.disconnect());
