import { ObjectId, type Db } from "mongodb";
import type { IsoDate } from "@/domain/dates";
import { buildLedger, settlement, type Ledger } from "@/domain/ledger";
import type { Paise } from "@/domain/money";
import { formatReceiptNo } from "@/domain/receipts";
import { StayError } from "@/domain/stay-ops";
import { roomOn, stayCovers } from "@/domain/stays";
import type { ChargeFacts, PaymentFacts, RentRules, StayFacts } from "@/domain/types";
import type { Database } from "../db";
import { toObjectId } from "../ids";
import { collections, type ChargeDoc, type PaymentDoc, type PaymentMethod } from "./collections";
import { staysForPg } from "./stays";

const chargeFacts = (c: ChargeDoc): ChargeFacts => ({ id: c._id.toHexString(), stayId: c.stayId.toHexString(), kind: c.kind, amount: c.amount, dueDate: c.dueDate, description: c.description, voided: !!c.voidedAt });
const paymentFacts = (p: PaymentDoc): PaymentFacts => ({ id: p._id.toHexString(), stayId: p.stayId.toHexString(), direction: p.direction, amount: p.amount, paidOn: p.paidOn, voided: !!p.voidedAt });

/** Everything money-related in a PG, loaded once (a PG has at most a few thousand records). */
async function moneyFacts(db: Db, pgId: string) {
  const c = collections(db);
  const pg = toObjectId(pgId);
  const [stays, charges, payments] = await Promise.all([staysForPg(db, pgId), c.charges.find({ pgId: pg }).toArray(), c.payments.find({ pgId: pg }).toArray()]);
  return { stays, charges, payments };
}

function ledgerOf(facts: Awaited<ReturnType<typeof moneyFacts>>, tenantId: string, rules: RentRules, today: IsoDate): Ledger {
  return buildLedger({
    stays: facts.stays.filter((s) => s.tenantId === tenantId),
    charges: facts.charges.filter((c) => c.tenantId.toHexString() === tenantId).map(chargeFacts),
    payments: facts.payments.filter((p) => p.tenantId.toHexString() === tenantId).map(paymentFacts),
    rules,
    today,
  });
}

export interface TenantMoney {
  ledger: Ledger;
  charges: ChargeDoc[];
  payments: PaymentDoc[];
  /** The stay new charges and payments belong to: the current one, else the latest. */
  stay: StayFacts | null;
  /** After check-out with deposit still outstanding: what releasing it would leave. */
  settlement: ReturnType<typeof settlement> | null;
}

export async function moneyForTenant(db: Db, pgId: string, tenantId: string, rules: RentRules, today: IsoDate): Promise<TenantMoney> {
  const facts = await moneyFacts(db, pgId);
  const ledger = ledgerOf(facts, tenantId, rules, today);
  const theirs = facts.stays.filter((s) => s.tenantId === tenantId).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const stay = theirs.find((s) => stayCovers(s, today) || s.startDate > today) ?? theirs[0] ?? null;
  return {
    ledger,
    charges: facts.charges.filter((c) => c.tenantId.toHexString() === tenantId),
    payments: facts.payments.filter((p) => p.tenantId.toHexString() === tenantId).sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.createdAt.getTime() - a.createdAt.getTime()),
    stay,
    settlement: stay?.endDate && stay.endDate <= today && ledger.depositOutstanding > 0 ? settlement(ledger) : null,
  };
}

export interface DueRow {
  tenantId: string;
  name: string;
  phone?: string;
  roomNo?: string;
  due: Paise;
  credit: Paise;
  overdueSince: IsoDate | null;
  overdue: boolean;
  nextDueDate: IsoDate | null;
  staying: boolean;
}

