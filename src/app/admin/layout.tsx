import Link from "next/link";

import { PlanNotice } from "@/components/admin/plan-notice";
import { QueryProvider } from "@/components/providers/query-provider";
import { SignOut } from "@/components/sign-out";
import { getSite } from "@/lib/site";

/**
 * The host's shell, deliberately separate from the guest site.
 *
 * Everything under /admin is host-only, and none of that is enforced here.
 * The API enforces it — `requireMembershipRole("admin")` on every route — and each page
 * calls `requireAdmin()` so a caller with no business here gets a redirect
 * rather than an unhandled 403 from whichever fetch happens to run first.
 *
 * The check is deliberately NOT in this layout, which is where it looks like
 * it belongs. Next's authentication guide is explicit that layouts do not
 * re-render on client-side navigation, so it would not run when moving
 * between /admin routes, and that a layout "does not control whether the rest
 * of the route renders" — segments render regardless and still reach the RSC
 * payload. A guard here would look like a boundary without being one.
 *
 * Treat this as chrome; never as the thing keeping a guest out.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const site = await getSite();

  return (
    <QueryProvider>
      <div className="mx-auto flex min-h-full w-full max-w-[480px] flex-col bg-surface-container-low">
        <header className="sticky top-0 z-10 border-b border-outline-variant/60 bg-primary text-on-primary">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/admin" className="min-w-0 truncate font-headline text-lg">
              {site.status === "open" ? site.host.name : "Host"}
            </Link>
            <div className="ml-4 flex shrink-0 gap-4 text-xs">
              <Link href="/" className="underline opacity-80">View site</Link>
              <SignOut className="underline opacity-80" />
            </div>
          </div>
        </header>

        <nav className="flex gap-4 border-b border-outline-variant/60 bg-surface-container-lowest px-4 py-2 text-xs">
          <Link href="/admin" className="text-on-surface-variant">Overview</Link>
          <Link href="/admin/properties" className="text-on-surface-variant">Properties</Link>
          <Link href="/admin/calendar" className="text-on-surface-variant">Calendar</Link>
          <Link href="/admin/payments" className="text-on-surface-variant">Payments</Link>
          <Link href="/admin/settings" className="text-on-surface-variant">Settings</Link>
        </nav>

        {site.status === "open" && <PlanNotice />}

        <main className="flex-1">{children}</main>
      </div>
    </QueryProvider>
  );
}
