import {
  findGraphEditorNodeInDirection,
  foldGraphEditorSelectionIntoCollapsedGroups,
  type GraphEditorSelectionState,
  type GraphEditorSpatialIndex,
} from "../../core";
import { getGraphNodeSize, type GraphNodeLayoutOptions } from "../nodes";
import type {
  GraphCanvasGroup,
  GraphCanvasKeyboardDirection,
  GraphCanvasNodeData,
  GraphCanvasPoint,
} from "./types";
import type { GraphCanvasWorkCounters } from "./work-counters";

/** Arrow keys on the canvas: directional node selection and nudging. */

export function getGraphCanvasKeyboardDirection(key: string): GraphCanvasKeyboardDirection | null {
  if (key === "ArrowUp") {
    return "up";
  }
  if (key === "ArrowRight") {
    return "right";
  }
  if (key === "ArrowDown") {
    return "down";
  }
  if (key === "ArrowLeft") {
    return "left";
  }

  return null;
}

export function getGraphCanvasKeyboardNudgeDelta(
  direction: GraphCanvasKeyboardDirection,
  distance: number,
): GraphCanvasPoint {
  if (direction === "up") {
    return { x: 0, y: -distance };
  }
  if (direction === "right") {
    return { x: distance, y: 0 };
  }
  if (direction === "down") {
    return { x: 0, y: distance };
  }

  return { x: -distance, y: 0 };
}

function getGraphCanvasNodeCenter(
  node: GraphCanvasNodeData,
  layoutOptions: GraphNodeLayoutOptions = {},
): GraphCanvasPoint {
  const size = getGraphNodeSize(node, layoutOptions);
  return {
    x: node.x + size.width / 2,
    y: node.y + size.height / 2,
  };
}

/**
 * Directional keyboard navigation. With a spatial `index` over the same nodes and node sizes, the
 * candidate search is a bounded index query (`findGraphEditorNodeInDirection`) with the same
 * deterministic outcome as the whole-document reference scan used without one.
 */
export function getNextGraphCanvasNodeSelection(
  nodes: GraphCanvasNodeData[],
  currentNodeId: string | null,
  direction: GraphCanvasKeyboardDirection,
  layoutOptions: GraphNodeLayoutOptions,
  hiddenNodeIdSet: ReadonlySet<string>,
  index?: Pick<
    GraphEditorSpatialIndex,
    "query" | "getNodeBounds" | "getIndexedBounds" | "getStats"
  > | null,
  nodeById?: ReadonlyMap<string, GraphCanvasNodeData>,
  work?: GraphCanvasWorkCounters,
): GraphCanvasNodeData | null {
  if (work) work.navigationQueries += 1;
  if (!index) {
    if (work) work.nodeScans += 1;
    return getNextGraphCanvasNodeSelectionByScan(
      nodes,
      currentNodeId,
      direction,
      layoutOptions,
      hiddenNodeIdSet,
    );
  }
  const lookup = nodeById ?? new Map(nodes.map((node) => [node.id, node] as const));
  const currentNode =
    currentNodeId && !hiddenNodeIdSet.has(currentNodeId) ? lookup.get(currentNodeId) : undefined;
  if (!currentNode) {
    if (work) work.nodeScans += 1;
    return getFirstGraphCanvasNode(nodes, hiddenNodeIdSet);
  }
  const visitsBefore = work ? index.getStats().candidateVisits : 0;
  const nextNodeId = findGraphEditorNodeInDirection(index, currentNode.id, direction, {
    excludeNodeIds: hiddenNodeIdSet,
  });
  if (work) work.navigationCandidates += index.getStats().candidateVisits - visitsBefore;
  return nextNodeId ? (lookup.get(nextNodeId) ?? null) : null;
}

/** Top-most, then left-most, then first-by-id visible node; the reference scan's fallback. */
function getFirstGraphCanvasNode(
  nodes: readonly GraphCanvasNodeData[],
  hiddenNodeIdSet: ReadonlySet<string>,
) {
  let first: GraphCanvasNodeData | null = null;
  for (const node of nodes) {
    if (hiddenNodeIdSet.has(node.id)) {
      continue;
    }
    if (!first || (node.y - first.y || node.x - first.x || node.id.localeCompare(first.id)) < 0) {
      first = node;
    }
  }
  return first;
}

