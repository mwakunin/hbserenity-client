import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getMpesaSettings, getPlan, getStaff } from "@/app/admin/settings/actions";
import { AddressForm, ColourForm, DetailsForm, LogoForm, MpesaForm, StaffList } from "@/components/admin/host-settings";
import { PlanSection } from "@/components/admin/plan";
import { hostAddress } from "@/lib/address";
import { ApiError } from "@/lib/api/client";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const host = await requireAdmin("/admin/settings");

  const address = hostAddress(host.subdomain, (await headers()).get("host") ?? "");

  let mpesa, staff, plan;
  try {
    [mpesa, staff, plan] = await Promise.all([getMpesaSettings(), getStaff(), getPlan()]);
  }
  catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403))
      redirect("/sign-in?next=%2Fadmin%2Fsettings");
    throw error;
  }

  return (
    <div className="space-y-8 px-4 py-6">
      <h1 className="font-headline text-2xl text-on-surface">Settings</h1>

      <section>
        <h2 className="font-headline text-lg text-on-surface">Your details</h2>
        <p className="mb-3 mt-1 text-xs text-on-surface-variant">Guests see these on every page.</p>
        <DetailsForm host={host} />
      </section>

      <section className="space-y-5">
        <h2 className="font-headline text-lg text-on-surface">How your site looks</h2>
        <LogoForm host={host} />
        <ColourForm host={host} />
      </section>

      <section>
        <h2 className="mb-1 font-headline text-lg text-on-surface">M-Pesa</h2>
        <MpesaForm settings={mpesa} />
      </section>

      {plan.state !== "free" && (
        <section id="plan" className="scroll-mt-16">
          <h2 className="mb-1 font-headline text-lg text-on-surface">Your plan</h2>
          <PlanSection plan={plan} />
        </section>
      )}

      <section>
        <h2 className="mb-1 font-headline text-lg text-on-surface">Your address</h2>
        <AddressForm
          address={address}
          subdomain={host.subdomain}
          rootAddress={address.slice(host.subdomain.length)}
        />
      </section>

      <section>
        <h2 className="font-headline text-lg text-on-surface">People with access</h2>
        <p className="mb-3 mt-1 text-xs text-on-surface-variant">
          Each of them can do everything here, including changing where guests pay.
        </p>
        <StaffList staff={staff.data} />
      </section>
    </div>
  );
}
