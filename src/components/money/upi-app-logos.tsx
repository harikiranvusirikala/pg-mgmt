import { WalletIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Icons for the UPI app buttons on a tenant's Rent card (owner request, 2026-12-13), from Simple
 * Icons' official single-colour shapes (simple-icons 16.40, CC0) in each brand's colour: PhonePe's
 * mark, and the "G" of Google Pay's wordmark. Simple Icons has no square mark for Paytm (only its
 * wordmark), CRED or Amazon Pay, so those get a neutral wallet until the owner supplies their logos.
 * Decorative: the button's text names the app.
 */
const MARKS: Record<string, { viewBox: string; color: string; d: string }> = {
  "Google Pay": { viewBox: "0.1 7 8.4 8.4", color: "#4285F4", d: "M3.963 7.235A3.963 3.963 0 00.422 9.419a3.963 3.963 0 000 3.559 3.963 3.963 0 003.541 2.184c1.07 0 1.97-.352 2.627-.957.748-.69 1.18-1.71 1.18-2.916a4.722 4.722 0 00-.07-.806H3.964v1.526h2.14a1.835 1.835 0 01-.79 1.205c-.356.241-.814.379-1.35.379-1.034 0-1.911-.697-2.225-1.636a2.375 2.375 0 010-1.517c.314-.94 1.191-1.636 2.225-1.636a2.152 2.152 0 011.52.594l1.132-1.13a3.808 3.808 0 00-2.652-1.033z" },
  "PhonePe": { viewBox: "0 0 24 24", color: "#5F259F", d: "M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243 1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433zm-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z" },
};

export function UpiAppLogo({ app, className }: { app: string; className?: string }) {
  const mark = MARKS[app];
  if (!mark) return <WalletIcon aria-hidden className={cn("size-5 shrink-0 text-neutral-500", className)} />; // tiles are white in both themes
  return (
    <svg aria-hidden viewBox={mark.viewBox} className={cn("size-5 shrink-0", className)} style={{ color: mark.color }}>
      <path d={mark.d} fill="currentColor" />
    </svg>
  );
}
