"use client";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function PrintButton() {
  return (
    <Button onClick={() => window.print()}>
      <Icon name="print" />
      Print the labels
    </Button>
  );
}
