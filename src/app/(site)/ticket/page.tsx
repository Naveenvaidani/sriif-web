import { Suspense } from "react";
import { TicketView } from "@/components/forms/ticket-view";

export const metadata = { title: "Your ticket" };

export default function Page() {
  return <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading…</div>}><TicketView /></Suspense>;
}
