import { cookies, headers as requestHeaders } from "next/headers";
import { cache } from "react";

import type { paths } from "./schema";

/**
 * Talking to the API from the server.
 *
 * Server components call this directly against `API_ORIGIN`. They are already
 * on the server, so there is no CORS to satisfy and no reason to route the
 * request back out through this app's own proxy — that would be a pointless
 * extra hop. The rewrite in next.config.ts exists for the one caller that
 * genuinely lives in the browser, the Better Auth client.
 *
 * Types come from `schema.d.ts`, generated from the API's own OpenAPI
 * document (`pnpm codegen`). Nothing here restates a response shape by hand,
 * so a contract change surfaces as a type error rather than as a runtime
 * surprise.
 *
 * Every call says which host's site it is for. The API goes by the address,
 * and this one is internal, so the address the visitor opened is passed along
 * in `X-Site-Host`. Not in `Host`: Node's `fetch` drops that without an error
 * and sends the one from the URL.
 *
 * Nothing is kept between requests. This one app serves every host's site, so
 * a cache here is a place to mix them up. It would also ask as this server and
 * not as a visitor, and the API allows each caller so many requests a minute:
 * pages of enough hosts, all refreshed on one allowance, would use it up.
 */

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:9999";

/** The 200 JSON body of a GET, read off the generated schema. */
export type GetResponse<P extends keyof paths>
  = paths[P] extends { get: { responses: { 200: { content: { "application/json": infer R } } } } }
    ? R
    : never;

/** The 200 JSON body of a POST, read off the generated schema. */
export type PostResponse<P extends keyof paths>
  = paths[P] extends { post: { responses: { 200: { content: { "application/json": infer R } } } } }
    ? R
    : never;

/** The JSON request body of a POST, read off the generated schema. */
export type PostBody<P extends keyof paths>
  = paths[P] extends { post: { requestBody: { content: { "application/json": infer B } } } }
    ? B
    : never;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    readonly body: unknown,
  ) {
    super(`API ${status} for ${path}`);
    this.name = "ApiError";
  }
}

interface ApiFetchOptions extends Omit<RequestInit, "cache"> {
  /**
   * Forward the caller's session cookie.
   *
   * Off by default, and deliberately explicit: what a public page asks for
   * without it is the same for every visitor, admins included.
   */
  authenticated?: boolean;
}

async function request<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { authenticated, headers, ...init } = options;

  const merged = new Headers(headers);
  merged.set("accept", "application/json");

  const incoming = await requestHeaders();
  merged.set("x-site-host", incoming.get("host") ?? "");

  // Whose request it is, for the API's rate limits. Without it everybody
  // signed out would share one allowance.
  const visitor = incoming.get("x-forwarded-for");
  if (visitor)
    merged.set("x-forwarded-for", visitor);

  if (authenticated) {
    // The API identifies the guest by Better Auth's session cookie, which
    // arrived on this request and has to be passed along explicitly — a
    // server-side fetch carries no cookie jar of its own.
    merged.set("cookie", (await cookies()).toString());
  }

  const res = await fetch(`${API_ORIGIN}${path}`, {
    ...init,
    headers: merged,
    cache: "no-store",
  });

  const body = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok)
    throw new ApiError(res.status, path, body);

  return body as T;
}

/** GET a path from the generated schema, with its response type. */
export function apiGet<P extends keyof paths & string>(
  path: P | (string & {}),
  options?: ApiFetchOptions,
): Promise<GetResponse<P>> {
  return request<GetResponse<P>>(path, options);
}

/** POST/PUT/PATCH/DELETE. Always authenticated — nothing mutates anonymously. */
export function apiSend<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
  options?: ApiFetchOptions,
): Promise<T> {
  return request<T>(path, {
    ...options,
    method,
    authenticated: true,
    headers: { "content-type": "application/json", ...options?.headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * The signed-in user, or null.
 *
 * Better Auth's own endpoint, which is not in the generated schema — the
 * OpenAPI document describes the domain API, and `/api/auth/*` is mounted
 * ahead of it by the auth handler. So this shape is written out rather than
 * derived, and it is the one place in this app where that is true.
 *
 * Answers 200 with a null body when there is no session, so an anonymous
 * caller is not an error.
 */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  /** The operator is `superadmin`. Who manages a host is not said here: see `lib/session.ts`. */
  role: "user" | "superadmin";
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const body = await request<{ user?: SessionUser | null } | null>(
    "/api/auth/get-session",
    { authenticated: true },
  );

  return body?.user ?? null;
});
