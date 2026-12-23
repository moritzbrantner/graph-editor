"use client";

import * as React from "react";

import {
  findGraphCanvasEdgeNearPoint,
  getGraphCanvasEdgeDropQueryBounds,
  getGraphCanvasEdgeDropTolerance,
  type GraphCanvasEdgeHitCandidate,
} from "../edge-drop";
import {
  getGraphCanvasPointerPoint,
  getGraphCanvasPointerType,
  getWorkflowPointer,
} from "../input-targets";
import type { GraphCanvasEdgeDropCandidate } from "../interaction-controller";
import type {
  GraphCanvasEdge,
  GraphCanvasEdgeDrop,
  GraphCanvasEdgeDropItem,
  GraphCanvasEdgeDropVerdict,
  GraphCanvasPoint,
  GraphCanvasProps,
} from "../types";
import type { GraphCanvasEdgeScene } from "./useGraphCanvasEdgeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";

/** A dragged node over an Edge when the host gives no `getNodeDropOnEdge`. */
const graphCanvasValidEdgeDropVerdict: GraphCanvasEdgeDropVerdict = { valid: true };

export type GraphCanvasEdgeDropTracking = ReturnType<typeof useGraphCanvasEdgeDrop>;

/** Node or payload dragged over an Edge (#200): its hit test, the host's verdict and the drop. */
export function useGraphCanvasEdgeDrop({
  runtime: { interaction, viewportRef, workRef },
  nodes,
  readOnly,
  getNodeDropOnEdge,
  onNodeDropOnEdge,
  edgeScene: { edgeIndex, getEdgeGeometry, renderedEdges, visibleEdges },
}: Pick<GraphCanvasProps, "nodes" | "readOnly" | "getNodeDropOnEdge" | "onNodeDropOnEdge"> & {
  runtime: GraphCanvasRuntime;
  edgeScene: GraphCanvasEdgeScene;
}) {
  const edgeDropEnabled = !readOnly && Boolean(getNodeDropOnEdge || onNodeDropOnEdge);
  // The host's verdict, asked once per hovered Edge.
  const edgeDropVerdictRef = React.useRef<{
    edgeId: string;
    item: GraphCanvasEdgeDropItem;
    verdict: GraphCanvasEdgeDropVerdict | null;
  } | null>(null);
  // Edge lookup for Edge drop hits from the spatial index; built only when the seam is used.
  const edgeDropEdgeById = React.useMemo(() => {
    if (!edgeDropEnabled) {
      return null;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    return new Map(visibleEdges.map((edge) => [edge.id, edge] as const));
  }, [edgeDropEnabled, visibleEdges]);

  /**
   * The Edge whose drawn path is under `point` (graph coordinates) for a node or payload drag
   * (#200), never one of `excludeNodeId`'s own Edges. Candidates come from the edge spatial index
   * when the canvas keeps one (large graphs), otherwise from the edge render plan, which then
   * holds every visible Edge of a small graph. Paths are the rendered geometry, ties included.
   */
  const hitTestDropEdge = (point: GraphCanvasPoint, zoom: number, excludeNodeId?: string) => {
    const tolerance = getGraphCanvasEdgeDropTolerance(zoom);
    const work = workRef.current;
    const visitsBefore = work && edgeIndex ? edgeIndex.getStats().candidateVisits : 0;
    const candidateEdges =
      edgeIndex && edgeDropEdgeById
        ? edgeIndex.query(getGraphCanvasEdgeDropQueryBounds(point, tolerance)).flatMap((edgeId) => {
            const edge = edgeDropEdgeById.get(edgeId);
            return edge ? [edge] : [];
          })
        : renderedEdges;
    const byId = new Map<string, GraphCanvasEdge>();
    const candidates: GraphCanvasEdgeHitCandidate[] = [];
    for (const edge of candidateEdges) {
      if (edge.sourceNodeId === excludeNodeId || edge.targetNodeId === excludeNodeId) {
        continue;
      }
      const geometry = getEdgeGeometry(edge.id);
      if (geometry) {
        byId.set(edge.id, edge);
        candidates.push({ id: edge.id, cubics: geometry.cubics });
      }
    }
    const hit = findGraphCanvasEdgeNearPoint(point, tolerance, candidates);
    if (work) {
      work.edgeHitQueries += 1;
      work.edgeHitCandidates += edgeIndex
        ? edgeIndex.getStats().candidateVisits - visitsBefore
        : hit.tested;
    }
    return hit.edgeId ? (byId.get(hit.edgeId) ?? null) : null;
  };

  /** Clears the Edge drop preview and forgets the host's verdicts. */
  const clearEdgeDrop = () => {
    edgeDropVerdictRef.current = null;
    interaction.setEdgeDropCandidate(null);
  };

  /**
   * Hit-tests the dragged `item` at `graphPoint` and previews the host's verdict on the Edge
   * there. The host is asked again only when the hovered Edge or the dragged node changes.
   * Returns the shown candidate, if any.
   */
  const updateEdgeDropCandidate = (
    item: GraphCanvasEdgeDropItem,
    graphPoint: GraphCanvasPoint,
    clientPoint: GraphCanvasPoint,
    pointerType: string,
  ): GraphCanvasEdgeDropCandidate | null => {
    if (interaction.isEdgeDropDisarmed()) {
      return null;
    }
    const edge = hitTestDropEdge(
      graphPoint,
      interaction.getViewport().zoom,
      item.type === "node" ? item.nodeId : undefined,
    );
    if (!edge) {
      interaction.setEdgeDropCandidate(null);
      return null;
    }
    const cached = edgeDropVerdictRef.current;
    let verdict: GraphCanvasEdgeDropVerdict | null;
    if (
      cached &&
      cached.edgeId === edge.id &&
      cached.item.type === item.type &&
      (item.type === "external" ||
        (cached.item.type === "node" && cached.item.nodeId === item.nodeId))
    ) {
      verdict = cached.verdict;
    } else {
      verdict = getNodeDropOnEdge
        ? (getNodeDropOnEdge({ edge, item, graphPoint, clientPoint, pointerType }) ?? null)
        : item.type === "node"
          ? graphCanvasValidEdgeDropVerdict
          : null;
      edgeDropVerdictRef.current = { edgeId: edge.id, item, verdict };
    }
    if (!verdict) {
      interaction.setEdgeDropCandidate(null);
      return null;
    }
    const candidate = { edgeId: edge.id, item, verdict, graphPoint };
    interaction.setEdgeDropCandidate(candidate);
    return candidate;
  };

  /** Forgets the host's verdicts, so the next drag asks again. */
  const forgetEdgeDropVerdict = () => {
    edgeDropVerdictRef.current = null;
  };

  /**
   * Offers a single dragged node released over an Edge with a valid verdict to `onNodeDropOnEdge`
   * (#200). Returns true when the host took the drop.
   */
  const completeNodeEdgeDrop = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
  ) => {
    const {
      nodeDrag,
      edgeDrop: { candidate },
    } = interaction.getState();
    if (
      readOnly ||
      !onNodeDropOnEdge ||
      !nodeDrag ||
      !candidate ||
      candidate.item.type !== "node" ||
      !candidate.verdict.valid
    ) {
      return false;
    }
    const edge = edgeDropEdgeById?.get(candidate.edgeId);
    if (!edge) {
      return false;
    }
    const drop: GraphCanvasEdgeDrop = {
      edge,
      item: candidate.item,
      verdict: candidate.verdict,
      graphPoint: getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom,
      ),
      clientPoint: getWorkflowPointer(event),
      pointerType: getGraphCanvasPointerType(event),
      nodes: interaction.getNodeDragNodes(nodes),
    };
    return onNodeDropOnEdge(drop) === true;
  };

  /**
   * HTML drag and drop over the canvas, such as a palette template (#200). Over an Edge the host's
   * verdict previews like a node drag; a valid one also accepts the drop. Hosts keep handling drops
   * elsewhere with their own `dragover`/`drop` listeners.
   */
  const handleSurfaceDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!edgeDropEnabled || !getNodeDropOnEdge || interaction.getState().nodeDrag) {
      return;
    }
    const candidate = updateEdgeDropCandidate(
      { type: "external", dataTransfer: event.dataTransfer ?? null },
      getGraphCanvasPointerPoint(event, viewportRef.current, interaction.getViewport().zoom),
      getWorkflowPointer(event),
      "mouse",
    );
    if (candidate?.verdict.valid) {
      event.preventDefault();
    }
  };

  const handleSurfaceDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (
      !edgeDropEnabled ||
      (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))
    ) {
      return;
    }
    clearEdgeDrop();
  };

  const handleSurfaceDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (!edgeDropEnabled || !getNodeDropOnEdge || interaction.getState().nodeDrag) {
      return;
    }
    const item: GraphCanvasEdgeDropItem = {
      type: "external",
      dataTransfer: event.dataTransfer ?? null,
    };
    const graphPoint = getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom,
    );
    const clientPoint = getWorkflowPointer(event);
    const candidate = updateEdgeDropCandidate(item, graphPoint, clientPoint, "mouse");
    clearEdgeDrop();
    const edge = candidate && edgeDropEdgeById?.get(candidate.edgeId);
    if (!candidate?.verdict.valid || !edge || !onNodeDropOnEdge) {
      return;
    }
    const taken =
      onNodeDropOnEdge({
        edge,
        item,
        verdict: candidate.verdict,
        graphPoint,
        clientPoint,
        pointerType: "mouse",
      }) === true;
    if (taken) {
      // The host's own canvas drop handler must not add the payload a second time.
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return {
    completeNodeEdgeDrop,
    edgeDropEnabled,
    forgetEdgeDropVerdict,
    handleSurfaceDragLeave,
    handleSurfaceDragOver,
    handleSurfaceDrop,
    updateEdgeDropCandidate,
  };
}
