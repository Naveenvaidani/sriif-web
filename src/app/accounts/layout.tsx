import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { accountsNav } from "@/lib/nav";

export default function Layout({ children }: LayoutProps<"/accounts">) {
  return (
    <Suspense fallback={<div className="p-10 text-slate-500">Loading…</div>}>
      <PortalShell role="accountant" nav={accountsNav}>{children}</PortalShell>
    </Suspense>
  );
}
