"use client";

import { PrinterIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { Button } from "@/components/ui/button";

export function ReceiptActions({ share }: { share: string }) {
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <Button variant="outline" onClick={() => window.print()}>
        <PrinterIcon /> Print
      </Button>
      <Button variant="secondary" asChild>
        <a href={share} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp (opens in a new tab)">
          <WhatsAppIcon /> Share on WhatsApp
        </a>
      </Button>
    </div>
  );
}
