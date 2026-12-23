import type { GraphEditorBounds } from "../../core";
import {
  type GraphNodeLayoutOptions,
  getGraphNodeSize,
  getGraphNodePortCenterOffset,
} from "../nodes";
import type {
  GraphCanvasNodeData,
  GraphCanvasEdge,
  GraphCanvasPortPointMap,
  GraphCanvasPoint,
  GraphCanvasConnectionDrag,
  GraphCanvasPortDirection,
} from "./types";
import type { GraphCanvasWorkCounters } from "./work-counters";

/** Where ports sit in graph coordinates, computed or measured, and the lines drawn between them. */

export function getWorkflowEdgeLine(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  edge: GraphCanvasEdge,
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  const sourceNode = nodeById.get(edge.sourceNodeId);
  const targetNode = nodeById.get(edge.targetNodeId);
  const source = sourceNode
    ? getGraphNodePortPoint(sourceNode, "output", edge.sourcePortId, portPoints, layoutOptions)
    : { x: 0, y: 0 };
  const target = targetNode
    ? getGraphNodePortPoint(targetNode, "input", edge.targetPortId, portPoints, layoutOptions)
    : { x: 0, y: 0 };
  const handle = Math.max(48, Math.abs(target.x - source.x) / 2);

  return {
    path: `M ${source.x} ${source.y} C ${source.x + handle} ${source.y}, ${target.x - handle} ${target.y}, ${target.x} ${target.y}`,
  };
}

export function getGraphCanvasConnectionPreviewLine(
  source: GraphCanvasPoint,
  target: GraphCanvasPoint,
) {
  const handle = Math.max(48, Math.abs(target.x - source.x) / 2);

  return {
    path: `M ${source.x} ${source.y} C ${source.x + handle} ${source.y}, ${target.x - handle} ${target.y}, ${target.x} ${target.y}`,
  };
}

export function getWorkflowConnectionDragLine(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  drag: GraphCanvasConnectionDrag,
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  if (drag.type === "rewire-source") {
    const targetNode = nodeById.get(drag.edge.targetNodeId);
    const target = targetNode
      ? getGraphNodePortPoint(
          targetNode,
          "input",
          drag.edge.targetPortId,
          portPoints,
          layoutOptions,
        )
      : drag.pointerPoint;

    return getGraphCanvasConnectionPreviewLine(drag.pointerPoint, target);
  }

  const sourceNode = nodeById.get(drag.type === "new" ? drag.sourceNodeId : drag.edge.sourceNodeId);
  const sourcePortId = drag.type === "new" ? drag.sourcePortId : drag.edge.sourcePortId;
  const source = sourceNode
    ? getGraphNodePortPoint(sourceNode, "output", sourcePortId, portPoints, layoutOptions)
    : drag.pointerPoint;

  return getGraphCanvasConnectionPreviewLine(source, drag.pointerPoint);
}

export function getWorkflowEdgeEndpointPoint(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  edge: GraphCanvasEdge,
  endpoint: "source" | "target",
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  const node = nodeById.get(endpoint === "source" ? edge.sourceNodeId : edge.targetNodeId);

  if (!node) {
    return { x: 0, y: 0 };
  }

  return getGraphNodePortPoint(
    node,
    endpoint === "source" ? "output" : "input",
    endpoint === "source" ? edge.sourcePortId : edge.targetPortId,
    portPoints,
    layoutOptions,
  );
}

export function getGraphNodePortPoint(
  node: GraphCanvasNodeData,
  direction: GraphCanvasPortDirection,
  portId: string,
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
): GraphCanvasPoint {
  const measuredPoint = portPoints[getGraphCanvasPortPointKey(node.id, direction, portId)];

  if (measuredPoint) {
    return measuredPoint;
  }

  // Every presentation (default, compact, minimized) anchors each port through the one geometry
  // model, so edges follow the rendered dots through minimize and restore (#48).
  const size = getGraphNodeSize(node, layoutOptions);
  const x = node.x + (direction === "input" ? 0 : size.width);
  const ports = direction === "input" ? (node.inputs ?? []) : (node.outputs ?? []);
  const portIndex = ports.findIndex((port) => port.id === portId);

  if (portIndex === -1) {
    return {
      x,
      y: node.y + size.height / 2,
    };
  }

  return {
    x,
    y: node.y + getGraphNodePortCenterOffset(node, portIndex, layoutOptions, direction),
  };
}

