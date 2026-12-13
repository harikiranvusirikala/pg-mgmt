import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/utils";
import amazonPay from "./upi-logos/amazon-pay.png";
import cred from "./upi-logos/cred.png";
import googlePay from "./upi-logos/google-pay.png";
import paytm from "./upi-logos/paytm.png";
import phonePe from "./upi-logos/phonepe.png";

/**
 * The UPI apps' own logos for the buttons on a tenant's Rent card, supplied by the owner (2026-12-13):
 * Icons8's icons for Google Pay, PhonePe, Paytm and Amazon Pay (Icons8's free licence asks for a
 * credit link; the owner removed it from the landing page and README, 2026-12-13), and CRED's logo, trimmed and padded to match. All 96×96 PNGs, shown at 24 px.
 * Decorative: the button's text names the app.
 */
const LOGOS: Record<string, StaticImageData> = {
  "Google Pay": googlePay,
  PhonePe: phonePe,
  Paytm: paytm,
  CRED: cred,
  "Amazon Pay": amazonPay,
};

export function UpiAppLogo({ app, className }: { app: string; className?: string }) {
  const logo = LOGOS[app];
  if (!logo) return null;
  return <Image src={logo} alt="" width={24} height={24} className={cn("size-6 shrink-0", className)} />;
}
