"use client";

import { useState } from "react";
import { showValue } from "@/components/custom-fields";
import { type Column, DataView } from "@/components/data-view";
import { Tickets } from "@/components/tickets";
import { Badge, cx, PageTitle } from "@/components/ui";
import { fieldsFor } from "@/lib/custom";
import { listsOf } from "@/lib/lists";
import { fmtDate, useStore } from "@/lib/store";
import type { Ticket } from "@/lib/types";

export default function Page() {
  const { db, day } = useStore();
  const [mode, setMode] = useState<"Conversations" | "List">("Conversations");
  const name = (id: string) => db.startups.find((s) => s.id === id)?.name ?? "—";
  const cols: Column<Ticket>[] = [
    { id: "no", label: "Ticket", get: (t) => t.no },
    { id: "startup", label: "Startup", get: (t) => name(t.startupId) },
    { id: "category", label: "Category", get: (t) => t.category },
    { id: "subject", label: "Subject", get: (t) => t.subject },
    { id: "priority", label: "Priority", get: (t) => t.priority, render: (t) => <Badge tone={t.priority === "High" ? "red" : undefined}>{t.priority}</Badge> },
    { id: "status", label: "Status", get: (t) => t.status, render: (t) => <Badge>{t.status}</Badge> },
    { id: "assignee", label: "Assigned to", get: (t) => t.assignee || "—" },
    { id: "created", label: "Raised", get: (t) => t.created, render: (t) => fmtDate(t.created) },
    { id: "by", label: "Raised by", get: (t) => t.raisedBy, hidden: true },
    { id: "msgs", label: "Messages", get: (t) => t.messages.length, hidden: true },
    { id: "rating", label: "Rating", get: (t) => t.feedback?.rating ?? "", hidden: true },
    ...fieldsFor(db.cms, "Ticket").map((f): Column<Ticket> => ({ id: `cf:${f.id}`, label: f.label, get: (t) => showValue(f, t.custom?.[f.id]), hidden: !f.showInList })),
  ];
  return (
    <>
      <PageTitle title="Tickets" sub="Every startup's tickets. Assign, reply, resolve or close." action={
        <div className="flex rounded-lg bg-slate-100 p-1 text-sm">{(["Conversations", "List"] as const).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={cx("min-h-9 rounded-md px-3", mode === m && "bg-white font-semibold shadow-sm")}>{m}</button>)}</div>
      } />
      {mode === "Conversations" ? <Tickets mode="admin" /> : (
        <DataView id="tickets" rows={[...db.tickets].sort((a, b) => b.created.localeCompare(a.created))} columns={cols} rowKey={(t) => t.id} exportName={`sriif-tickets-${day || "export"}`}
          filters={[
            { id: "status", label: "Status", options: ["Open", "Assigned", "In progress", "Resolved", "Closed"], get: (t) => t.status },
            { id: "category", label: "Category", options: listsOf(db.cms).tickets.map((c) => c.name), get: (t) => t.category },
            { id: "priority", label: "Priority", options: ["Low", "Normal", "High"], get: (t) => t.priority },
            { id: "startup", label: "Startup", options: db.startups.map((s) => s.name), get: (t) => name(t.startupId) },
          ]} />
      )}
    </>
  );
}
