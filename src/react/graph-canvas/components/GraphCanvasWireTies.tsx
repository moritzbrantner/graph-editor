"use client";

import { cn } from "@moritzbrantner/ui";

import { XIcon } from "lucide-react";

import * as React from "react";

import { useGraphCanvasInteractionSelector } from "../hooks/useGraphCanvasInteractionSelector";
import type {
  GraphCanvasInteractionController,
  GraphCanvasWireTieStroke,
} from "../interaction-controller";
import { getGraphCanvasKeyboardDirection, getGraphCanvasKeyboardNudgeDelta } from "../keyboard";
import type { GraphCanvasEdge, GraphCanvasNodeData, GraphCanvasPoint } from "../types";
import { getGraphCanvasWireTieHandleSize, getGraphCanvasWireTieSlotOffset } from "../wire-ties";

/**
 * A wire tie on the canvas (#83): a grabbable band where its members converge. Its member count
 * is printed on it, so a tie never relies on color alone. The canvas owns the drag: the band only
 * reports the press, and arrow keys and Delete act on a focused tie. The remove control appears
 * while the tie is hovered or focused (a tap focuses it on touch) and keeps every Edge.
 */
export function GraphCanvasWireTieHandle({
  tieId,
  x,
  y,
  memberCount,
  memberLabels,
  dragging,
  editable,
  dimmed = false,
  zIndex,
  onPointerDown,
  onMove,
  onRemove,
}: {
  tieId: string;
  x: number;
  y: number;
  memberCount: number;
  memberLabels: readonly string[];
  dragging: boolean;
  editable: boolean;
  /** Off every path of the active dependency trace (#161): drawn faded. */
  dimmed?: boolean;
  zIndex: number;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onMove: (dx: number, dy: number) => void;
  onRemove: () => void;
}) {
  const size = getGraphCanvasWireTieHandleSize(memberCount);
  const slotOffsets = Array.from({ length: memberCount }, (_, slot) =>
    getGraphCanvasWireTieSlotOffset(slot, memberCount),
  );
  return (
    <div
      data-slot="workflow-builder-wire-tie-frame"
      data-dependency-trace={dimmed ? "dimmed" : undefined}
      className={cn("group pointer-events-none absolute", dimmed && "opacity-30")}
      style={{
        left: x - size.width / 2,
        top: y - size.height / 2,
        width: size.width,
        height: size.height,
        zIndex,
      }}
      onKeyDown={(event) => {
        if (!editable || event.ctrlKey || event.metaKey) {
          return;
        }
        const direction = getGraphCanvasKeyboardDirection(event.key);
        if (direction) {
          event.preventDefault();
          event.stopPropagation();
          const delta = getGraphCanvasKeyboardNudgeDelta(direction, event.altKey ? 1 : 10);
          onMove(delta.x, delta.y);
          return;
        }
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          event.stopPropagation();
          onRemove();
        }
      }}
    >
      <div
        data-slot="workflow-builder-wire-tie"
        data-wire-tie-id={tieId}
        data-edge-count={memberCount}
        data-x={x}
        data-y={y}
        data-dragging={dragging ? "true" : undefined}
        role="button"
        tabIndex={0}
        aria-roledescription="wire tie"
        aria-label={`Wire tie ${tieId} with ${memberCount} ${memberCount === 1 ? "connection" : "connections"}`}
        aria-description={`${memberLabels.join("; ")}.${
          editable
            ? " Drag or use the arrow keys to move it. Delete removes the tie and keeps every connection."
            : ""
        }`}
        className={cn(
          "pointer-events-auto absolute inset-0 flex items-center justify-center rounded-md outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
          editable ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default",
        )}
        onPointerDown={onPointerDown}
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative h-full w-3 rounded-full border-2 border-foreground/70 bg-background shadow-sm group-focus-within:border-primary",
            dragging && "border-primary",
          )}
        >
          {slotOffsets.map((offset) => (
            <span
              key={offset}
              className="absolute left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/70"
              style={{ top: `calc(50% + ${offset}px)` }}
            />
          ))}
        </span>
        <span
          aria-hidden="true"
          className="absolute -top-5 left-1/2 -translate-x-1/2 rounded border bg-background px-1 text-[10px] leading-4 font-medium text-foreground tabular-nums shadow-sm"
        >
          {memberCount}
        </span>
      </div>
      {editable ? (
        <button
          type="button"
          data-slot="workflow-builder-wire-tie-remove"
          aria-label={`Remove wire tie ${tieId}`}
          className="pointer-events-auto absolute top-1/2 left-full ml-1 flex size-6 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-muted-foreground opacity-0 shadow-sm outline-none group-focus-within:opacity-100 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-opacity"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
        >
          <XIcon className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

function describeEndpoint(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  nodeId: string,
  portId: string,
  direction: "input" | "output",
) {
  const node = nodeById.get(nodeId);
  const port = (direction === "input" ? node?.inputs : node?.outputs)?.find(
    (candidate) => candidate.id === portId,
  );
  return { node: node?.label || nodeId, port: port?.label || portId };
}

/**
 * Reveals a tied edge's whole route and both identifying ports while it is hovered, focused or
 * selected: a heavier dashed route above the bundle, endpoint rings, and "From"/"To" labels.
 */
export function GraphCanvasWireTieReveal({
  edge,
  geometry,
  nodeById,
  zIndex,
}: {
  edge: GraphCanvasEdge;
  geometry:
    | { line: { path: string }; sourcePoint: GraphCanvasPoint; targetPoint: GraphCanvasPoint }
    | undefined;
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>;
  zIndex: number;
}) {
  if (!geometry) {
    return null;
  }
  const source = describeEndpoint(nodeById, edge.sourceNodeId, edge.sourcePortId, "output");
  const target = describeEndpoint(nodeById, edge.targetNodeId, edge.targetPortId, "input");
  return (
    <>
      <svg
        data-slot="workflow-builder-wire-tie-reveal"
        data-edge-id={edge.id}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        style={{ zIndex }}
      >
        <path
          d={geometry.line.path}
          className="fill-none stroke-background"
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path
          d={geometry.line.path}
          className="fill-none stroke-primary"
          strokeWidth={3}
          strokeDasharray="10 4"
          strokeLinecap="round"
        />
        {[geometry.sourcePoint, geometry.targetPoint].map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={7}
            className="fill-background stroke-primary"
            strokeWidth={2.5}
          />
        ))}
      </svg>
      <div
        data-slot="workflow-builder-wire-tie-endpoint"
        data-endpoint="source"
        aria-hidden="true"
        className="pointer-events-none absolute w-max max-w-64 truncate rounded border border-primary bg-background px-1.5 py-0.5 text-[11px] leading-4 text-foreground shadow-sm"
        style={{ left: geometry.sourcePoint.x + 12, top: geometry.sourcePoint.y - 26, zIndex }}
      >
        <span className="font-semibold">From</span> {source.node} · {source.port}
      </div>
      <div
        data-slot="workflow-builder-wire-tie-endpoint"
        data-endpoint="target"
        aria-hidden="true"
        className="pointer-events-none absolute w-max max-w-64 -translate-x-full truncate rounded border border-primary bg-background px-1.5 py-0.5 text-[11px] leading-4 text-foreground shadow-sm"
        style={{ left: geometry.targetPoint.x - 12, top: geometry.targetPoint.y - 26, zIndex }}
      >
        <span className="font-semibold">To</span> {target.node} · {target.port}
      </div>
    </>
  );
}

