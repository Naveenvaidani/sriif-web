"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button, Field } from "@/components/ui";
import { CustomFields } from "@/components/custom-fields";
import { listsOf } from "@/lib/lists";
import { brand } from "@/lib/site";
import { today, uid, useStore } from "@/lib/store";

const blank = { name: "", startup: "", email: "", stage: "Idea", program: "Incubation", idea: "" };

/** Apply for Incubation: saved as a New onboarding request for SRIIF admins to review. */
export function MailRequest() {
  const { db, update, error } = useStore();
  const [f, setF] = useState(blank);
  const [done, setDone] = useState(false);
  const [custom, setCustom] = useState<Record<string, unknown>>({});
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const valid = f.name.trim() && f.startup.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) && f.idea.trim().length >= 20;
  const submit = () => {
    update((d) => {
      d.requests.unshift({ id: uid(), name: f.name.trim(), email: f.email.trim(), phone: "", startupName: f.startup.trim(), idea: `[${f.program}] ${f.idea.trim()}`, stage: f.stage, via: "Website", receivedOn: today(), status: "New", note: "", custom });
    });
    setDone(true);
  };
  if (done && !error) {
    return (
      <div className="mt-4 rounded-xl bg-emerald-50 p-5" role="status">
        <p className="flex items-center gap-2 font-semibold text-emerald-800"><CheckCircle2 size={20} aria-hidden />Application received.</p>
        <p className="mt-1 text-sm text-emerald-900">The SRIIF team will review it and reply to <b>{f.email.trim()}</b>. Questions? Write to {brand.email}.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => { setF(blank); setDone(false); }}>Submit another application</Button>
      </div>
    );
  }
  return (
    <form className="mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (valid) submit(); }}>
      <Field label="Founder name"><input className="field" autoComplete="name" value={f.name} onChange={set("name")} required /></Field>
      <Field label="Startup / idea name"><input className="field" value={f.startup} onChange={set("startup")} required /></Field>
      <Field label="Your email" hint="SRIIF will reply to this address"><input className="field" type="email" autoComplete="email" value={f.email} onChange={set("email")} required /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Stage"><select className="field" value={f.stage} onChange={set("stage")}>{["Idea", "MVP", "Revenue", "Scaling"].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Program"><select className="field" value={f.program} onChange={set("program")}>{listsOf(db.cms).programs.map((p) => <option key={p.id}>{p.name}</option>)}</select></Field>
      </div>
      <CustomFields entity="Onboarding request" values={custom} onChange={setCustom} who="public" className="grid gap-3" />
      <Field label="Your idea in a few lines" hint={`At least 20 characters (${f.idea.trim().length}/20)`}><textarea className="field min-h-28" value={f.idea} onChange={set("idea")} required /></Field>
      {error && <p role="alert" className="text-sm text-red-700">Could not send: {error}. Please try again or email {brand.email}.</p>}
      <Button type="submit" disabled={!valid}>Submit application</Button>
    </form>
  );
}
