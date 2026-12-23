"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import type { GraphNodeLayoutOptions } from "../../nodes";
import { getGraphCanvasConnectionPreviewLine, getGraphNodePortPoint } from "../port-geometry";
import type {
  GraphCanvasEdgeDropVerdict,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasPortPointMap,
} from "../types";
import type {
  GraphCanvasEdgeDropCandidate,
  GraphCanvasInteractionController,
} from "../interaction-controller";
import { useGraphCanvasInteractionSelector } from "./GraphCanvasInteractionLayers";

const selectEdgeDropCandidate = (controller: GraphCanvasInteractionController) =>
  controller.getState().edgeDrop.candidate;

/** The sentence shown beside an Edge drop preview and announced: the host's label, or a default. */
export function describeGraphCanvasEdgeDropVerdict(verdict: GraphCanvasEdgeDropVerdict) {
  return (
    verdict.label ??
    (verdict.valid ? "Insert into this connection" : "Can't insert into this connection")
  );
}

/**
 * The insertion preview of a node or payload dragged over an Edge (#200), drawn in the edge
 * layer. A valid verdict outlines the Edge and draws the two ghost wires the split would create:
 * source to the dragged node's input and its output to the target (to the pointer for a payload).
 * A refused verdict crosses the Edge out with a dotted stroke instead. Shape and dash carry the
 * state, not only color; the label beside the pointer says it in words.
 */
export function GraphCanvasEdgeDropPreview({
  controller,
  getEdgeGeometry,
  nodeById,
  portPoints,
  layoutOptions,
}: {
  controller: GraphCanvasInteractionController;
  getEdgeGeometry: (
    edgeId: string,
  ) =>
    | { line: { path: string }; sourcePoint: GraphCanvasPoint; targetPoint: GraphCanvasPoint }
    | undefined;
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>;
  portPoints: GraphCanvasPortPointMap;
  layoutOptions: GraphNodeLayoutOptions;
}) {
  const candidate = useGraphCanvasInteractionSelector(
    controller,
    "edgeDrop",
    selectEdgeDropCandidate,
  );
  const geometry = candidate ? getEdgeGeometry(candidate.edgeId) : undefined;
  if (!candidate || !geometry) {
    return null;
  }
  const { verdict } = candidate;
  if (!verdict.valid) {
    return (
      <g
        data-slot="workflow-builder-edge-drop-preview"
        data-edge-id={candidate.edgeId}
        data-valid="false"
        className="pointer-events-none"
      >
        <path
          data-slot="workflow-builder-edge-drop-target"
          d={geometry.line.path}
          className="fill-none stroke-destructive"
          strokeWidth={3}
          strokeDasharray="2 5"
          strokeLinecap="round"
        />
      </g>
    );
  }
  const { input, output } = getGraphCanvasEdgeDropLegEnds(
    candidate,
    nodeById,
    portPoints,
    layoutOptions,
  );
  return (
    <g
      data-slot="workflow-builder-edge-drop-preview"
      data-edge-id={candidate.edgeId}
      data-valid="true"
      className="pointer-events-none"
    >
      {/* A wide translucent band under the Edge marks the target by shape, not only by hue. */}
      <path
        data-slot="workflow-builder-edge-drop-target"
        d={geometry.line.path}
        className="fill-none stroke-primary/25"
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        data-slot="workflow-builder-edge-drop-leg"
        data-leg="upstream"
        d={getGraphCanvasConnectionPreviewLine(geometry.sourcePoint, input).path}
        className="fill-none stroke-primary"
        strokeWidth={2.5}
        strokeDasharray="8 5"
      />
      <path
        data-slot="workflow-builder-edge-drop-leg"
        data-leg="downstream"
        d={getGraphCanvasConnectionPreviewLine(output, geometry.targetPoint).path}
        className="fill-none stroke-primary"
        strokeWidth={2.5}
        strokeDasharray="8 5"
      />
    </g>
  );
}

/**
 * Where the ghost wires meet the dragged item: the node's previewed ports, the middle of its left
 * and right sides without a port pair, or the pointer for a payload that is not a node yet.
 */
function getGraphCanvasEdgeDropLegEnds(
  candidate: GraphCanvasEdgeDropCandidate,
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  portPoints: GraphCanvasPortPointMap,
  layoutOptions: GraphNodeLayoutOptions,
) {
  const node = candidate.item.type === "node" ? nodeById.get(candidate.item.nodeId) : undefined;
  if (!node) {
    return { input: candidate.graphPoint, output: candidate.graphPoint };
  }
  const ports = candidate.verdict.preview;
  // An unknown port id resolves to the middle of that side.
  return {
    input: getGraphNodePortPoint(
      node,
      "input",
      ports?.inputPortId ?? "",
      portPoints,
      layoutOptions,
    ),
    output: getGraphNodePortPoint(
      node,
      "output",
      ports?.outputPortId ?? "",
      portPoints,
      layoutOptions,
    ),
  };
}

/**
 * The verdict in words next to the pointer. Like the connection rejection hint it stays out of
 * the accessibility tree; `GraphCanvasEdgeDropStatus` announces it.
 */
export function GraphCanvasEdgeDropHint({
  controller,
  zIndex,
}: {
  controller: GraphCanvasInteractionController;
  zIndex: number;
}) {
  const candidate = useGraphCanvasInteractionSelector(
    controller,
    "edgeDrop",
    selectEdgeDropCandidate,
  );
  if (!candidate) {
    return null;
  }
  const { verdict, graphPoint } = candidate;
  return (
    <div
      data-slot="workflow-builder-edge-drop-hint"
      data-valid={verdict.valid ? "true" : "false"}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute flex w-max max-w-80 items-center gap-1.5 rounded-md border border-l-4 bg-background px-2 py-1 text-xs text-foreground shadow-sm",
        verdict.valid ? "border-primary" : "border-destructive",
      )}
      style={{ left: graphPoint.x + 16, top: graphPoint.y + 20, zIndex }}
    >
      <span aria-hidden="true" className="font-semibold">
        {verdict.valid ? "+" : "×"}
      </span>
      {describeGraphCanvasEdgeDropVerdict(verdict)}
    </div>
  );
}

const selectEdgeDropAnnouncement = (controller: GraphCanvasInteractionController) => {
  const candidate = controller.getState().edgeDrop.candidate;
  return candidate
    ? `${candidate.edgeId}\n${describeGraphCanvasEdgeDropVerdict(candidate.verdict)}`
    : null;
};

/**
 * Announces the verdict politely whenever the hovered Edge or its verdict changes; pointer moves
 * along the same Edge announce nothing.
 */
export function GraphCanvasEdgeDropStatus({
  controller,
}: {
  controller: GraphCanvasInteractionController;
}) {
  const announcement = useGraphCanvasInteractionSelector(
    controller,
    "edgeDrop",
    selectEdgeDropAnnouncement,
  );
  return (
    <div
      data-slot="workflow-builder-edge-drop-status"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement ? announcement.slice(announcement.indexOf("\n") + 1) : null}
    </div>
  );
}
