import type { NextRequest } from "next/server";

import { NextResponse } from "next/server";

import { PATH_HEADER } from "@/lib/address";

/**
 * Tells the page which path was opened.
 *
 * A server component cannot ask, and `lib/site.ts` needs it to send a visitor
 * on from a host's former address to the same page at the present one.
 *
 * It is set on every request that gets here, so nothing a visitor sends under
 * this name is believed.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/((?!api/|_next/static|_next/image|favicon.ico).*)",
};
