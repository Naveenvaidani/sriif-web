"use client";

// What an incubated startup sees about its dues: a reminder banner, ways to pay and the optional autopay set-up.
// Payments are never marked paid from the browser: a UTR or a gateway alert puts the due in "Verifying" until
// SRIIF (or the gateway's reconciled webhook) confirms it.
import { AlertTriangle, CheckCircle2, CreditCard, Landmark, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { docNo, monthLabel, orderIdFor, outstanding, settings, upiUri } from "@/lib/billing";
import { fmtDate, inr, useStore } from "@/lib/store";
import type { Autopay, Invoice, Startup } from "@/lib/types";
import { Badge, Button, Card, cx, Field, Modal } from "./ui";

type YoupiResponse = { status?: string; utr?: string; order_id?: string };
declare global {
  interface Window { Youpi?: { pay: (o: { order_id: string; amount: number; currency: "INR"; name: string; description: string; handler: (r: YoupiResponse) => void; onClose?: () => void }) => void } }
}

/** Reminder strip with every unpaid due by month name. Shown on the portal dashboard and the billing page. */
export function DuesBanner({ s, compact, onPay }: { s: Startup; compact?: boolean; onPay?: (id: string) => void }) {
  const { db, day } = useStore();
  if (!day) return null;
  const out = outstanding(db.cms.billing, s, day).filter((o) => o.state !== "Verifying");
  if (!out.length) return null;
  const late = out.filter((o) => o.late > 0);
  const total = out.reduce((a, o) => a + o.balance, 0);
  return (
    <div className={cx("rounded-xl border p-4 text-sm", late.length ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-900")} role={late.length ? "alert" : "status"}>
      <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} aria-hidden />{late.length ? `${late.length} overdue payment(s)` : "Payment due"} · {inr(total)}</p>
      {!compact && <ul className="mt-2 grid gap-1">
        {out.map((o) => <li key={o.i.id} className="flex flex-wrap items-center gap-2"><span className="flex-1">{o.i.title || o.i.period}: <b>{inr(o.balance)}</b> {o.late ? <span className="font-semibold">· {o.late} days overdue (was due {fmtDate(o.i.due)})</span> : <>· due {fmtDate(o.i.due)}</>}</span>{onPay && <Button size="sm" onClick={() => onPay(o.i.id)}>Pay {inr(o.balance)}</Button>}</li>)}
      </ul>}
      {compact && <p className="mt-1 flex flex-wrap items-center gap-3">{out.map((o) => o.i.title || o.i.period).join(", ")}.<a href="/portal/invoices/" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-dark">Pay now</a></p>}
    </div>
  );
}

/** Load the gateway's checkout script once (only from the https address SRIIF configured). */
function useYoupi(url: string, key: string, enabled: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled || !/^https:\/\/[\w.-]+(:\d+)?$/.test(url)) return;
    if (window.Youpi) { setReady(true); return; } // eslint-disable-line react-hooks/set-state-in-effect
    const el = document.createElement("script");
    el.src = `${url}/youpi.js`;
    el.async = true;
    el.dataset.youpiKey = key;
    el.dataset.currency = "INR";
    el.onload = () => setReady(!!window.Youpi);
    document.head.appendChild(el);
  }, [url, key, enabled]);
  return ready;
}

