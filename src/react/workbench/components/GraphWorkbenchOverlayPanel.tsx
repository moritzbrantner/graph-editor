"use client";

import type * as React from "react";

import { cn } from "@moritzbrantner/ui";

export function GraphWorkbenchOverlayPanel({ children, className }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-md border bg-popover p-3 text-popover-foreground shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}
