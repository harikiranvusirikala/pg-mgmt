import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * WhatsApp's mark (a speech bubble around a handset), drawn in Lucide's style so it sits with the
 * other icons: Lucide has no brand icons. For buttons that open WhatsApp.
 */
export function WhatsAppIcon({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("size-4 shrink-0", className)}
      {...props}
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path
        d="M16.5 14.1v1.35a.9.9 0 0 1-.98.9 8.9 8.9 0 0 1-3.88-1.38 8.8 8.8 0 0 1-2.7-2.7A8.9 8.9 0 0 1 7.56 8.36a.9.9 0 0 1 .9-.98h1.35a.9.9 0 0 1 .9.77c.06.44.16.86.31 1.27a.9.9 0 0 1-.2.95l-.57.57a7.2 7.2 0 0 0 2.7 2.7l.57-.57a.9.9 0 0 1 .95-.2c.41.15.83.25 1.27.31a.9.9 0 0 1 .77.91Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}
