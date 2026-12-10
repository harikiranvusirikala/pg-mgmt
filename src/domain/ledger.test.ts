import { describe, expect, it } from "vitest";
import { buildLedger, settlement } from "./ledger";
import type { ChargeFacts, PaymentFacts, RentRules, StayFacts } from "./types";

const rules: RentRules = { mode: "joiningDate", dueDay: 1, graceDays: 5 };
const stay: StayFacts = {
  id: "s1",
  tenantId: "t1",
  startDate: "2026-10-15",
  rooms: [{ roomId: "501", from: "2026-10-15" }],
  rent: [{ from: "2026-10-15", amount: 600000 }],
  deposit: 1000000,
  continuousStay: true,
};
const deposit: ChargeFacts = { id: "c1", stayId: "s1", kind: "deposit", amount: 1000000, dueDate: "2026-10-15", description: "" };
const pay = (id: string, paidOn: string, amount: number, more: Partial<PaymentFacts> = {}): PaymentFacts => ({ id, stayId: "s1", direction: "in", amount, paidOn, ...more });

describe("buildLedger", () => {
  it("adds up rent and deposit, and settles the oldest dues first", () => {
    // Owed by 10 Dec: deposit 10,000 + rent for Oct and Nov (12,000) = 22,000. Paid 16,000.
    const ledger = buildLedger({ stays: [stay], charges: [deposit], payments: [pay("p1", "2026-10-15", 1600000)], rules, today: "2026-12-10" });
    expect(ledger.balance).toBe(600000);
    expect(ledger.due).toBe(600000);
    expect(ledger.overdueSince).toBe("2026-11-15");
    expect(ledger.overdue).toBe(true); // 25 days past, grace is 5
    expect(ledger.nextDueDate).toBe("2026-11-15");
    expect(ledger.depositHeld).toBe(1000000);
    expect(ledger.lines.map((l) => [l.date, l.kind, l.amount])).toEqual([
      ["2026-10-15", "rent", 600000],
      ["2026-10-15", "deposit", 1000000],
      ["2026-10-15", "payment", -1600000],
      ["2026-11-15", "rent", 600000],
    ]);
  });

  it("is paid up with credit after overpaying, and the next due date is the next rent", () => {
    const ledger = buildLedger({ stays: [stay], charges: [deposit], payments: [pay("p1", "2026-10-15", 1600000), pay("p2", "2026-11-14", 700000)], rules, today: "2026-12-10" });
    expect(ledger).toMatchObject({ balance: -100000, due: 0, credit: 100000, overdueSince: null, overdue: false, nextDueDate: "2026-12-15" });
  });

  it("counts partial payments, and dues within the grace days aren't overdue", () => {
    const ledger = buildLedger({ stays: [stay], charges: [deposit], payments: [pay("p1", "2026-10-15", 1600000), pay("p2", "2026-11-16", 400000)], rules, today: "2026-11-18" });
    expect(ledger).toMatchObject({ due: 200000, overdueSince: "2026-11-15", overdue: false });
  });

  it("ignores voided payments and charges, and future-dated lines", () => {
    const ledger = buildLedger({
      stays: [stay],
      charges: [deposit, { id: "c2", stayId: "s1", kind: "extra", amount: 50000, dueDate: "2026-10-20", description: "Electricity", voided: true }],
      payments: [pay("p1", "2026-10-15", 1600000), pay("p2", "2026-10-16", 600000, { voided: true })],
      rules,
      today: "2026-10-20",
    });
    expect(ledger.balance).toBe(0);
    expect(ledger.lines).toHaveLength(3);
  });

  it("applies discounts and extra charges", () => {
    const charges: ChargeFacts[] = [
      deposit,
      { id: "c2", stayId: "s1", kind: "extra", amount: 85000, dueDate: "2026-11-01", description: "Electricity, October" },
      { id: "c3", stayId: "s1", kind: "discount", amount: 100000, dueDate: "2026-11-15", description: "Diwali" },
    ];
    const ledger = buildLedger({ stays: [stay], charges, payments: [pay("p1", "2026-10-15", 1600000)], rules, today: "2026-11-20" });
    expect(ledger.balance).toBe(85000 + 600000 - 100000);
    // Credits (the payment and the discount) settle the oldest dues first, electricity included.
    expect(ledger.overdueSince).toBe("2026-11-15");
  });

  it("knows how much of a deposit paid in parts is held", () => {
    // Rent first (same day, listed first), then the deposit: 13,000 paid covers rent 6,000 and 7,000 of the deposit.
    const ledger = buildLedger({ stays: [stay], charges: [deposit], payments: [pay("p1", "2026-10-15", 1300000)], rules, today: "2026-10-20" });
    expect(ledger.depositHeld).toBe(700000);
    expect(ledger.depositOutstanding).toBe(1000000);
    expect(ledger.due).toBe(300000);
  });
});

describe("settlement at check-out", () => {
  it("refunds the deposit less what's still owed", () => {
    expect(settlement({ balance: 600000, depositOutstanding: 1000000 })).toEqual({ release: 1000000, refund: 400000, owed: 0 });
  });

  it("leaves dues larger than the deposit owed", () => {
    expect(settlement({ balance: 1500000, depositOutstanding: 1000000 })).toEqual({ release: 1000000, refund: 0, owed: 500000 });
  });

  it("is zero once the deposit is released and refunded", () => {
    const leftStay = { ...stay, endDate: "2026-11-15" };
    const charges: ChargeFacts[] = [deposit, { id: "c9", stayId: "s1", kind: "depositRelease", amount: 1000000, dueDate: "2026-11-15", description: "" }];
    const payments = [pay("p1", "2026-10-15", 1600000), pay("r1", "2026-11-15", 1000000, { direction: "out" })];
    const ledger = buildLedger({ stays: [leftStay], charges, payments, rules, today: "2026-12-10" });
    expect(ledger).toMatchObject({ balance: 0, depositHeld: 0, depositOutstanding: 0, nextDueDate: null });
  });
});
