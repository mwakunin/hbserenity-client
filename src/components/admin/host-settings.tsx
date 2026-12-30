"use client";

import Image from "next/image";
import { useState } from "react";

import type { GetResponse } from "@/lib/api/client";
import type { Host } from "@/lib/site";

import {
  addStaff,
  getLogoUploadAuth,
  moveSite,
  removeLogo,
  saveColour,
  saveDetails,
  saveLogo,
  saveMpesaSettings,
  setStaffAccess,
} from "@/app/admin/settings/actions";
import { Field, useSend } from "@/components/form";
import { Button } from "@/components/ui/button";
import { COLOUR_CHOICES, DEFAULT_COLOUR } from "@/lib/colours";
import { uploadFile } from "@/lib/upload";

const HERE = "/admin/settings";
const SAVE = "w-full bg-primary text-on-primary hover:bg-primary/90";

/** The name and contacts guests see on every page. */
export function DetailsForm({ host }: { host: Host }) {
  const { busy, send, problemWith, problemBesides } = useSend(HERE);
  const [saved, setSaved] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaved(false);
    setSaved(await send(() => saveDetails({
      name: String(form.get("name")),
      phone: String(form.get("phone")),
      email: String(form.get("email")),
    })));
  }

  const problem = problemBesides("name", "phone", "email");

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Name" name="name" required minLength={2} defaultValue={host.name} error={problemWith("name")} />
      <Field label="Phone" name="phone" type="tel" defaultValue={host.phone ?? ""} error={problemWith("phone")} />
      <Field label="Email" name="email" type="email" defaultValue={host.email ?? ""} error={problemWith("email")} />
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      {saved && <p role="status" className="text-xs text-on-surface-variant">Saved.</p>}
      <Button type="submit" disabled={busy} className={SAVE}>
        {busy ? "Saving…" : "Save details"}
      </Button>
    </form>
  );
}

/** The picture that stands in for the name at the top of the site. */
export function LogoForm({ host }: { host: Host }) {
  const { busy, send, problemBesides } = useSend(HERE);
  const [uploading, setUploading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function upload(file: File) {
    setFailure(null);
    setUploading(true);

    try {
      const auth = await getLogoUploadAuth(file.name).catch(() => {
        throw new Error("Pictures cannot be uploaded at the moment. Please try again later.");
      });
      const { fileId } = await uploadFile(auth, file);
      await send(() => saveLogo(fileId));
    }
    catch (error) {
      setFailure((error as Error).message);
    }
    finally {
      setUploading(false);
    }
  }

  const problem = failure ?? problemBesides();
  const working = busy || uploading;

  return (
    <div className="space-y-2">
      <p className="text-xs text-on-surface-variant">Logo</p>
      <div className="flex min-h-16 items-center justify-between gap-4 rounded-lg bg-surface-container-lowest p-3 ring-1 ring-outline-variant/50">
        {host.logoUrl
          ? <Image src={host.logoUrl} alt={`The logo of ${host.name}`} width={180} height={36} className="h-9 w-auto max-w-[180px] object-contain object-left" />
          : <span className="truncate font-headline text-lg text-primary">{host.name}</span>}
        <div className="flex shrink-0 gap-3 text-xs">
          <label className="cursor-pointer text-primary underline focus-within:outline-2">
            {working ? "Working…" : host.logoUrl ? "Replace" : "Upload a logo"}
            <input
              type="file"
              // Not SVG: next/image will not show one, since it can hold a script.
              accept="image/png,image/jpeg,image/webp"
              disabled={working}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file)
                  void upload(file);
                event.target.value = "";
              }}
            />
          </label>
          {host.logoUrl && (
            <button type="button" disabled={working} onClick={() => void send(removeLogo)} className="text-error underline">
              Remove
            </button>
          )}
        </div>
      </div>
      <p className="text-[11px] text-on-surface-variant">
        {host.logoUrl
          ? "Guests see it at the top of every page, on a pale background."
          : "Until you add one, guests see your name. PNG, JPEG or WebP."}
      </p>
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
    </div>
  );
}

