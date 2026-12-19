"use client";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

/** The full sheet, one label per machine, only on paper. */
export function PrintAll({ count }: { count: number }) {
  return (
    <Button look="secondary" onClick={() => window.print()} aria-label={`Print all ${count} labels`}>
      <Icon name="print" />
      <span className="sm:hidden">Print</span>
      <span className="max-sm:hidden">Print all {count} labels</span>
    </Button>
  );
}
