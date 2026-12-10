import type { Metadata } from "next";
import { today } from "@/domain/dates";
import { collectionsByMonth } from "@/domain/reports";
import { collections } from "@/server/repositories/collections";
import { duesForPg, listPayments } from "@/server/repositories/money";
import { staffPage } from "../staff-page";
import { MoneyBoard } from "./money-board";

export const metadata: Metadata = { title: "Money" };

/** Dues, payments and receipts (F9, §6). */
export default staffPage(async ({ db, pgId, pg }) => {
  const day = today();
  const [dues, payments, rawPayments] = await Promise.all([duesForPg(db, pgId, pg.rentRules, day), listPayments(db, pgId), collections(db).payments.find({ pgId: pg._id }).toArray()]);
  const thisMonth = collectionsByMonth(rawPayments.map((p) => ({ id: p._id.toHexString(), stayId: p.stayId.toHexString(), direction: p.direction, amount: p.amount, paidOn: p.paidOn, voided: !!p.voidedAt })), day, 1)[0].amount;
  return <MoneyBoard pgId={pgId} pgName={pg.name} upiId={pg.upi?.id} dues={dues} payments={payments} collectedThisMonth={thisMonth} today={day} />;
}, "manageMoney");
