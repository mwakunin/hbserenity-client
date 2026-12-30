import type { GetResponse } from "@/lib/api/client";

import { formatDate, formatMoney } from "@/lib/format";

/** What a host pays for their site, in words. The API decides where they stand. */

export type Plan = GetResponse<"/host/plan">;

export function describePlan(plan: Plan): string {
  // Not charged, so there is nothing to say.
  if (plan.state === "free" || !plan.paidUntil || !plan.lastBookingDay || plan.monthlyPriceCents === null)
    return "";

  const until = formatDate(plan.paidUntil);
  const price = `${formatMoney(plan.monthlyPriceCents)} a month`;

  switch (plan.state) {
    case "trial":
      return `Your free trial runs until ${until}. After that it is ${price}.`;
    case "paid":
      return `Paid until ${until}. It is ${price}.`;
    case "overdue":
      return `Your site was paid until ${until}. Pay by ${formatDate(plan.lastBookingDay)} to go on taking bookings. It is ${price}.`;
    case "stopped":
      return `New bookings have stopped, because your site was paid until ${until}. They open again as soon as you pay. It is ${price}.`;
  }
}

/**
 * What to say at the top of the console, or null when nothing is pressing.
 *
 * @param soon the day up to which an ending is worth mentioning
 */
export function planNotice(plan: Plan, soon: string): { text: string; urgent: boolean } | null {
  if (!plan.paidUntil || !plan.lastBookingDay)
    return null;

  switch (plan.state) {
    case "stopped":
      return { text: "Guests cannot book at the moment, because your plan has run out.", urgent: true };
    case "overdue":
      return { text: `Your plan has run out. Guests can book until ${formatDate(plan.lastBookingDay)}.`, urgent: true };
    case "trial":
    case "paid":
      return plan.paidUntil <= soon
        ? {
            text: `Your ${plan.state === "trial" ? "free trial" : "plan"} ends on ${formatDate(plan.paidUntil)}.`,
            urgent: false,
          }
        : null;
    default:
      return null;
  }
}
