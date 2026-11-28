import "server-only";
// Optional Redis: caches the DB snapshot, shares rate limits and a write lock across server instances.
// Postgres stays the source of truth. Without REDIS_URL, or while Redis is down, callers fall back to Postgres
// and in-process limits, so the site keeps working.
import { createClient } from "redis";

const SNAP = "sriif:db:snapshot", VER = "sriif:db:version", LOCK = "sriif:db:write-lock";
const make = (url: string) => createClient({ url, socket: { connectTimeout: 2000, reconnectStrategy: (n: number) => Math.min(n * 200, 5000) } });
type Client = ReturnType<typeof make>;
const g = globalThis as unknown as { sriifRedis?: Promise<Client | null> };

export function redis(): Promise<Client | null> {
  const url = process.env.REDIS_URL;
  if (!url) return Promise.resolve(null);
  g.sriifRedis ??= (async () => {
    const c = make(url);
    c.on("error", (e) => console.error("[redis]", e.message));
    // Saves made while disconnected never reached the cache, so start fresh on every (re)connect.
    c.on("ready", () => { c.multi().incr(VER).del(SNAP).exec().catch(() => undefined); });
    try {
      await Promise.race([c.connect(), new Promise((_, no) => setTimeout(() => no(new Error("connect timeout")), 2000))]);
      return c;
    } catch (e) {
      console.error("[redis] unavailable, using Postgres only:", (e as Error).message);
      try { c.destroy(); } catch { /* never connected */ }
      setTimeout(() => { g.sriifRedis = undefined; }, 30_000); // try again later
      return null;
    }
  })();
  return g.sriifRedis.then((c) => (c?.isReady ? c : null));
}

/** Run a Redis call; any Redis failure returns `fallback` instead of failing the request. */
export async function tryRedis<T>(fn: (c: Client) => Promise<T>, fallback: T): Promise<T> {
  const c = await redis();
  if (!c) return fallback;
  try { return await fn(c); } catch (e) { console.error("[redis]", (e as Error).message); return fallback; }
}

const TTL_S = 600;

export const readSnapshot = () => tryRedis(async (c) => { const s = await c.get(SNAP); return s ? (JSON.parse(s) as unknown) : null; }, null);
export const snapshotVersion = () => tryRedis((c) => c.get(VER), null);

/** Store a snapshot read from Postgres only if no write happened since `ver` was read (avoids caching stale data). */
export const cacheIfUnchanged = (json: string, ver: string | null) => tryRedis((c) => c.eval(
  "if redis.call('GET', KEYS[2]) == ARGV[2] or (ARGV[2] == '' and redis.call('EXISTS', KEYS[2]) == 0) then return redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[3]) end return 0",
  { keys: [SNAP, VER], arguments: [json, ver ?? "", String(TTL_S)] }), null);

/** After a write: bump the version and store the fresh snapshot in one step. */
export const cacheAfterWrite = (json: string) => tryRedis((c) => c.multi().incr(VER).set(SNAP, json, { expiration: { type: "EX", value: TTL_S } }).exec(), null);

/** Cluster-wide write lock. Returns a release function, or null when Redis is not available. */
export async function lockWrites(): Promise<(() => Promise<void>) | null> {
  const c = await redis();
  if (!c) return null;
  const token = crypto.randomUUID();
  for (let i = 0; i < 100; i++) {
    try {
      if (await c.set(LOCK, token, { expiration: { type: "PX", value: 15_000 }, condition: "NX" })) {
        return async () => { await tryRedis((r) => r.eval("if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end return 0", { keys: [LOCK], arguments: [token] }), null); };
      }
    } catch { return null; }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Timed out waiting for the write lock.");
}

/** Drop the cached snapshot (after writing to Postgres outside the app, e.g. seeding). */
export const clearDbCache = () => tryRedis((c) => c.multi().incr(VER).del(SNAP).exec(), null);

/** Fixed-window counter; null when Redis is not available. */
export const hitCount = (key: string, windowMs: number) => tryRedis(async (c) => {
  const k = `sriif:rl:${key}`;
  const [n] = await c.multi().incr(k).pExpire(k, windowMs, "NX").exec();
  return Number(n);
}, null);
