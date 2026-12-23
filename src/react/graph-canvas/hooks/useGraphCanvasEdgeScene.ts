"use client";

import * as React from "react";

import type { GraphEditorWireTie } from "../../../core";
import {
  getGraphCanvasInteractionPinnedEdgeIds,
  type GraphCanvasConnectionDragStructure,
  type GraphCanvasInteractionState,
} from "../interaction-controller";
import {
  getWorkflowEdgeEndpointPoint,
  graphCanvasPortPointMapsAreEqual,
  measureGraphCanvasPortPoints,
} from "../port-geometry";
import {
  boundsIntersect,
  createGraphCanvasEdgeIndexTracker,
  planGraphCanvasEdgeRender,
} from "../render-plan";
import type {
  GraphCanvasEdge,
  GraphCanvasPortPointMap,
  GraphCanvasProps,
  PendingConnection,
} from "../types";
import {
  getGraphCanvasEdgeGeometry,
  getGraphCanvasRoutedEdgeCurveBounds,
  getGraphCanvasWireTieBounds,
  getGraphCanvasWireTieRoutes,
  type GraphCanvasEdgeGeometry,
} from "../wire-ties";
import { useGraphCanvasInteractionSelector } from "./useGraphCanvasInteractionSelector";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

const noEdgeIds: readonly string[] = [];

export type GraphCanvasEdgeScene = ReturnType<typeof useGraphCanvasEdgeScene>;

/**
 * Which Edges and wire ties the canvas draws, and their paths: port anchors (computed, or measured
 * from the DOM), tie routes, the edge index, and culling. Hit tests and previews read the same
 * geometry through `getEdgeGeometry`.
 */
