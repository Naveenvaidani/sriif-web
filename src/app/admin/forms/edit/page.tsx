"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { call } from "@/components/forms/api";
import { Builder } from "@/components/forms/builder";
import type { FormDef } from "@/lib/forms";

function Edit() {
  const id = useSearchParams().get("id") ?? "";
  const [def, setDef] = useState<FormDef | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (id) call<{ def: FormDef }>(`/${id}`).then((r) => (r.error ? setErr(r.error) : setDef(r.def))); }, [id]);
  if (err) return <p className="text-red-700">{err}</p>;
  if (!def) return <p className="text-slate-500">Loading…</p>;
  return <><Link href="/admin/forms" className="mb-2 inline-block text-sm text-brand underline">← All forms</Link><Builder initial={def} onSaved={setDef} /></>;
}
export default function Page() { return <Suspense><Edit /></Suspense>; }
