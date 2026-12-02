import "server-only";
import { lockWrites } from "./redis";

// One write at a time: in this process through the promise chain, across server instances through the Redis lock.
// Every route that loads, changes and persists the database must go through here.
let queue: Promise<unknown> = Promise.resolve();

export function serialWrite<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const release = await lockWrites();
    try { return await fn(); } finally { await release?.(); }
  });
  queue = run.catch(() => undefined);
  return run;
}
