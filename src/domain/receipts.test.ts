import { expect, it } from "vitest";
import { formatReceiptNo, receiptCode } from "./receipts";

it("makes receipt numbers from the PG's initials", () => {
  expect(receiptCode("Sri Sai Residency")).toBe("SSR");
  expect(receiptCode("Lakshmi Ladies Hostel & Mess, Ameerpet")).toBe("LLHM");
  expect(receiptCode("  !!! ")).toBe("PG");
  expect(formatReceiptNo("SSR", 42)).toBe("SSR-0042");
  expect(formatReceiptNo("SSR", 12345)).toBe("SSR-12345");
});
