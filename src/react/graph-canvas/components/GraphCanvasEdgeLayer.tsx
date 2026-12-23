"use client";

import { cn } from "@moritzbrantner/ui";

import {
  describeGraphCanvasCollapsedEdge,
  describeTiedEdge,
  getGraphCanvasEdgeStatusColor,
} from "../edge-presentation";
import type { GraphCanvasConnectionGestureHandlers } from "../hooks/useGraphCanvasConnectionGesture";
import type { GraphCanvasConnections } from "../hooks/useGraphCanvasConnections";
import type { GraphCanvasContextMenus } from "../hooks/useGraphCanvasContextMenus";
import type { GraphCanvasDependencyTraceModel } from "../hooks/useGraphCanvasDependencyTrace";
import type { GraphCanvasEdgeScene } from "../hooks/useGraphCanvasEdgeScene";
import type { GraphCanvasNodeScene } from "../hooks/useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "../hooks/useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "../hooks/useGraphCanvasSelection";
import type { GraphCanvasDetailLevel } from "../semantic-zoom";
import { GraphCanvasEdgeHandle } from "./GraphCanvasEdgeHandle";

/**
 * The rendered Edges (#160, #161, #162): hit path, drawn path and, on a selected or hovered Edge,
 * the handles that rewire its ends.
 */
export function GraphCanvasEdgeLayer({
  runtime: { interaction },
  readOnly,
  canvasDetailLevel,
  nodeScene: { collapseMembership, collapseProjection, nodeById },
  edgeScene: { getEdgeGeometry, getEdgeRoute, renderedEdges, revealedEdgeId },
  selection: { currentSelectedEdgeId, getSelectionModeFromEvent, selectEdge },
  hoveredEdgeId,
  traceResult,
  contextMenus: { getEdgeMenuHandlers, handleEdgeMenuKey },
  removeEdge,
  beginRewire,
}: {
  runtime: GraphCanvasRuntime;
  readOnly: boolean;
  canvasDetailLevel: GraphCanvasDetailLevel;
  nodeScene: GraphCanvasNodeScene;
  edgeScene: GraphCanvasEdgeScene;
  selection: GraphCanvasSelectionModel;
  hoveredEdgeId: string | null;
  traceResult: GraphCanvasDependencyTraceModel["traceResult"];
  contextMenus: GraphCanvasContextMenus;
  removeEdge: GraphCanvasConnections["removeEdge"];
  beginRewire: GraphCanvasConnectionGestureHandlers["beginRewire"];
}) {
  const edgeOverview = canvasDetailLevel === "overview";
  return renderedEdges.map((edge) => {
    const geometry = getEdgeGeometry(edge.id);
    // Every rendered Edge has geometry; it is computed from the same list.
    if (!geometry) {
      return null;
    }
    const { line, route, sourcePoint, targetPoint } = geometry;
    // Other members of the revealed edge's tie step back so its route stands out.
    const dimmed =
      route !== undefined &&
      revealedEdgeId !== undefined &&
      revealedEdgeId !== edge.id &&
      getEdgeRoute(revealedEdgeId)?.tieId === route.tieId;
    const selected = edge.id === currentSelectedEdgeId;
    // Dependency trace (#161): edges on a traced path draw heavier, the rest fade.
    const edgeTrace = traceResult ? (traceResult.edges.get(edge.id) ?? "dimmed") : undefined;
    const traced = edgeTrace !== undefined && edgeTrace !== "dimmed";
    const showEndpointHandles = !readOnly && (selected || edge.id === hoveredEdgeId);
    const edgeStroke = getGraphCanvasEdgeStatusColor(edge.status) ?? edge.color;
    return (
      <g
        key={edge.id}
        onPointerEnter={() => interaction.setHoveredEdge(edge.id)}
        onPointerLeave={() => interaction.clearHoveredEdge(edge.id)}
      >
        <path
          data-slot="workflow-builder-edge-hit"
          data-edge-id={edge.id}
          data-wire-tie-id={route?.tieId}
          role="button"
          tabIndex={0}
          aria-label={`Connection ${edge.id}`}
          aria-description={
            [
              route ? describeTiedEdge(edge, route.tieId, nodeById) : undefined,
              describeGraphCanvasCollapsedEdge(edge, collapseProjection),
            ]
              .filter(Boolean)
              .join(". ") || undefined
          }
          d={line.path}
          className="pointer-events-auto cursor-pointer fill-none stroke-transparent"
          strokeWidth={16}
          onClick={(event) => selectEdge(edge, getSelectionModeFromEvent(event))}
          onDoubleClick={(event) => {
            event.stopPropagation();
            if (!readOnly) {
              removeEdge(edge, "edge-double-click");
            }
          }}
          onFocus={() => interaction.setFocusedEdge(edge.id)}
          onBlur={() => interaction.clearFocusedEdge(edge.id)}
          {...getEdgeMenuHandlers(edge)}
          onKeyDown={(event) => {
            if (handleEdgeMenuKey(event, edge)) {
              return;
            }
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              // Shift/Ctrl+Enter extend or toggle, so edges multi-select by keyboard.
              selectEdge(edge, getSelectionModeFromEvent(event));
            }
          }}
        />
        <path
          data-slot="workflow-builder-edge"
          data-status={edge.status}
          data-selected={selected ? "true" : undefined}
          data-wire-tie-id={route?.tieId}
          data-dimmed={dimmed ? "true" : undefined}
          data-dependency-trace={edgeTrace}
          d={line.path}
          className={cn(
            "fill-none stroke-muted-foreground/80",
            traced && "stroke-foreground",
            // At overview an edge keeps a readable on-screen stroke (#160).
            edgeOverview &&
              (traced
                ? "[stroke-width:max(4px,calc(4px/var(--graph-canvas-zoom,1)))]"
                : selected
                  ? "[stroke-width:max(3px,calc(3px/var(--graph-canvas-zoom,1)))]"
                  : "[stroke-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))]"),
            selected && "stroke-primary",
            edge.status === "error" && "stroke-destructive",
            edge.status === "success" && "stroke-success",
            edge.status === "running" && "stroke-info",
            dimmed && "opacity-40",
            edgeTrace === "dimmed" && "opacity-20",
          )}
          strokeWidth={traced ? 4 : selected ? 3 : 2}
          stroke={edgeStroke}
          // Inline, so a consumer color beats the default and selected stroke classes.
          style={edgeStroke ? { stroke: edgeStroke } : undefined}
        />
        {showEndpointHandles ? (
          <>
            {/* A hidden member's port is not rewired from a collapsed card (#162). */}
            {collapseMembership?.hiddenNodeIds.has(edge.sourceNodeId) ? null : (
              <GraphCanvasEdgeHandle
                label={`Rewire source for connection ${edge.id}`}
                point={sourcePoint}
                onPointerDown={(event) => beginRewire(event, edge, "rewire-source")}
              />
            )}
            {collapseMembership?.hiddenNodeIds.has(edge.targetNodeId) ? null : (
              <GraphCanvasEdgeHandle
                label={`Rewire target for connection ${edge.id}`}
                point={targetPoint}
                onPointerDown={(event) => beginRewire(event, edge, "rewire-target")}
              />
            )}
          </>
        ) : null}
      </g>
    );
  });
}
