import { headers } from "next/headers";

import { getHosts } from "@/app/platform/actions";
import { AddHost, HostRow } from "@/components/platform/hosts";
import { hostAddress } from "@/lib/address";
import { apiGet } from "@/lib/api/client";
import { pluralise } from "@/lib/format";
import { requireOperator } from "@/lib/session";

export const metadata = { title: "Hosts" };

export default async function PlatformPage() {
  await requireOperator("/platform");

  const [{ data }, offer] = await Promise.all([getHosts(), apiGet<"/offer">("/offer")]);
  const root = (await headers()).get("host") ?? "";

  return (
    <div className="space-y-8 px-4 py-6">
      <div>
        <h1 className="font-headline text-2xl text-on-surface">Hosts</h1>
        <p className="mt-1 text-xs text-on-surface-variant">{pluralise(data.length, "host")}</p>
      </div>

      {data.length > 0 && (
        <ul className="space-y-3">
          {data.map(host => (
            <HostRow
              key={host.id}
              host={host}
              address={hostAddress(host.subdomain, root)}
              isCharged={offer.monthlyPriceCents !== null}
            />
          ))}
        </ul>
      )}

      <section>
        <h2 className="font-headline text-lg text-on-surface">Add a host</h2>
        <p className="mb-3 mt-1 text-xs leading-relaxed text-on-surface-variant">
          Hosts can open a site themselves from the first page. To do it for
          them, add them here: their site opens at once, on trial. Then ask them
          to create an account on it, and give that account access above.
        </p>
        <AddHost example={hostAddress("name", root)} />
      </section>
    </div>
  );
}
