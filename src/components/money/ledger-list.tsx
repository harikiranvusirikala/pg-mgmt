import { Badge } from "@/components/ui/badge";
import { DateText, Money } from "@/components/ui/blocks";
import type { Ledger } from "@/domain/ledger";
import { cn } from "@/lib/utils";

/** A tenant's money, line by line, newest first (rent, deposit, charges, payments). */
export function LedgerList({ ledger, voidButton }: { ledger: Ledger; voidButton?: (sourceId: string, kind: "payment" | "charge", label: string) => React.ReactNode }) {
  const lines = [...ledger.lines].reverse();
  if (lines.length === 0) return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
  return (
    <ul className="divide-y text-sm" aria-label="Ledger">
      {lines.map((line, i) => {
        const credit = line.amount < 0;
        const kind = line.kind === "payment" || line.kind === "refund" ? "payment" : "charge";
        return (
          <li key={`${line.sourceId ?? line.kind}-${line.date}-${i}`} className="flex items-center gap-3 py-2">
            <DateText date={line.date} year={false} className="w-14 shrink-0 text-xs text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              {line.description}
              {line.kind === "refund" && <Badge variant="muted" className="ml-2">Refund</Badge>}
            </span>
            <Money paise={Math.abs(line.amount)} className={cn("font-medium", credit && "text-success")} />
            {voidButton && line.sourceId && line.kind !== "rent" ? voidButton(line.sourceId, kind, line.description) : <span className="w-8" aria-hidden />}
          </li>
        );
      })}
    </ul>
  );
}
