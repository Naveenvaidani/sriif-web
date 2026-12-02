"use client";

// A registrant's ticket (/ticket?t=token): QR code for the door, status, UPI payment with reference, calendar, print.
import { CalendarPlus, CheckCircle2, Clock, MapPin, Printer, Ticket as TicketIcon } from "lucide-react";
import QRCode from "qrcode";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { inr } from "@/lib/store";
import { Badge, Button, Field } from "../ui";
import { call } from "./api";

type T = {
  name: string; email: string; status: string; payStatus: string; amount: number; qty: number; ticket: string; at: string; checkedInAt: string | null; door: string; utr: string; upi: string; payee: string;
  form: { title: string; kind: string; slug: string; theme: string; confirmation: string; event: { start: string; end: string; venue: string; mode: string; link: string } | null };
};

const ics = (t: T) => {
  const e = t.form.event!; const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SRIIF//Events//EN", "BEGIN:VEVENT", `UID:${t.door}@sriif-events`, `DTSTAMP:${f(new Date().toISOString())}`, `DTSTART:${f(e.start)}`, `DTEND:${f(e.end || e.start)}`, `SUMMARY:${t.form.title}`, `LOCATION:${e.venue}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"))}`;
};

export function TicketView() {
  const sp = useSearchParams();
  const token = sp.get("t") ?? "";
  const fresh = sp.get("new") === "1";
  const [t, setT] = useState<T | null>(null);
  const [err, setErr] = useState("");
  const [qr, setQr] = useState("");
  const [payQr, setPayQr] = useState("");
  const [utr, setUtr] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => call<T>(`/ticket?t=${encodeURIComponent(token)}`).then((r) => (r.error ? setErr(r.error) : setT(r)));
  useEffect(() => { if (token) void load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!t) return; QRCode.toDataURL(`${location.origin}/ticket?t=${encodeURIComponent(token)}`, { margin: 1, width: 260, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr("")); if (t.upi) QRCode.toDataURL(t.upi, { margin: 1, width: 200 }).then(setPayQr).catch(() => setPayQr("")); }, [t, token]);

  if (err) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl font-bold">{err}</h1><p className="mt-2 text-slate-600">Open the link from your confirmation again.</p></div>;
  if (!t) return <div className="p-10 text-center text-slate-500">Loading…</div>;
  const ok = t.status === "Confirmed" && (t.amount === 0 || t.payStatus === "Paid");
  const ev = t.form.event;
  return (
    <div className="bg-slate-50 px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto grid max-w-3xl gap-5">
        {fresh && <p className="no-print flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-900"><CheckCircle2 size={20} aria-hidden />{t.form.confirmation || "Thank you! Your response has been recorded."} Bookmark this page: it is your ticket.</p>}
        <article className="overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-slate-200 print:shadow-none">
          <div className="px-6 py-5 text-white" style={{ background: `linear-gradient(135deg, ${t.form.theme}, #071F3A)` }}>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80"><TicketIcon size={14} aria-hidden />{t.form.kind === "event" ? "Event ticket" : "Registration"} · SRIIF</p>
            <h1 className="mt-1 text-2xl font-bold">{t.form.title}</h1>
            {ev?.start && <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/90"><span className="flex items-center gap-1"><Clock size={14} aria-hidden />{new Date(ev.start).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>{ev.venue && ev.mode !== "Online" && <span className="flex items-center gap-1"><MapPin size={14} aria-hidden />{ev.venue}</span>}</p>}
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div className="col-span-2"><dt className="text-xs text-slate-500">Name</dt><dd className="text-lg font-semibold">{t.name || "—"}</dd></div>
              <div><dt className="text-xs text-slate-500">Email</dt><dd className="break-all">{t.email}</dd></div>
              {t.ticket && <div><dt className="text-xs text-slate-500">Ticket</dt><dd>{t.ticket}{t.qty > 1 && ` × ${t.qty}`}</dd></div>}
              <div><dt className="text-xs text-slate-500">Status</dt><dd><Badge tone={t.status === "Confirmed" ? "green" : t.status === "Cancelled" ? "red" : "amber"}>{t.status}</Badge></dd></div>
              {t.amount > 0 && <div><dt className="text-xs text-slate-500">Payment</dt><dd><Badge tone={t.payStatus === "Paid" ? "green" : "amber"}>{t.payStatus}</Badge> {inr(t.amount)}</dd></div>}
              <div><dt className="text-xs text-slate-500">Door code</dt><dd className="font-mono text-lg font-bold tracking-widest">{t.door}</dd></div>
              {t.checkedInAt && <div><dt className="text-xs text-slate-500">Checked in</dt><dd>{t.checkedInAt}</dd></div>}
            </dl>
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- generated QR */}
              {qr && <img src={qr} alt="Ticket QR code" width={200} height={200} className={ok ? "" : "opacity-30"} />}
              <p className="mt-1 text-xs text-slate-500">{ok ? "Show this at the entrance" : t.status === "Waitlist" ? "You're on the waitlist" : t.status === "Pending approval" ? "Waiting for SRIIF approval" : t.amount > 0 && t.payStatus !== "Paid" ? "Valid after payment is confirmed" : ""}</p>
            </div>
          </div>
          <div className="no-print flex flex-wrap gap-2 border-t border-dashed border-slate-200 px-6 py-4">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer size={14} aria-hidden />Print / save PDF</Button>
            {ev?.start && <a href={ics(t)} download="sriif-event.ics" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold"><CalendarPlus size={14} aria-hidden />Add to calendar</a>}
            {ev?.link && ok && <a href={ev.link} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-3 text-xs font-semibold text-white">Join online</a>}
          </div>
        </article>
        {t.amount > 0 && t.payStatus === "Pending" && <section className="no-print rounded-2xl border border-amber-200 bg-white p-6">
          <h2 className="text-lg font-bold">Pay {inr(t.amount)} to confirm</h2>
          {t.upi ? <div className="mt-3 grid items-center gap-4 sm:grid-cols-[auto_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated QR */}
            {payQr && <img src={payQr} alt={`UPI QR to pay ${inr(t.amount)} to ${t.payee}`} width={170} height={170} className="rounded-lg border border-slate-200" />}
            <div className="text-sm text-slate-600"><p>Scan with any UPI app, or <a className="font-semibold text-brand underline" href={t.upi}>open your UPI app</a> on this phone. Then enter the 12-digit UPI reference below.</p></div>
          </div> : <p className="mt-2 text-sm text-slate-600">SRIIF will share payment details by email.</p>}
          <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await call(`/ticket`, { body: { t: token, utr } }); if (r.error) setMsg(r.error); else { setMsg("Thanks! SRIIF will verify your payment."); void load(); } }}>
            <Field label="UPI reference / UTR" className="min-w-60 flex-1"><input className="field font-mono" maxLength={30} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))} /></Field>
            <Button type="submit" disabled={!/^[A-Za-z0-9]{6,30}$/.test(utr)}>I have paid</Button>
          </form>
          {msg && <p className="mt-2 text-sm text-slate-700" role="status">{msg}</p>}
        </section>}
        {t.payStatus === "Verifying" && <p className="no-print rounded-xl bg-sky-50 p-4 text-sm text-sky-900">Payment reference {t.utr} received. SRIIF is verifying it; your QR becomes valid once it is confirmed.</p>}
      </div>
    </div>
  );
}
