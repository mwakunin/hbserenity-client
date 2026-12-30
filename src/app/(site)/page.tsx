import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PropertyCard } from "@/components/property-card";
import { hostAddress } from "@/lib/address";
import { apiGet } from "@/lib/api/client";
import { describeOffer } from "@/lib/offer";
import { getSite, PRODUCT_NAME } from "@/lib/site";

/**
 * The first page of a host's site: who they are, then what is available.
 *
 * Rendered on the server against `GET /properties`, which returns only
 * `status: "active"` listings — a draft is invisible here without this page
 * having to filter anything.
 *
 * At the product's own address there is no host, and it says so instead.
 */
export default async function HomePage() {
  const site = await getSite();

  if (site.status === "root")
    return <ProductPage address={(await headers()).get("host") ?? ""} />;
  if (site.status !== "open")
    notFound();

  const { host } = site;
  const { data, meta } = await apiGet<"/properties">("/properties?limit=6");

  const properties = data;

  return (
    <div className="px-4 pb-10">
      <section className="py-8">
        <h1 className="font-headline text-3xl leading-tight text-primary">
          {host.name}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
          Book your stay directly with us
          {host.takesBookings ? ", and pay by M-Pesa." : "."}
        </p>
        <Link
          href="/properties"
          className="mt-5 inline-flex items-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-on-primary"
        >
          Browse all stays
        </Link>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-headline text-xl text-on-surface">Available now</h2>
          {meta.total > properties.length && (
            <Link href="/properties" className="text-xs text-primary underline">
              See all
              {" "}
              {meta.total}
            </Link>
          )}
        </div>

        {properties.length === 0
          ? (
              <p className="rounded-lg bg-surface-container p-6 text-center text-sm text-on-surface-variant">
                No stays are listed just yet. Please check back shortly.
              </p>
            )
          : (
              <div className="grid gap-4">
                {properties.map(p => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
      </section>
    </div>
  );
}

/** What the product's own address shows. Nobody books a stay here. */
async function ProductPage({ address }: { address: string }) {
  const cost = describeOffer(await apiGet<"/offer">("/offer"));

  return (
    <div className="px-4 py-12">
      <h1 className="font-headline text-3xl leading-tight text-primary">{PRODUCT_NAME}</h1>
      <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
        Every host has a site of their own, at an address like
        {" "}
        <span className="text-on-surface">{hostAddress("yourname", address)}</span>
        . To book a stay, open the address your host gave you.
      </p>

      <h2 className="mt-10 font-headline text-xl text-on-surface">Do you rent out homes?</h2>
      <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
        Open a site of your own. Guests book with you directly and pay to your
        own M-Pesa number.
        {cost && ` ${cost}`}
      </p>
      <Link
        href="/start"
        className="mt-5 inline-flex items-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-on-primary"
      >
        Open my site
      </Link>

      <p className="mt-12 text-xs">
        <Link href="/platform" className="text-primary underline">Operator sign in</Link>
      </p>
    </div>
  );
}
