"use client";

import { useState } from "react";

import type { GetResponse } from "@/lib/api/client";

import { addHost, giveAccess, moveHost, setHostStatus, setPaidUntil } from "@/app/platform/actions";
import { Field, useSend } from "@/components/form";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

type HostRecord = GetResponse<"/superadmin/hosts">["data"][number];

const STATUS: Record<HostRecord["status"], { text: string; className: string }> = {
  trial: { text: "On trial", className: "bg-secondary-container text-on-secondary-container" },
  active: { text: "Active", className: "bg-primary text-on-primary" },
  suspended: { text: "Suspended", className: "bg-error-container text-on-error-container" },
};

export function HostRow({ host, address, isCharged }: {
  host: HostRecord;
  address: string;
  /** Whether hosts pay for their sites at all. */
  isCharged: boolean;
}) {
  const { busy, send, problemWith, problemBesides } = useSend("/platform");
  const [open, setOpen] = useState<"suspend" | "access" | "address" | "paid" | null>(null);
  const [given, setGiven] = useState<string | null>(null);

  const setStatus = async (status: "active" | "suspended") => {
    if (await send(() => setHostStatus(host.id, status)))
      setOpen(null);
  };

  async function submitAccess(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));

    setGiven(null);
    if (await send(() => giveAccess(host.id, email))) {
      setGiven(email);
      setOpen(null);
    }
  }

  async function submitAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subdomain = String(new FormData(event.currentTarget).get("subdomain"));

    if (await send(() => moveHost(host.id, subdomain)))
      setOpen(null);
  }

  async function submitPaidUntil(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const day = String(new FormData(event.currentTarget).get("paidUntil"));

    if (await send(() => setPaidUntil(host.id, day || null)))
      setOpen(null);
  }

  const status = STATUS[host.status];
  const problem = problemBesides("email", "subdomain", "paidUntil");
  const toggle = (which: NonNullable<typeof open>) => setOpen(open === which ? null : which);

  return (
    <li className="rounded-lg bg-surface-container-lowest p-4 ring-1 ring-outline-variant/50">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-on-surface">{host.name}</p>
          <a href={`//${address}`} className="block truncate text-xs text-primary underline">{address}</a>
          <p className="mt-1 text-xs text-on-surface-variant">
            {host.takesMpesa ? "Takes M-Pesa" : "No M-Pesa number yet, so nobody can book"}
          </p>
          {isCharged && (
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {host.paidUntil
                ? `${host.status === "trial" ? "Free" : "Paid"} until ${formatDate(host.paidUntil)}`
                : "Not charged"}
            </p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${status.className}`}>
          {status.text}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
        <button type="button" disabled={busy} onClick={() => toggle("access")} className="text-primary underline">
          Give somebody access
        </button>
        <button type="button" disabled={busy} onClick={() => toggle("address")} className="text-primary underline">
          Change address
        </button>
        {isCharged && (
          <button type="button" disabled={busy} onClick={() => toggle("paid")} className="text-primary underline">
            Change paid days
          </button>
        )}
        {host.status !== "active" && (
          <button type="button" disabled={busy} onClick={() => void setStatus("active")} className="text-primary underline">
            {host.status === "trial" ? "Make active" : "Open again"}
          </button>
        )}
        {host.status !== "suspended" && (
          <button type="button" disabled={busy} onClick={() => toggle("suspend")} className="text-error underline">
            Suspend
          </button>
        )}
      </div>

      {given && open === null && (
        <p role="status" className="mt-3 text-xs text-on-surface-variant">
          {given}
          {" can now manage this site."}
        </p>
      )}
      {problem && <p role="alert" className="mt-3 text-xs text-error">{problem}</p>}

      {open === "access" && (
        <form onSubmit={submitAccess} className="mt-3 space-y-3 rounded-lg bg-surface-container p-3">
          <Field
            label="Their email address"
            name="email"
            type="email"
            required
            hint="They need an account first. They can create one on their own site."
            error={problemWith("email")}
          />
          <Button type="submit" disabled={busy} className="bg-primary text-on-primary hover:bg-primary/90">
            Give access
          </Button>
        </form>
      )}

      {open === "address" && (
        <form onSubmit={submitAddress} className="mt-3 space-y-3 rounded-lg bg-surface-container p-3">
          <Field
            label="New address"
            name="subdomain"
            required
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            defaultValue={host.subdomain}
            hint="Only the first part. The present address goes on leading to their site, and they sign in again at the new one."
            error={problemWith("subdomain")}
          />
          <Button type="submit" disabled={busy} className="bg-primary text-on-primary hover:bg-primary/90">
            Save address
          </Button>
        </form>
      )}

      {open === "paid" && (
        <form onSubmit={submitPaidUntil} className="mt-3 space-y-3 rounded-lg bg-surface-container p-3">
          <Field
            label="Last paid day"
            name="paidUntil"
            type="date"
            defaultValue={host.paidUntil ?? ""}
            hint="For a payment made another way. Leave it empty for a host who is not charged."
            error={problemWith("paidUntil")}
          />
          <Button type="submit" disabled={busy} className="bg-primary text-on-primary hover:bg-primary/90">
            Save day
          </Button>
        </form>
      )}

      {open === "suspend" && (
        <div className="mt-3 space-y-3 rounded-lg bg-surface-container p-3">
          <p className="text-xs leading-relaxed text-on-surface-variant">
            Their site closes at once, for guests and for the host. Nothing is
            deleted, and you can open it again.
          </p>
          <div className="flex gap-2">
            <Button onClick={() => void setStatus("suspended")} disabled={busy} className="bg-error text-on-error hover:bg-error/90">
              Close the site
            </Button>
            <Button variant="outline" onClick={() => setOpen(null)} disabled={busy}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function AddHost({ example }: { example: string }) {
  const { busy, send, problemWith, problemBesides } = useSend("/platform");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = new FormData(form);

    const added = await send(() => addHost({
      name: String(input.get("name")),
      subdomain: String(input.get("subdomain")),
    }));

    if (added)
      form.reset();
  }

  const problem = problemBesides("name", "subdomain");

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Name" name="name" required minLength={2} error={problemWith("name")} />
      <Field
        label="Address"
        name="subdomain"
        required
        autoCapitalize="none"
        spellCheck={false}
        hint={`The first part of their address, as in ${example}. It can be changed later.`}
        error={problemWith("subdomain")}
      />
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      <Button type="submit" disabled={busy} className="w-full bg-primary text-on-primary hover:bg-primary/90">
        {busy ? "Adding…" : "Add host"}
      </Button>
    </form>
  );
}
