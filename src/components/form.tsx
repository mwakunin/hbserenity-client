"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Refusal } from "@/lib/api/refusal";

/** A labelled box, with what was wrong with it underneath. */
export function Field({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-xs text-on-surface-variant">
      {label}
      <input
        {...input}
        aria-invalid={error ? true : undefined}
        className="mt-1 w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface aria-invalid:border-error"
      />
      {hint && <span className="mt-1 block text-[11px]">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-error">{error}</span>}
    </label>
  );
}

/**
 * Sending something to the API from a form or a button.
 *
 * One at a time, with the refusal kept for the page to show.
 */
export function useSend(returnTo: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ message: string; field?: string } | null>(null);

  /** @param then what to do when it worked, instead of loading the page again */
  async function send(
    action: () => Promise<{ status: "ok" } | Refusal>,
    then: () => void = router.refresh,
  ): Promise<boolean> {
    setBusy(true);
    setProblem(null);

    try {
      const result = await action();

      if (result.status === "unauthenticated") {
        router.push(`/sign-in?next=${encodeURIComponent(returnTo)}`);
        return false;
      }
      if (result.status === "invalid") {
        setProblem(result);
        return false;
      }

      then();
      return true;
    }
    catch {
      setProblem({ message: "Something went wrong. Please try again." });
      return false;
    }
    finally {
      setBusy(false);
    }
  }

  return {
    busy,
    send,
    /** What was wrong with one of the boxes named. */
    problemWith: (field: string) => problem?.field === field ? problem.message : undefined,
    /** What was wrong otherwise: with none of these boxes. */
    problemBesides: (...fields: string[]) =>
      problem && !fields.includes(problem.field ?? "") ? problem.message : undefined,
  };
}
