import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OpenSiteForm } from "@/components/open-site-form";
import { Button } from "@/components/ui/button";
import { hostAddress } from "@/lib/address";
import { apiGet, getSessionUser } from "@/lib/api/client";
import { describeOffer } from "@/lib/offer";
import { getSite } from "@/lib/site";

export const metadata = { title: "Open your own booking site" };

/** Where somebody becomes a host. Only at the product's own address. */
export default async function StartPage() {
  if ((await getSite()).status !== "root")
    notFound();

  const [user, offer] = await Promise.all([getSessionUser(), apiGet<"/offer">("/offer")]);
  const cost = describeOffer(offer);

  return (
    <div className="space-y-8 px-4 py-10">
      <div>
        <h1 className="font-headline text-2xl text-on-surface">Open your own booking site</h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          Guests book with you directly and pay to your own M-Pesa number.
          {cost && ` ${cost}`}
        </p>
      </div>

      {user
        ? <SignedIn email={user.email} />
        : (
            <div className="space-y-3">
              <p className="text-sm text-on-surface">First, create an account. You will manage your site with it.</p>
              <Button asChild className="w-full bg-primary text-on-primary hover:bg-primary/90">
                <Link href="/sign-in?new=1&next=%2Fstart">Create an account</Link>
              </Button>
              <p className="text-center text-xs">
                <Link href="/sign-in?next=%2Fstart" className="text-primary underline">I already have one</Link>
              </p>
            </div>
          )}
    </div>
  );
}

async function SignedIn({ email }: { email: string }) {
  const { data } = await apiGet<"/hosts">("/hosts", { authenticated: true });
  const address = (await headers()).get("host") ?? "";
  // The same for every site: what follows the part a host chooses.
  const rootAddress = hostAddress("", address);

  return (
    <>
      <OpenSiteForm email={email} rootAddress={rootAddress} />

      {data.length > 0 && (
        <section>
          <h2 className="font-headline text-lg text-on-surface">Sites you manage</h2>
          <ul className="mt-3 space-y-2">
            {data.map(site => (
              <li key={site.subdomain} className="rounded-lg bg-surface-container-lowest p-3 ring-1 ring-outline-variant/50">
                <p className="truncate text-sm text-on-surface">{site.name}</p>
                <a href={`//${site.subdomain}${rootAddress}/admin`} className="block truncate text-xs text-primary underline">
                  {`${site.subdomain}${rootAddress}`}
                </a>
                {site.status === "suspended" && <p className="mt-1 text-xs text-error">Closed at the moment</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
