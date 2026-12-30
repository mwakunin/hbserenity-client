import Image from "next/image";
import Link from "next/link";

import { HostContacts } from "@/components/host-contacts";
import { QueryProvider } from "@/components/providers/query-provider";
import { isSiteAdmin } from "@/lib/session";
import { getSite, PRODUCT_NAME } from "@/lib/site";

/**
 * The guest-facing shell.
 *
 * A route group, so `(site)` never appears in a URL — the home page stays at
 * `/`. Admin gets its own layout under `/admin` rather than nesting inside
 * this one: the two share nothing but the fonts, and a host managing listings
 * should not be looking at a booking site's chrome.
 *
 * The design is drawn for mobile, so the shell is a centred column with a
 * maximum width rather than a desktop grid that happens to collapse.
 *
 * At the product's own address, and at one nobody has, there is no host to put
 * in the header, so it carries the product's name and leads nowhere.
 */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const site = await getSite();
  const host = site.status === "open" ? site.host : null;
  const manages = host !== null && await isSiteAdmin();

  return (
    <QueryProvider>
      <div className="mx-auto flex min-h-full w-full max-w-[480px] flex-col bg-surface">
        <header className="sticky top-0 z-10 border-b border-outline-variant/60 bg-surface/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/" className="min-w-0 truncate font-headline text-lg text-primary">
              {host?.logoUrl
                ? <Image src={host.logoUrl} alt={host.name} width={180} height={36} loading="eager" className="h-9 w-auto max-w-[180px] object-contain object-left" />
                : host?.name ?? PRODUCT_NAME}
            </Link>
            {host && (
              <nav className="ml-4 flex shrink-0 gap-4 text-xs text-on-surface-variant">
                <Link href="/properties">Search</Link>
                <Link href="/bookings">Trips</Link>
                {manages && <Link href="/admin">Manage</Link>}
              </nav>
            )}
          </div>
        </header>

        <main className="flex-1">{children}</main>

        {host && (
          <footer className="space-y-2 border-t border-outline-variant/60 px-4 py-6 text-xs text-on-surface-variant">
            <p>
              Book directly with
              {" "}
              {host.name}
              .
              {host.takesBookings && " Pay by M-Pesa."}
            </p>
            <HostContacts host={host} />
          </footer>
        )}
      </div>
    </QueryProvider>
  );
}
