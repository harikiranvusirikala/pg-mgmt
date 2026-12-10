import { expect, it } from "vitest";
import { emailKey, isEmail } from "./email";

it("matches emails the way Google does", () => {
  expect(emailKey(" Ravi.Kumar+pg@Gmail.com ")).toBe("ravikumar@gmail.com");
  expect(emailKey("ravi.kumar@googlemail.com")).toBe("ravikumar@gmail.com");
  expect(emailKey("Ravi.Kumar+x@example.com")).toBe("ravi.kumar+x@example.com");
  expect(isEmail("a@b.co")).toBe(true);
  expect(isEmail("not an email")).toBe(false);
});
