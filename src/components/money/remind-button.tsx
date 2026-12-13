import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import type { IsoDate } from "@/domain/dates";
import type { Paise } from "@/domain/money";
import { reminderText, whatsappLink } from "@/domain/share";

/**
 * Opens WhatsApp with the dues reminder written (§6). With the tenant's phone it opens their chat;
 * without one, WhatsApp asks which chat to send it to.
 */
export function RemindButton({ name, due, since, pgName, upiId, phone }: { name: string; due: Paise; since: IsoDate | null; pgName: string; upiId?: string; phone?: string }) {
  const how = phone ? "opens in a new tab" : "no phone saved: choose the chat; opens in a new tab";
  return (
    <Button variant="ghost" size="icon-sm" className="text-success hover:text-success" asChild>
      <a href={whatsappLink(reminderText({ name, due, since, pgName, upiId }), phone)} target="_blank" rel="noopener noreferrer" aria-label={`Remind ${name} on WhatsApp (${how})`} title={phone ? "Remind on WhatsApp" : "Remind on WhatsApp (no phone saved: choose the chat)"}>
        <WhatsAppIcon />
      </a>
    </Button>
  );
}
