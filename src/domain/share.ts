import { formatDate, type IsoDate } from "./dates";
import { formatMoney, type Paise } from "./money";

/** A wa.me link: opens WhatsApp with the message written, to an Indian number (91…) or to a chosen chat. */
export function whatsappLink(text: string, phone?: string): string {
  const digits = phone?.replace(/\D/g, "");
  const to = digits && digits.length === 10 ? `91${digits}` : (digits ?? "");
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

/** The dues reminder an admin sends (§6): written by the app, sent by the admin. */
export function reminderText({ name, due, since, pgName, upiId }: { name: string; due: Paise; since: IsoDate | null; pgName: string; upiId?: string }): string {
  const when = since ? ` (due since ${formatDate(since)})` : "";
  const pay = upiId ? ` You can pay by UPI to ${upiId}.` : "";
  return `Hi ${name.split(" ")[0]}, a reminder from ${pgName}: ${formatMoney(due)} is due${when}.${pay} Thank you!`;
}

/** A receipt as a WhatsApp message. */
export function receiptText({ receiptNo, name, amount, paidOn, method, pgName, refund }: { receiptNo: string; name: string; amount: Paise; paidOn: IsoDate; method: string; pgName: string; refund: boolean }): string {
  return `${pgName}: receipt ${receiptNo}. ${refund ? "Refunded" : "Received"} ${formatMoney(amount)} ${refund ? "to" : "from"} ${name} on ${formatDate(paidOn)} by ${method}. Thank you!`;
}

/**
 * UPI apps opened by their own links (owner request: Google Pay, PhonePe, Paytm, CRED, Amazon Pay).
 * A plain upi:// link has no app chooser on iPhones: it opens whichever app claimed it, often
 * WhatsApp, whose UPI payments stop at ₹2,000 (owner report). These links can only be checked on a
 * phone with the app installed.
 */
export const UPI_APPS = [
  { name: "Google Pay", scheme: "tez://upi/pay" },
  { name: "PhonePe", scheme: "phonepe://pay" },
  { name: "Paytm", scheme: "paytmmp://pay" },
  // CRED stops payment links to a personal UPI ID at ₹2,000 (owner tested; Google Pay and Amazon Pay don't).
  { name: "CRED", scheme: "credpay://upi/pay", limit: 200000 },
  { name: "Amazon Pay", scheme: "amazonpay://upi/pay" },
] as const;

/** The most an app takes through a payment link, if it is less than `amount` (CRED: ₹2,000); otherwise null. */
export function upiAppLimitBelow(app: (typeof UPI_APPS)[number], amount: Paise): Paise | null {
  return "limit" in app && amount > app.limit ? app.limit : null;
}

/** The same payment as `upiLink` gives, opened in one app (`UPI_APPS`). */
export function upiAppLink(link: string, scheme: string): string {
  return link.replace(/^upi:\/\/pay/, scheme);
}

/**
 * The same payment as an Android intent link: Chrome's documented way for a page to open an app. It
 * lists the phone's UPI apps (or opens the default one). A bare upi:// link did nothing in Chrome on
 * the owner's Android phone.
 */
export function upiIntentLink(link: string): string {
  return `${link.replace(/^upi:\/\/pay/, "intent://pay")}#Intent;scheme=upi;end`;
}

/** A UPI payment link (the tenant's UPI app opens with the amount filled in); money goes to the PG's own UPI ID. */
export function upiLink({ upiId, payee, amount, note }: { upiId: string; payee: string; amount?: Paise; note?: string }): string {
  const params = new URLSearchParams({ pa: upiId, pn: payee, cu: "INR" });
  if (amount && amount > 0) params.set("am", (amount / 100).toFixed(2));
  if (note) params.set("tn", note.slice(0, 50));
  return `upi://pay?${params}`;
}