/** The colour of buttons, links and this console. */
export function ColourForm({ host }: { host: Host }) {
  const { busy, send, problemBesides } = useSend(HERE);
  const current = host.brandColour ?? DEFAULT_COLOUR;
  const [colour, setColour] = useState(current);

  const isChoice = COLOUR_CHOICES.some(choice => choice.value === colour);
  const problem = problemBesides();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // Ours is stored as none, so a host who never chose keeps following the design.
        void send(() => saveColour(colour === DEFAULT_COLOUR ? "" : colour));
      }}
      className="space-y-3"
    >
      <fieldset>
        <legend className="text-xs text-on-surface-variant">Colour</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {COLOUR_CHOICES.map(({ name, value }) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-outline-variant px-2 py-1.5 text-xs text-on-surface has-checked:border-on-surface has-checked:bg-surface-container-lowest has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="colour"
                value={value}
                checked={colour === value}
                onChange={() => setColour(value)}
                className="sr-only"
              />
              <span aria-hidden className="size-4 rounded-full" style={{ backgroundColor: value }} />
              {name}
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-outline-variant px-2 py-1.5 text-xs text-on-surface has-focus-visible:outline-2">
            <input
              type="color"
              value={colour}
              onChange={event => setColour(event.target.value)}
              className="size-4 cursor-pointer appearance-none border-0 bg-transparent p-0"
            />
            {isChoice ? "Another colour" : colour}
          </label>
        </div>
      </fieldset>
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      {/* The button is the preview: it is painted as the site's buttons would be. */}
      <Button
        type="submit"
        disabled={busy || colour === current}
        style={{ backgroundColor: colour }}
        className="w-full text-on-primary"
      >
        {busy ? "Saving…" : colour === current ? "This is your colour" : "Use this colour"}
      </Button>
    </form>
  );
}

/** Where the site is. The former address goes on leading to it. */
export function AddressForm({ address, subdomain, rootAddress }: {
  address: string;
  subdomain: string;
  /** What follows the part they choose, as in `.example.co.ke`. */
  rootAddress: string;
}) {
  const { busy, send, problemWith, problemBesides } = useSend(HERE);
  const [open, setOpen] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const wanted = String(new FormData(event.currentTarget).get("subdomain")).trim().toLowerCase();

    await send(() => moveSite(wanted), () => {
      window.location.assign(`//${wanted}${rootAddress}${HERE}`);
    });
  }

  const problem = problemBesides("subdomain");

  return (
    <div className="space-y-3">
      <p className="break-all text-sm text-on-surface">{address}</p>
      {!open
        ? (
            <button type="button" onClick={() => setOpen(true)} className="text-xs text-primary underline">
              Change address
            </button>
          )
        : (
            <form onSubmit={submit} className="space-y-3 rounded-lg bg-surface-container p-3">
              <Field
                label="New address"
                name="subdomain"
                required
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                defaultValue={subdomain}
                hint={`The part before ${rootAddress}. Small letters, digits and hyphens.`}
                error={problemWith("subdomain")}
              />
              <p className="text-[11px] leading-relaxed text-on-surface-variant">
                The present address goes on leading to your site, so links you
                have shared still work. You, your staff and your guests sign in
                again at the new one, with the same password.
              </p>
              {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
              <div className="flex gap-2">
                <Button type="submit" disabled={busy} className="bg-primary text-on-primary hover:bg-primary/90">
                  {busy ? "Changing…" : "Change address"}
                </Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button>
              </div>
            </form>
          )}
    </div>
  );
}

/**
 * The host's own paybill or till. Guests pay them directly; nothing passes
 * through us.
 *
 * Everything goes together and is typed again on every change: the API never
 * returns a key once it is saved, so there is nothing to fill the boxes with.
 */
