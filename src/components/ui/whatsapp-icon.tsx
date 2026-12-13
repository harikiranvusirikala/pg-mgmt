import Image from "next/image";
import { cn } from "@/lib/utils";
import whatsapp from "./whatsapp.png";

/**
 * WhatsApp's logo (Icons8's icon, supplied by the owner on 2026-12-13; see upi-app-logos.tsx on credit),
 * for buttons that open WhatsApp. Decorative: the button's text or label names the action.
 */
export function WhatsAppIcon({ className }: { className?: string }) {
  return <Image src={whatsapp} alt="" width={20} height={20} className={cn("size-5 shrink-0", className)} />;
}
