import { addDays, daysBetween, formatDate, type IsoDate } from "./dates";
import type { Paise } from "./money";
import { rentPeriods } from "./rent";
import type { ChargeFacts, ChargeKind, PaymentFacts, RentRules, StayFacts } from "./types";

/**
 * A tenant's money, from their stays, charges and payments (ARCHITECTURE.md §6). Nothing here is
 * stored: change a payment or a rent and every total follows.
 */
export type LineKind = "rent" | ChargeKind | "payment" | "refund";

export interface LedgerLine {
  date: IsoDate;
  kind: LineKind;
  description: string;
  /** Positive: owed by the tenant. Negative: paid or credited. */
  amount: Paise;
  /** The charge or payment it comes from (rent lines have none). */
  sourceId?: string;
  stayId: string;
}

export interface Ledger {
  /** Every line up to `today`, oldest first; on the same day, charges before payments. */
  lines: LedgerLine[];
  /** Positive: the tenant owes this now. Negative: they have credit. */
  balance: Paise;
  due: Paise;
  credit: Paise;
  /** The oldest due date not yet covered (payments settle the oldest dues first); null when paid up. */
  overdueSince: IsoDate | null;
  /** Past the PG's grace days. */
  overdue: boolean;
  /** The old app's "renewal date": the oldest unpaid due date, or the next rent due date. */
  nextDueDate: IsoDate | null;
  /** The part of the deposit paid and not yet released. */
  depositHeld: Paise;
  /** Deposit charged and not yet released (paid or not): what check-out releases. */
  depositOutstanding: Paise;
}

const CHARGE_SIGN: Record<ChargeKind, 1 | -1> = { deposit: 1, extra: 1, discount: -1, depositRelease: -1 };
const CHARGE_LABEL: Record<ChargeKind, string> = { deposit: "Security deposit", extra: "Charge", discount: "Discount", depositRelease: "Deposit released" };

export function buildLedger({
  stays,
  charges,
  payments,
  rules,
  today,
}: {
  stays: StayFacts[];
  charges: ChargeFacts[];
  payments: PaymentFacts[];
  rules: RentRules;
  today: IsoDate;
}): Ledger {
  const all: LedgerLine[] = [];
  for (const stay of stays) {
    for (const period of rentPeriods(stay, rules, today)) {
      const label = `Rent ${formatDate(period.from, { year: false })} – ${formatDate(addDays(period.to, -1))}${period.prorated ? " (part month)" : ""}`;
      all.push({ date: period.dueDate, kind: "rent", description: label, amount: period.amount, stayId: stay.id });
    }
  }
  for (const charge of charges) {
    if (charge.voided) continue;
    all.push({
      date: charge.dueDate,
      kind: charge.kind,
      description: charge.description || CHARGE_LABEL[charge.kind],
      amount: CHARGE_SIGN[charge.kind] * charge.amount,
      sourceId: charge.id,
      stayId: charge.stayId,
    });
  }
  for (const payment of payments) {
    if (payment.voided) continue;
    all.push({
      date: payment.paidOn,
      kind: payment.direction === "in" ? "payment" : "refund",
      description: payment.direction === "in" ? "Payment" : "Refund",
      amount: payment.direction === "in" ? -payment.amount : payment.amount,
      sourceId: payment.id,
      stayId: payment.stayId,
    });
  }

  const lines = all
    .filter((line) => line.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date) || Number(a.amount < 0) - Number(b.amount < 0));
  const balance = lines.reduce((sum, line) => sum + line.amount, 0);

  // Oldest dues first: walk the debits by date and spend the credits on them.
  let credits = -lines.filter((l) => l.amount < 0).reduce((sum, l) => sum + l.amount, 0);
  let overdueSince: IsoDate | null = null;
  let depositPaid = 0;
  for (const line of lines.filter((l) => l.amount > 0)) {
    const covered = Math.min(credits, line.amount);
    credits -= covered;
    if (line.kind === "deposit") depositPaid += covered;
    if (covered < line.amount && overdueSince === null) overdueSince = line.date;
  }
  if (balance <= 0) overdueSince = null;

  const sumKind = (kind: ChargeKind) => charges.filter((c) => !c.voided && c.kind === kind).reduce((sum, c) => sum + c.amount, 0);
  const released = sumKind("depositRelease");
  const depositOutstanding = Math.max(sumKind("deposit") - released, 0);
  const depositHeld = Math.max(depositPaid - released, 0);

  let nextDueDate = overdueSince;
  if (!nextDueDate) {
    for (const stay of stays) {
      const upcoming = rentPeriods(stay, rules, addDays(today, 62)).find((p) => p.dueDate > today);
      if (upcoming && (!nextDueDate || upcoming.dueDate < nextDueDate)) nextDueDate = upcoming.dueDate;
    }
  }

  return {
    lines,
    balance,
    due: Math.max(balance, 0),
    credit: Math.max(-balance, 0),
    overdueSince,
    overdue: overdueSince !== null && daysBetween(overdueSince, today) > rules.graceDays,
    nextDueDate,
    depositHeld,
    depositOutstanding,
  };
}

export interface Settlement {
  /** Released at check-out: the whole outstanding deposit, paid or not. */
  release: Paise;
  /** Owed after the release; or, if negative, what to refund. */
  refund: Paise;
  owed: Paise;
}

/**
 * Check-out (F7): the deposit is released (a credit), then whatever is left is refunded to the tenant
 * or still owed by them. `ledger` must include rent up to the leaving day.
 */
export function settlement(ledger: Pick<Ledger, "balance" | "depositOutstanding">): Settlement {
  const after = ledger.balance - ledger.depositOutstanding;
  return { release: ledger.depositOutstanding, refund: Math.max(-after, 0), owed: Math.max(after, 0) };
}
