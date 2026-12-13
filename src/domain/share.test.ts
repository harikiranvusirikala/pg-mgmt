import { expect, it } from "vitest";
import { receiptText, reminderText, UPI_APPS, upiAppIntentLink, upiAppLimitBelow, upiAppLink, upiIntentLink, upiLink, whatsappLink } from "./share";

it("writes WhatsApp links to Indian numbers, or to any chat", () => {
  expect(whatsappLink("Hi there", "98480 12345")).toBe("https://wa.me/919848012345?text=Hi%20there");
  expect(whatsappLink("Hi")).toBe("https://wa.me/?text=Hi");
});

it("writes the reminder and the receipt", () => {
  expect(reminderText({ name: "Ravi Kumar", due: 850000, since: "2026-12-05", pgName: "Sri Sai Residency", upiId: "owner@okhdfcbank" })).toBe(
    "Hi Ravi, a reminder from Sri Sai Residency: ₹8,500 is due (due since 5 Dec 2026). You can pay by UPI to owner@okhdfcbank. Thank you!",
  );
  expect(receiptText({ receiptNo: "SSR-0042", name: "Ravi", amount: 850000, paidOn: "2026-12-10", method: "UPI", pgName: "Sri Sai Residency", refund: false })).toBe(
    "Sri Sai Residency: receipt SSR-0042. Received ₹8,500 from Ravi on 10 Dec 2026 by UPI. Thank you!",
  );
});

it("builds a UPI link with the amount in rupees", () => {
  expect(upiLink({ upiId: "owner@okhdfcbank", payee: "Sri Sai Residency", amount: 850050, note: "Rent, Room 501" })).toBe(
    "upi://pay?pa=owner%40okhdfcbank&pn=Sri+Sai+Residency&cu=INR&am=8500.50&tn=Rent%2C+Room+501",
  );
  expect(upiLink({ upiId: "a@b", payee: "P" })).toBe("upi://pay?pa=a%40b&pn=P&cu=INR");
});

it("opens the same UPI payment in each app by its own link", () => {
  const link = upiLink({ upiId: "a@b", payee: "P", amount: 800000 });
  expect(UPI_APPS.map((app) => upiAppLink(link, app.scheme))).toEqual([
    "tez://upi/pay?pa=a%40b&pn=P&cu=INR&am=8000.00",
    "phonepe://pay?pa=a%40b&pn=P&cu=INR&am=8000.00",
    "paytmmp://pay?pa=a%40b&pn=P&cu=INR&am=8000.00",
    "credpay://upi/pay?pa=a%40b&pn=P&cu=INR&am=8000.00",
    "amazonpay://upi/pay?pa=a%40b&pn=P&cu=INR&am=8000.00",
  ]);
});

it("knows CRED takes payment links only up to ₹2,000 (owner tested)", () => {
  const cred = UPI_APPS.find((a) => a.name === "CRED")!;
  expect(upiAppLimitBelow(cred, 200000)).toBeNull();
  expect(upiAppLimitBelow(cred, 250000)).toBe(200000);
  expect(UPI_APPS.filter((a) => a.name !== "CRED").every((a) => upiAppLimitBelow(a, 10000000) === null)).toBe(true);
});

it("writes the Android intent links Chrome uses to open a UPI app, or one named app", () => {
  const link = upiLink({ upiId: "a@b", payee: "P", amount: 800000 });
  expect(upiIntentLink(link)).toBe("intent://pay?pa=a%40b&pn=P&cu=INR&am=8000.00#Intent;scheme=upi;end");
  expect(upiIntentLink(link, "com.phonepe.app")).toBe("intent://pay?pa=a%40b&pn=P&cu=INR&am=8000.00#Intent;scheme=upi;package=com.phonepe.app;end");
});

it("opens an app through its own scheme as an Android intent naming its package", () => {
  const link = upiLink({ upiId: "a@b", payee: "P", amount: 800000 });
  expect(upiAppIntentLink(link, "phonepe://pay", "com.phonepe.app")).toBe("intent://pay?pa=a%40b&pn=P&cu=INR&am=8000.00#Intent;scheme=phonepe;package=com.phonepe.app;end");
  expect(upiAppIntentLink(link, "tez://upi/pay", "com.google.android.apps.nbu.paisa.user")).toBe(
    "intent://upi/pay?pa=a%40b&pn=P&cu=INR&am=8000.00#Intent;scheme=tez;package=com.google.android.apps.nbu.paisa.user;end",
  );
});
