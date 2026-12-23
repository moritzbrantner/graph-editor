import * as React from "react";

import {
  getGraphEditorCollapsedGroupMembership,
  getGraphEditorGroupCollapseProjection,
  hasGraphEditorCollapsedGroups,
  type GraphEditorBounds,
  type GraphEditorGroupCollapseProjection,
} from "../../core";
import { getGraphCanvasPortPointKey } from "./port-geometry";
import type {
  GraphCanvasEdge,
  GraphCanvasGroup,
  GraphCanvasNodeData,
  GraphCanvasPortPointMap,
} from "./types";
import type { GraphCanvasWorkCounters } from "./work-counters";

/**
 * Collapsed groups in GraphCanvas (#162). The canvas reads one projection
 * (`getGraphEditorGroupCollapseProjection`) for everything it draws or hit-tests: hidden members
 * and internal Edges, card bounds for frames, marquee, minimap and fit view, and boundary port
 * anchors that crossing Edges are routed to. Nothing here changes the document.
 */
export type GraphCanvasCollapseMembership = Pick<
  GraphEditorGroupCollapseProjection,
  "groupIdByNodeId" | "hiddenNodeIds" | "hiddenEdgeIds"
>;

/**
 * Which nodes and Edges collapsed groups hide. Null when no group is collapsed, so a canvas
 * without collapsed groups does no extra work. The result keeps its identity while membership is
 * unchanged (moving nodes never changes it), so hidden sets and the edge index stay put.
 */
export function useGraphCanvasCollapseMembership(
  nodes: readonly GraphCanvasNodeData[],
  edges: readonly GraphCanvasEdge[],
  groups: readonly GraphCanvasGroup[],
  hiddenNodeIds: readonly string[] | undefined,
  work: GraphCanvasWorkCounters | undefined,
): GraphCanvasCollapseMembership | null {
  const previousRef = React.useRef<GraphCanvasCollapseMembership | null>(null);
  const membership = React.useMemo(() => {
    if (!hasGraphEditorCollapsedGroups(groups)) {
      return null;
    }
    if (work) {
      work.nodeScans += 1;
      work.edgeScans += 1;
    }
    const next = getGraphEditorCollapsedGroupMembership({ nodes, edges, groups }, hiddenNodeIds);
    const previous = previousRef.current;
    return previous && graphCanvasCollapseMembershipsEqual(previous, next) ? previous : next;
    // `work` is a diagnostics sink and never a reason to recompute.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [edges, groups, hiddenNodeIds, nodes]);
  previousRef.current = membership;
  return membership;
}

/**
 * The collapse projection with geometry, and the boundary port anchors keyed like measured port
 * points. Port points keep their identity while every anchor stays in place, so panning, or moving
 * nodes outside collapsed groups, never invalidates edge geometry through them.
 */
export function useGraphCanvasCollapseProjection(
  membership: GraphCanvasCollapseMembership | null,
  nodes: readonly GraphCanvasNodeData[],
  edges: readonly GraphCanvasEdge[],
  groups: readonly GraphCanvasGroup[],
  hiddenNodeIds: readonly string[] | undefined,
  nodeBounds: ReadonlyMap<string, GraphEditorBounds>,
  fallbackSize: () => { width: number; height: number },
): {
  projection: GraphEditorGroupCollapseProjection | null;
  portPoints: GraphCanvasPortPointMap | null;
} {
  const projection = React.useMemo(
    () =>
      membership
        ? getGraphEditorGroupCollapseProjection(
            { nodes, edges, groups },
            {
              getNodeBounds: (node) =>
                nodeBounds.get(node.id) ?? {
                  x: (node as GraphCanvasNodeData).x,
                  y: (node as GraphCanvasNodeData).y,
                  ...fallbackSize(),
                },
              hiddenNodeIds,
            },
          )
        : null,
    // `fallbackSize` is a constant function.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [edges, groups, hiddenNodeIds, membership, nodeBounds, nodes],
  );
  const signature = projection
    ? projection.ports
        .map(
          (port) =>
            `${getGraphCanvasPortPointKey(port.nodeId, port.direction, port.portId)}@${port.point.x},${port.point.y}`,
        )
        .join("|")
    : null;
  const portPoints = React.useMemo(() => {
    if (!projection) {
      return null;
    }
    const points: GraphCanvasPortPointMap = {};
    for (const port of projection.ports) {
      points[getGraphCanvasPortPointKey(port.nodeId, port.direction, port.portId)] = port.point;
    }
    return points;
    // Keyed by the anchors themselves, not the projection's identity.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return { projection, portPoints };
}

function graphCanvasCollapseMembershipsEqual(
  left: GraphCanvasCollapseMembership,
  right: GraphCanvasCollapseMembership,
) {
  if (
    left.groupIdByNodeId.size !== right.groupIdByNodeId.size ||
    left.hiddenEdgeIds.size !== right.hiddenEdgeIds.size
  ) {
    return false;
  }
  for (const [nodeId, groupId] of left.groupIdByNodeId) {
    if (right.groupIdByNodeId.get(nodeId) !== groupId) return false;
  }
  for (const edgeId of left.hiddenEdgeIds) {
    if (!right.hiddenEdgeIds.has(edgeId)) return false;
  }
  return true;
}
