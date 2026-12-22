import {
  getGraphEditorNodeSize
} from "./chunk-RPLCJ5G7.js";
import {
  getGraphEditorGroupBounds,
  getGraphEditorGroupCollapseProjection,
  normalizeGraphEditorDocument
} from "./chunk-6GQEM2D5.js";

// src/spatial.ts
function nudgeGraphEditorNodes(document, nodeIds, delta) {
  if (!Number.isFinite(delta.x) || !Number.isFinite(delta.y)) {
    return { document, changedNodeIds: [] };
  }
  return updateSelectedNodes(document, nodeIds, (node) => ({
    x: node.x + delta.x,
    y: node.y + delta.y
  }));
}
function snapGraphEditorNodesToGrid(document, nodeIds, options = {}) {
  const fallback = positiveFinite(options.size) ?? 16;
  const sizeX = positiveFinite(options.sizeX) ?? fallback;
  const sizeY = positiveFinite(options.sizeY) ?? fallback;
  const originX = finiteOr(options.originX, 0);
  const originY = finiteOr(options.originY, 0);
  return updateSelectedNodes(document, nodeIds, (node) => ({
    x: snapCoordinate(node.x, originX, sizeX),
    y: snapCoordinate(node.y, originY, sizeY)
  }));
}
function alignGraphEditorNodes(document, nodeIds, alignment, layoutOptions = {}, options = {}) {
  return alignGraphEditorItems(document, `align-${alignment}`, {
    ...options,
    nodeIds,
    layoutOptions
  });
}
function distributeGraphEditorNodes(document, nodeIds, axis, layoutOptions = {}, options = {}) {
  return alignGraphEditorItems(document, `distribute-${axis}`, {
    ...options,
    nodeIds,
    layoutOptions
  });
}
var graphEditorAlignModes = [
  "align-left",
  "align-center-x",
  "align-right",
  "align-top",
  "align-center-y",
  "align-bottom",
  "distribute-horizontal",
  "distribute-vertical"
];
var graphEditorAlignModeLabels = {
  "align-left": "Align left",
  "align-center-x": "Align horizontal centers",
  "align-right": "Align right",
  "align-top": "Align top",
  "align-center-y": "Align vertical centers",
  "align-bottom": "Align bottom",
  "distribute-horizontal": "Distribute horizontally",
  "distribute-vertical": "Distribute vertically"
};
function getGraphEditorAlignMinimumItems(mode) {
  return mode.startsWith("distribute-") ? 3 : 2;
}
function getGraphEditorAlignItems(document, targets) {
  return resolveAlignItems(document, targets).map(({ type, id, nodeIds }) => ({
    type,
    id,
    nodeIds
  }));
}
function alignGraphEditorItems(document, mode, options = {}) {
  const unchanged = { document, changedNodeIds: [] };
  const resolved = resolveAlignItems(document, options);
  if (resolved.length < getGraphEditorAlignMinimumItems(mode)) {
    return unchanged;
  }
  const items = measureAlignItems(document, resolved, options);
  const offsets = mode === "distribute-horizontal" || mode === "distribute-vertical" ? distributeAlignItems(items, mode === "distribute-horizontal" ? "x" : "y") : alignAlignItems(items, mode.slice("align-".length));
  const deltaByNodeId = /* @__PURE__ */ new Map();
  for (const [index, offset] of offsets) {
    for (const nodeId of items[index].nodeIds) {
      deltaByNodeId.set(nodeId, offset);
    }
  }
  if (deltaByNodeId.size === 0) {
    return unchanged;
  }
  return updateSelectedNodes(document, [...deltaByNodeId.keys()], (node) => {
    const delta = deltaByNodeId.get(node.id);
    return { x: node.x + delta.x, y: node.y + delta.y };
  });
}
function resolveAlignItems(document, targets) {
  const nodeIndexById = new Map(document.nodes.map((node, index) => [node.id, index]));
  const claimed = /* @__PURE__ */ new Set();
  const items = [];
  const groupIds = new Set(targets.groupIds ?? []);
  if (groupIds.size > 0) {
    for (const group of document.groups ?? []) {
      if (!groupIds.has(group.id)) {
        continue;
      }
      const nodeIds2 = [...new Set(group.nodeIds)].filter(
        (nodeId) => nodeIndexById.has(nodeId) && !claimed.has(nodeId)
      );
      if (nodeIds2.length === 0) {
        continue;
      }
      nodeIds2.forEach((nodeId) => claimed.add(nodeId));
      items.push({
        type: "group",
        id: group.id,
        nodeIds: nodeIds2,
        order: Math.min(...nodeIds2.map((nodeId) => nodeIndexById.get(nodeId)))
      });
    }
  }
  const nodeIds = new Set(targets.nodeIds ?? []);
  if (nodeIds.size > 0) {
    document.nodes.forEach((node, index) => {
      if (nodeIds.has(node.id) && !claimed.has(node.id)) {
        items.push({ type: "node", id: node.id, nodeIds: [node.id], order: index });
      }
    });
  }
  return items.sort((left, right) => left.order - right.order);
}
function measureAlignItems(document, items, options) {
  const layoutOptions = options.layoutOptions ?? {};
  const nodeById = new Map(document.nodes.map((node) => [node.id, node]));
  const getNodeBounds = (node) => {
    const documentNode = nodeById.get(node.id);
    return {
      x: documentNode.x,
      y: documentNode.y,
      ...getGraphEditorNodeSize(documentNode, layoutOptions)
    };
  };
  const groupItems = items.filter((item) => item.type === "group");
  const groupById = new Map((document.groups ?? []).map((group) => [group.id, group]));
  const groupRects = /* @__PURE__ */ new Map();
  if (groupItems.length > 0) {
    const itemGroups = groupItems.map((item) => ({
      ...groupById.get(item.id),
      nodeIds: item.nodeIds
    }));
    for (const frame of getGraphEditorGroupBounds(
      { ...document, groups: itemGroups },
      getNodeBounds
    )) {
      groupRects.set(frame.groupId, frame.bounds);
    }
    const projection = getGraphEditorGroupCollapseProjection(
      { nodes: document.nodes, edges: document.edges, groups: itemGroups },
      { getNodeBounds }
    );
    for (const card of projection.groups) {
      groupRects.set(card.groupId, card.bounds);
    }
  }
  const pinnedNodeIds = new Set(options.pinnedNodeIds ?? []);
  return items.map((item) => ({
    ...item,
    rect: item.type === "group" ? groupRects.get(item.id) : getNodeBounds({ id: item.nodeIds[0] }),
    pinned: item.nodeIds.some((nodeId) => pinnedNodeIds.has(nodeId))
  }));
}
function alignAlignItems(items, alignment) {
  const anchor = items.find((item) => item.pinned);
  const target = anchor ? anchor.rect : mergeAlignRects(items.map((item) => item.rect));
  const line = (rect) => {
    switch (alignment) {
      case "left":
        return rect.x;
      case "center-x":
        return rect.x + rect.width / 2;
      case "right":
        return rect.x + rect.width;
      case "top":
        return rect.y;
      case "center-y":
        return rect.y + rect.height / 2;
      case "bottom":
        return rect.y + rect.height;
    }
  };
  const horizontal = alignment === "left" || alignment === "center-x" || alignment === "right";
  const offsets = /* @__PURE__ */ new Map();
  items.forEach((item, index) => {
    const delta = line(target) - line(item.rect);
    if (!item.pinned && delta !== 0) {
      offsets.set(index, horizontal ? { x: delta, y: 0 } : { x: 0, y: delta });
    }
  });
  return offsets;
}
function distributeAlignItems(items, axis) {
  const size = axis === "x" ? "width" : "height";
  const order = items.map((_, index) => index).sort(
    (left, right) => items[left].rect[axis] - items[right].rect[axis] || items[left].order - items[right].order
  );
  const fixed = order.flatMap(
    (itemIndex, position) => position === 0 || position === order.length - 1 || items[itemIndex].pinned ? [position] : []
  );
  const offsets = /* @__PURE__ */ new Map();
  for (let run = 0; run < fixed.length - 1; run += 1) {
    const from = items[order[fixed[run]]].rect;
    const to = items[order[fixed[run + 1]]].rect;
    const between = order.slice(fixed[run] + 1, fixed[run + 1]);
    if (between.length === 0) {
      continue;
    }
    const start = from[axis] + from[size];
    const occupied = between.reduce((sum, itemIndex) => sum + items[itemIndex].rect[size], 0);
    const gap = (to[axis] - start - occupied) / (between.length + 1);
    let cursor = start + gap;
    for (const itemIndex of between) {
      const rect = items[itemIndex].rect;
      const delta = cursor - rect[axis];
      if (delta !== 0) {
        offsets.set(itemIndex, axis === "x" ? { x: delta, y: 0 } : { x: 0, y: delta });
      }
      cursor += rect[size] + gap;
    }
  }
  return offsets;
}
function mergeAlignRects(rects) {
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}
function updateSelectedNodes(document, nodeIds, position) {
  const selected = new Set(nodeIds);
  const changedNodeIds = [];
  const nodes = document.nodes.map((node) => {
    if (!selected.has(node.id)) {
      return node;
    }
    const next = position(node);
    const x = normalizePosition(next.x);
    const y = normalizePosition(next.y);
    if (x === node.x && y === node.y) {
      return node;
    }
    changedNodeIds.push(node.id);
    return { ...node, x, y };
  });
  if (changedNodeIds.length === 0) {
    return { document, changedNodeIds };
  }
  return {
    // Only positions change, so which edges the document may hold is not decided here.
    document: normalizeGraphEditorDocument(
      { ...document, nodes },
      { allowCycles: true, allowMissingDeclaredPorts: true, allowSelfEdges: true }
    ),
    changedNodeIds
  };
}
function snapCoordinate(value, origin, size) {
  return normalizePosition(origin + Math.round((value - origin) / size) * size);
}
function normalizePosition(value) {
  return Number.isFinite(value) ? Math.round(value * 1e3) / 1e3 : 0;
}
function positiveFinite(value) {
  return Number.isFinite(value) && Number(value) > 0 ? Number(value) : void 0;
}
function finiteOr(value, fallback) {
  return Number.isFinite(value) ? Number(value) : fallback;
}

export {
  nudgeGraphEditorNodes,
  snapGraphEditorNodesToGrid,
  alignGraphEditorNodes,
  distributeGraphEditorNodes,
  graphEditorAlignModes,
  graphEditorAlignModeLabels,
  getGraphEditorAlignMinimumItems,
  getGraphEditorAlignItems,
  alignGraphEditorItems
};
