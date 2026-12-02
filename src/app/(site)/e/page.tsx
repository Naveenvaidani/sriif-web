import { Suspense } from "react";
import { PublicForm } from "@/components/forms/public-form";

export const metadata = { title: "Event & registration" };

export default function Page() {
  return <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading…</div>}><PublicForm /></Suspense>;
}
