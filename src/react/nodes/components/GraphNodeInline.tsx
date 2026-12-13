"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import {
  getGraphNodeToneClasses,
  getGraphNodeToneFromStatus,
  graphNodeCompactPortSummary,
  graphNodeInlineTitle,
  type GraphNodeData,
} from "../index-core";

/**
 * The content line of a compact node (#48): its label and a one-line port summary. It fills the
 * node shell, whose size comes from the geometry model; the port anchors are drawn separately by
 * `GraphNodeMinimizedPorts`.
 */
export function GraphNodeInline({
  node,
  onNodeSelect,
}: {
  node: GraphNodeData;
  onNodeSelect?: (node: GraphNodeData, event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div
      data-slot="workflow-node-inline"
      data-graph-node-drag="handle"
      className={cn(
        "relative flex h-full items-center gap-2 rounded-lg px-3",
        getGraphNodeToneClasses(node.tone ?? getGraphNodeToneFromStatus(node.status)),
      )}
      title={graphNodeInlineTitle(node)}
    >
      <div className="min-w-0 flex-1">
        <button
          type="button"
          data-slot="workflow-node-select"
          data-graph-node-drag="handle"
          aria-label={node.label}
          className="block w-full min-w-0 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card"
          onClick={(event) => {
            event.stopPropagation();
            onNodeSelect?.(node, event);
          }}
        >
          <div className="truncate text-xs font-semibold text-card-foreground">{node.label}</div>
        </button>
        <div className="truncate text-[10px] font-medium text-muted-foreground">
          {graphNodeCompactPortSummary(node)}
        </div>
      </div>
    </div>
  );
}
