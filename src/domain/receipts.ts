/** Receipt numbers (§15 question 3): the PG's initials and a running number, e.g. SSR-0042. */
export function receiptCode(pgName: string): string {
  const words = pgName.toUpperCase().replace(/[^A-Z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const code = words.map((w) => w[0]).join("").slice(0, 4);
  return code || "PG";
}

export function formatReceiptNo(code: string, sequence: number): string {
  return `${code}-${String(sequence).padStart(4, "0")}`;
}
