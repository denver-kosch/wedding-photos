import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const source = await readFile(new URL("./worker.mjs", import.meta.url), "utf8");

test("checks, incident deduplication, recovery, and wedding-day scheduling", async () => {
  const messages = [];
  let time = Date.parse("2026-12-24T12:00:00Z");
  let saved;
  let frontend = true;
  let backend = null;
  const env = {
    TOKEN: "test-only", TO: "test@example.invalid",
    STATE: {
      get: async () => saved && JSON.parse(saved),
      put: async (key, value) => { assert.equal(key, "health"); saved = value; },
    },
    MAIL: { send: async message => messages.push(message.body) },
  };
  const monitor = runInNewContext(
    source.replace(/^import .*;/, "").replace("export default", "result ="),
    {
      crypto: webcrypto, AbortSignal, console: { log() {} },
      EmailMessage: class {
        constructor(from, to, body) { assert.equal(to, env.TO); this.body = body; }
      },
      fetch: async (url, opts) => {
        if (url.endsWith("/api/health")) {
          assert.equal(opts.headers.Authorization, "Bearer test-only");
          return backend ? Response.json(backend) : new Response(null, { status: 404 });
        }
        assert.equal(opts.headers.Authorization, undefined);
        return new Response(frontend ? '<input name="photos"><button type="submit">' : 'unavailable');
      },
    }
  );
  const regular = "*/30 * * * *";
  async function tick(expected) {
    time += 300000;
    await monitor.scheduled({ scheduledTime: time, cron: regular }, env);
    assert.equal(messages.length, expected);
  }
  await tick(1);
  assert.match(messages[0], /Monitor test/);
  frontend = false;
  await tick(1);
  await tick(2);
  await tick(2);
  assert.match(messages[1], /DOWN - Public/);
  frontend = true;
  await tick(3);
  assert.match(messages[2], /RECOVERED/);
  backend = { version: 1, database: true, immich: true, uploadKey: true, galleryKey: true, album: true, lastFailure: 0 };
  await tick(4);
  assert.equal(JSON.parse(saved).active, true);
  backend.immich = false;
  await tick(4);
  await tick(5);
  await tick(5);
  assert.match(messages[4], /DOWN - Immich server/);
  backend.immich = true;
  await tick(6);
  backend.lastFailure = time;
  await tick(7);
  await tick(7);
  assert.match(messages[6], /guest upload/);
  backend = null;
  await tick(7);
  await tick(8);
  assert.match(messages[7], /DOWN - Health endpoint/);
  await monitor.scheduled({scheduledTime: Date.parse("2027-04-16T04:00Z"), cron:"*/10 * 16,17 4 *"},env);
  time=Date.parse("2027-04-16T04:00Z");
  assert.equal(JSON.parse(saved).time,time);
  frontend=false;
  const wedding = Date.parse("2027-04-17T04:00Z");
  await monitor.scheduled({ scheduledTime: wedding, cron: regular }, env);
  assert.equal(JSON.parse(saved).time, time);
  await monitor.scheduled({ scheduledTime: wedding, cron: "* * 17,18 4 *" }, env);
  assert.equal(JSON.parse(saved).time, wedding);
  assert.match(messages.at(-1),/Wedding day incident/);
  assert.match(messages.at(-1),/DOWN - Public/);
});
