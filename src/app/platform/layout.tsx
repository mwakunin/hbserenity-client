import Link from "next/link";

import { SignOut } from "@/components/sign-out";
import { PRODUCT_NAME } from "@/lib/site";

/** The operator's shell. The pages check who is asking, as the admin's do. */
export default function PlatformLayout({ children }: LayoutProps<"/platform">) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-[640px] flex-col bg-surface-container-low">
      <header className="flex items-center justify-between bg-primary px-4 py-3 text-on-primary">
        <Link href="/platform" className="font-headline text-lg">{PRODUCT_NAME}</Link>
        <SignOut className="text-xs underline opacity-80" />
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
