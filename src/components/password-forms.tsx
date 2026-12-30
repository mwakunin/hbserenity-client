"use client";

import Link from "next/link";
import { useState } from "react";

import { Field } from "@/components/form";
import { Button } from "@/components/ui/button";
import { requestPasswordReset, resetPassword } from "@/lib/auth-client";

const SEND = "w-full bg-primary text-on-primary hover:bg-primary/90";
const OFFLINE = "Something went wrong. Please try again.";

/** Better Auth answers with an `error`, and throws only when it was not reached. */
async function problemWith(request: Promise<{ error: { code?: string; message?: string } | null }>) {
  try {
    return (await request).error;
  }
  catch {
    return { message: OFFLINE };
  }
}

/** Asks for a link by email. */
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));

    setBusy(true);
    const error = await problemWith(requestPasswordReset({ email }));
    setBusy(false);

    setProblem(error && (error.message ?? OFFLINE));
    if (!error)
      setSentTo(email);
  }

  if (sentTo) {
    return (
      <div role="status" className="mt-6 rounded-lg bg-surface-container p-5">
        <p className="text-sm font-medium text-on-surface">Check your email</p>
        {/* "If", because the page must not tell a stranger who has an account. */}
        <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
          {`If ${sentTo} has an account, a link is on its way. It works once, for an hour.`}
        </p>
        <button type="button" onClick={() => setSentTo(null)} className="mt-3 text-xs text-primary underline">
          Use another address
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <Field label="Email address" name="email" type="email" autoComplete="email" required />
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      <Button type="submit" disabled={busy} className={SEND}>
        {busy ? "Sending…" : "Send the link"}
      </Button>
    </form>
  );
}

/** Sets the new password, with the token from the emailed link. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [state, setState] = useState<"open" | "done" | "expired">(token ? "open" : "expired");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));

    setBusy(true);
    const error = await problemWith(resetPassword({ newPassword, token }));
    setBusy(false);

    setProblem(error && (error.message ?? OFFLINE));
    if (!error)
      setState("done");
    else if (error.code === "INVALID_TOKEN")
      setState("expired");
  }

  if (state === "done") {
    return (
      <div role="status" className="mt-6 space-y-4">
        <p className="text-sm text-on-surface">
          Your password is changed. Anybody who was signed in with the old one is signed out.
        </p>
        <Button asChild className={SEND}><Link href="/sign-in">Sign in</Link></Button>
      </div>
    );
  }

  if (state === "expired") {
    return (
      <div role="status" className="mt-6 space-y-4">
        <p className="text-sm text-on-surface">
          This link does not work any more. It lasts an hour, and can be used once.
        </p>
        <Button asChild className={SEND}><Link href="/forgot-password">Ask for a new link</Link></Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        hint="At least 10 characters."
      />
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      <Button type="submit" disabled={busy} className={SEND}>
        {busy ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
