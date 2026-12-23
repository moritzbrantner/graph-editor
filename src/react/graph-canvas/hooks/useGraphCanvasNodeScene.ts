"use client";

import * as React from "react";

import { getGraphEditorGroupBounds } from "../../../core";
import { getGraphNodeSize } from "../../nodes";
import {
  useGraphCanvasCollapseMembership,
  useGraphCanvasCollapseProjection,
} from "../group-collapse";
import {
  getGraphCanvasInteractionPinnedNodeIds,
  type GraphCanvasConnectionDragStructure,
  type GraphCanvasInteractionState,
} from "../interaction-controller";
import { graphNodeSizeFallback } from "../port-geometry";
import {
  boundsIntersect,
  createGraphCanvasNodeIndexTracker,
  getGraphCanvasVisibleGraphBounds,
  planGraphCanvasNodeRender,
  resolveGraphCanvasVirtualization,
  shouldGraphCanvasCullNodes,
} from "../render-plan";
import type { GraphCanvasGroup, GraphCanvasProps, PendingConnection } from "../types";
import { useGraphCanvasInteractionSelector } from "./useGraphCanvasInteractionSelector";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import { useIsomorphicLayoutEffect } from "./useIsomorphicLayoutEffect";

const noGroupBounds: ReturnType<typeof getGraphEditorGroupBounds> = [];

export type GraphCanvasNodeScene = ReturnType<typeof useGraphCanvasNodeScene>;

/**
 * Which nodes and groups the canvas draws, and where: hidden and collapsed members, node and group
 * bounds, the retained spatial index, and viewport culling. Everything the canvas draws, hit-tests
 * or fits reads its node geometry here.
 */
