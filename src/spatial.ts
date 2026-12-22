import { getGraphEditorGroupBounds } from "./core/bounds";
import { normalizeGraphEditorDocument } from "./core/document";
import { getGraphEditorGroupCollapseProjection } from "./core/group-collapse";
import type { GraphEditorDocument, GraphEditorNode } from "./core/types";
import { getGraphEditorNodeSize, type GraphEditorNodeLayoutOptions } from "./node-metrics";

export type GraphEditorAlignment = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";

export type GraphEditorDistributionAxis = "horizontal" | "vertical";

export type GraphEditorGridOptions = {
  size?: number;
  sizeX?: number;
  sizeY?: number;
  originX?: number;
  originY?: number;
};

export type GraphEditorSpatialResult<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  changedNodeIds: string[];
};

export function nudgeGraphEditorNodes<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeIds: readonly string[],
  delta: { x: number; y: number },
): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType> {
  if (!Number.isFinite(delta.x) || !Number.isFinite(delta.y)) {
    return { document, changedNodeIds: [] };
  }

  return updateSelectedNodes(document, nodeIds, (node) => ({
    x: node.x + delta.x,
    y: node.y + delta.y,
  }));
}

export function snapGraphEditorNodesToGrid<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeIds: readonly string[],
  options: GraphEditorGridOptions = {},
): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType> {
  const fallback = positiveFinite(options.size) ?? 16;
  const sizeX = positiveFinite(options.sizeX) ?? fallback;
  const sizeY = positiveFinite(options.sizeY) ?? fallback;
  const originX = finiteOr(options.originX, 0);
  const originY = finiteOr(options.originY, 0);

  return updateSelectedNodes(document, nodeIds, (node) => ({
    x: snapCoordinate(node.x, originX, sizeX),
    y: snapCoordinate(node.y, originY, sizeY),
  }));
}

/**
 * Aligns the selected nodes on one edge or centre line of their measured bounds. `options` adds
 * whole groups that move as one item and pinned nodes that never move; see
 * `alignGraphEditorItems`.
 */
export function alignGraphEditorNodes<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeIds: readonly string[],
  alignment: GraphEditorAlignment,
  /** Node geometry options (port headers, composed body heights) used for node sizes. */
  layoutOptions: GraphEditorNodeLayoutOptions = {},
  options: Pick<GraphEditorAlignOptions, "groupIds" | "pinnedNodeIds"> = {},
): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType> {
  return alignGraphEditorItems(document, `align-${alignment}`, {
    ...options,
    nodeIds,
    layoutOptions,
  });
}

/**
 * Spaces three or more selected nodes evenly along `axis` while keeping the outer span. `options`
 * adds whole groups that move as one item and pinned nodes that never move; see
 * `alignGraphEditorItems`.
 */
export function distributeGraphEditorNodes<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeIds: readonly string[],
  axis: GraphEditorDistributionAxis,
  /** Node geometry options (port headers, composed body heights) used for node sizes. */
  layoutOptions: GraphEditorNodeLayoutOptions = {},
  options: Pick<GraphEditorAlignOptions, "groupIds" | "pinnedNodeIds"> = {},
): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType> {
  return alignGraphEditorItems(document, `distribute-${axis}`, {
    ...options,
    nodeIds,
    layoutOptions,
  });
}

/**
 * Align and distribute modes (#217). Every mode is also a `GraphEditorCommandId`, so a command,
 * a hotkey, an operation and an operation-log entry all name the same thing.
 */
export type GraphEditorAlignMode =
  | `align-${GraphEditorAlignment}`
  | `distribute-${GraphEditorDistributionAxis}`;

/** Every align and distribute mode, in menu order. */
export const graphEditorAlignModes = [
  "align-left",
  "align-center-x",
  "align-right",
  "align-top",
  "align-center-y",
  "align-bottom",
  "distribute-horizontal",
  "distribute-vertical",
] as const satisfies readonly GraphEditorAlignMode[];

/** Command, menu and history labels of the align and distribute modes. */
export const graphEditorAlignModeLabels: Readonly<Record<GraphEditorAlignMode, string>> = {
  "align-left": "Align left",
  "align-center-x": "Align horizontal centers",
  "align-right": "Align right",
  "align-top": "Align top",
  "align-center-y": "Align vertical centers",
  "align-bottom": "Align bottom",
  "distribute-horizontal": "Distribute horizontally",
  "distribute-vertical": "Distribute vertically",
};

/** What to align: nodes, and groups that move as one item. */
export type GraphEditorAlignTargets = {
  nodeIds?: readonly string[];
  /**
   * Groups that move as one item: every member moves by the same offset, so the group keeps its
   * shape. An expanded group is measured by its frame (member bounds plus
   * `graphEditorGroupFramePadding`), a collapsed group (#162) by its card. A selected node that is
   * a member of one of these groups moves with its group.
   */
  groupIds?: readonly string[];
};

