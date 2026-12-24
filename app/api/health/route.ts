import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "../../lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fingerprint = Buffer.from("d77951f7d53f4420ce4de2e2df54b3259b33ed2732dab7626e4aa2c4af86fd9a", "hex");
const headers = { "Cache-Control": "private, no-store" };

async function bounded<T>(work: Promise<T>, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work, new Promise<T>(resolve => {
      timer = setTimeout(() => resolve(fallback), 5000);
    })]);
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

async function database() {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const failed = await prisma.submission.findFirst({
    where: { status: { in: ["FAILED", "PARTIAL"] }, completedAt: { gte: since } },
    select: { completedAt: true }, orderBy: { completedAt: "desc" },
  });
  return { database: true, lastFailure: failed?.completedAt?.getTime() ?? 0 };
}

async function immich(path: string, key?: string) {
  const base = process.env.IMMICH_URL?.replace(/\/+$/, "");
  if (!base) throw new Error("Missing Immich URL");
  const response = await fetch(base + path, {
    headers: key ? { "x-api-key": key } : {},
    signal: AbortSignal.timeout(4000), redirect: "error", cache: "no-store",
  });
  if (!response.ok) throw new Error("Immich check failed");
  return response.json();
}

async function media() {
  if ((await immich("/server/ping")).res !== "pong") throw new Error("Ping failed");
  const key = process.env.IMMICH_API_KEY;
  const id = process.env.IMMICH_ALBUM_ID;
  const gallery = process.env.IMMICH_GALLERY_KEY;
  const [uploadKey, album, galleryKey] = await Promise.all([
    key ? immich("/api-keys/me", key).then(({ permissions: p }) =>
      Array.isArray(p) && (p.includes("all") || (p.includes("asset.upload") && p.includes("albumAsset.create")))
    ).catch(() => false) : false,
    id && key ? immich("/albums/" + encodeURIComponent(id) + "?withoutAssets=true", key)
      .then(a => a.id === id).catch(() => false) : false,
    gallery ? immich("/api-keys/me", gallery).then(({ permissions: p }) =>
      Array.isArray(p) && (p.includes("all") || p.includes("asset.download"))
    ).catch(() => false) : false,
  ]);
  return { immich: true, uploadKey, album, galleryKey };
}

export async function GET(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ") ||
      !timingSafeEqual(createHash("sha256").update(auth.slice(7)).digest(), fingerprint)) {
    return new Response(null, { status: 404, headers });
  }
  const [db, storage] = await Promise.all([
    bounded(database(), { database: false, lastFailure: 0 }),
    bounded(media(), { immich: false, uploadKey: false, album: false, galleryKey: false }),
  ]);
  const ok = db.database && Object.values(storage).every(Boolean);
  return Response.json({ version: 1, ...db, ...storage }, { status: ok ? 200 : 503, headers });
}
