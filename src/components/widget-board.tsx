"use client";

// Customisable dashboard: each admin shows, hides, orders and sizes widgets (kept in this browser).
import { ArrowDown, ArrowUp, Eye, EyeOff, LayoutGrid, RotateCcw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button, Card, cx } from "./ui";

export type Widget = { id: string; title: string; size?: 1 | 2 | 3; node: ReactNode; action?: ReactNode; bare?: boolean; hidden?: boolean };
type Layout = { order: string[]; hidden: string[]; size: Record<string, 1 | 2 | 3> };

const SPAN = { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3" } as const;

export function WidgetBoard({ storageKey, widgets }: { storageKey: string; widgets: Widget[] }) {
  const def: Layout = { order: widgets.map((w) => w.id), hidden: widgets.filter((w) => w.hidden).map((w) => w.id), size: {} };
  const [L, setL] = useState<Layout>(def);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Layout | null;
      // New widgets added later go at the end; removed ones are dropped.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read after mount
      if (s) setL({ order: [...s.order.filter((id) => widgets.some((w) => w.id === id)), ...widgets.map((w) => w.id).filter((id) => !s.order.includes(id))], hidden: s.hidden ?? [], size: s.size ?? {} });
    } catch { /* ignore a broken saved layout */ }
  }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (n: Layout) => { setL(n); localStorage.setItem(storageKey, JSON.stringify(n)); };
  const move = (id: string, d: -1 | 1) => { const o = [...L.order], i = o.indexOf(id), j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save({ ...L, order: o }); };
  const list = L.order.map((id) => widgets.find((w) => w.id === id)).filter(Boolean) as Widget[];

  return (
    <>
      <div className="no-print mb-3 mt-6 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Widgets</h2>
        <span className="flex gap-2">
          {editing && <Button size="sm" variant="ghost" onClick={() => { localStorage.removeItem(storageKey); setL(def); }}><RotateCcw size={16} aria-hidden />Reset</Button>}
          <Button size="sm" variant={editing ? "primary" : "outline"} onClick={() => setEditing(!editing)}><LayoutGrid size={16} aria-hidden />{editing ? "Done" : "Customise"}</Button>
        </span>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        {list.filter((w) => editing || !L.hidden.includes(w.id)).map((w) => {
          const size = L.size[w.id] ?? w.size ?? 1, off = L.hidden.includes(w.id);
          const controls = editing && (
            <span className="flex flex-wrap items-center gap-1">
              <button className="grid size-9 place-items-center rounded-lg hover:bg-slate-100" aria-label={`Move ${w.title} earlier`} onClick={() => move(w.id, -1)}><ArrowUp size={16} aria-hidden /></button>
              <button className="grid size-9 place-items-center rounded-lg hover:bg-slate-100" aria-label={`Move ${w.title} later`} onClick={() => move(w.id, 1)}><ArrowDown size={16} aria-hidden /></button>
              <select aria-label={`Width of ${w.title}`} className="field min-h-9 w-24 py-1 text-xs" value={size} onChange={(e) => save({ ...L, size: { ...L.size, [w.id]: Number(e.target.value) as 1 | 2 | 3 } })}><option value={1}>1/3</option><option value={2}>2/3</option><option value={3}>Full</option></select>
              <button className="grid size-9 place-items-center rounded-lg hover:bg-slate-100" aria-label={off ? `Show ${w.title}` : `Hide ${w.title}`} onClick={() => save({ ...L, hidden: off ? L.hidden.filter((x) => x !== w.id) : [...L.hidden, w.id] })}>{off ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}</button>
            </span>
          );
          return (
            <Card key={w.id} title={w.title} action={controls || w.action} className={cx(SPAN[size], off && "opacity-50", editing && "ring-2 ring-brand/20")}>
              {off ? <p className="text-sm text-slate-500">Hidden. Click the eye to show it.</p> : w.node}
            </Card>
          );
        })}
      </div>
    </>
  );
}
