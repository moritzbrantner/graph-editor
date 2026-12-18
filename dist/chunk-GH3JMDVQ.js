import {
  detectGraphEditorCycles,
  normalizeGraphEditorDocument
} from "./chunk-PLQ3AJCF.js";

// src/layout.ts
import { graphlib, layout } from "@dagrejs/dagre";

// src/node-metrics.ts
var graphEditorNodeCompactWidth = 240;
var graphEditorNodeCompactHeight = 48;
var graphEditorNodeMinimizedWidth = 230;
var graphEditorNodeMinimizedHeight = 36;
var graphEditorNodeDefaultWidth = 310;
var graphEditorNodePortRowHeight = 30;
function getGraphEditorNodePortRowHeight(options) {
  return options.showPortColumnHeaders === false ? 24 : graphEditorNodePortRowHeight;
}
var graphEditorNodePortRowGap = 2;
var graphEditorNodePortColumnsPaddingY = 24;
function getGraphEditorNodePortPadding(options) {
  return options.showPortColumnHeaders === false ? 12 : graphEditorNodePortColumnsPaddingY;
}
var graphEditorNodePortColumnLabelHeight = 21;
var graphEditorNodeHeaderBaseHeight = 38;
var graphEditorNodeDescriptionLineHeight = 20;
var graphEditorNodeDescriptionMaxRows = 4;
function getGraphEditorNodePresentation(node) {
  if (node.variant === "compact") {
    return "compact";
  }
  return node.minimized === true ? "minimized" : "default";
}
function getGraphEditorNodeSize(node, options = {}) {
  const presentation = getGraphEditorNodePresentation(node);
  const width = options.nodeWidth?.(node);
  return {
    width: typeof width === "number" && Number.isFinite(width) && width > 0 ? Math.ceil(width) : presentation === "compact" ? graphEditorNodeCompactWidth : presentation === "minimized" ? graphEditorNodeMinimizedWidth : graphEditorNodeDefaultWidth,
    height: getGraphEditorNodeHeight(node, presentation, options)
  };
}
function getGraphEditorNodeHeight(node, presentation, options) {
  if (presentation === "compact") {
    return graphEditorNodeCompactHeight;
  }
  if (presentation === "minimized") {
    return graphEditorNodeMinimizedHeight;
  }
  const rows = Math.max(node.inputs?.length ?? 0, node.outputs?.length ?? 0, 1);
  const portsHeight = getGraphEditorNodePortPadding(options) + getGraphEditorNodePortColumnLabelHeight(options) + rows * getGraphEditorNodePortRowHeight(options) + Math.max(rows - 1, 0) * graphEditorNodePortRowGap;
  return getGraphEditorNodeHeaderHeight(node, options) + getGraphEditorNodeBodyHeight(node, options) + portsHeight;
}
function getGraphEditorNodePortCenterOffset(node, portIndex, options = {}, direction) {
  const presentation = getGraphEditorNodePresentation(node);
  if (presentation === "minimized") return graphEditorNodeMinimizedHeight / 2;
  if (presentation === "compact") {
    const ports = Math.max(
      direction === "input" ? node.inputs?.length ?? 0 : direction === "output" ? node.outputs?.length ?? 0 : Math.max(node.inputs?.length ?? 0, node.outputs?.length ?? 0),
      1
    );
    const height = graphEditorNodeCompactHeight;
    return (portIndex + 1) / (ports + 1) * height;
  }
  return getGraphEditorNodeHeaderHeight(node, options) + getGraphEditorNodeBodyHeight(node, options) + getGraphEditorNodePortPadding(options) / 2 + getGraphEditorNodePortColumnLabelHeight(options) + portIndex * (getGraphEditorNodePortRowHeight(options) + graphEditorNodePortRowGap) + getGraphEditorNodePortRowHeight(options) / 2;
}
function getGraphEditorNodeGeometry(node, options = {}) {
  const presentation = getGraphEditorNodePresentation(node);
  const { width, height } = getGraphEditorNodeSize(node, options);
  const anchors = (direction) => (direction === "input" ? node.inputs ?? [] : node.outputs ?? []).map((port, index) => ({
    portId: port.id,
    direction,
    index,
    x: direction === "input" ? 0 : width,
    y: getGraphEditorNodePortCenterOffset(node, index, options, direction)
  }));
  return {
    presentation,
    width,
    height,
    headerHeight: presentation === "default" ? getGraphEditorNodeHeaderHeight(node, options) : height,
    bodyHeight: getGraphEditorNodeBodyHeight(node, options),
    inputs: anchors("input"),
    outputs: anchors("output")
  };
}
function getGraphEditorNodeBodyHeight(node, options = {}) {
  if (!options.nodeBodyHeight || getGraphEditorNodePresentation(node) !== "default") {
    return 0;
  }
  const height = options.nodeBodyHeight(node);
  return Number.isFinite(height) && height > 0 ? Math.ceil(height) : 0;
}
function getGraphEditorNodePortColumnLabelHeight(options) {
  return options.showPortColumnHeaders === false ? 0 : graphEditorNodePortColumnLabelHeight;
}
function getGraphEditorNodeDescriptionRows(node) {
  if (!node.description) {
    return 0;
  }
  return Math.max(
    1,
    Math.min(graphEditorNodeDescriptionMaxRows, Math.ceil(node.description.length / 58))
  );
}
function getGraphEditorNodeHeaderHeight(node, options = {}) {
  if (options.showPortColumnHeaders !== false)
    return 72 + getGraphEditorNodeDescriptionRows(node) * graphEditorNodeDescriptionLineHeight;
  return graphEditorNodeHeaderBaseHeight + (node.packageLabel ? 18 : 0) + (node.description ? 8 : 0) + getGraphEditorNodeDescriptionRows(node) * graphEditorNodeDescriptionLineHeight;
}

