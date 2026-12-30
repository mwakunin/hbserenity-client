import { describe, expect, it } from "vitest";

import type { Plan } from "./plan";

import { describePlan, planNotice } from "./plan";

const PLAN: Plan = {
  state: "paid",
  paidUntil: "2026-06-30",
  lastBookingDay: "2026-07-07",
  monthlyPriceCents: 150_000,
  paysByMpesa: true,
  payments: [],
};
const FREE: Plan = { ...PLAN, state: "free", paidUntil: null, lastBookingDay: null };

describe("the notice at the top of the console", () => {
  it.each(["trial", "paid"] as const)("says a %s is ending only once it is close", (state) => {
    expect(planNotice({ ...PLAN, state }, "2026-06-29")).toBeNull();
    expect(planNotice({ ...PLAN, state }, "2026-06-30")).toMatchObject({ urgent: false });
  });

  it("says until when guests can still book", () => {
    expect(planNotice({ ...PLAN, state: "overdue" }, "2026-07-08"))
      .toEqual({ text: expect.stringContaining("7 Jul 2026"), urgent: true });
  });

  it("says when they no longer can", () => {
    expect(planNotice({ ...PLAN, state: "stopped" }, "2026-07-20"))
      .toEqual({ text: expect.stringContaining("cannot book"), urgent: true });
  });

  it("says nothing to a host who is not charged", () => {
    expect(planNotice(FREE, "2099-01-01")).toBeNull();
  });
});

describe("where a host stands", () => {
  it.each([
    ["trial", /free trial runs until 30 Jun 2026.*KES 1,500 a month/],
    ["paid", /Paid until 30 Jun 2026/],
    ["overdue", /Pay by 7 Jul 2026/],
    ["stopped", /have stopped.*paid until 30 Jun 2026/],
  ] as const)("is told when it is %s", (state, expected) => {
    expect(describePlan({ ...PLAN, state })).toMatch(expected);
  });
});
