import { EmailMessage } from "cloudflare:email";

const site = "https://wedding.denverandkylan.com";
const from = "monitor@denverandkylan.com";
const labels = {
  frontend: "Public upload form or tunnel",
  endpoint: "Health endpoint",
  database: "PostgreSQL submissions",
  immich: "Immich server",
  uploadKey: "Immich upload permissions",
  galleryKey: "Immich gallery permissions",
  album: "Wedding album access"
};

async function probe(path, headers = {}) {
  try {
    const r = await fetch(site + path, {
      redirect: "manual", headers: { ...headers, "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(9000), cf: { cacheTtl: 0 }
    });
    if (!path) {
      const html = await r.text();
      return r.status === 200 && /<input[^>]*name="photos"/i.test(html) &&
        /<button[^>]*type="submit"/i.test(html);
    }
    if (r.status === 404) return "absent";
    if (![200,503].includes(r.status)) return null;
    const data = await r.json();
    return data.version === 1 && ["database","immich","uploadKey","album","galleryKey"]
      .every(k => typeof data[k] === "boolean") && Number.isFinite(data.lastFailure) ? data : null;
  } catch { return path ? null : false; }
}

async function notify(env, title, lines, now) {
  const subject = "Wedding Photos - " + title;
  const body = [...lines, "", new Date(now).toISOString(), site].join("\r\n");
  const raw = ["From: Wedding monitor <" + from + ">", "To: " + env.TO,
    "Date: " + new Date(now).toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@denverandkylan.com>",
    "Subject: " + subject, "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "", body].join("\r\n");
  await env.MAIL.send(new EmailMessage(from, env.TO, raw));
}

export default {
  async scheduled(event, env) {
    const now = event.scheduledTime;
    const wedding = now >= Date.parse("2027-04-17T04:00Z") && now < Date.parse("2027-04-18T04:00Z");
    const eve = now >= Date.parse("2027-04-16T04:00Z") && now < Date.parse("2027-04-17T04:00Z");
    const expected = wedding ? "* * 17,18 4 *" : eve ? "*/10 * 16,17 4 *" : "*/30 * * * *";
    if (event.cron !== expected && !(event.cron === "*/5 * * * *" && !eve && !wedding && now % 1800000 < 60000)) return;
    const state = await env.STATE.get("health", "json") || { checks:{}, lastFailure:0 };
    if (state.time >= now) return;
    const [frontend, data] = await Promise.all([probe(""), probe("/api/health", { Authorization: "Bearer " + env.TOKEN })]);
    const valid = !!data && data !== "absent";
    const activated = !state.active && valid;
    if (valid) state.active = true;
    const values = { frontend };
    if (state.active || data !== "absent") values.endpoint = valid;
    if (valid) {
      values.database = data.database;
      values.immich = data.immich;
      if (data.immich) {
        values.uploadKey = data.uploadKey;
        values.galleryKey = data.galleryKey;
        values.album = data.album;
      }
    }
    const changes = [];
    for (const [key, ok] of Object.entries(values)) {
      const c = state.checks[key] ||= { failures:0, down:false };
      c.failures = ok ? 0 : c.failures + 1;
      if ((!c.down || (wedding && !state.wedding)) && c.failures >= (wedding ? 1 : 2)) {
        c.down = true;
        changes.push("DOWN - " + labels[key]);
      } else if (c.down && ok) {
        c.down = false;
        changes.push("RECOVERED - " + labels[key]);
      }
    }
    if (valid && data.database && data.lastFailure > state.lastFailure) {
      if (data.lastFailure >= (state.started || now)) changes.push("A guest upload failed or partially failed. Check submission_assets in Prisma Studio.");
      state.lastFailure = data.lastFailure;
    }
    state.started ||= now;
    state.wedding = wedding;
    state.time = now;
    state.latest = values;
    const pending = state.active ? "Backend checks activated." : "Waiting for the health endpoint deployment.";
    if (env.MAIL && (!state.sent || activated || changes.length)) {
      const title = changes.length ? (changes.every(c=>c.startsWith("RECOVERED")) ? "Recovery" : "Alert") :
        state.sent ? "Backend checks activated" : "Monitor test";
      await notify(env, wedding && title === "Alert" ? "Wedding day incident" : title, [...changes, pending, ...Object.entries(values).map(([k,v])=> labels[k] + (v ? " OK" : " FAILED"))], now);
      state.sent = true;
    }
    console.log(JSON.stringify({now, pending, values, changes}));
    await env.STATE.put("health", JSON.stringify(state));
  }
};
