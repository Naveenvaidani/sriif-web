"use client";

// Door check-in: scan ticket QR codes with the phone/laptop camera (browser BarcodeDetector), or type the door code.
// Big colour result: green = valid (checked in now), amber = already in / unpaid / waitlist, red = invalid.
import { Camera, CameraOff, Keyboard } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { call } from "@/components/forms/api";
import { Button, cx, PageTitle } from "@/components/ui";
import type { FormDef } from "@/lib/forms";

type Result = { result: string; message: string; who?: { name: string; email: string; ticket: string; qty: number; form: string; payStatus: string } };
type Detector = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global { interface Window { BarcodeDetector?: new (o: { formats: string[] }) => Detector } }

function beep(ok: boolean) {
  try { const c = new AudioContext(); const o = c.createOscillator(); const g = c.createGain(); o.frequency.value = ok ? 880 : 220; g.gain.value = 0.1; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + (ok ? 0.15 : 0.4)); } catch { /* no audio */ }
}

function Scanner() {
  const formId = useSearchParams().get("id") ?? "";
  const [forms, setForms] = useState<FormDef[]>([]);
  const [fid, setFid] = useState(formId);
  const [cam, setCam] = useState(false);
  const [supported, setSupported] = useState(true);
  const [res, setRes] = useState<Result | null>(null);
  const [code, setCode] = useState("");
  const [log, setLog] = useState<(Result & { at: string })[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef({ v: "", t: 0 });
  const busy = useRef(false);
  useEffect(() => { call<{ forms: FormDef[] }>("").then((r) => setForms((r.forms ?? []).filter((f) => f.status !== "Draft"))); setSupported(typeof window !== "undefined" && !!window.BarcodeDetector); }, []); // eslint-disable-line react-hooks/set-state-in-effect

  const check = useCallback(async (body: { token?: string; code?: string }) => {
    if (busy.current) return; busy.current = true;
    const r = await call<Result>("/checkin", { body: { ...body, formId: fid || undefined } });
    busy.current = false;
    const out: Result = r.error ? { result: "Invalid", message: r.error } : r;
    setRes(out); beep(out.result === "Valid");
    setLog((l) => [{ ...out, at: new Date().toLocaleTimeString("en-IN") }, ...l].slice(0, 30));
  }, [fid]);

  useEffect(() => {
    if (!cam || !window.BarcodeDetector) return;
    let stop = false, stream: MediaStream | null = null;
    const det = new window.BarcodeDetector({ formats: ["qr_code"] });
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); } catch { setCam(false); alert("Camera not available. Allow camera access, or type the door code."); return; }
      if (!video.current) return;
      video.current.srcObject = stream; await video.current.play().catch(() => undefined);
      const tick = async () => {
        if (stop || !video.current) return;
        try { const codes = await det.detect(video.current); const v = codes[0]?.rawValue; const now = Date.now(); if (v && (v !== last.current.v || now - last.current.t > 4000)) { last.current = { v, t: now }; await check({ token: v }); } } catch { /* frame not ready */ }
        setTimeout(tick, 300);
      };
      void tick();
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [cam, check]);

  const color = !res ? "bg-slate-100 text-slate-500" : res.result === "Valid" ? "bg-emerald-500 text-white" : res.result === "Invalid" || res.result === "Cancelled" || res.result === "Wrong event" ? "bg-red-600 text-white" : "bg-amber-400 text-amber-950";
  return (
    <>
      <Link href="/admin/forms" className="mb-2 inline-block text-sm text-brand underline">← All forms</Link>
      <PageTitle title="Check-in scanner" sub="Scan ticket QR codes at the door. Each ticket checks in once." />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm font-medium">Event<select className="field min-w-64" value={fid} onChange={(e) => setFid(e.target.value)}><option value="">Any event</option>{forms.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</select></label>
        {supported ? <Button onClick={() => setCam(!cam)} variant={cam ? "outline" : "primary"}>{cam ? <><CameraOff size={16} aria-hidden />Stop camera</> : <><Camera size={16} aria-hidden />Start camera</>}</Button>
          : <p className="text-sm text-amber-800">This browser can&apos;t scan QR codes (use Chrome on Android/desktop). Type the door code instead.</p>}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <div className={cx("relative aspect-video overflow-hidden rounded-2xl bg-slate-900", !cam && "hidden")}><video ref={video} className="h-full w-full object-cover" muted playsInline /><div className="pointer-events-none absolute inset-[20%] rounded-2xl border-4 border-white/70" /></div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) { void check(code.includes(".") ? { token: code.trim() } : { code: code.trim() }); setCode(""); } }}>
            <label className="relative flex-1"><span className="sr-only">Door code</span><Keyboard size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input className="field pl-9 font-mono uppercase tracking-widest" maxLength={200} placeholder="Door code (8 characters)" value={code} onChange={(e) => setCode(e.target.value)} /></label>
            <Button type="submit" disabled={!code.trim() || (!fid && !code.includes("."))}>Check</Button>
          </form>
          {!fid && <p className="text-xs text-slate-500">Pick the event to check door codes. QR codes work for any event.</p>}
        </div>
        <div className={cx("flex min-h-56 flex-col items-center justify-center rounded-2xl p-6 text-center transition-colors", color)} role="status" aria-live="assertive">
          {res ? <><p className="text-3xl font-black uppercase tracking-wide">{res.result}</p><p className="mt-1">{res.message}</p>
            {res.who && <div className="mt-4"><p className="text-2xl font-bold">{res.who.name}</p><p className="opacity-90">{res.who.ticket}{res.who.qty > 1 && ` × ${res.who.qty}`} · {res.who.form}</p></div>}</> : <p>Scan a ticket or enter a door code</p>}
        </div>
      </div>
      {log.length > 0 && <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4"><p className="mb-2 font-semibold">Recent scans</p><ul className="divide-y divide-slate-100 text-sm">{log.map((l, i) => <li key={i} className="flex gap-3 py-1.5"><span className="w-20 text-slate-500">{l.at}</span><b className={l.result === "Valid" ? "text-emerald-700" : l.result === "Invalid" ? "text-red-700" : "text-amber-700"}>{l.result}</b><span className="truncate">{l.who?.name ?? l.message}</span></li>)}</ul></div>}
    </>
  );
}
export default function Page() { return <Suspense><Scanner /></Suspense>; }
