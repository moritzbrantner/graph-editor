"use client";

import { ChevronRightIcon, ChevronDownIcon } from "lucide-react";

import { graphNodeControlButtonClassName, type GraphNodeData } from "../index-core";

export function GraphNodeMinimizeButton({
  node,
  minimized,
  onMinimizedChange,
}: {
  node: GraphNodeData;
  minimized: boolean;
  onMinimizedChange: (minimized: boolean) => void;
}) {
  return (
    <button
      type="button"
      data-slot="workflow-node-minimize"
      aria-label={minimized ? `Expand ${node.label}` : `Minimize ${node.label}`}
      aria-pressed={minimized}
      title={minimized ? "Expand node" : "Collapse node"}
      className={`${graphNodeControlButtonClassName} order-first shrink-0 border-transparent bg-transparent text-current`}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onMinimizedChange(!minimized);
      }}
    >
      {minimized ? (
        <ChevronRightIcon className="size-3.5" aria-hidden="true" />
      ) : (
        <ChevronDownIcon className="size-3.5" aria-hidden="true" />
      )}
    </button>
  );
}
