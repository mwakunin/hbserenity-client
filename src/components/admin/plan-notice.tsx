import Link from "next/link";

import { getPlan } from "@/app/admin/settings/actions";
import { windowOf } from "@/lib/dashboard";
import { planNotice } from "@/lib/plan";
import { isSiteAdmin } from "@/lib/session";

/** Warns a host whose plan is ending, on every page of the console. */
export async function PlanNotice() {
  // The layout this sits in is drawn for anybody, and each page turns away who
  // has no business here. The API would refuse them this too.
  if (!await isSiteAdmin())
    return null;

  // A warning is not worth losing the page over.
  const plan = await getPlan().catch(() => null);
  const notice = plan && planNotice(plan, windowOf(7).to);

  if (!notice)
    return null;

  return (
    <p
      role={notice.urgent ? "alert" : "status"}
      className={`px-4 py-2 text-xs ${notice.urgent
        ? "bg-error-container text-on-error-container"
        : "bg-secondary-container text-on-secondary-container"}`}
    >
      {notice.text}
      {" "}
      <Link href="/admin/settings#plan" className="underline">See your plan</Link>
    </p>
  );
}
