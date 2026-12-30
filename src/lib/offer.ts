import type { GetResponse } from "@/lib/api/client";

import { formatMoney, pluralise } from "@/lib/format";

/** What having a site costs, or null when hosts are not charged. */
export function describeOffer({ monthlyPriceCents, trialDays }: GetResponse<"/offer">): string | null {
  if (monthlyPriceCents === null)
    return null;

  const price = `${formatMoney(monthlyPriceCents)} a month`;
  return trialDays ? `Free for ${pluralise(trialDays, "day")}, then ${price}.` : `${price}.`;
}
