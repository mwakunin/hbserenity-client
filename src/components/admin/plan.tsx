"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { Plan } from "@/lib/plan";

import { getPlan, payPlan } from "@/app/admin/settings/actions";
import { Field } from "@/components/form";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney, pluralise } from "@/lib/format";
import { describePlan } from "@/lib/plan";

const MONTHS = [1, 3, 6, 12];

/** What the host pays us for the site, and paying it. */
export function PlanSection({ plan }: { plan: Plan }) {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-on-surface">{describePlan(plan)}</p>
      {plan.state === "stopped" && (
        <p className="text-xs leading-relaxed text-on-surface-variant">
          Guests who have already booked are not affected. They can still pay you and stay.
        </p>
      )}
      {plan.paysByMpesa
        ? <PayPlan priceCents={plan.monthlyPriceCents ?? 0} payments={plan.payments} />
        : <p className="text-xs text-on-surface-variant">Contact us to pay.</p>}
      <Payments payments={plan.payments} />
    </div>
  );
}

/**
 * Safaricom's answer goes to the API, some seconds after the PIN is entered. So
 * once the prompt is out, this watches the payment and not the request.
 */
function PayPlan({ priceCents, payments }: { priceCents: number; payments: Plan["payments"] }) {
  const router = useRouter();
  const [months, setMonths] = useState(1);
  // One may be under way from before, if the page was left and opened again.
  const [watched, setWatched] = useState(payments.find(payment => payment.status === "pending")?.id ?? null);
  // Asking again does not end the first prompt, which can still be paid. So it
  // is watched until another one has really gone out.
  const [isRetrying, setIsRetrying] = useState(false);

  const pay = useMutation({
    mutationFn: payPlan,
    onSuccess: (result) => {
      if (result.status === "sent") {
        setWatched(result.paymentId);
        setIsRetrying(false);
      }
      else if (result.status === "unauthenticated")
        router.push("/sign-in?next=%2Fadmin%2Fsettings");
    },
  });

  const watching = useQuery({
    queryKey: ["plan-payment", watched],
    queryFn: async () => (await getPlan()).payments.find(payment => payment.id === watched) ?? null,
    enabled: watched !== null,
    refetchInterval: query => query.state.data?.status === "pending" || !query.state.data ? 3000 : false,
  });

  const outcome = watched ? watching.data?.status : undefined;

  // The paid-until day is on the page around this, which the server draws.
  useEffect(() => {
    if (outcome && outcome !== "pending")
      router.refresh();
  }, [outcome, router]);

  if (outcome === "success") {
    return (
      <p role="status" className="rounded-lg bg-surface-container p-4 text-sm text-on-surface">
        Paid. Thank you.
      </p>
    );
  }

  const isWaiting = watched !== null && (outcome === undefined || outcome === "pending");

  if (isWaiting && !isRetrying) {
    return (
      <div role="status" className="space-y-1 rounded-lg bg-surface-container p-4">
        <p className="text-sm font-medium text-on-surface">Check your phone</p>
        <p className="text-xs leading-relaxed text-on-surface-variant">
          Enter your M-Pesa PIN to pay. This page changes when Safaricom confirms it.
        </p>
        <button type="button" onClick={() => setIsRetrying(true)} className="text-xs text-primary underline">
          Nothing arrived? Try again
        </button>
      </div>
    );
  }

  const refused = pay.data?.status === "invalid" ? pay.data : null;
  const phoneProblem = refused?.field === "phoneNumber" ? refused.message : undefined;
  const problem = pay.isError
    ? "The payment could not be started. Please try again."
    : refused && !phoneProblem
      ? refused.message
      : outcome && !isWaiting && !pay.isPending
        ? "The last payment did not go through, and nothing was added. You can try again."
        : null;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        pay.mutate({ phoneNumber: String(new FormData(event.currentTarget).get("phoneNumber")), months });
      }}
      className="space-y-3 rounded-lg bg-surface-container p-3"
    >
      <label className="block text-xs text-on-surface-variant">
        Pay for
        <select
          value={months}
          onChange={event => setMonths(Number(event.target.value))}
          className="mt-1 w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface"
        >
          {MONTHS.map(count => (
            <option key={count} value={count}>
              {`${pluralise(count, "month")}, ${formatMoney(count * priceCents)}`}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="M-Pesa number"
        name="phoneNumber"
        type="tel"
        required
        placeholder="07XX XXX XXX"
        error={phoneProblem}
      />
      {problem && <p role="alert" className="text-xs text-error">{problem}</p>}
      <Button type="submit" disabled={pay.isPending} className="w-full bg-cta text-cta-foreground hover:bg-cta/90">
        {pay.isPending ? "Sending the request…" : `Pay ${formatMoney(months * priceCents)}`}
      </Button>
    </form>
  );
}

const OUTCOME: Record<Plan["payments"][number]["status"], string> = {
  pending: "Waiting",
  success: "Paid",
  failed: "Not paid",
  timeout: "No answer from M-Pesa",
};

function Payments({ payments }: { payments: Plan["payments"] }) {
  if (payments.length === 0)
    return null;

  return (
    <details className="text-xs text-on-surface-variant">
      <summary className="cursor-pointer text-primary">Your payments</summary>
      <ul className="mt-2 divide-y divide-outline-variant/50">
        {payments.map(payment => (
          <li key={payment.id} className="flex justify-between gap-3 py-2">
            <span>
              {`${formatDate(payment.createdAt.slice(0, 10))}, ${pluralise(payment.months, "month")}`}
              {payment.mpesaReceiptNumber && <span className="block">{payment.mpesaReceiptNumber}</span>}
            </span>
            <span className="text-right text-on-surface">
              {formatMoney(payment.amountCents)}
              <span className="block text-on-surface-variant">{OUTCOME[payment.status]}</span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
