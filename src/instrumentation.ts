// Background tasks for the Node server: scheduled and automatic posts for forms and events, every minute.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const { runDueJobs } = await import("./server/jobs");
  const g = globalThis as { __sriifJobs?: ReturnType<typeof setInterval> };
  if (g.__sriifJobs) clearInterval(g.__sriifJobs);
  g.__sriifJobs = setInterval(() => { void runDueJobs(); }, 60_000);
  setTimeout(() => { void runDueJobs(); }, 5_000);
}
