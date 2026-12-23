"use client";

import { cn } from "@moritzbrantner/ui";
import { ChevronDownIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react";
import * as React from "react";

import {
  describeGraphEditorCollapsedGroup,
  graphEditorCollapsedGroupHeaderHeight,
  graphEditorCollapsedGroupPortRowHeight,
  type GraphEditorBounds,
  type GraphEditorCollapsedGroup,
} from "../../../core";
import { graphCanvasOverlayAttribute } from "../input-targets";
import type { GraphCanvasDetailLevel } from "../semantic-zoom";

/** Header control sizes and the inset from the frame's or card's edge, in graph pixels. */
const expandedControlSize = 20;
const collapsedControlSize = 28;
const controlInset = 8;
/** Where the title starts after the collapse toggle, or without it. */
const expandedTitleLeft = { toggle: 32, plain: 8 };
const collapsedTitleLeft = { toggle: 40, plain: 12 };
/** The collapsed card's count chip, right of the title. */
const collapsedCountReserve = 80;

/** The group menu trigger of one frame (#221). */
export type GraphCanvasGroupFrameMenu = {
  open: boolean;
  /** Opens the menu from the trigger; `input` is `keyboard` for a key-activated click. */
  onOpen: (trigger: HTMLButtonElement, input: "pointer" | "keyboard") => void;
};

/** Context-menu gestures on the frame itself: right-click and touch long-press (#221). */
export type GraphCanvasGroupFrameMenuHandlers = Pick<
  React.HTMLAttributes<HTMLDivElement>,
  "aria-haspopup" | "onContextMenu" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
>;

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
  /** The group menu trigger; null without host group actions. */
  menu?: GraphCanvasGroupFrameMenu | null;
  /** Right-click and long-press handlers on the frame; none without host group actions. */
  frameMenuHandlers?: GraphCanvasGroupFrameMenuHandlers | null;
  /** Host title content replacing the label (#221); undefined for the default title. */
  titleContent?: React.ReactNode;
};

/**
 * A group's frame (#162). Expanded, a dashed frame with a title chip; collapsed, a card with the
 * title, member count and one row per boundary port, whose anchors the crossing Edges attach to.
 * The frame selects and drags the group (owned by GraphCanvas); the collapse toggle, the group
 * menu trigger and a host title (#221) are siblings, so the frame never nests an interactive
 * control. The toggle sits at the left of the header, the menu trigger at its right.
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
  menu,
  frameMenuHandlers,
  titleContent,
}: GraphCanvasGroupFrameProps) {
  const overview = detailLevel === "overview";
  // The name is the visible title; the state and summary are the description (#162).
  const summary = collapsed
    ? `Collapsed group: ${describeGraphEditorCollapsedGroup(collapsed)}`
    : undefined;
  const memberCount = collapsed?.nodeIds.length ?? 0;
  const controlSize = collapsed ? collapsedControlSize : expandedControlSize;
  const menuReserve = menu ? controlSize + controlInset * 2 : 0;
  const titleLeft = collapsed
    ? canToggle
      ? collapsedTitleLeft.toggle
      : collapsedTitleLeft.plain
    : canToggle
      ? expandedTitleLeft.toggle
      : expandedTitleLeft.plain;
  const collapsedTitleRight = (overview ? controlInset : collapsedCountReserve) + menuReserve;
  const hostTitle = titleContent !== undefined;
  return (
    <>
      <div
        {...frameMenuHandlers}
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
            className={cn("flex items-center border-b", selected && "border-primary/40")}
            style={{
              height: graphEditorCollapsedGroupHeaderHeight,
              paddingLeft: titleLeft,
              paddingRight: collapsedTitleRight,
            }}
          >
            {hostTitle ? null : (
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
            )}
          </div>
        ) : hostTitle ? null : (
          <span
            data-slot="workflow-builder-group-header"
            className="absolute -top-5 truncate rounded bg-background px-1.5 py-0.5"
            style={{
              left: titleLeft,
              maxWidth: menu ? `calc(100% - ${titleLeft + menuReserve}px)` : "100%",
            }}
          >
            {label}
          </span>
        )}
      </div>
      {hostTitle ? (
        // A host title, such as a rename field, is drawn in place over the header as an overlay:
        // presses and keys there are its own, never a group selection, drag or canvas shortcut.
        <div
          data-slot="workflow-builder-group-title"
          data-group-id={groupId}
          {...{ [graphCanvasOverlayAttribute]: "" }}
          className={cn(
            "absolute flex min-w-0 items-center",
            collapsed ? "text-sm font-medium text-foreground" : "text-xs",
          )}
          style={
            collapsed
              ? {
                  left: bounds.x + titleLeft,
                  top: bounds.y,
                  width: Math.max(0, bounds.width - titleLeft - collapsedTitleRight),
                  height: graphEditorCollapsedGroupHeaderHeight,
                }
              : {
                  left: bounds.x + titleLeft,
                  top: bounds.y - expandedControlSize,
                  maxWidth: Math.max(0, bounds.width - titleLeft - (menuReserve || controlInset)),
                  height: expandedControlSize,
                }
          }
        >
          {titleContent}
        </div>
      ) : null}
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
              className="absolute rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums"
              style={{
                top: (graphEditorCollapsedGroupHeaderHeight - 20) / 2,
                right: menu ? menuReserve : controlInset,
              }}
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
      {menu ? (
        <button
          type="button"
          data-slot="workflow-builder-group-menu-trigger"
          data-group-id={groupId}
          aria-haspopup="menu"
          aria-expanded={menu.open}
          aria-label={`Open ${label} group menu`}
          title={`${label} actions`}
          className={cn(
            // The collapse toggle's look, and the same larger hit area for a coarse pointer.
            "absolute flex items-center justify-center rounded border bg-background text-muted-foreground shadow-sm outline-none after:absolute after:-inset-2 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            collapsed ? "size-7" : "size-5",
            menu.open && "text-foreground",
          )}
          style={{
            left: bounds.x + bounds.width - controlInset - controlSize,
            top: collapsed
              ? bounds.y + (graphEditorCollapsedGroupHeaderHeight - controlSize) / 2
              : bounds.y - expandedControlSize,
          }}
          onPointerDown={(event) => event.stopPropagation()}
          onContextMenu={(event) => {
            // Its own menu, not the frame's context menu or the browser's.
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.stopPropagation();
            menu.onOpen(event.currentTarget, event.detail === 0 ? "keyboard" : "pointer");
          }}
        >
          <MoreHorizontalIcon className={collapsed ? "size-4" : "size-3.5"} aria-hidden="true" />
        </button>
      ) : null}
    </>
  );
}