/** Pay one due: online through the gateway (if SRIIF set one up), UPI app / QR, or bank transfer with the UTR. */
export function PayModal({ s, i, balance, onClose, onSubmitUtr }: { s: Startup; i: Invoice; balance: number; onClose: () => void; onSubmitUtr: (utr: string) => void }) {
  const { db } = useStore();
  const b = db.cms.billing;
  const gw = b.gateway;
  const online = gw?.provider === "YouPI" && !!gw.url && !!gw.key;
  const [tab, setTab] = useState<"online" | "upi" | "bank">(online ? "online" : "upi");
  const [utr, setUtr] = useState("");
  const [qr, setQr] = useState("");
  const [note, setNote] = useState("");
  const ready = useYoupi(gw?.url ?? "", gw?.key ?? "", online);
  const ref = `${s.id}-${i.id}`.slice(0, 35);
  const link = b.bank.upi ? upiUri(b, balance, `${s.name.slice(0, 20)} ${i.title || i.period}`, ref) : "";
  useEffect(() => { if (link) QRCode.toDataURL(link, { margin: 1, width: 220 }).then(setQr).catch(() => setQr("")); }, [link]);
  const utrOk = /^[A-Za-z0-9]{6,30}$/.test(utr.trim());

  const payOnline = () => {
    if (!window.Youpi) return setNote("The payment page could not be loaded. Try UPI or bank transfer instead.");
    window.Youpi.pay({
      order_id: orderIdFor(s.id, i.id), amount: Math.round(balance * 100) / 100, currency: "INR", name: b.legalName, description: `${s.name}: ${i.title || i.period}`,
      handler: (r) => {
        // Browser callbacks do not prove payment; the server webhook confirms it. Keep the UTR for SRIIF to match.
        if (r.utr && /^[A-Za-z0-9]{6,30}$/.test(r.utr)) onSubmitUtr(r.utr);
        setNote("Thank you. Your payment is being verified; the receipt appears here once it is confirmed.");
      },
      onClose: () => undefined,
    });
  };

  return (
    <Modal open onClose={onClose} title={`Pay ${i.title || i.period}`}>
      <div className="grid gap-4 text-sm">
        <p className="text-base">Amount: <b>{inr(balance)}</b> <span className="text-slate-500">(incl. GST) · due {fmtDate(i.due)}</span></p>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
          <TabBtn on={tab === "online"} onClick={() => setTab("online")}><CreditCard size={16} aria-hidden />Pay online</TabBtn>
          <TabBtn on={tab === "upi"} onClick={() => setTab("upi")}><QrCode size={16} aria-hidden />UPI</TabBtn>
          <TabBtn on={tab === "bank"} onClick={() => setTab("bank")}><Landmark size={16} aria-hidden />Bank transfer</TabBtn>
        </div>
        {tab === "online" && !online && <div className="grid gap-2 rounded-lg bg-surface p-3">
          <p className="font-semibold">Online payment is not switched on yet.</p>
          <p className="text-slate-600">SRIIF is setting up its YouPI payment gateway. Until then, pay with UPI or bank transfer and submit the reference; it is the same payment.</p>
          <Button variant="outline" onClick={() => setTab("upi")}>Pay with UPI instead</Button>
        </div>}
        {tab === "online" && online && <div className="grid gap-3">
          <p>Pay securely with any UPI app through SRIIF&apos;s payment page. Your due is marked paid once the payment is confirmed with the bank.</p>
          <Button onClick={payOnline} disabled={!ready}>{ready ? `Pay ${inr(balance)} online` : "Loading payment page…"}</Button>
        </div>}
        {tab === "upi" && (b.bank.upi ? <div className="grid justify-items-center gap-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
          {qr && <img src={qr} alt={`UPI QR code to pay ${inr(balance)} to ${b.legalName}`} width={220} height={220} className="rounded-lg border border-slate-200" />}
          <p>Scan with any UPI app, or <a className="font-semibold text-brand underline" href={link}>open your UPI app</a> on this phone. UPI ID: <b>{b.bank.upi}</b></p>
          <p className="text-xs text-slate-500">The amount and reference are filled in. After paying, enter the UTR below.</p>
        </div> : <p className="rounded-lg bg-surface p-3">SRIIF has not added a UPI ID yet. Use bank transfer.</p>)}
        {tab === "bank" && <div className="rounded-lg bg-surface p-3">{b.bank.account ? <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-slate-500">Account name</dt><dd>{b.legalName}</dd><dt className="text-slate-500">Bank</dt><dd>{b.bank.name}{b.bank.branch && `, ${b.bank.branch}`}</dd>
          <dt className="text-slate-500">Account no.</dt><dd className="font-mono">{b.bank.account}</dd><dt className="text-slate-500">IFSC</dt><dd className="font-mono">{b.bank.ifsc}</dd>
          <dt className="text-slate-500">Reference</dt><dd className="font-mono">{ref}</dd></dl> : "SRIIF will add bank details soon. Contact the SRIIF office."}</div>}
        {tab !== "online" && <div className="grid gap-2 border-t border-slate-100 pt-3">
          <Field label="UTR / transaction reference" hint="12-digit UPI reference or bank UTR, from your payment app or bank"><input className="field font-mono" maxLength={30} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))} /></Field>
          <Button disabled={!utrOk} onClick={() => { onSubmitUtr(utr.trim()); onClose(); }}>I have paid: submit reference</Button>
          <p className="text-xs text-slate-500">SRIIF matches it with the bank statement, then your tax invoice and receipt appear here.</p>
        </div>}
        {note && <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800" role="status">{note}</p>}
      </div>
    </Modal>
  );
}