export function MpesaForm({ settings }: { settings: GetResponse<"/host/mpesa"> }) {
  const { busy, send, problemWith, problemBesides } = useSend(HERE);
  const [open, setOpen] = useState(!settings.isConfigured);
  const [isTill, setIsTill] = useState(settings.till !== null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const saved = await send(() => saveMpesaSettings({
      shortcode: text("shortcode"),
      till: text("till"),
      consumerKey: text("consumerKey"),
      consumerSecret: text("consumerSecret"),
      passkey: text("passkey"),
    }));

    if (saved)
      setOpen(false);
  }

  const problem = problemBesides("shortcode", "till", "consumerKey", "consumerSecret", "passkey");

  return (
    <div className="space-y-3">
      <p className="text-sm text-on-surface">
        {settings.isConfigured
          ? settings.till
            ? `Guests pay straight to your till, ${settings.till}.`
            : `Guests pay straight to your paybill, ${settings.shortcode}.`
          : "Guests can see your homes, but cannot book until you add your paybill or till."}
      </p>
      {settings.environment === "sandbox" && (
        <p className="rounded-md bg-secondary-container p-3 text-[11px] leading-relaxed text-on-secondary-container">
          This server uses Safaricom’s test system. No real money moves.
        </p>
      )}

      {!open
        ? (
            <button type="button" onClick={() => setOpen(true)} className="text-xs text-primary underline">
              Change number or keys
            </button>
          )
        : (
            <form onSubmit={submit} className="space-y-3" autoComplete="off">
              <fieldset className="flex gap-4 text-sm text-on-surface">
                <legend className="mb-1 text-xs text-on-surface-variant">Guests pay to a</legend>
                <label className="flex items-center gap-2">
                  <input type="radio" name="kind" checked={!isTill} onChange={() => setIsTill(false)} className="accent-primary" />
                  Paybill
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="kind" checked={isTill} onChange={() => setIsTill(true)} className="accent-primary" />
                  Till (Buy Goods)
                </label>
              </fieldset>
              {isTill && (
                <Field
                  label="Till number"
                  name="till"
                  required
                  inputMode="numeric"
                  pattern="\d{5,8}"
                  title="5 to 8 digits"
                  defaultValue={settings.till ?? ""}
                  error={problemWith("till")}
                />
              )}
              <Field
                key={isTill ? "store" : "paybill"}
                label={isTill ? "Store number" : "Paybill number"}
                name="shortcode"
                required
                inputMode="numeric"
                pattern="\d{5,7}"
                title="5 to 7 digits"
                defaultValue={isTill === (settings.till !== null) ? settings.shortcode ?? "" : ""}
                hint={isTill
                  ? "Safaricom gives it with the till, and may call it the head office number. It is not the till number itself."
                  : undefined}
                error={problemWith("shortcode")}
              />
              <Field label="Consumer key" name="consumerKey" required error={problemWith("consumerKey")} />
              <Field label="Consumer secret" name="consumerSecret" type="password" autoComplete="new-password" required error={problemWith("consumerSecret")} />
              <Field label="Passkey" name="passkey" type="password" autoComplete="new-password" required error={problemWith("passkey")} />
              <p className="text-[11px] leading-relaxed text-on-surface-variant">
                The keys come from Safaricom’s developer portal, developer.safaricom.co.ke.
                We check them with Safaricom before saving, and never show them again.
              </p>
              {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
              <Button type="submit" disabled={busy} className={SAVE}>
                {busy ? "Checking with Safaricom…" : isTill ? "Save till" : "Save paybill"}
              </Button>
            </form>
          )}
    </div>
  );
}

/** Everybody who can open this console. */
export function StaffList({ staff }: { staff: GetResponse<"/staff">["data"] }) {
  const { busy, send, problemWith, problemBesides } = useSend(HERE);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email"));

    if (await send(() => addStaff(email)))
      form.reset();
  }

  const problem = problemBesides("email");

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {staff.map(person => (
          <li
            key={person.id}
            className="flex items-start justify-between gap-3 rounded-lg bg-surface-container-lowest p-3 ring-1 ring-outline-variant/50"
          >
            <div className="min-w-0">
              <p className="truncate text-sm text-on-surface">{person.name}</p>
              <p className="truncate text-xs text-on-surface-variant">
                {person.email}
                {!person.isActive && " (no access)"}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void send(() => setStaffAccess(person.id, !person.isActive))}
              aria-label={`${person.isActive ? "Remove access for" : "Give access back to"} ${person.name}`}
              className={`shrink-0 text-xs underline ${person.isActive ? "text-error" : "text-primary"}`}
            >
              {person.isActive ? "Remove access" : "Give access back"}
            </button>
          </li>
        ))}
      </ul>
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}

      <form onSubmit={submit} className="space-y-3 rounded-lg bg-surface-container p-3">
        <Field
          label="Email address"
          name="email"
          type="email"
          required
          hint="They need an account on this site first."
          error={problemWith("email")}
        />
        <Button type="submit" disabled={busy} className={SAVE}>Give access</Button>
      </form>
    </div>
  );
}