/** Every tenant with a stay, with what they owe now (the old app's "payment due", as an amount). */
export async function duesForPg(db: Db, pgId: string, rules: RentRules, today: IsoDate): Promise<DueRow[]> {
  const c = collections(db);
  const pg = toObjectId(pgId);
  const [facts, tenants, rooms] = await Promise.all([moneyFacts(db, pgId), c.tenants.find({ pgId: pg }, { projection: { name: 1, phone: 1 } }).toArray(), c.rooms.find({ pgId: pg }, { projection: { roomNo: 1 } }).toArray()]);
  const roomNo = new Map(rooms.map((r) => [r._id.toHexString(), r.roomNo]));
  const rows: DueRow[] = [];
  for (const t of tenants) {
    const id = t._id.toHexString();
    const theirs = facts.stays.filter((s) => s.tenantId === id);
    if (theirs.length === 0) continue;
    const ledger = ledgerOf(facts, id, rules, today);
    const current = theirs.find((s) => stayCovers(s, today));
    const room = current ? roomOn(current, today) : null;
    rows.push({ tenantId: id, name: t.name, ...(t.phone && { phone: t.phone }), ...(room && { roomNo: roomNo.get(room) }), due: ledger.due, credit: ledger.credit, overdueSince: ledger.overdueSince, overdue: ledger.overdue, nextDueDate: ledger.nextDueDate, staying: !!current });
  }
  return rows.sort((a, b) => (a.overdueSince ?? "9999").localeCompare(b.overdueSince ?? "9999") || a.name.localeCompare(b.name));
}

async function stayForTenant(db: Db, pgId: string, tenantId: string, today: IsoDate): Promise<StayFacts> {
  const stays = (await staysForPg(db, pgId)).filter((s) => s.tenantId === tenantId).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const stay = stays.find((s) => stayCovers(s, today) || s.startDate > today) ?? stays[0];
  if (!stay) throw new StayError("They haven't stayed here yet: check them in first.");
  return stay;
}

export interface PaymentInput {
  tenantId: string;
  direction: "in" | "out";
  amount: Paise;
  method: PaymentMethod;
  paidOn: IsoDate;
  reference?: string;
  note?: string;
}

/** Records a payment (F9) with the next receipt number, issued in the same transaction. */
export async function recordPayment(database: Database, pgId: string, input: PaymentInput, by: string, today: IsoDate): Promise<{ id: string; receiptNo: string }> {
  if (input.amount <= 0) throw new StayError("Enter the amount.");
  if (input.paidOn > today) throw new StayError("The payment date can't be in the future.");
  const { db, client } = database;
  const c = collections(db);
  const stay = await stayForTenant(db, pgId, input.tenantId, today);
  const id = new ObjectId();
  let receiptNo = "";
  await client.withSession((session) =>
    session.withTransaction(async () => {
      const pg = await c.pgs.findOneAndUpdate({ _id: toObjectId(pgId) }, { $inc: { receiptCounter: 1 } }, { session, returnDocument: "after" });
      if (!pg) throw new StayError("This PG no longer exists.");
      receiptNo = formatReceiptNo(pg.receiptCode, pg.receiptCounter);
      await c.payments.insertOne(
        {
          _id: id,
          pgId: pg._id,
          tenantId: toObjectId(input.tenantId),
          stayId: toObjectId(stay.id),
          direction: input.direction,
          amount: input.amount,
          method: input.method,
          paidOn: input.paidOn,
          ...(input.reference && { reference: input.reference }),
          ...(input.note && { note: input.note }),
          receiptNo,
          by: new ObjectId(by),
          createdAt: new Date(),
        },
        { session },
      );
    }),
  );
  return { id: id.toHexString(), receiptNo };
}

/** A one-off charge (electricity, damages) or a discount (a waived month), on their current or latest stay. */
export async function addCharge(db: Db, pgId: string, input: { tenantId: string; kind: "extra" | "discount"; amount: Paise; dueDate: IsoDate; description: string }, by: string, today: IsoDate): Promise<void> {
  if (input.amount <= 0) throw new StayError("Enter the amount.");
  const stay = await stayForTenant(db, pgId, input.tenantId, today);
  await collections(db).charges.insertOne({ _id: new ObjectId(), pgId: toObjectId(pgId), tenantId: toObjectId(input.tenantId), stayId: toObjectId(stay.id), kind: input.kind, amount: input.amount, dueDate: input.dueDate, description: input.description, by: new ObjectId(by), createdAt: new Date() });
}