export type GraphEditorAlignOptions = GraphEditorAlignTargets & {
  /**
   * Nodes that never move. An item holding a pinned node stays put; the first such item in
   * document order is the anchor that the others align to, and pinned items split a distribution
   * into evenly spaced runs between them.
   */
  pinnedNodeIds?: readonly string[];
  /** Node geometry options; pass the ones the canvas draws with so bounds match what is shown. */
  layoutOptions?: GraphEditorNodeLayoutOptions;
};

/** One thing that aligns: a node, or a group whose members move together. */
export type GraphEditorAlignItem = {
  type: "node" | "group";
  id: string;
  /** The nodes that move with this item, in group order for a group. */
  nodeIds: string[];
};

/** Items needed before a mode can change anything: 2 to align, 3 to distribute. */
export function getGraphEditorAlignMinimumItems(mode: GraphEditorAlignMode): number {
  return mode.startsWith("distribute-") ? 3 : 2;
}

/**
 * The items `alignGraphEditorItems` would arrange, in document order (an item's position is that
 * of its first member). Selected groups come first in claiming their members: a node listed by a
 * selected group belongs to that group's item (the first such group in document order), and
 * unknown or memberless ids are ignored.
 */
export function getGraphEditorAlignItems(
  document: Pick<GraphEditorDocument<any, any, any>, "nodes" | "groups">,
  targets: GraphEditorAlignTargets,
): GraphEditorAlignItem[] {
  return resolveAlignItems(document, targets).map(({ type, id, nodeIds }) => ({
    type,
    id,
    nodeIds,
  }));
}

/**
 * Aligns or distributes nodes and groups (#217) and returns the next document and the nodes that
 * moved. Only node positions change: Edges, ports, groups and semantics never do.
 *
 * - `align-*` moves every item so its left edge, horizontal centre, right edge, top edge,
 *   vertical centre or bottom edge lies on the matching line of the items' combined bounds, or,
 *   when an item holds a pinned node, of the first pinned item in document order.
 * - `distribute-*` keeps the first and last items (by leading edge) and every pinned item in place
 *   and spaces the items between them with equal gaps, so items of different sizes end up evenly
 *   spaced rather than evenly centred.
 *
 * Sizes come from the node geometry model (`getGraphEditorNodeSize` with `layoutOptions`). The
 * result is deterministic: ties are broken by document order. Fewer than two items to align, or
 * three to distribute, leave the document unchanged.
 */
export function alignGraphEditorItems<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  mode: GraphEditorAlignMode,
  options: GraphEditorAlignOptions = {},
): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType> {
  const unchanged = { document, changedNodeIds: [] };
  const resolved = resolveAlignItems(document, options);
  if (resolved.length < getGraphEditorAlignMinimumItems(mode)) {
    return unchanged;
  }

  const items = measureAlignItems(document, resolved, options);
  const offsets =
    mode === "distribute-horizontal" || mode === "distribute-vertical"
      ? distributeAlignItems(items, mode === "distribute-horizontal" ? "x" : "y")
      : alignAlignItems(items, mode.slice("align-".length) as GraphEditorAlignment);

  const deltaByNodeId = new Map<string, { x: number; y: number }>();
  for (const [index, offset] of offsets) {
    for (const nodeId of items[index]!.nodeIds) {
      deltaByNodeId.set(nodeId, offset);
    }
  }
  if (deltaByNodeId.size === 0) {
    return unchanged;
  }
  return updateSelectedNodes(document, [...deltaByNodeId.keys()], (node) => {
    const delta = deltaByNodeId.get(node.id)!;
    return { x: node.x + delta.x, y: node.y + delta.y };
  });
}

type AlignRect = { x: number; y: number; width: number; height: number };
type ResolvedAlignItem = GraphEditorAlignItem & { order: number };
type MeasuredAlignItem = ResolvedAlignItem & { rect: AlignRect; pinned: boolean };

