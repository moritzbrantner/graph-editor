"use client";

import { cn } from "@moritzbrantner/ui";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import * as React from "react";

import {
  describeGraphEditorCollapsedGroup,
  graphEditorCollapsedGroupHeaderHeight,
  graphEditorCollapsedGroupPortRowHeight,
  type GraphEditorBounds,
  type GraphEditorCollapsedGroup,
} from "../../../core";
import type { GraphCanvasDetailLevel } from "../semantic-zoom";

type GraphCanvasGroupFrameProps = {
  groupId: string;
  label: string;
  /** The expanded frame, or the collapsed card's bounds. */
  bounds: GraphEditorBounds;
  /** The collapse projection's card; null while expanded. */
  collapsed: GraphEditorCollapsedGroup | null;
  selected: boolean;
  /** On a dependency trace, whether a collapsed card holds traced nodes. */
  dependencyTrace?: "path" | "dimmed";
  detailLevel: GraphCanvasDetailLevel;
  /** Shows the collapse toggle; false when read-only or the host takes no collapse changes. */
  canToggle: boolean;
  onToggle: (groupId: string, collapsed: boolean) => void;
  onFramePointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onFrameKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
};

/**
 * A group's frame (#162). Expanded, a dashed frame with a title chip; collapsed, a card with the
 * title, member count and one row per boundary port, whose anchors the crossing Edges attach to.
 * The frame selects and drags the group (owned by GraphCanvas); the collapse toggle is a sibling
 * button, so the frame never nests an interactive control.
 */
export function GraphCanvasGroupFrame({
  groupId,
  label,
  bounds,
  collapsed,
  selected,
  dependencyTrace,
  detailLevel,
  canToggle,
  onToggle,
  onFramePointerDown,
  onFrameKeyDown,
}: GraphCanvasGroupFrameProps) {
  const overview = detailLevel === "overview";
  // The name is the visible title; the state and summary are the description (#162).
  const summary = collapsed
    ? `Collapsed group: ${describeGraphEditorCollapsedGroup(collapsed)}`
    : undefined;
  const memberCount = collapsed?.nodeIds.length ?? 0;
  return (
    <>
      <div
        data-slot="workflow-builder-group"
        data-group-id={groupId}
        data-selected={selected ? "true" : undefined}
        data-collapsed={collapsed ? "true" : undefined}
        data-dependency-trace={dependencyTrace}
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-description={summary}
        title={summary}
        className={cn(
          "absolute rounded-md text-xs text-muted-foreground outline-none",
          "focus-visible:outline-solid focus-visible:[outline-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))] focus-visible:outline-offset-2 focus-visible:outline-foreground",
          collapsed
            ? "border bg-card text-card-foreground shadow-sm"
            : "border border-dashed bg-background/30",
          dependencyTrace === "dimmed" && "opacity-40",
          selected &&
            (collapsed
              ? "border-primary [box-shadow:0_0_0_max(2px,calc(3px/var(--graph-canvas-zoom,1)))_var(--color-primary)]"
              : "border-primary bg-primary/5 text-primary"),
        )}
        style={{ left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height }}
        onPointerDown={onFramePointerDown}
        onKeyDown={onFrameKeyDown}
      >
        {collapsed ? (
          <div
            data-slot="workflow-builder-group-header"
            className={cn(
              "flex items-center border-b",
              canToggle ? "pl-10" : "pl-3",
              overview ? "pr-2" : "pr-20",
              selected && "border-primary/40",
            )}
            style={{ height: graphEditorCollapsedGroupHeaderHeight }}
          >
            <span
              className={cn(
                "min-w-0 flex-1 truncate font-medium text-foreground",
                overview
                  ? "[font-size:max(12px,calc(12px/var(--graph-canvas-zoom,1)))]"
                  : "text-sm",
              )}
            >
              {label}
            </span>
          </div>
        ) : (
          <span
            data-slot="workflow-builder-group-header"
            className={cn(
              "absolute -top-5 max-w-full truncate rounded bg-background px-1.5 py-0.5",
              canToggle ? "left-8" : "left-2",
            )}
          >
            {label}
          </span>
        )}
      </div>
      {collapsed ? (
        // The count and boundary port rows are drawn beside the frame, not inside it: the frame's
        // accessible name stays its visible title, and the card's description speaks the summary.
        // Presses pass through to the frame.
        <div
          data-slot="workflow-builder-group-summary"
          data-group-id={groupId}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute text-xs text-muted-foreground",
            dependencyTrace === "dimmed" && "opacity-40",
          )}
          style={{ left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height }}
        >
          {overview ? null : (
            <span
              data-slot="workflow-builder-group-count"
              className="absolute right-2 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums"
              style={{ top: (graphEditorCollapsedGroupHeaderHeight - 20) / 2 }}
            >
              {memberCount === 1 ? "1 node" : `${memberCount} nodes`}
            </span>
          )}
          {collapsed.ports.map((port, row) => (
            <div
              key={port.id}
              data-slot="workflow-builder-group-port"
              data-port-direction={port.direction}
              data-node-id={port.nodeId}
              data-port-id={port.portId}
              data-edge-count={port.edgeIds.length}
              className={cn(
                "absolute inset-x-0 flex items-center gap-1 px-3",
                port.direction === "output" && "justify-end text-right",
              )}
              style={{
                top:
                  graphEditorCollapsedGroupHeaderHeight +
                  row * graphEditorCollapsedGroupPortRowHeight,
                height: graphEditorCollapsedGroupPortRowHeight,
              }}
            >
              <span
                data-slot="workflow-builder-group-port-anchor"
                className={cn(
                  "absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full border-2 border-muted-foreground bg-card",
                  port.direction === "input"
                    ? "left-0 -translate-x-1/2"
                    : "right-0 translate-x-1/2",
                )}
              />
              {overview ? null : (
                <span className="min-w-0 truncate">
                  <span className="text-muted-foreground">{port.nodeLabel}</span>
                  <span className="px-1 text-muted-foreground/70">·</span>
                  <span className="text-foreground">{port.portLabel}</span>
                  {port.edgeIds.length > 1 ? (
                    <span className="pl-1 text-muted-foreground tabular-nums">
                      ×{port.edgeIds.length}
                    </span>
                  ) : null}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : null}
      {canToggle ? (
        <button
          type="button"
          data-slot="workflow-builder-group-toggle"
          data-group-id={groupId}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Expand ${label}` : `Collapse ${label}`}
          title={collapsed ? `Expand ${label}` : `Collapse ${label}`}
          className={cn(
            // A coarse pointer gets a larger hit area than the drawn control.
            "absolute flex items-center justify-center rounded border bg-background text-muted-foreground shadow-sm outline-none after:absolute after:-inset-2 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            collapsed ? "size-7" : "size-5",
          )}
          style={
            collapsed
              ? {
                  left: bounds.x + 8,
                  top: bounds.y + (graphEditorCollapsedGroupHeaderHeight - 28) / 2,
                }
              : { left: bounds.x + 8, top: bounds.y - 20 }
          }
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onToggle(groupId, !collapsed);
          }}
        >
          {collapsed ? (
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          ) : (
            <ChevronDownIcon className="size-3.5" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </>
  );
}