export function useGraphCanvasEdgeScene({
  runtime: { interaction, viewportRef, workRef },
  currentZoom,
  nodes,
  edges,
  committedWireTies,
  measurePorts,
  nodeScene: {
    collapsedPortPoints,
    cullingEligible,
    hiddenEdgeIdSet,
    layoutOptions,
    nodeById,
    renderPlan,
  },
  selection: { currentSelectedEdgeId, currentSelectedEdgeIds },
  pins: { hoveredEdgeId, focusedEdgeId },
  pendingConnection,
  connectionDrag,
}: Pick<GraphCanvasProps, "nodes" | "edges" | "measurePorts"> & {
  runtime: GraphCanvasRuntime;
  currentZoom: number;
  committedWireTies: GraphEditorWireTie[];
  nodeScene: GraphCanvasNodeScene;
  selection: GraphCanvasSelectionModel;
  pins: Pick<GraphCanvasInteractionState["pins"], "hoveredEdgeId" | "focusedEdgeId">;
  pendingConnection: PendingConnection | null;
  connectionDrag: GraphCanvasConnectionDragStructure | null;
}) {
  const [portPoints, setPortPoints] = React.useState<GraphCanvasPortPointMap>({});
  // A tie move previews its position every pointer move; the stroke preview renders on its own.
  const wireTieDrag = useGraphCanvasInteractionSelector(
    interaction,
    "wireTie",
    (current) => current.getState().wireTie.drag,
  );
  const { visibleEdges, visibleEdgeIds } = React.useMemo(() => {
    if (workRef.current) workRef.current.edgeScans += 1;
    const visible: GraphCanvasEdge[] = [];
    const ids = new Set<string>();
    for (const edge of edges) {
      if (!hiddenEdgeIdSet.has(edge.id)) {
        visible.push(edge);
        ids.add(edge.id);
      }
    }
    return { visibleEdges: visible, visibleEdgeIds: ids };
  }, [edges, hiddenEdgeIdSet]);
  const tieRoutes = React.useMemo(
    () => getGraphCanvasWireTieRoutes(committedWireTies, visibleEdgeIds),
    [committedWireTies, visibleEdgeIds],
  );
  const draggedTieId = wireTieDrag?.tieId ?? null;
  const draggedTieMemberIds = React.useMemo(
    () =>
      draggedTieId
        ? (committedWireTies.find((tie) => tie.id === draggedTieId)?.edgeIds ?? noEdgeIds)
        : noEdgeIds,
    [committedWireTies, draggedTieId],
  );
  const draggedTiePosition = wireTieDrag?.moved ? wireTieDrag.position : null;
  const draggedTieRoutes = React.useMemo(() => {
    if (!draggedTieId || !draggedTiePosition) {
      return null;
    }
    const tie = committedWireTies.find((candidate) => candidate.id === draggedTieId);
    return tie
      ? getGraphCanvasWireTieRoutes(
          [{ ...tie, x: draggedTiePosition.x, y: draggedTiePosition.y }],
          visibleEdgeIds,
        )
      : null;
    // The position object changes per move; its coordinates are what matter.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [
    committedWireTies,
    draggedTieId,
    draggedTiePosition?.x,
    draggedTiePosition?.y,
    visibleEdgeIds,
  ]);
  // Edges attach to a collapsed group's boundary port rows instead of hidden member ports.
  const edgePortPoints = React.useMemo(
    () => (collapsedPortPoints ? { ...portPoints, ...collapsedPortPoints } : portPoints),
    [collapsedPortPoints, portPoints],
  );
  const nodeByIdRef = React.useRef(nodeById);
  nodeByIdRef.current = nodeById;
  const tieRoutesRef = React.useRef(tieRoutes);
  tieRoutesRef.current = tieRoutes;
  const collapsedPortPointsRef = React.useRef(collapsedPortPoints);
  collapsedPortPointsRef.current = collapsedPortPoints;
  // Edge relevance comes from computed port geometry of the authoritative node positions, never
  // from DOM measurements, so culled nodes and unmeasured surfaces give the same answer. A tied
  // edge's bounds include its tie slot, so a tie crossing the viewport keeps its members.
  const edgeIndexTracker = React.useMemo(
    () =>
      cullingEligible
        ? createGraphCanvasEdgeIndexTracker((edge) =>
            getGraphCanvasRoutedEdgeCurveBounds(
              getWorkflowEdgeEndpointPoint(
                nodeByIdRef.current,
                edge,
                "source",
                collapsedPortPointsRef.current ?? undefined,
                layoutOptions,
              ),
              getWorkflowEdgeEndpointPoint(
                nodeByIdRef.current,
                edge,
                "target",
                collapsedPortPointsRef.current ?? undefined,
                layoutOptions,
              ),
              tieRoutesRef.current.get(edge.id)?.point,
            ),
          )
        : null,
    // Moved collapsed-group anchors re-index every Edge; they move only with collapsed members.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [collapsedPortPoints, cullingEligible, layoutOptions],
  );
  const edgeIndex = React.useMemo(
    () => edgeIndexTracker?.sync(visibleEdges, nodes, workRef.current, tieRoutes) ?? null,
    [edgeIndexTracker, nodes, tieRoutes, visibleEdges],
  );
  const pinnedEdgeIds = React.useMemo(
    () =>
      getGraphCanvasInteractionPinnedEdgeIds(
        currentSelectedEdgeIds,
        hoveredEdgeId,
        connectionDrag,
        focusedEdgeId ? [focusedEdgeId, ...draggedTieMemberIds] : draggedTieMemberIds,
      ),
    [connectionDrag, currentSelectedEdgeIds, draggedTieMemberIds, focusedEdgeId, hoveredEdgeId],
  );
  const edgeRenderPlan = React.useMemo(() => {
    const plan = planGraphCanvasEdgeRender({
      edges: visibleEdges,
      index: edgeIndex,
      queryBounds: renderPlan.queryBounds,
      pinnedEdgeIds,
      edgeIds: visibleEdgeIds,
    });
    const work = workRef.current;
    if (work) {
      work.edgePlans += 1;
      work.edgeCandidates += plan.stats.edgesConsidered;
    }
    return plan;
  }, [edgeIndex, pinnedEdgeIds, renderPlan.queryBounds, visibleEdgeIds, visibleEdges]);
  const renderedEdgeIds = edgeRenderPlan.renderedEdgeIds;
  const renderedEdges = React.useMemo(() => {
    if (!renderedEdgeIds) {
      return visibleEdges;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    return visibleEdges.filter((edge) => renderedEdgeIds.has(edge.id));
  }, [renderedEdgeIds, visibleEdges]);
  const edgeGeometry = React.useMemo(() => {
    if (workRef.current) workRef.current.edgeGeometry += renderedEdges.length;
    return new Map(
      renderedEdges.map((edge) => [
        edge.id,
        getGraphCanvasEdgeGeometry(
          getWorkflowEdgeEndpointPoint(nodeById, edge, "source", edgePortPoints, layoutOptions),
          getWorkflowEdgeEndpointPoint(nodeById, edge, "target", edgePortPoints, layoutOptions),
          tieRoutes.get(edge.id),
        ),
      ]),
    );
  }, [edgePortPoints, layoutOptions, nodeById, renderedEdges, tieRoutes]);
  // While a tie moves, only its members' paths are regenerated per pointer move.
  const draggedEdgeGeometry = React.useMemo(() => {
    if (!draggedTieRoutes) {
      return null;
    }
    const geometry = new Map<string, GraphCanvasEdgeGeometry>();
    for (const [edgeId, route] of draggedTieRoutes) {
      const base = edgeGeometry.get(edgeId);
      if (base) {
        geometry.set(edgeId, getGraphCanvasEdgeGeometry(base.sourcePoint, base.targetPoint, route));
      }
    }
    if (workRef.current) workRef.current.edgeGeometry += geometry.size;
    return geometry;
  }, [draggedTieRoutes, edgeGeometry]);
  const getEdgeGeometry = (edgeId: string) =>
    draggedEdgeGeometry?.get(edgeId) ?? edgeGeometry.get(edgeId);
  const getEdgeRoute = (edgeId: string) => draggedTieRoutes?.get(edgeId) ?? tieRoutes.get(edgeId);
  // Tied edges by id, for tie labels and the reveal; built only when the document has ties.
  const tiedEdgeById = React.useMemo(() => {
    const byId = new Map<string, GraphCanvasEdge>();
    if (tieRoutes.size === 0) {
      return byId;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    for (const edge of visibleEdges) {
      if (tieRoutes.has(edge.id)) {
        byId.set(edge.id, edge);
      }
    }
    return byId;
  }, [tieRoutes, visibleEdges]);
  // Ties render like nodes: those whose handle meets the culling bounds, plus the dragged tie.
  const renderedWireTies = React.useMemo(() => {
    if (committedWireTies.length === 0) {
      return [];
    }
    const queryBounds = renderPlan.queryBounds;
    return committedWireTies.flatMap((tie) => {
      const memberIds = tie.edgeIds.filter((edgeId) => tieRoutes.get(edgeId)?.tieId === tie.id);
      if (memberIds.length === 0) {
        return [];
      }
      if (
        queryBounds &&
        tie.id !== draggedTieId &&
        !boundsIntersect(getGraphCanvasWireTieBounds(tie, memberIds.length), queryBounds)
      ) {
        return [];
      }
      return [{ tie, memberIds }];
    });
  }, [committedWireTies, draggedTieId, renderPlan.queryBounds, tieRoutes]);
  // A tied edge that is hovered, focused or selected shows its whole route and both ports, so a
  // tidy bundle never hides which ports an edge connects.
  const revealedEdgeId = [hoveredEdgeId, focusedEdgeId, currentSelectedEdgeId].find(
    (edgeId): edgeId is string => Boolean(edgeId && tieRoutes.has(edgeId)),
  );
  const revealedEdge = revealedEdgeId ? tiedEdgeById.get(revealedEdgeId) : undefined;
  const renderedNodeIds = renderPlan.renderedNodeIds;
  React.useEffect(() => {
    if (measurePorts !== "dom") {
      setPortPoints((currentPortPoints) =>
        Object.keys(currentPortPoints).length === 0 ? currentPortPoints : {},
      );
      return;
    }

    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const measuredPortPoints = measureGraphCanvasPortPoints(viewport, currentZoom, workRef.current);

    if (Object.keys(measuredPortPoints).length === 0) {
      setPortPoints((currentPortPoints) =>
        Object.keys(currentPortPoints).length === 0 ? currentPortPoints : {},
      );
      return;
    }

    setPortPoints((currentPortPoints) =>
      graphCanvasPortPointMapsAreEqual(currentPortPoints, measuredPortPoints)
        ? currentPortPoints
        : measuredPortPoints,
    );
  }, [connectionDrag, currentZoom, edges, measurePorts, nodes, pendingConnection, renderedNodeIds]);
  return {
    draggedTieId,
    draggedTiePosition,
    edgeGeometry,
    edgeIndex,
    edgePortPoints,
    edgeRenderPlan,
    getEdgeGeometry,
    getEdgeRoute,
    renderedEdges,
    renderedWireTies,
    revealedEdge,
    revealedEdgeId,
    tiedEdgeById,
    tieRoutes,
    visibleEdges,
  };
}
