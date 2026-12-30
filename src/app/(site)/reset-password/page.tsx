import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/password-forms";
import { requireOpenSite } from "@/lib/site";

export const metadata: Metadata = {
  title: "Set a new password",
  // The link that opens this page is as good as the password until it is used,
  // so it is not told to any page this one leads to.
  referrer: "no-referrer",
};

/** Where the link in the email leads. The API decides whether it still works. */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  await requireOpenSite();
  const { token } = await searchParams;

  return (
    <div className="px-4 py-10">
      <h1 className="font-headline text-2xl text-on-surface">Set a new password</h1>
      <ResetPasswordForm token={typeof token === "string" ? token : ""} />
    </div>
  );
}
