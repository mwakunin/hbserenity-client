import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { ApiError, apiGet, getSessionUser } from "@/lib/api/client";
import { getSite, requireHost } from "@/lib/site";

/**
 * What the signed-in person may do at this host.
 *
 * One account works at every host's site, so the account cannot say it. Each
 * host has their own list of who manages their site, and the API answers for
 * the one at this address.
 */
export const isSiteAdmin = cache(async (): Promise<boolean> => {
  // A visitor with no cookie at all is signed in nowhere, so there is nothing to
  // ask. That is most visitors, on every page.
  if ((await cookies()).size === 0)
    return false;

  try {
    const { roles } = await apiGet<"/host/membership">("/host/membership", { authenticated: true });
    return roles.includes("admin");
  }
  catch (error) {
    if (error instanceof ApiError && error.status === 401)
      return false;
    throw error;
  }
});

/**
 * Who may see the host console.
 *
 * Called by each admin page rather than by the admin layout, which is what it
 * looks like it should be. Next's own authentication guide is explicit that a
 * layout is the wrong place: layouts do not re-render on client-side
 * navigation, so the check would not run when moving between /admin routes,
 * and "a layout also does not control whether the rest of the route renders —
 * route segments are rendered by the router, so a layout that hides or swaps
 * them does not stop them from running or from appearing in the RSC Payload."
 * A guard there would look like a boundary while not being one.
 *
 * This is still not the security boundary either. The API enforces
 * `requireMembershipRole("admin")` on every route it serves, and that is what
 * actually protects the data; a session cookie this app merely read could be
 * stale. What this adds is the correct answer for a caller who has no business
 * here: a redirect to sign-in instead of an unhandled 403 from the first fetch
 * the page happens to make.
 *
 * @returns the host whose console it is
 */
export async function requireAdmin(returnTo: string) {
  const host = await requireHost();

  if (!await getSessionUser())
    redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);

  // Anybody else is sent back to the guest site rather than to sign-in.
  // Signing in again would not change the answer.
  if (!await isSiteAdmin())
    redirect("/");

  return host;
}

/**
 * Who may see the operator's pages, and where.
 *
 * Only on the product's own address. The API would answer the operator
 * anywhere, but a page for adding hosts has no place on one of their sites.
 */
export async function requireOperator(returnTo: string) {
  if ((await getSite()).status !== "root")
    notFound();

  const user = await getSessionUser();

  if (!user)
    redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);

  if (user.role !== "superadmin")
    redirect("/");

  return user;
}
