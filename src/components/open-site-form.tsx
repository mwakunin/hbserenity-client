"use client";

import { useState } from "react";

import { openSite } from "@/app/(site)/start/actions";
import { Field, useSend } from "@/components/form";
import { Button } from "@/components/ui/button";

/** Names the site and picks its address, then says how to get into it. */
export function OpenSiteForm({ email, rootAddress }: {
  email: string;
  /** What follows the part they choose, as in `.example.co.ke`. */
  rootAddress: string;
}) {
  const { busy, send, problemWith, problemBesides } = useSend("/start");
  const [opened, setOpened] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    await send(async () => {
      const result = await openSite({
        name: String(form.get("name")),
        subdomain: String(form.get("subdomain")),
      });
      if (result.status === "ok")
        setOpened(`${result.subdomain}${rootAddress}`);
      return result;
    });
  }

  if (opened) {
    return (
      <div role="status" className="space-y-3 rounded-lg bg-surface-container p-5">
        <p className="text-sm font-medium text-on-surface">Your site is open</p>
        <p className="break-all text-sm text-on-surface">{opened}</p>
        <p className="text-xs leading-relaxed text-on-surface-variant">
          {`Sign in there as ${email}, with the same password, to add your homes and your M-Pesa number.`}
        </p>
        <Button asChild className="w-full bg-primary text-on-primary hover:bg-primary/90">
          <a href={`//${opened}/sign-in?next=%2Fadmin`}>Go to my site</a>
        </Button>
      </div>
    );
  }

  const problem = problemBesides("name", "subdomain");

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field
        label="Name"
        name="name"
        required
        minLength={2}
        maxLength={200}
        hint="What guests will see at the top of every page."
        error={problemWith("name")}
      />
      <Field
        label="Address"
        name="subdomain"
        required
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        hint={`The part before ${rootAddress}. Small letters, digits and hyphens. You can change it later.`}
        error={problemWith("subdomain")}
      />
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      <Button type="submit" disabled={busy} className="w-full bg-primary text-on-primary hover:bg-primary/90">
        {busy ? "Opening…" : "Open my site"}
      </Button>
    </form>
  );
}
