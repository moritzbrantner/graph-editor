"use client";

import { Button, cn } from "@moritzbrantner/ui";
import { ArrowLeftFromLineIcon, ArrowRightFromLineIcon, WaypointsIcon, XIcon } from "lucide-react";

import type { GraphEditorDependencyDirection } from "../../../core";
import { graphCanvasChromeAttribute } from "../node-finder";

const graphCanvasTraceDirections: ReadonlyArray<{
  direction: GraphEditorDependencyDirection;
  label: string;
  icon: typeof WaypointsIcon;
}> = [
  { direction: "upstream", label: "Upstream", icon: ArrowLeftFromLineIcon },
  { direction: "downstream", label: "Downstream", icon: ArrowRightFromLineIcon },
  { direction: "both", label: "Both", icon: WaypointsIcon },
];

/**
 * The active dependency trace (#161): a polite status sentence that announces the traced paths,
 * direction toggles and a clear button. Escape on the canvas clears the trace too.
 */
export function GraphCanvasDependencyTraceBar({
  description,
  direction,
  onDirectionChange,
  onClear,
  className,
}: {
  description: string;
  direction: GraphEditorDependencyDirection;
  onDirectionChange: (direction: GraphEditorDependencyDirection) => void;
  onClear: () => void;
  className?: string;
}) {
  return (
    <div
      data-slot="workflow-builder-dependency-trace"
      data-direction={direction}
      {...{ [graphCanvasChromeAttribute]: "" }}
      className={cn(
        "flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 rounded-md border bg-popover p-1 pl-2 text-xs text-popover-foreground shadow-sm",
        className,
      )}
    >
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-slot="workflow-builder-dependency-trace-status"
        className="min-w-0 font-medium"
      >
        {description}
      </span>
      <div role="group" aria-label="Trace direction" className="flex items-center gap-0.5">
        {graphCanvasTraceDirections.map(({ direction: option, label, icon: Icon }) => (
          <Button
            key={option}
            type="button"
            size="xs"
            variant={option === direction ? "secondary" : "ghost"}
            aria-pressed={option === direction}
            onClick={() => onDirectionChange(option)}
          >
            <Icon aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label="Clear dependency trace"
        onClick={onClear}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
