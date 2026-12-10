/**
 * Money is stored as whole paise in integers (ARCHITECTURE.md §2): ₹4,500 is 450000, so totals never
 * pick up floating-point errors. Shown with Indian digit grouping (₹1,25,000).
 */
export type Paise = number;

const whole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ₹4,500, or ₹4,500.50 when there are paise. */
export function formatMoney(paise: Paise): string {
  if (!Number.isInteger(paise)) throw new Error(`Money must be whole paise, got ${paise}`);
  return (paise % 100 === 0 ? whole : exact).format(paise / 100);
}

/** Parses what someone typed ("4500", "4,500", "₹ 4,500.5") into paise; null if it isn't an amount. */
export function parseRupees(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupees, fraction = ""] = cleaned.split(".");
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) ? paise : null;
}

/** Rupees as typed into a field (4500 or 4500.50), for editing an existing amount. */
export function toRupeesInput(paise: Paise): string {
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}
