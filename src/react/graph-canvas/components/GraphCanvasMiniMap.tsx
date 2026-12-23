"use client";

import * as React from "react";

import { cn } from "@moritzbrantner/ui";

import { getWorkflowBounds } from "../port-geometry";
import type { GraphCanvasMiniMapProps } from "../types";

export function GraphCanvasMiniMap({
  nodes,
  edges: _edges,
  selectedNodeId,
  showPortColumnHeaders = true,
  getNodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedNodeLayout: _minimizedNodeLayout,
  layoutOptions: canvasLayoutOptions,
  collapsedGroups,
  selectedGroupIds,
  className,
  ...props
}: GraphCanvasMiniMapProps) {
  void _edges;
  const layoutOptions = React.useMemo(
    () =>
      canvasLayoutOptions ?? {
        showPortColumnHeaders,
        ...(getNodeWidth
          ? { nodeWidth: getNodeWidth as (node: unknown) => number | undefined }
          : {}),
      },
    [canvasLayoutOptions, getNodeWidth, showPortColumnHeaders],
  );
  const bounds = React.useMemo(
    () =>
      getWorkflowBounds(
        nodes,
        layoutOptions,
        collapsedGroups?.map((group) => group.bounds),
      ),
    [collapsedGroups, layoutOptions, nodes],
  );
  // A collapsed group (#162) is one bar standing for its hidden members.
  const minimapGroups = React.useMemo(
    () =>
      (collapsedGroups ?? []).map((group) => ({
        id: group.groupId,
        left: ((group.bounds.x - bounds.x) / bounds.width) * 100,
        top: ((group.bounds.y - bounds.y) / bounds.height) * 100,
        width: (group.bounds.width / bounds.width) * 100,
      })),
    [bounds, collapsedGroups],
  );
  const minimapNodes = React.useMemo(
    () =>
      nodes.map((node) => ({
        id: node.id,
        left: ((node.x - bounds.x) / bounds.width) * 100,
        top: ((node.y - bounds.y) / bounds.height) * 100,
      })),
    [bounds, nodes],
  );

  return (
    <div
      data-slot="workflow-builder-minimap"
      role="img"
      aria-label="Workflow minimap"
      className={cn(
        "h-24 w-36 rounded-md border bg-popover/90 p-2 text-popover-foreground shadow-sm",
        className,
      )}
      {...props}
    >
      <div className="relative size-full">
        {minimapNodes.map((node) => (
          <span
            key={node.id}
            data-slot="workflow-builder-minimap-node"
            data-selected={node.id === selectedNodeId ? "true" : undefined}
            className="absolute size-2 rounded-sm bg-muted-foreground data-[selected=true]:bg-primary"
            style={{ left: `${node.left}%`, top: `${node.top}%` }}
          />
        ))}
        {minimapGroups.map((group) => (
          <span
            key={group.id}
            data-slot="workflow-builder-minimap-group"
            data-group-id={group.id}
            data-selected={selectedGroupIds?.includes(group.id) ? "true" : undefined}
            className="absolute h-2 min-w-2 rounded-sm bg-muted-foreground/70 data-[selected=true]:bg-primary"
            style={{ left: `${group.left}%`, top: `${group.top}%`, width: `${group.width}%` }}
          />
        ))}
      </div>
    </div>
  );
}