function resolveAlignItems(
  document: Pick<GraphEditorDocument<any, any, any>, "nodes" | "groups">,
  targets: GraphEditorAlignTargets,
): ResolvedAlignItem[] {
  const nodeIndexById = new Map(document.nodes.map((node, index) => [node.id, index] as const));
  const claimed = new Set<string>();
  const items: ResolvedAlignItem[] = [];
  const groupIds = new Set(targets.groupIds ?? []);
  if (groupIds.size > 0) {
    for (const group of document.groups ?? []) {
      if (!groupIds.has(group.id)) {
        continue;
      }
      const nodeIds = [...new Set(group.nodeIds)].filter(
        (nodeId) => nodeIndexById.has(nodeId) && !claimed.has(nodeId),
      );
      if (nodeIds.length === 0) {
        continue;
      }
      nodeIds.forEach((nodeId) => claimed.add(nodeId));
      items.push({
        type: "group",
        id: group.id,
        nodeIds,
        order: Math.min(...nodeIds.map((nodeId) => nodeIndexById.get(nodeId)!)),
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

function measureAlignItems<TNodeData, TEdgeData, TPortType>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  items: readonly ResolvedAlignItem[],
  options: GraphEditorAlignOptions,
): MeasuredAlignItem[] {
  const layoutOptions = options.layoutOptions ?? {};
  const nodeById = new Map(document.nodes.map((node) => [node.id, node] as const));
  const getNodeBounds = (node: { id: string }): AlignRect => {
    const documentNode = nodeById.get(node.id)!;
    return {
      x: documentNode.x,
      y: documentNode.y,
      ...getGraphEditorNodeSize(documentNode, layoutOptions),
    };
  };

  // Groups are measured as GraphCanvas draws them: the frame, or the card when collapsed.
  const groupItems = items.filter((item) => item.type === "group");
  const groupById = new Map((document.groups ?? []).map((group) => [group.id, group] as const));
  const groupRects = new Map<string, AlignRect>();
  if (groupItems.length > 0) {
    const itemGroups = groupItems.map((item) => ({
      ...groupById.get(item.id)!,
      nodeIds: item.nodeIds,
    }));
    for (const frame of getGraphEditorGroupBounds(
      { ...document, groups: itemGroups },
      getNodeBounds,
    )) {
      groupRects.set(frame.groupId, frame.bounds);
    }
    const projection = getGraphEditorGroupCollapseProjection(
      { nodes: document.nodes, edges: document.edges, groups: itemGroups },
      { getNodeBounds },
    );
    for (const card of projection.groups) {
      groupRects.set(card.groupId, card.bounds);
    }
  }

  const pinnedNodeIds = new Set(options.pinnedNodeIds ?? []);
  return items.map((item) => ({
    ...item,
    rect:
      item.type === "group" ? groupRects.get(item.id)! : getNodeBounds({ id: item.nodeIds[0]! }),
    pinned: item.nodeIds.some((nodeId) => pinnedNodeIds.has(nodeId)),
  }));
}

/** Offsets by item index. Items already on the line get none. */
function alignAlignItems(
  items: readonly MeasuredAlignItem[],
  alignment: GraphEditorAlignment,
): Map<number, { x: number; y: number }> {
  const anchor = items.find((item) => item.pinned);
  const target = anchor ? anchor.rect : mergeAlignRects(items.map((item) => item.rect));
  const line = (rect: AlignRect) => {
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
  const offsets = new Map<number, { x: number; y: number }>();
  items.forEach((item, index) => {
    const delta = line(target) - line(item.rect);
    if (!item.pinned && delta !== 0) {
      offsets.set(index, horizontal ? { x: delta, y: 0 } : { x: 0, y: delta });
    }
  });
  return offsets;
}

/**
 * Offsets by item index. Items are ordered by leading edge (ties by document order); the first,
 * the last and every pinned item stay, and the items between two of them get equal gaps.
 */
function distributeAlignItems(
  items: readonly MeasuredAlignItem[],
  axis: "x" | "y",
): Map<number, { x: number; y: number }> {
  const size = axis === "x" ? "width" : "height";
  const order = items
    .map((_, index) => index)
    .sort(
      (left, right) =>
        items[left]!.rect[axis] - items[right]!.rect[axis] ||
        items[left]!.order - items[right]!.order,
    );
  const fixed = order.flatMap((itemIndex, position) =>
    position === 0 || position === order.length - 1 || items[itemIndex]!.pinned ? [position] : [],
  );
  const offsets = new Map<number, { x: number; y: number }>();
  for (let run = 0; run < fixed.length - 1; run += 1) {
    const from = items[order[fixed[run]!]!]!.rect;
    const to = items[order[fixed[run + 1]!]!]!.rect;
    const between = order.slice(fixed[run]! + 1, fixed[run + 1]!);
    if (between.length === 0) {
      continue;
    }
    const start = from[axis] + from[size];
    const occupied = between.reduce((sum, itemIndex) => sum + items[itemIndex]!.rect[size], 0);
    const gap = (to[axis] - start - occupied) / (between.length + 1);
    let cursor = start + gap;
    for (const itemIndex of between) {
      const rect = items[itemIndex]!.rect;
      const delta = cursor - rect[axis];
      if (delta !== 0) {
        offsets.set(itemIndex, axis === "x" ? { x: delta, y: 0 } : { x: 0, y: delta });
      }
      cursor += rect[size] + gap;
    }
  }
  return offsets;
}

function mergeAlignRects(rects: readonly AlignRect[]): AlignRect {
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function updateSelectedNodes<TNodeData, TEdgeData, TPortType>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeIds: readonly string[],
  position: (node: GraphEditorNode<TNodeData, TPortType>) => { x: number; y: number },
): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType> {
  const selected = new Set(nodeIds);
  const changedNodeIds: string[] = [];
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
      { allowCycles: true, allowMissingDeclaredPorts: true, allowSelfEdges: true },
    ),
    changedNodeIds,
  };
}

function snapCoordinate(value: number, origin: number, size: number): number {
  return normalizePosition(origin + Math.round((value - origin) / size) * size);
}

function normalizePosition(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 1000) / 1000 : 0;
}

function positiveFinite(value: number | undefined): number | undefined {
  return Number.isFinite(value) && Number(value) > 0 ? Number(value) : undefined;
}

function finiteOr(value: number | undefined, fallback: number): number {
  return Number.isFinite(value) ? Number(value) : fallback;
}
