"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import {
  describeGraphNodeOverview,
  getGraphNodeOverviewFontSize,
  getGraphNodeToneClasses,
  getGraphNodeToneFromStatus,
  graphNodeCompactPortSummary,
  graphNodeInlineTitle,
  type GraphNodeData,
} from "../index-core";

/**
 * The content line of a compact node (#48): its label and a one-line port summary. It fills the
 * node shell, whose size comes from the geometry model; the port anchors are drawn separately by
 * `GraphNodeMinimizedPorts`. At overview detail (#160) it shows only the label, scaled to stay
 * legible up to `overviewMaxFontSize` graph pixels, and describes the ports to assistive
 * technology instead.
 */
export function GraphNodeInline({
  node,
  overview = false,
  overviewMaxFontSize = 28,
  onNodeSelect,
}: {
  node: GraphNodeData;
  overview?: boolean;
  overviewMaxFontSize?: number;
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
          aria-description={overview ? describeGraphNodeOverview(node) : undefined}
          className="block w-full min-w-0 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card"
          onClick={(event) => {
            event.stopPropagation();
            onNodeSelect?.(node, event);
          }}
        >
          <div
            className="truncate text-xs font-semibold text-card-foreground"
            style={
              overview
                ? { fontSize: getGraphNodeOverviewFontSize(overviewMaxFontSize), lineHeight: 1.2 }
                : undefined
            }
          >
            {node.label}
          </div>
        </button>
        {overview ? null : (
          <div className="truncate text-[10px] font-medium text-muted-foreground">
            {graphNodeCompactPortSummary(node)}
          </div>
        )}
      </div>
    </div>
  );
}