export function useGraphCanvasNodeScene({
  runtime: { interaction, surfaceRef, workRef },
  currentZoom,
  nodes,
  edges,
  groups,
  hiddenNodeIds,
  hiddenEdgeIds,
  virtualization,
  showPortColumnHeaders,
  getNodeWidth,
  renderNodeBody,
  getNodeBodyHeight,
  pins: { focusedNodeId, keyboardTargetNodeId },
  pendingConnection,
  connectionDrag,
}: Pick<
  GraphCanvasProps,
  | "nodes"
  | "edges"
  | "hiddenNodeIds"
  | "hiddenEdgeIds"
  | "virtualization"
  | "showPortColumnHeaders"
  | "getNodeWidth"
  | "renderNodeBody"
  | "getNodeBodyHeight"
> & {
  runtime: GraphCanvasRuntime;
  currentZoom: number;
  groups: GraphCanvasGroup[];
  pins: Pick<GraphCanvasInteractionState["pins"], "focusedNodeId" | "keyboardTargetNodeId">;
  pendingConnection: PendingConnection | null;
  connectionDrag: GraphCanvasConnectionDragStructure | null;
}) {
  // Before the surface is measured, the window size bounds the first render so a large document
  // never mounts every node just to cull them in the next commit.
  const [surfaceArea, setSurfaceArea] = React.useState(() => ({
    scrollLeft: 0,
    scrollTop: 0,
    width: typeof window === "undefined" ? 0 : window.innerWidth,
    height: typeof window === "undefined" ? 0 : window.innerHeight,
  }));
  const dragState = useGraphCanvasInteractionSelector(
    interaction,
    "nodeDrag",
    (current) => current.getState().nodeDrag,
  );
  // Collapsed groups (#162) hide their members and internal Edges on top of the host's hidden ids.
  const collapseMembership = useGraphCanvasCollapseMembership(
    nodes,
    edges,
    groups,
    hiddenNodeIds,
    workRef.current,
  );
  const hostHiddenNodeIdSet = React.useMemo(() => new Set(hiddenNodeIds ?? []), [hiddenNodeIds]);
  const hiddenNodeIdSet = React.useMemo(() => {
    const ids = new Set(hiddenNodeIds ?? []);
    collapseMembership?.hiddenNodeIds.forEach((nodeId) => ids.add(nodeId));
    return ids;
  }, [collapseMembership, hiddenNodeIds]);
  const hiddenEdgeIdSet = React.useMemo(() => {
    const ids = new Set(hiddenEdgeIds ?? []);
    collapseMembership?.hiddenEdgeIds.forEach((edgeId) => ids.add(edgeId));
    return ids;
  }, [collapseMembership, hiddenEdgeIds]);
  const nodeById = React.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(nodes.map((node) => [node.id, node] as const));
  }, [nodes]);
  const layoutOptions = React.useMemo(
    () => ({
      showPortColumnHeaders,
      ...(renderNodeBody && getNodeBodyHeight
        ? { nodeBodyHeight: getNodeBodyHeight as (node: unknown) => number }
        : {}),
      ...(getNodeWidth ? { nodeWidth: getNodeWidth as (node: unknown) => number | undefined } : {}),
    }),
    [getNodeBodyHeight, getNodeWidth, renderNodeBody, showPortColumnHeaders],
  );
  const nodeBounds = React.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(
      nodes.map((node) => {
        const size = getGraphNodeSize(node, layoutOptions);
        return [node.id, { x: node.x, y: node.y, width: size.width, height: size.height }];
      }),
    );
  }, [layoutOptions, nodes]);
  const { projection: collapseProjection, portPoints: collapsedPortPoints } =
    useGraphCanvasCollapseProjection(
      collapseMembership,
      nodes,
      edges,
      groups,
      hiddenNodeIds,
      nodeBounds,
      graphNodeSizeFallback,
    );
  const groupBounds = React.useMemo(() => {
    if (groups.length === 0) {
      return noGroupBounds;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    const bounds = getGraphEditorGroupBounds(
      { nodes, edges, groups },
      (node) => {
        const bounds = nodeBounds.get(node.id);
        return bounds ?? { x: node.x, y: node.y, ...graphNodeSizeFallback() };
      },
      { hiddenNodeIds },
    );
    // A collapsed group's frame is its card, for drawing, culling and marquee selection.
    return collapseProjection
      ? bounds.map((group) => {
          const card = collapseProjection.groupById.get(group.groupId);
          return card ? { ...group, bounds: card.bounds } : group;
        })
      : bounds;
  }, [collapseProjection, edges, groups, hiddenNodeIds, nodeBounds, nodes]);
  const requestedVirtualization = resolveGraphCanvasVirtualization(virtualization);
  const resolvedVirtualization = React.useMemo(
    () => requestedVirtualization,
    // Only the resolved values matter, not the identity of an inline options object.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      requestedVirtualization.enabled,
      requestedVirtualization.threshold,
      requestedVirtualization.overscan,
    ],
  );
  const cullingEligible = shouldGraphCanvasCullNodes(nodes.length, resolvedVirtualization);
  const nodeBoundsRef = React.useRef(nodeBounds);
  nodeBoundsRef.current = nodeBounds;
  // One retained index over every node (hidden ones included) serves render culling, drag
  // snapping, marquee selection, and keyboard navigation; each consumer filters hidden nodes.
  const nodeIndexTracker = React.useMemo(
    () =>
      createGraphCanvasNodeIndexTracker(
        (node) =>
          nodeBoundsRef.current.get(node.id) ?? {
            x: node.x,
            y: node.y,
            ...getGraphNodeSize(node, layoutOptions),
          },
      ),
    [layoutOptions],
  );
  const nodeIndex = React.useMemo(
    () => nodeIndexTracker.sync(nodes, workRef.current),
    [nodeIndexTracker, nodes],
  );
  // Panning only rerenders the canvas when culling depends on the viewport position.
  const cullingViewport = useGraphCanvasInteractionSelector(interaction, "viewport", (current) =>
    cullingEligible ? current.getViewport() : null,
  );
  const visibleGraphBounds = React.useMemo(
    () =>
      cullingViewport
        ? getGraphCanvasVisibleGraphBounds({ viewport: cullingViewport, ...surfaceArea })
        : null,
    [cullingViewport, surfaceArea],
  );
  const pinnedNodeIds = React.useMemo(
    () =>
      getGraphCanvasInteractionPinnedNodeIds({
        nodeDrag: dragState,
        focusedNodeId,
        keyboardTargetNodeId,
        pending: pendingConnection,
        drag: connectionDrag,
      }),
    [connectionDrag, dragState, focusedNodeId, keyboardTargetNodeId, pendingConnection],
  );
  const renderPlan = React.useMemo(() => {
    const plan = planGraphCanvasNodeRender({
      nodes,
      hiddenNodeIds: hiddenNodeIdSet,
      index: nodeIndex,
      visibleBounds: visibleGraphBounds,
      zoom: currentZoom,
      virtualization: resolvedVirtualization,
      pinnedNodeIds,
      nodeIds: nodeById,
    });
    const work = workRef.current;
    if (work) {
      work.nodePlans += 1;
      work.nodeCandidates += plan.stats.nodesConsidered;
      work.nodesRendered += plan.stats.nodesRendered;
    }
    return plan;
  }, [
    currentZoom,
    hiddenNodeIdSet,
    nodeById,
    nodeIndex,
    nodes,
    pinnedNodeIds,
    resolvedVirtualization,
    visibleGraphBounds,
  ]);
  const renderedNodeIds = renderPlan.renderedNodeIds;
  const nodeLayerIndex = React.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(nodes.map((node, index) => [node.id, index + 1]));
  }, [nodes]);
  const renderedNodes = React.useMemo(() => {
    if (!renderedNodeIds) {
      if (!collapseMembership) {
        return nodes;
      }
      // Collapsed members are never mounted, unlike nodes the host hides.
      if (workRef.current) workRef.current.nodeScans += 1;
      return nodes.filter((node) => !collapseMembership.hiddenNodeIds.has(node.id));
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    return nodes.filter((node) => renderedNodeIds.has(node.id));
  }, [collapseMembership, nodes, renderedNodeIds]);
  const renderedGroupBounds = React.useMemo(() => {
    const queryBounds = renderPlan.queryBounds;
    return queryBounds
      ? groupBounds.filter((group) => boundsIntersect(group.bounds, queryBounds))
      : groupBounds;
  }, [groupBounds, renderPlan.queryBounds]);
  useIsomorphicLayoutEffect(() => {
    if (!cullingEligible) {
      return;
    }
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const measure = () => {
      setSurfaceArea((current) =>
        current.width === surface.clientWidth &&
        current.height === surface.clientHeight &&
        current.scrollLeft === surface.scrollLeft &&
        current.scrollTop === surface.scrollTop
          ? current
          : {
              scrollLeft: surface.scrollLeft,
              scrollTop: surface.scrollTop,
              width: surface.clientWidth,
              height: surface.clientHeight,
            },
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [cullingEligible]);
  const onSurfaceScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const surface = event.currentTarget;
    setSurfaceArea((current) =>
      current.scrollLeft === surface.scrollLeft && current.scrollTop === surface.scrollTop
        ? current
        : { ...current, scrollLeft: surface.scrollLeft, scrollTop: surface.scrollTop },
    );
  };
  // The minimap draws a collapsed group's card instead of its members (#162).
  const miniMapNodes = React.useMemo(
    () =>
      collapseMembership
        ? nodes.filter((node) => !collapseMembership.hiddenNodeIds.has(node.id))
        : nodes,
    [collapseMembership, nodes],
  );
  return {
    collapseMembership,
    collapseProjection,
    collapsedPortPoints,
    cullingEligible,
    groupBounds,
    hiddenEdgeIdSet,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    layoutOptions,
    miniMapNodes,
    nodeBounds,
    nodeById,
    nodeIndex,
    nodeLayerIndex,
    onSurfaceScroll: cullingEligible ? onSurfaceScroll : undefined,
    renderPlan,
    renderedGroupBounds,
    renderedNodes,
  };
}
