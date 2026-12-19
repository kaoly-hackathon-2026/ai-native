"use client";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { IconBadge } from "@/components/ui/Tag";
import { connectorFor, rowOf } from "@/lib/accounting";
import { TODAY } from "@/lib/clock";
import type { StopInfo } from "@/lib/followups/facts";
import type { Reported } from "@/lib/followups/live";
import type { Branch } from "@/lib/types";
import { plural } from "./items";

export type Approved = { reported: Reported; stop: StopInfo; number: string };

const BRANCHES: Branch[] = ["Paris", "Lyon"];

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}

/** One quiet row: the approved invoices, in the exact format Sage (Paris) or EBP (Lyon) imports. A file a person imports, never "connected". */
export function AccountingFiles({ approved }: { approved: Approved[] }) {
  return (
    <div className="flex flex-col gap-2 rounded-block border border-line bg-page/50 p-3">
      {BRANCHES.map((branch) => {
        const mine = approved.filter((a) => a.stop.branch === branch);
        if (mine.length === 0) return null;
        const connector = connectorFor(branch);
        const rows = mine.map((a) => rowOf({ invoice: a.reported.invoice, number: a.number, customerId: a.stop.customerId, issuedOn: TODAY }));
        return (
          <div key={branch} className="flex flex-wrap items-center gap-3">
            <IconBadge name="doc" size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">
                {branch}, {connector.software}
              </span>
              <span className="block text-muted">{plural(mine.length, "approved invoice")}, to import</span>
            </span>
            <Button look="secondary" onClick={() => download(connector.fileName(rows), connector.write(rows))} className="min-h-11! px-4! text-base!">
              <Icon name="down" size={18} />
              {connector.label}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
