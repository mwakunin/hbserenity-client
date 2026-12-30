import { SignInForm } from "@/components/sign-in-form";
import { safeNext } from "@/lib/navigation";
import { requireOpenSite } from "@/lib/site";

export const metadata = { title: "Sign in" };

/**
 * Signing in is required before booking.
 *
 * A booking belongs to a guest — the API takes `guestId` from the session and
 * never from the request — so there is no anonymous path to a reservation.
 *
 * The operator signs in on the product's own address. A session belongs to the
 * address it was started at, though the account works at all of them.
 */
export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const isNew = params.new !== undefined;
  const site = await requireOpenSite();

  return (
    <div className="px-4 py-10">
      <h1 className="font-headline text-2xl text-on-surface">
        {isNew ? "Create your account" : "Sign in"}
      </h1>
      {site.status === "open" && (
        <p className="mt-2 text-sm text-on-surface-variant">
          Your bookings and payment receipts live in your account.
        </p>
      )}
      <SignInForm next={next} isNew={isNew} />
    </div>
  );
}
