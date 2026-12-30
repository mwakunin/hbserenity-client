import { ApiError } from "@/lib/api/client";

/** What a form can say when the API refused what it was sent. */
export type Refusal =
  | { status: "invalid"; message: string; field?: string }
  | { status: "unauthenticated" };

/** The API's own words for a refusal. Anything that is not one is thrown on. */
export function refusalFrom(error: unknown): Refusal {
  if (!(error instanceof ApiError))
    throw error;

  if (error.status === 401 || error.status === 403)
    return { status: "unauthenticated" };

  const body = error.body as {
    message?: string;
    error?: { issues?: { message: string; path?: (string | number)[] }[] };
  } | null;

  const issue = body?.error?.issues?.[0];
  return {
    status: "invalid",
    message: issue?.message ?? body?.message ?? "That could not be saved.",
    field: issue?.path?.[0] ? String(issue.path[0]) : undefined,
  };
}
