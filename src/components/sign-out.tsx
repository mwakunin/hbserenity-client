"use client";

import { useState } from "react";

import { signOut } from "@/lib/auth-client";

export function SignOut({ className }: { className?: string }) {
  const [hasFailed, setHasFailed] = useState(false);

  async function leave() {
    // It answers with an `error`, and throws only when the API was not reached.
    // Either way they are still signed in, and leaving the page would hide that.
    const isOut = await signOut().then(result => !result.error, () => false);
    setHasFailed(!isOut);

    // A full load, not a client navigation: the router may still hold pages
    // that were made for the person who just left.
    if (isOut) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    }
  }

  return (
    <button type="button" className={className} onClick={() => void leave()} aria-live="polite">
      {hasFailed ? "Still signed in. Try again" : "Sign out"}
    </button>
  );
}
