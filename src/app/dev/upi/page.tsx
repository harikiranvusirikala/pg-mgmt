import type { Metadata } from "next";
import { UpiLinkTester } from "./upi-link-tester";

export const metadata: Metadata = { title: "UPI link test" };

export default function UpiLinkTestPage() {
  return <UpiLinkTester />;
}