/** Voids a payment or charge with a reason; it stays in the history, crossed out. */
export async function voidEntry(db: Db, pgId: string, kind: "payment" | "charge", id: string, reason: string): Promise<void> {
  const c = collections(db);
  const filter = { _id: toObjectId(id), pgId: toObjectId(pgId), voidedAt: { $exists: false } };
  const update = { $set: { voidedAt: new Date(), voidReason: reason } };
  const result = kind === "payment" ? await c.payments.updateOne(filter, update) : await c.charges.updateOne(filter, update);
  if (result.matchedCount === 0) throw new StayError("It's already voided, or no longer exists.");
}

/**
 * Check-out settlement (F7): releases the outstanding deposit as a credit dated the leaving day. What's
 * left is then refunded with recordPayment (direction "out"), or still owed.
 */
export async function releaseDeposit(db: Db, pgId: string, tenantId: string, rules: RentRules, today: IsoDate, by: string): Promise<{ refund: Paise; owed: Paise }> {
  const money = await moneyForTenant(db, pgId, tenantId, rules, today);
  if (!money.stay?.endDate || money.stay.endDate > today) throw new StayError("Check them out first.");
  if (!money.settlement) throw new StayError("There's no deposit left to release.");
  await collections(db).charges.insertOne({ _id: new ObjectId(), pgId: toObjectId(pgId), tenantId: toObjectId(tenantId), stayId: toObjectId(money.stay.id), kind: "depositRelease", amount: money.settlement.release, dueDate: money.stay.endDate, description: "Deposit released at check-out", by: new ObjectId(by), createdAt: new Date() });
  return { refund: money.settlement.refund, owed: money.settlement.owed };
}

export interface PaymentRow {
  id: string;
  tenantId: string;
  tenantName: string;
  direction: "in" | "out";
  amount: Paise;
  method: PaymentMethod;
  paidOn: IsoDate;
  reference?: string;
  receiptNo: string;
  voided: boolean;
}

/** Payments newest first, optionally for one month ("2026-12") or method. */
export async function listPayments(db: Db, pgId: string, filter: { month?: string; method?: PaymentMethod } = {}): Promise<PaymentRow[]> {
  const c = collections(db);
  const pg = toObjectId(pgId);
  const query: Record<string, unknown> = { pgId: pg };
  if (filter.month && /^\d{4}-\d{2}$/.test(filter.month)) query.paidOn = { $gte: `${filter.month}-01`, $lte: `${filter.month}-31` };
  if (filter.method) query.method = filter.method;
  const [payments, tenants] = await Promise.all([c.payments.find(query).sort({ paidOn: -1, createdAt: -1 }).limit(500).toArray(), c.tenants.find({ pgId: pg }, { projection: { name: 1 } }).toArray()]);
  const name = new Map(tenants.map((t) => [t._id.toHexString(), t.name]));
  return payments.map((p) => ({ id: p._id.toHexString(), tenantId: p.tenantId.toHexString(), tenantName: name.get(p.tenantId.toHexString()) ?? "Tenant", direction: p.direction, amount: p.amount, method: p.method, paidOn: p.paidOn, ...(p.reference && { reference: p.reference }), receiptNo: p.receiptNo, voided: !!p.voidedAt }));
}

/** One payment with its PG and tenant, for the receipt page (the caller checks who may see it). */
export async function paymentForReceipt(db: Db, paymentId: string) {
  const c = collections(db);
  const payment = await c.payments.findOne({ _id: toObjectId(paymentId) });
  if (!payment) return null;
  const [pg, tenant] = await Promise.all([c.pgs.findOne({ _id: payment.pgId, deletedAt: { $exists: false } }), c.tenants.findOne({ _id: payment.tenantId })]);
  if (!pg || !tenant) return null;
  return { payment, pg, tenant };
}