// src/layout.ts
var defaultNodeWidth = 248;
var defaultNodeHeight = 124;
var defaultNodeSeparation = 48;
var groupBoundsPadding = 24;
var clusterKeyPrefix = "\0graph-editor-layout-group:";
function layoutGraphEditorDocument(document, options = {}) {
  const cycles = detectGraphEditorCycles(document);
  const diagnostics = [];
  const nodeIndexById = new Map(document.nodes.map((node, index) => [node.id, index]));
  const unknownNodeIds = uniqueStrings([
    ...options.nodeIds ?? [],
    ...options.pinnedNodeIds ?? []
  ]).filter((nodeId) => !nodeIndexById.has(nodeId));
  if (unknownNodeIds.length > 0) {
    diagnostics.push({
      code: "unknown-node",
      severity: "warning",
      message: `Layout ignored unknown node ids: ${unknownNodeIds.join(", ")}`,
      nodeIds: unknownNodeIds
    });
  }
  const scopeIds = options.nodeIds ? new Set(options.nodeIds) : null;
  const nodes = document.nodes.filter((node) => !scopeIds || scopeIds.has(node.id));
  const unchanged = () => ({ document, changedNodeIds: [], cycles, diagnostics });
  if (nodes.length === 0) {
    return unchanged();
  }
  const inScope = (nodeId) => !scopeIds || scopeIds.has(nodeId);
  const pinnedIds = new Set((options.pinnedNodeIds ?? []).filter(inScope));
  const isFree = (nodeId) => inScope(nodeId) && !pinnedIds.has(nodeId);
  const freeNodes = nodes.filter((node) => !pinnedIds.has(node.id));
  for (const cycle of cycles) {
    if (cycle.length > 0 && cycle.every(inScope)) {
      diagnostics.push({
        code: "cycle",
        severity: "warning",
        message: `Layout reversed an edge to rank the cycle ${cycle.join(" \u2192 ")}.`,
        nodeIds: [...cycle]
      });
    }
  }
  if (freeNodes.length === 0) {
    return unchanged();
  }
  const sizeOf = (node) => {
    const measured = getGraphEditorNodeSize(node);
    return {
      width: resolveDimension(options.nodeWidth, node, measured.width, defaultNodeWidth),
      height: resolveDimension(options.nodeHeight, node, measured.height, defaultNodeHeight)
    };
  };
  const clusters = resolveClusters(document, options, inScope, diagnostics);
  const graph = new graphlib.Graph({ compound: clusters.length > 0 });
  graph.setGraph({
    rankdir: options.direction === "down" ? "TB" : "LR",
    acyclicer: "greedy",
    ranksep: options.rankSeparation ?? 96,
    nodesep: options.nodeSeparation ?? defaultNodeSeparation,
    edgesep: options.edgeSeparation ?? 24,
    marginx: options.marginX ?? 0,
    marginy: options.marginY ?? 0
  });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const node of nodes) {
    graph.setNode(node.id, sizeOf(node));
  }
  for (const cluster of clusters) {
    const clusterKey = `${clusterKeyPrefix}${cluster.groupId}`;
    graph.setNode(clusterKey, {});
    for (const nodeId of cluster.nodeIds) {
      graph.setParent(nodeId, clusterKey);
    }
  }
  const scopeNodeIds = new Set(nodes.map((node) => node.id));
  for (const edge of document.edges) {
    if (scopeNodeIds.has(edge.sourceNodeId) && scopeNodeIds.has(edge.targetNodeId)) {
      graph.setEdge(edge.sourceNodeId, edge.targetNodeId, { id: edge.id });
    }
  }
  layout(graph);
  const laidOut = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    const layoutNode = graph.node(node.id);
    if (!Number.isFinite(layoutNode?.x) || !Number.isFinite(layoutNode?.y)) {
      continue;
    }
    const width = Number.isFinite(layoutNode.width) ? Number(layoutNode.width) : defaultNodeWidth;
    const height = Number.isFinite(layoutNode.height) ? Number(layoutNode.height) : defaultNodeHeight;
    laidOut.set(node.id, {
      x: Math.round(Number(layoutNode.x) - width / 2),
      y: Math.round(Number(layoutNode.y) - height / 2),
      width,
      height
    });
  }
  const positionedFree = freeNodes.filter((node) => laidOut.has(node.id));
  if (positionedFree.length === 0) {
    return unchanged();
  }
  const anchor = nodes.find((node) => pinnedIds.has(node.id) && laidOut.has(node.id));
  let offsetX;
  let offsetY;
  if (anchor) {
    const anchorRect = laidOut.get(anchor.id);
    offsetX = anchor.x - anchorRect.x;
    offsetY = anchor.y - anchorRect.y;
  } else {
    const previousBounds = pointBounds(nodes);
    const nextBounds = pointBounds(positionedFree.map((node) => laidOut.get(node.id)));
    offsetX = previousBounds.x - nextBounds.x;
    offsetY = previousBounds.y - nextBounds.y;
  }
  const placed = new Map(
    positionedFree.map((node) => {
      const rect = laidOut.get(node.id);
      return [
        node.id,
        {
          ...rect,
          x: Math.round(rect.x + offsetX),
          y: Math.round(rect.y + offsetY)
        }
      ];
    })
  );
  const hasFixedNodes = pinnedIds.size > 0 || nodes.length < document.nodes.length;
  if (hasFixedNodes) {
    const fixedRects = /* @__PURE__ */ new Map();
    for (const node of document.nodes) {
      if (!isFree(node.id)) {
        fixedRects.set(node.id, { x: node.x, y: node.y, ...sizeOf(node) });
      }
    }
    reportFixedOverlaps(document, pinnedIds, fixedRects, diagnostics);
    if (options.avoidOverlaps !== false) {
      resolveOverlaps({
        axis: options.direction === "down" ? "x" : "y",
        clearance: Math.max(0, options.nodeSeparation ?? defaultNodeSeparation),
        diagnostics,
        nodeIndexById,
        obstacles: createObstacles(document, options, isFree, fixedRects),
        placed
      });
    }
  }
  const changedNodeIds = [];
  const nextNodes = document.nodes.map((node) => {
    const position = placed.get(node.id);
    if (!position) {
      return node;
    }
    const nextNode = { ...node, x: Math.round(position.x), y: Math.round(position.y) };
    if (nextNode.x !== node.x || nextNode.y !== node.y) {
      changedNodeIds.push(node.id);
    }
    return nextNode;
  });
  return {
    document: normalizeGraphEditorDocument(
      { ...document, nodes: nextNodes },
      { allowCycles: true }
    ),
    changedNodeIds,
    cycles,
    diagnostics
  };
}
function resolveClusters(document, options, inScope, diagnostics) {
  if ((options.groups ?? "cluster") !== "cluster" || !document.groups?.length) {
    return [];
  }
  const existing = new Set(document.nodes.map((node) => node.id));
  const ownerByNodeId = /* @__PURE__ */ new Map();
  const clusters = [];
  for (const group of document.groups) {
    const members = uniqueStrings(group.nodeIds).filter((nodeId) => existing.has(nodeId));
    const arranged = members.filter(inScope);
    if (arranged.length === 0) {
      continue;
    }
    if (arranged.length < members.length) {
      diagnostics.push({
        code: "group-partially-arranged",
        severity: "info",
        message: `Group ${group.id} is only partly arranged; its other members keep their positions.`,
        nodeIds: members.filter((nodeId) => !inScope(nodeId)),
        groupIds: [group.id]
      });
    }
    const clusterNodeIds = [];
    for (const nodeId of arranged) {
      const owner = ownerByNodeId.get(nodeId);
      if (owner === void 0) {
        ownerByNodeId.set(nodeId, group.id);
        clusterNodeIds.push(nodeId);
        continue;
      }
      diagnostics.push({
        code: "group-overlap",
        severity: "warning",
        message: `Node ${nodeId} belongs to groups ${owner} and ${group.id}; it is clustered with ${owner}.`,
        nodeIds: [nodeId],
        groupIds: [owner, group.id]
      });
    }
    if (clusterNodeIds.length > 0) {
      clusters.push({ groupId: group.id, nodeIds: clusterNodeIds });
    }
  }
  return clusters;
}
function createObstacles(document, options, isFree, fixedRects) {
  const obstacles = [];
  for (const [nodeId, rect] of fixedRects) {
    obstacles.push({ ...rect, nodeId });
  }
  if ((options.groups ?? "cluster") !== "cluster") {
    return obstacles;
  }
  for (const group of document.groups ?? []) {
    const members = uniqueStrings(group.nodeIds).filter((nodeId) => fixedRects.has(nodeId));
    if (members.length === 0 || group.nodeIds.some(isFree)) {
      continue;
    }
    const bounds = mergeRects(members.map((nodeId) => fixedRects.get(nodeId)));
    obstacles.push({
      x: bounds.x - groupBoundsPadding,
      y: bounds.y - groupBoundsPadding,
      width: bounds.width + groupBoundsPadding * 2,
      height: bounds.height + groupBoundsPadding * 2,
      groupId: group.id,
      memberIds: new Set(members)
    });
  }
  return obstacles;
}
function reportFixedOverlaps(document, pinnedIds, fixedRects, diagnostics) {
  const reported = /* @__PURE__ */ new Set();
  for (const node of document.nodes) {
    if (!pinnedIds.has(node.id)) {
      continue;
    }
    const rect = fixedRects.get(node.id);
    for (const [otherId, otherRect] of fixedRects) {
      if (otherId === node.id || !rectsOverlap(rect, otherRect, 0)) {
        continue;
      }
      const pairKey = [node.id, otherId].sort().join("\0");
      if (reported.has(pairKey)) {
        continue;
      }
      reported.add(pairKey);
      diagnostics.push({
        code: "fixed-overlap",
        severity: "warning",
        message: `Pinned node ${node.id} overlaps fixed node ${otherId}; layout cannot separate them.`,
        nodeIds: [node.id, otherId]
      });
    }
  }
}
function resolveOverlaps({
  axis,
  clearance,
  diagnostics,
  nodeIndexById,
  obstacles,
  placed
}) {
  if (obstacles.length === 0) {
    return;
  }
  const main = axis === "y" ? "x" : "y";
  const mainSize = axis === "y" ? "width" : "height";
  const crossSize = axis === "y" ? "height" : "width";
  const mainOverlaps = (a, b, gap) => a[main] < b[main] + b[mainSize] + gap && b[main] < a[main] + a[mainSize] + gap;
  const rects = [...placed.values()];
  const band = mergeRects(rects);
  const relevant = obstacles.filter((obstacle) => mainOverlaps(obstacle, band, clearance));
  if (relevant.length === 0) {
    return;
  }
  const order = [...placed.keys()].sort(
    (left, right) => placed.get(left)[axis] - placed.get(right)[axis] || placed.get(left)[main] - placed.get(right)[main] || nodeIndexById.get(left) - nodeIndexById.get(right)
  );
  const settled = [];
  for (const nodeId of order) {
    const rect = { ...placed.get(nodeId) };
    const candidates = relevant.filter(
      (obstacle) => !obstacle.memberIds?.has(nodeId) && mainOverlaps(obstacle, rect, clearance)
    );
    const peers = settled.filter((peer) => mainOverlaps(peer.rect, rect, clearance));
    const blockers = /* @__PURE__ */ new Map();
    let displaced = false;
    for (; ; ) {
      let pushTo = rect[axis];
      for (const obstacle of candidates) {
        if (rectsOverlap(rect, obstacle, clearance)) {
          pushTo = Math.max(pushTo, obstacle[axis] + obstacle[crossSize] + clearance);
          blockers.set(obstacle.groupId ? `group:${obstacle.groupId}` : obstacle.nodeId, obstacle);
        }
      }
      for (const peer of peers) {
        const gap = displaced || peer.displaced ? clearance : 0;
        if (rectsOverlap(rect, peer.rect, gap)) {
          pushTo = Math.max(pushTo, peer.rect[axis] + peer.rect[crossSize] + gap);
        }
      }
      if (pushTo === rect[axis]) {
        break;
      }
      rect[axis] = Math.ceil(pushTo);
      displaced = true;
    }
    settled.push({ rect, displaced });
    placed.set(nodeId, rect);
    if (blockers.size > 0) {
      const values = [...blockers.values()];
      const groupIds = values.flatMap((obstacle) => obstacle.groupId ? [obstacle.groupId] : []);
      diagnostics.push({
        code: "overlap-resolved",
        severity: "info",
        message: `Node ${nodeId} was moved to clear fixed ${values.length === 1 ? "content" : "contents"}.`,
        nodeIds: [
          nodeId,
          ...values.flatMap((obstacle) => obstacle.nodeId ? [obstacle.nodeId] : [])
        ],
        ...groupIds.length > 0 ? { groupIds } : {}
      });
    }
  }
}
function rectsOverlap(a, b, gap) {
  return a.x < b.x + b.width + gap && b.x < a.x + a.width + gap && a.y < b.y + b.height + gap && b.y < a.y + a.height + gap;
}
function mergeRects(rects) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const rect of rects) {
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
function uniqueStrings(values) {
  return [...new Set(values)];
}
function resolveDimension(value, node, measured, fallback) {
  const resolved = typeof value === "function" ? value(node) : value;
  if (Number.isFinite(resolved) && Number(resolved) > 0) {
    return Number(resolved);
  }
  return Number.isFinite(measured) && measured > 0 ? measured : fallback;
}
function pointBounds(points) {
  let x = Infinity;
  let y = Infinity;
  for (const point of points) {
    x = Math.min(x, point.x);
    y = Math.min(y, point.y);
  }
  return { x, y };
}

export {
  graphEditorNodeCompactWidth,
  graphEditorNodeCompactHeight,
  graphEditorNodeMinimizedWidth,
  graphEditorNodeMinimizedHeight,
  graphEditorNodePortRowHeight,
  getGraphEditorNodePortRowHeight,
  graphEditorNodePortRowGap,
  getGraphEditorNodePortPadding,
  graphEditorNodePortColumnLabelHeight,
  getGraphEditorNodePresentation,
  getGraphEditorNodeSize,
  getGraphEditorNodePortCenterOffset,
  getGraphEditorNodeGeometry,
  getGraphEditorNodeBodyHeight,
  layoutGraphEditorDocument
};
