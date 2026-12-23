/** Which nodes a drag moves, and the port snapping of the dragged node. */

import type { GraphEditorSelectionState } from "../../core";
import {
  getGraphNodePortCenterOffset,
  getGraphNodeSize,
  type GraphNodeLayoutOptions,
} from "../nodes";
import { getGraphCanvasPortTypeSource } from "./connections";
import type {
  GraphCanvasGroup,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasPort,
} from "./types";

export const graphCanvasSnapDistance = 28;

/**
 * Graph-space bounds the dragged node would occupy at `position`. Every node that can produce a
 * port snap within `graphCanvasSnapDistance` intersects these bounds expanded by that distance,
 * because port centers lie within node bounds.
 */
export function getGraphCanvasSnapQueryBounds(
  node: GraphCanvasNodeData,
  position: GraphCanvasPoint,
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  const size = getGraphNodeSize(node, layoutOptions);
  return { x: position.x, y: position.y, width: size.width, height: size.height };
}

/**
 * Snaps a dragged node to matching ports of `nodes`. GraphCanvas passes only spatial-index
 * candidates near the drag position (see `getGraphCanvasSnapQueryBounds`); passing every other
 * node is the reference scan with the same result.
 */
export function getGraphCanvasSnappedNodePosition(
  node: GraphCanvasNodeData,
  nodes: GraphCanvasNodeData[],
  position: GraphCanvasPoint,
  layoutOptions: GraphNodeLayoutOptions = {},
): GraphCanvasPoint {
  let closestSnap: (GraphCanvasPoint & { distance: number }) | null = null;
  const nodeSize = getGraphNodeSize(node, layoutOptions);

  for (const otherNode of nodes) {
    if (otherNode.id === node.id) {
      continue;
    }

    const otherSize = getGraphNodeSize(otherNode, layoutOptions);

    for (const inputMatch of getGraphCanvasPortMatches(node.inputs, otherNode.outputs)) {
      const snap = {
        x: otherNode.x + otherSize.width,
        y:
          otherNode.y +
          getGraphNodePortCenterOffset(otherNode, inputMatch.otherIndex, layoutOptions, "output") -
          getGraphNodePortCenterOffset(node, inputMatch.nodeIndex, layoutOptions, "input"),
      };
      const distance = getWorkflowPointDistance(position, snap);

      if (
        distance <= graphCanvasSnapDistance &&
        (!closestSnap || distance < closestSnap.distance)
      ) {
        closestSnap = { ...snap, distance };
      }
    }

    for (const outputMatch of getGraphCanvasPortMatches(node.outputs, otherNode.inputs)) {
      const snap = {
        x: otherNode.x - nodeSize.width,
        y:
          otherNode.y +
          getGraphNodePortCenterOffset(otherNode, outputMatch.otherIndex, layoutOptions, "input") -
          getGraphNodePortCenterOffset(node, outputMatch.nodeIndex, layoutOptions, "output"),
      };
      const distance = getWorkflowPointDistance(position, snap);

      if (
        distance <= graphCanvasSnapDistance &&
        (!closestSnap || distance < closestSnap.distance)
      ) {
        closestSnap = { ...snap, distance };
      }
    }
  }

  return closestSnap ? { x: closestSnap.x, y: closestSnap.y } : position;
}

export function orderedGraphCanvasNodeIds(
  nodes: readonly GraphCanvasNodeData[],
  nodeIds: readonly string[],
) {
  const requestedIds = new Set(nodeIds);
  return nodes.flatMap((node) => (requestedIds.has(node.id) ? [node.id] : []));
}

function getGraphCanvasPortMatches(
  nodePorts: readonly GraphCanvasPort[] | undefined,
  otherPorts: readonly GraphCanvasPort[] | undefined,
) {
  const matches: { nodeIndex: number; otherIndex: number }[] = [];

  nodePorts?.forEach((nodePort, nodeIndex) => {
    otherPorts?.forEach((otherPort, otherIndex) => {
      if (graphCanvasPortsMatch(nodePort, otherPort)) {
        matches.push({ nodeIndex, otherIndex });
      }
    });
  });

  return matches;
}

function graphCanvasPortsMatch(firstPort: GraphCanvasPort, secondPort: GraphCanvasPort) {
  return getGraphCanvasPortMatchKey(firstPort) === getGraphCanvasPortMatchKey(secondPort);
}

function getGraphCanvasPortMatchKey(port: GraphCanvasPort) {
  const typeSource = getGraphCanvasPortTypeSource(port);

  if (typeSource) {
    return `type:${typeSource}`;
  }

  return (port.kind ?? port.id ?? port.label).trim().toLowerCase();
}

export function getWorkflowPointDistance(
  firstPoint: GraphCanvasPoint,
  secondPoint: GraphCanvasPoint,
) {
  return Math.hypot(firstPoint.x - secondPoint.x, firstPoint.y - secondPoint.y);
}

/**
 * The nodes a press on `nodeId` drags. When the selection covers the pressed node, the drag moves
 * everything the selection covers: each selected node with its drag group, and the members of each
 * selected group. Otherwise it moves the pressed node with its drag group.
 */
export function getGraphCanvasSelectionDragNodeIds(
  selection: GraphEditorSelectionState,
  nodeId: string,
  groups: readonly GraphCanvasGroup[],
  getNodeDragGroupIds: ((nodeId: string) => readonly string[]) | undefined,
): string[] {
  const covered = new Set<string>();
  for (const selectedNodeId of selection.nodeIds) {
    for (const id of getNodeDragGroupIds?.(selectedNodeId) ?? [selectedNodeId]) covered.add(id);
  }
  for (const groupId of selection.groupIds ?? []) {
    for (const id of groups.find((group) => group.id === groupId)?.nodeIds ?? []) covered.add(id);
  }
  return covered.has(nodeId) ? [...covered] : [...(getNodeDragGroupIds?.(nodeId) ?? [nodeId])];
}

/** Where the dragged nodes are when the drag starts, by id; ids without a node are left out. */
export function getGraphCanvasNodePositions(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  nodeIds: readonly string[],
): Record<string, GraphCanvasPoint> {
  return Object.fromEntries(
    nodeIds.flatMap((nodeId) => {
      const node = nodeById.get(nodeId);
      return node ? [[nodeId, { x: node.x, y: node.y }]] : [];
    }),
  );
}
