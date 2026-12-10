import { expect, it } from "vitest";
import { pgNameSchema, phoneSchema, upiIdSchema } from "./validation";

it("validates PG names, UPI IDs and Indian phone numbers", () => {
  expect(pgNameSchema.parse("  Sri Sai Residency ")).toBe("Sri Sai Residency");
  expect(pgNameSchema.safeParse("   ").success).toBe(false);
  expect(upiIdSchema.safeParse("ravi.kumar@okhdfcbank").success).toBe(true);
  expect(upiIdSchema.safeParse("ravi kumar@ok").success).toBe(false);
  expect(phoneSchema.parse("98480 12345")).toBe("9848012345");
  expect(phoneSchema.parse("+91 98480-12345")).toBe("9848012345");
  expect(phoneSchema.safeParse("12345").success).toBe(false);
});