function TabBtn({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" role="tab" aria-selected={on} onClick={onClick} className={cx("flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md text-sm", on ? "bg-white font-semibold text-brand shadow-sm" : "text-slate-600")}>{children}</button>;
}

/**
 * Optional autopay. The startup gives its UPI ID and a limit per debit; SRIIF activates it once the UPI AutoPay
 * mandate is approved in the startup's UPI app and registered with SRIIF's bank or gateway. Each debit is announced
 * at least 24 hours ahead (RBI e-mandate rules) and the startup can switch it off at any time.
 */
export function AutopayCard({ s, onSave }: { s: Startup; onSave: (a: Autopay | undefined, audit: string) => void }) {
  const { db, day } = useStore();
  const a = s.autopay;
  const rent = Math.round(s.seat.count * s.seat.rate * (1 + db.cms.billing.defaultGst / 100));
  const [f, setF] = useState({ vpa: a?.vpa ?? "", max: a?.max ?? Math.max(1000, Math.ceil(rent / 1000) * 1000) });
  const [edit, setEdit] = useState(false);
  const vpaOk = /^[\w.-]{2,64}@[a-zA-Z]{2,32}$/.test(f.vpa.trim());
  const maxOk = f.max >= 100 && f.max <= 100000;
  const on = !!a?.on;
  return (
    <Card title="Autopay (optional)" action={on ? <Badge>{a!.status === "Requested" ? "Requested" : a!.status}</Badge> : <Badge>Off</Badge>}>
      {on && !edit ? <div className="grid gap-2 text-sm">
        <p className="flex items-center gap-2"><CheckCircle2 size={18} className="text-emerald-600" aria-hidden />Autopay from <b>{a!.vpa}</b>, up to <b>{inr(a!.max)}</b> per debit, set up {fmtDate(a!.since)}.</p>
        {a!.status === "Requested" && <p className="text-slate-600">SRIIF will send a UPI AutoPay request to your UPI app. Approve it there with your UPI PIN; autopay starts after SRIIF confirms. Until then, pay as usual.</p>}
        {a!.status === "Active" && <p className="text-slate-600">Each month&apos;s dues are collected on the due date (the {settings(db.cms.billing).dueDay}th). You get a notice in Messages at least a day before each debit. Amounts above your limit are not collected; pay those yourself.</p>}
        {a!.status === "Paused" && <p className="text-amber-800">Paused by SRIIF{a!.note ? `: ${a!.note}` : ""}. Pay your dues as usual.</p>}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEdit(true)}>Change</Button>
          <Button size="sm" variant="outline" onClick={() => { if (window.confirm("Switch off autopay? Future dues will not be collected automatically.")) onSave({ ...a!, on: false, status: "Off" }, "Switched off autopay"); }}>Switch off</Button>
        </div>
      </div> : <form className="grid gap-3 text-sm sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!vpaOk || !maxOk) return; onSave({ on: true, vpa: f.vpa.trim(), max: Math.round(f.max), since: day, status: "Requested" }, on ? "Changed autopay" : "Set up autopay"); setEdit(false); }}>
        <p className="text-slate-600 sm:col-span-2">Pay your monthly dues automatically from your UPI account. Not required; you can always pay each month yourself. You can switch it off at any time.</p>
        <Field label="Your UPI ID" error={f.vpa && !vpaOk ? "Enter a UPI ID like name@bank" : undefined}><input className="field" placeholder="startup@okhdfcbank" maxLength={100} value={f.vpa} onChange={(e) => setF({ ...f, vpa: e.target.value })} /></Field>
        <Field label="Maximum per debit (₹)" hint={`Your monthly rent with GST is about ${inr(rent)}. Above ₹15,000, your UPI app asks for the PIN each time.`} error={!maxOk ? "Between ₹100 and ₹1,00,000" : undefined}><input className="field" type="number" min={100} max={100000} step={100} value={f.max} onChange={(e) => setF({ ...f, max: Number(e.target.value) })} /></Field>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={!vpaOk || !maxOk}>{on ? "Save changes" : "Set up autopay"}</Button>
          {edit && <Button type="button" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>}
        </div>
      </form>}
    </Card>
  );
}

/** "November 2026 dues" style label for lists. */
export const dueTitle = (i: Invoice) => i.title || (i.month ? `${monthLabel(i.month)} dues` : docNo(i));
