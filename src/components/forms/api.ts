// Browser calls to the forms API. Errors come back as { error, errors? }.
export async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T & { error?: string; errors?: Record<string, string> }> {
  const r = await fetch(`/api/forms${path}`, { method: init?.method ?? (init?.body ? "POST" : "GET"), headers: init?.body ? { "content-type": "application/json" } : undefined, body: init?.body ? JSON.stringify(init.body) : undefined, cache: "no-store" });
  const j = await r.json().catch(() => ({ error: "Network error." }));
  return r.ok ? j : { ...j, error: j.error ?? `Request failed (${r.status}).` };
}

export async function uploadFormFile(slug: string, file: File) {
  if (file.size > 5 * 1024 * 1024) throw new Error("File must be under 5 MB.");
  const fd = new FormData();
  fd.append("file", file); fd.append("slug", slug);
  const r = await fetch("/api/forms/upload", { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Upload failed.");
  return j as { fileId: string; name: string };
}
