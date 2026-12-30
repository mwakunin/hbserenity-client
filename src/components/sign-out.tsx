"use client";

import { signOut } from "@/lib/auth-client";

export function SignOut({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      // A full load, not a client navigation: the router may still hold pages
      // that were made for the person who just left.
      onClick={() => void signOut().finally(() => {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
      })}
    >
      Sign out
    </button>
  );
}