const selectWireTieStroke = (controller: GraphCanvasInteractionController) =>
  controller.getState().wireTie.stroke;

/**
 * Draws the tie stroke and how many connections it currently crosses; pointer moves rerender
 * only this element.
 */
export function GraphCanvasWireTieStrokePreview({
  controller,
  getCrossingCount,
}: {
  controller: GraphCanvasInteractionController;
  getCrossingCount: (stroke: GraphCanvasWireTieStroke) => number;
}) {
  const stroke = useGraphCanvasInteractionSelector(controller, "wireTie", selectWireTieStroke);
  if (!stroke) {
    return null;
  }
  const count = getCrossingCount(stroke);
  return (
    <g data-slot="workflow-builder-wire-tie-stroke" data-crossings={count}>
      <line
        x1={stroke.start.x}
        y1={stroke.start.y}
        x2={stroke.end.x}
        y2={stroke.end.y}
        className="stroke-primary"
        strokeWidth={2}
        strokeDasharray="6 4"
        strokeLinecap="round"
      />
      <circle cx={stroke.end.x} cy={stroke.end.y} r={4} className="fill-primary" />
      <text
        x={stroke.end.x + 10}
        y={stroke.end.y - 10}
        className="fill-foreground stroke-background text-xs font-semibold select-none"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {count === 0 ? "Cross connections to tie" : `Tie ${count}`}
      </text>
    </g>
  );
}