/** Whole-document reference implementation of directional keyboard navigation. */
export function getNextGraphCanvasNodeSelectionByScan(
  nodes: GraphCanvasNodeData[],
  currentNodeId: string | null,
  direction: GraphCanvasKeyboardDirection,
  layoutOptions: GraphNodeLayoutOptions,
  hiddenNodeIdSet: ReadonlySet<string>,
) {
  const visibleNodes = nodes
    .filter((node) => !hiddenNodeIdSet.has(node.id))
    .sort(
      (first, second) =>
        first.y - second.y || first.x - second.x || first.id.localeCompare(second.id),
    );

  if (visibleNodes.length === 0) {
    return null;
  }

  const currentNode =
    (currentNodeId ? visibleNodes.find((node) => node.id === currentNodeId) : null) ?? null;

  if (!currentNode) {
    return visibleNodes[0]!;
  }

  const currentCenter = getGraphCanvasNodeCenter(currentNode, layoutOptions);
  const candidates = visibleNodes.flatMap((node) => {
    if (node.id === currentNode.id) {
      return [];
    }

    const center = getGraphCanvasNodeCenter(node, layoutOptions);
    const primaryDistance =
      direction === "right"
        ? center.x - currentCenter.x
        : direction === "left"
          ? currentCenter.x - center.x
          : direction === "down"
            ? center.y - currentCenter.y
            : currentCenter.y - center.y;

    if (primaryDistance <= 0) {
      return [];
    }

    const perpendicularDistance =
      direction === "right" || direction === "left"
        ? Math.abs(center.y - currentCenter.y)
        : Math.abs(center.x - currentCenter.x);

    return [{ node, perpendicularDistance, primaryDistance }];
  });

  return (
    candidates.sort(
      (first, second) =>
        first.perpendicularDistance - second.perpendicularDistance ||
        first.primaryDistance - second.primaryDistance ||
        first.node.id.localeCompare(second.node.id),
    )[0]?.node ?? null
  );
}

export function nudgeGraphCanvasNodes(
  nodes: GraphCanvasNodeData[],
  selectedNodeIds: readonly string[],
  delta: GraphCanvasPoint,
  hiddenNodeIdSet: ReadonlySet<string>,
): GraphCanvasNodeData[] {
  const selectedNodeIdSet = new Set(selectedNodeIds);

  if (selectedNodeIdSet.size === 0) {
    return nodes;
  }

  let moved = false;
  const nextNodes = nodes.map((node) => {
    if (!selectedNodeIdSet.has(node.id) || hiddenNodeIdSet.has(node.id)) {
      return node;
    }

    moved = true;
    return {
      ...node,
      x: node.x + delta.x,
      y: node.y + delta.y,
    };
  });

  return moved ? nextNodes : nodes;
}

/**
 * The nodes a keyboard nudge moves: selected nodes and the members of selected groups, so a
 * selected group, expanded or collapsed (#162), moves as a whole. A selected hidden member moves
 * its collapsed group.
 */
export function getGraphCanvasNudgeNodeIds(
  selection: GraphEditorSelectionState,
  groups: readonly GraphCanvasGroup[],
  membership: Parameters<typeof foldGraphEditorSelectionIntoCollapsedGroups>[1] | null,
): readonly string[] {
  const actionable = membership
    ? foldGraphEditorSelectionIntoCollapsedGroups(selection, membership)
    : selection;
  const groupIds = new Set(actionable.groupIds ?? []);
  if (groupIds.size === 0) {
    return actionable.nodeIds;
  }
  const nodeIds = new Set(actionable.nodeIds);
  for (const group of groups) {
    if (groupIds.has(group.id)) {
      group.nodeIds.forEach((nodeId) => nodeIds.add(nodeId));
    }
  }
  return [...nodeIds];
}
