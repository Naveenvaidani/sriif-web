"use client";

// Zoho-style list: search, filters, sortable columns, column picker, saved views (per browser) and CSV export.
import { ArrowDown, ArrowUp, Columns3, Download, Save } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { type Cell, downloadCsv } from "@/lib/export";
import { Button, Card } from "./ui";

export type Column<T> = { id: string; label: string; get: (r: T) => Cell; render?: (r: T) => ReactNode; hidden?: boolean };
export type Filter<T> = { id: string; label: string; options: string[]; get: (r: T) => string | string[] | undefined };
type View = { cols: string[]; filters: Record<string, string>; sort: [string, 1 | -1] | null; q: string };

const load = (key: string): Record<string, View> => { try { return JSON.parse(localStorage.getItem(key) ?? "{}"); } catch { return {}; } };

export function DataView<T>({ id, rows, columns, filters = [], search, rowKey, actions, exportName, empty = "Nothing to show.", toolbar }: {
  id: string; rows: T[]; columns: Column<T>[]; filters?: Filter<T>[]; search?: (r: T) => string; rowKey: (r: T) => string;
  actions?: (r: T) => ReactNode; exportName?: string; empty?: string; toolbar?: ReactNode;
}) {
  const key = `sriif:view:${id}`;
  const base: View = { cols: columns.filter((c) => !c.hidden).map((c) => c.id), filters: {}, sort: null, q: "" };
  const [v, setV] = useState<View>(base);
  const [saved, setSaved] = useState<Record<string, View>>({});
  const [picker, setPicker] = useState(false);
  const [name, setName] = useState("");
  // Saved views and the last view live in this browser only.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read after mount
  useEffect(() => { const s = load(key); setSaved(s); if (s["__last"]) setV({ ...base, ...s["__last"] }); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const keep = (nv: View) => { setV(nv); const s = { ...load(key), __last: nv }; localStorage.setItem(key, JSON.stringify(s)); };

  const cols = v.cols.map((c) => columns.find((x) => x.id === c)).filter(Boolean) as Column<T>[];
  const shown = useMemo(() => {
    const q = v.q.trim().toLowerCase();
    let out = rows.filter((r) => (!q || (search?.(r) ?? cols.map((c) => String(c.get(r) ?? "")).join(" ")).toLowerCase().includes(q))
      && filters.every((f) => { const want = v.filters[f.id]; if (!want) return true; const got = f.get(r); return Array.isArray(got) ? got.includes(want) : got === want; }));
    if (v.sort) {
      const c = columns.find((x) => x.id === v.sort![0]);
      if (c) out = [...out].sort((a, b) => { const x = c.get(a) ?? "", y = c.get(b) ?? ""; return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * v.sort![1]; });
    }
    return out;
  }, [rows, v, columns, filters, search, cols]);

  const views = Object.keys(saved).filter((k) => k !== "__last");
  const toggleCol = (cid: string) => keep({ ...v, cols: v.cols.includes(cid) ? v.cols.filter((x) => x !== cid) : [...v.cols, cid] });
  const moveCol = (cid: string, d: -1 | 1) => { const i = v.cols.indexOf(cid), j = i + d; if (i < 0 || j < 0 || j >= v.cols.length) return; const c = [...v.cols]; [c[i], c[j]] = [c[j], c[i]]; keep({ ...v, cols: c }); };

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <input className="field max-w-xs" placeholder="Search" value={v.q} onChange={(e) => keep({ ...v, q: e.target.value })} aria-label="Search" />
        {filters.map((f) => (
          <select key={f.id} className="field max-w-44" aria-label={f.label} value={v.filters[f.id] ?? ""} onChange={(e) => keep({ ...v, filters: { ...v.filters, [f.id]: e.target.value } })}>
            <option value="">{f.label}: all</option>{f.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        ))}
        <div className="relative">
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => setPicker(!picker)} aria-expanded={picker}><Columns3 size={16} aria-hidden />Columns</Button>
          {picker && (
            <div className="absolute left-0 top-full z-20 mt-1 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              {[...cols, ...columns.filter((c) => !v.cols.includes(c.id))].map((c) => (
                <div key={c.id} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-50">
                  <label className="flex flex-1 items-center gap-2 text-sm"><input type="checkbox" checked={v.cols.includes(c.id)} onChange={() => toggleCol(c.id)} />{c.label}</label>
                  {v.cols.includes(c.id) && <><button className="grid size-7 place-items-center rounded hover:bg-slate-100" aria-label={`Move ${c.label} left`} onClick={() => moveCol(c.id, -1)}><ArrowUp size={13} aria-hidden /></button><button className="grid size-7 place-items-center rounded hover:bg-slate-100" aria-label={`Move ${c.label} right`} onClick={() => moveCol(c.id, 1)}><ArrowDown size={13} aria-hidden /></button></>}
                </div>
              ))}
            </div>
          )}
        </div>
        <select className="field max-w-44" aria-label="Saved views" value="" onChange={(e) => { const s = saved[e.target.value]; if (s) keep({ ...base, ...s }); }}>
          <option value="">Saved views{views.length ? ` (${views.length})` : ""}</option>{views.map((n) => <option key={n}>{n}</option>)}
        </select>
        <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; const s = { ...load(key), [name.trim()]: v }; localStorage.setItem(key, JSON.stringify(s)); setSaved(s); setName(""); }}>
          <input className="field w-36" placeholder="Name this view" value={name} onChange={(e) => setName(e.target.value)} aria-label="New view name" />
          <Button size="sm" variant="outline" className="min-h-11" type="submit" disabled={!name.trim()} aria-label="Save view"><Save size={16} aria-hidden /></Button>
        </form>
        {views.length > 0 && <select className="field w-36" aria-label="Delete a saved view" value="" onChange={(e) => { if (!e.target.value) return; const s = load(key); delete s[e.target.value]; localStorage.setItem(key, JSON.stringify(s)); setSaved(s); }}><option value="">Delete view…</option>{views.map((n) => <option key={n}>{n}</option>)}</select>}
        <Button variant="ghost" size="sm" className="min-h-11" onClick={() => keep(base)}>Reset</Button>
        {exportName && <Button variant="outline" size="sm" className="ml-auto min-h-11" onClick={() => downloadCsv(exportName, cols.map((c) => c.label), shown.map((r) => cols.map((c) => c.get(r))))}><Download size={16} aria-hidden />Export {shown.length}</Button>}
        {toolbar}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {cols.map((c) => {
                const on = v.sort?.[0] === c.id;
                return <th key={c.id} className="px-3 py-2 font-semibold" aria-sort={on ? (v.sort![1] === 1 ? "ascending" : "descending") : "none"}>
                  <button className="inline-flex min-h-9 items-center gap-1 hover:text-slate-800" onClick={() => keep({ ...v, sort: on && v.sort![1] === -1 ? null : [c.id, on ? -1 : 1] })}>{c.label}{on && (v.sort![1] === 1 ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}</button>
                </th>;
              })}
              {actions && <th className="px-3 py-2"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((r) => <tr key={rowKey(r)} className="align-top hover:bg-slate-50/60">{cols.map((c) => <td key={c.id} className="px-3 py-2.5">{c.render ? c.render(r) : String(c.get(r) ?? "—")}</td>)}{actions && <td className="px-3 py-2.5">{actions(r)}</td>}</tr>)}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-6 text-center text-sm text-slate-500">{empty}</p>}
      </div>
      <p className="mt-3 text-xs text-slate-500">{shown.length} of {rows.length} shown. Columns, filters and saved views are kept in this browser.</p>
    </Card>
  );
}

