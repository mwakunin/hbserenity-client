import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import type { GetResponse } from "@/lib/api/client";

import { ApiError, apiGet } from "@/lib/api/client";
import { hostAddress, isRootAddress, PATH_HEADER } from "@/lib/address";

/**
 * Whose site this is.
 *
 * Every host has their own address, and this one app serves all of them. The
 * API says which host an address belongs to; nothing here keeps a list.
 */

/** What the product is called wherever no host's name applies. */
export const PRODUCT_NAME = "Brixa Home Management";

export type Host = GetResponse<"/host">;

export type Site =
  | { status: "open"; host: Host }
  /** The product's own address, where the operator works. No host lives there. */
  | { status: "root" }
  /** An address nobody has. */
  | { status: "unknown" }
  | { status: "suspended" };

/**
 * The site at the address this request came to.
 *
 * Asked once per request however many components want it, and never kept
 * between requests: a suspended host's site has to close at once, and a new
 * name has to show.
 *
 * A host can change their address, and links to the old one are in guests'
 * messages for years. The API says where the site went, and the visitor is sent
 * to the same page there.
 */
export const getSite = cache(async (): Promise<Site> => {
  const incoming = await headers();
  const address = incoming.get("host") ?? "";

  if (isRootAddress(address))
    return { status: "root" };

  try {
    return { status: "open", host: await apiGet<"/host">("/host") };
  }
  catch (error) {
    if (error instanceof ApiError && error.status === 404)
      return { status: "unknown" };
    if (error instanceof ApiError && error.status === 403)
      return { status: "suspended" };
    // Not for good (308): a host may go back to an old address, and browsers
    // would never ask again.
    if (error instanceof ApiError && error.status === 410) {
      const { subdomain } = error.body as { subdomain: string };
      redirect(`//${hostAddress(subdomain, address)}${incoming.get(PATH_HEADER) ?? "/"}`);
    }
    throw error;
  }
});

/** For the account pages, which are on every host's site and on the product's own. */
export async function requireOpenSite() {
  const site = await getSite();

  if (site.status !== "open" && site.status !== "root")
    notFound();

  return site;
}

/**
 * The host whose site this is, for a page that only makes sense on one.
 *
 * Called by each page and not by a layout, for the reason `requireAdmin` gives:
 * a layout does not stop the page under it from running.
 */
export async function requireHost(): Promise<Host> {
  const site = await getSite();

  // `not-found.tsx` looks at the site again and says which of the three it is.
  if (site.status !== "open")
    notFound();

  return site.host;
}
