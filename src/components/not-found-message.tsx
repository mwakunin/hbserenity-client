import Link from "next/link";

import { getSite } from "@/lib/site";

/** Says which thing is missing: the page, or the whole site. */
export async function NotFoundMessage() {
  const { status } = await getSite();

  if (status === "unknown") {
    return (
      <Message title="There is no site at this address">
        Check the address your host gave you.
      </Message>
    );
  }

  if (status === "suspended") {
    return (
      <Message title="This site is closed at the moment">
        If you have a booking here, please contact your host directly.
      </Message>
    );
  }

  return (
    <Message title="We could not find that page">
      It may have been moved, or the listing taken down.
      {" "}
      <Link href="/" className="text-primary underline">Go to the first page</Link>
    </Message>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[480px] px-4 py-16">
      <h1 className="font-headline text-2xl text-on-surface">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{children}</p>
    </div>
  );
}