/**
 * Bounds of `nodes` and `extraBounds` (such as collapsed group cards, #162), always including
 * the origin.
 */
export function getWorkflowBounds(
  nodes: GraphCanvasNodeData[],
  layoutOptions: GraphNodeLayoutOptions = {},
  extraBounds: readonly GraphEditorBounds[] = [],
) {
  const xs = nodes.map((node) => node.x);
  const ys = nodes.map((node) => node.y);
  const minX = Math.min(...xs, ...extraBounds.map((bounds) => bounds.x), 0);
  const minY = Math.min(...ys, ...extraBounds.map((bounds) => bounds.y), 0);
  const sizes = nodes.map((node) => getGraphNodeSize(node, layoutOptions));
  const maxX = Math.max(
    ...xs.map((x, index) => x + sizes[index]!.width),
    ...extraBounds.map((bounds) => bounds.x + bounds.width),
    graphNodeSizeFallback().width,
  );
  const maxY = Math.max(
    ...ys.map((y, index) => y + sizes[index]!.height),
    ...extraBounds.map((bounds) => bounds.y + bounds.height),
    graphNodeSizeFallback().height,
  );

  return {
    x: minX,
    y: minY,
    width: Math.max(maxX - minX, 1),
    height: Math.max(maxY - minY, 1),
  };
}

export function measureGraphCanvasPortPoints(
  viewport: HTMLElement,
  zoom: number,
  work?: GraphCanvasWorkCounters,
): GraphCanvasPortPointMap {
  if (work) work.portMeasurementPasses += 1;
  const viewportRect = viewport.getBoundingClientRect();

  if (viewportRect.width === 0 || viewportRect.height === 0 || zoom <= 0) {
    return {};
  }

  const portPoints: GraphCanvasPortPointMap = {};
  const portElements = viewport.querySelectorAll<HTMLElement>(
    "[data-slot='workflow-node-port'][data-port-id]",
  );
  if (work) work.portMeasurements += portElements.length;

  portElements.forEach((portElement) => {
    const nodeElement = portElement.closest<HTMLElement>("[data-slot='workflow-builder-node']");
    const dotElement = portElement.querySelector<HTMLElement>(
      "[data-slot='workflow-node-port-dot']",
    );
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement.dataset.portId;
    const direction = portElement.dataset.portDirection as GraphCanvasPortDirection | undefined;

    if (!nodeId || !portId || !dotElement || !isGraphCanvasPortDirection(direction)) {
      return;
    }

    const dotRect = dotElement.getBoundingClientRect();

    if (dotRect.width === 0 || dotRect.height === 0) {
      return;
    }

    portPoints[getGraphCanvasPortPointKey(nodeId, direction, portId)] = {
      x: (dotRect.left + dotRect.width / 2 - viewportRect.left) / zoom,
      y: (dotRect.top + dotRect.height / 2 - viewportRect.top) / zoom,
    };
  });

  return portPoints;
}

export function graphCanvasPortPointMapsAreEqual(
  first: GraphCanvasPortPointMap,
  second: GraphCanvasPortPointMap,
) {
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);

  return (
    firstKeys.length === secondKeys.length &&
    firstKeys.every((key) => first[key]?.x === second[key]?.x && first[key]?.y === second[key]?.y)
  );
}

export function getGraphCanvasPortPointKey(
  nodeId: string,
  direction: GraphCanvasPortDirection,
  portId: string,
) {
  return getGraphCanvasPortKey(nodeId, direction, portId);
}

function getGraphCanvasPortKey(
  nodeId: string,
  direction: GraphCanvasPortDirection,
  portId: string,
) {
  return `${nodeId}:${direction}:${portId}`;
}

function isGraphCanvasPortDirection(
  direction: string | undefined,
): direction is GraphCanvasPortDirection {
  return direction === "input" || direction === "output";
}

export function graphNodeSizeFallback() {
  return {
    width: 248,
    height: 124,
  };
}
