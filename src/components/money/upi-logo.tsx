import { cn } from "@/lib/utils";

/**
 * The UPI logo (NPCI's, supplied by the owner on 2026-12-13): its letters and two arrows, without the
 * "Unified Payments Interface" line, which is unreadable this small. Stands in for the word "UPI", so
 * it is named "UPI" for screen readers. Height follows the text (1em) unless a class sets it.
 */
export function UpiLogo({ className }: { className?: string }) {
  return (
    <svg role="img" aria-label="UPI" viewBox="108 80 830 232" className={cn("inline-block h-[1em] w-auto shrink-0 align-[-0.125em]", className)}>
      <path fill="#70706e" d="M740.7 305.6h-43.9l61-220.3h43.9l-61 220.3zM717.9 92.2c-3-4.2-7.7-6.3-14.1-6.3H462.6l-11.9 43.2h219.4l-12.8 46.1H481.8v-.1h-43.9l-36.4 131.5h43.9l24.4-88.2h197.3c6.2 0 12-2.1 17.4-6.3 5.4-4.2 9-9.4 10.7-15.6l24.4-88.2c1.9-6.6 1.3-11.9-1.7-16.1zm-342 199.6c-2.4 8.7-10.4 14.8-19.4 14.8H130.2c-6.2 0-10.8-2.1-13.8-6.3-3-4.2-3.7-9.4-1.9-15.6l55.2-198.8h43.9l-49.3 177.6h175.6l49.3-177.6h43.9l-57.2 205.9z" />
      <path fill="#098041" d="M877.5 85.7 933 196.1 816.3 306.5z" />
      <path fill="#e97626" d="M838.5 85.7 894 196.1 777.2 306.5z" />
    </svg>
  );
}
