import { getGraphEditorGroupBounds } from "./bounds";
import type {
  GraphEditorBounds,
  GraphEditorDocument,
  GraphEditorGroup,
  GraphEditorSelectionState,
} from "./types";

/**
 * Collapsed visual groups (#162).
 *
 * A group's `minimized` flag is its collapse state: presentation metadata persisted with the
 * document, like node positions or wire ties. Collapsing never adds, removes or rewires a node or
 * an Edge, and never turns a group into a subgraph: the projection below only decides what a
 * renderer draws. Every consumer (canvas, minimap, fit view, hosts) reads the same projection.
 */

/** Width of a collapsed group card. */
export const graphEditorCollapsedGroupWidth = 240;
/** Height of a collapsed group card's header (toggle, title and member count). */
export const graphEditorCollapsedGroupHeaderHeight = 44;
/** Height of one boundary port row on a collapsed group card. */
export const graphEditorCollapsedGroupPortRowHeight = 26;
/** Space below the last boundary port row. */
export const graphEditorCollapsedGroupPaddingBottom = 8;
/** Padding around member bounds that forms an expanded group frame (and places a card). */
export const graphEditorGroupFramePadding = 24;

type CollapseNode = {
  id: string;
  label?: string;
  inputs?: ReadonlyArray<{ id: string; label?: string }>;
  outputs?: ReadonlyArray<{ id: string; label?: string }>;
};

type CollapseEdge = {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
};

type CollapseGroup = Pick<GraphEditorGroup, "id" | "label" | "nodeIds" | "minimized">;

/** The structural document shape the projection reads; GraphCanvas props satisfy it too. */
export type GraphEditorGroupCollapseDocument = {
  nodes: readonly CollapseNode[];
  edges: readonly CollapseEdge[];
  groups?: readonly CollapseGroup[];
};

/**
 * One boundary port of a collapsed group: a member port that has at least one Edge crossing the
 * group boundary. Edges keep their identity and endpoints; a renderer draws them to `point`.
 */
export type GraphEditorCollapsedGroupPort = {
  /** Stable id: `${direction}:${nodeId}:${portId}`. */
  id: string;
  direction: "input" | "output";
  nodeId: string;
  portId: string;
  nodeLabel: string;
  portLabel: string;
  /** Crossing Edges at this port, in document order. */
  edgeIds: string[];
  /** Anchor on the card's left (input) or right (output) side, in graph coordinates. */
  point: { x: number; y: number };
};

export type GraphEditorCollapsedGroup = {
  groupId: string;
  label: string;
  /** The card: deterministic from member geometry, at the expanded frame's top-left corner. */
  bounds: GraphEditorBounds;
  /** The frame the group would draw expanded (member bounds plus padding). */
  expandedBounds: GraphEditorBounds;
  /** Members the card stands for (existing, not hidden by the host), in group order. */
  nodeIds: string[];
  /** Edges with both endpoints in this group: hidden while collapsed. */
  internalEdgeIds: string[];
  /** Edges entering the group (target inside, source outside), in document order. */
  incomingEdgeIds: string[];
  /** Edges leaving the group (source inside, target outside), in document order. */
  outgoingEdgeIds: string[];
  /** Boundary ports: inputs first, then outputs, each in member then port order. */
  ports: GraphEditorCollapsedGroupPort[];
};

export type GraphEditorGroupCollapseProjection = {
  /** Collapsed groups that draw a card, in document order. */
  groups: GraphEditorCollapsedGroup[];
  groupById: ReadonlyMap<string, GraphEditorCollapsedGroup>;
  /** The collapsed group that hides each member node. */
  groupIdByNodeId: ReadonlyMap<string, string>;
  /** Member nodes a renderer must not draw. */
  hiddenNodeIds: ReadonlySet<string>;
  /** Internal Edges a renderer must not draw. */
  hiddenEdgeIds: ReadonlySet<string>;
  /** Boundary ports of every card, in card order. */
  ports: GraphEditorCollapsedGroupPort[];
};

export type GraphEditorGroupCollapseOptions = {
  /** Bounds of a node as drawn; members' bounds place the card. */
  getNodeBounds: (node: CollapseNode) => GraphEditorBounds;
  /** Nodes the host already hides: they neither place a card nor count as members. */
  hiddenNodeIds?: readonly string[];
  /** Frame padding around member bounds. Defaults to `graphEditorGroupFramePadding`. */
  padding?: number;
};

/** Whether a group is collapsed (`minimized: true`). */
export function isGraphEditorGroupCollapsed(group: Pick<GraphEditorGroup, "minimized">): boolean {
  return group.minimized === true;
}

/** Whether any group of the document is collapsed; cheap, so renderers can skip the projection. */
export function hasGraphEditorCollapsedGroups(groups: readonly CollapseGroup[] | undefined) {
  return groups?.some(isGraphEditorGroupCollapsed) ?? false;
}

/**
 * Sets the collapse state of `groupIds`. Expanding removes the flag, so a document that was never
 * collapsed and one collapsed then expanded serialize identically. Returns the same document when
 * nothing changes. Nodes, Edges, wire ties and every other field are untouched.
 */
export function setGraphEditorGroupsCollapsed<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  groupIds: readonly string[],
  collapsed: boolean,
): GraphEditorDocument<TNodeData, TEdgeData, TPortType> {
  const targets = new Set(groupIds);
  let changed = false;
  const groups: GraphEditorGroup[] = [];
  for (const group of document.groups ?? []) {
    if (!targets.has(group.id) || isGraphEditorGroupCollapsed(group) === collapsed) {
      groups.push(group);
      continue;
    }
    changed = true;
    const { minimized: _minimized, ...expanded } = group;
    groups.push(collapsed ? { ...expanded, minimized: true } : expanded);
  }
  return changed ? { ...document, groups } : document;
}

/**
 * The groups a collapse (`collapsed: true`) or expand command acts on for a selection: selected
 * groups and the groups holding selected nodes, whose state would change, in document order.
 */
export function getGraphEditorGroupCollapseTargets(
  document: Pick<GraphEditorGroupCollapseDocument, "groups">,
  selection: GraphEditorSelectionState,
  collapsed: boolean,
): string[] {
  const groupIds = new Set(selection.groupIds ?? []);
  const nodeIds = new Set(selection.nodeIds);
  return (document.groups ?? []).flatMap((group) =>
    isGraphEditorGroupCollapsed(group) !== collapsed &&
    group.nodeIds.length > 0 &&
    (groupIds.has(group.id) || group.nodeIds.some((nodeId) => nodeIds.has(nodeId)))
      ? [group.id]
      : [],
  );
}

/** Collapsed groups that hide any of `nodeIds`, in document order: the groups to expand to reveal them. */
export function getGraphEditorCollapsedGroupIdsForNodes(
  document: Pick<GraphEditorGroupCollapseDocument, "groups">,
  nodeIds: readonly string[],
): string[] {
  if (nodeIds.length === 0) {
    return [];
  }
  const wanted = new Set(nodeIds);
  const claimed = new Set<string>();
  const groupIds: string[] = [];
  for (const group of document.groups ?? []) {
    let hides = false;
    for (const nodeId of group.nodeIds) {
      if (claimed.has(nodeId)) continue;
      claimed.add(nodeId);
      if (isGraphEditorGroupCollapsed(group) && wanted.has(nodeId)) hides = true;
    }
    if (hides) groupIds.push(group.id);
  }
  return groupIds;
}

/** Height of a collapsed group card with `portCount` boundary port rows. */
export function getGraphEditorCollapsedGroupHeight(portCount: number) {
  return (
    graphEditorCollapsedGroupHeaderHeight +
    portCount * graphEditorCollapsedGroupPortRowHeight +
    (portCount > 0 ? graphEditorCollapsedGroupPaddingBottom : 0)
  );
}

const emptyProjection: GraphEditorGroupCollapseProjection = {
  groups: [],
  groupById: new Map(),
  groupIdByNodeId: new Map(),
  hiddenNodeIds: new Set(),
  hiddenEdgeIds: new Set(),
  ports: [],
};

/**
 * What a renderer draws for the document's collapsed groups: a card per collapsed group with
 * members, the members and internal Edges it hides, and a boundary port for every member port
 * whose Edges cross the boundary. Pure and deterministic: equal input gives equal output.
 *
 * - The card sits at the top-left corner of the frame the group would draw expanded, so expand
 *   and collapse fold in place, and moving the members moves the card.
 * - An Edge between two collapsed groups attaches to a boundary port of each.
 * - A node in several groups belongs to the first group that lists it.
 * - A collapsed group without visible members (empty, or all members hidden by the host) draws
 *   no card and hides nothing.
 */
export function getGraphEditorGroupCollapseProjection(
  document: GraphEditorGroupCollapseDocument,
  options: GraphEditorGroupCollapseOptions,
): GraphEditorGroupCollapseProjection {
  if (!hasGraphEditorCollapsedGroups(document.groups)) {
    return emptyProjection;
  }
  const padding = options.padding ?? graphEditorGroupFramePadding;
  const nodeById = new Map(document.nodes.map((node) => [node.id, node] as const));
  const collapsedGroups = getCollapsedGroupsWithOwnedMembers(document.groups ?? []);
  const frames = getGraphEditorGroupBounds(
    { nodes: document.nodes, edges: [], groups: collapsedGroups } as unknown as GraphEditorDocument,
    options.getNodeBounds as never,
    { padding, hiddenNodeIds: options.hiddenNodeIds },
  );

  const groupIdByNodeId = new Map<string, string>();
  const drafts = new Map<
    string,
    {
      group: CollapseGroup;
      frame: GraphEditorBounds;
      nodeIds: string[];
      internalEdgeIds: string[];
      incomingEdgeIds: string[];
      outgoingEdgeIds: string[];
      ports: Map<string, Omit<GraphEditorCollapsedGroupPort, "point">>;
    }
  >();
  const groupById = new Map(collapsedGroups.map((group) => [group.id, group] as const));
  for (const frame of frames) {
    const group = groupById.get(frame.groupId)!;
    for (const nodeId of frame.nodeIds) groupIdByNodeId.set(nodeId, group.id);
    drafts.set(group.id, {
      group,
      frame: frame.bounds,
      nodeIds: frame.nodeIds,
      internalEdgeIds: [],
      incomingEdgeIds: [],
      outgoingEdgeIds: [],
      ports: new Map(),
    });
  }
  if (drafts.size === 0) {
    return emptyProjection;
  }

  const hiddenEdgeIds = new Set<string>();
  const addPort = (
    draft: NonNullable<ReturnType<typeof drafts.get>>,
    direction: "input" | "output",
    nodeId: string,
    portId: string,
    edgeId: string,
  ) => {
    const id = `${direction}:${nodeId}:${portId}`;
    const existing = draft.ports.get(id);
    if (existing) {
      existing.edgeIds.push(edgeId);
      return;
    }
    const node = nodeById.get(nodeId);
    const port = (direction === "input" ? node?.inputs : node?.outputs)?.find(
      (candidate) => candidate.id === portId,
    );
    draft.ports.set(id, {
      id,
      direction,
      nodeId,
      portId,
      nodeLabel: node?.label || nodeId,
      portLabel: port?.label || portId,
      edgeIds: [edgeId],
    });
  };
  for (const edge of document.edges) {
    const sourceGroupId = groupIdByNodeId.get(edge.sourceNodeId);
    const targetGroupId = groupIdByNodeId.get(edge.targetNodeId);
    if (!sourceGroupId && !targetGroupId) continue;
    if (sourceGroupId && sourceGroupId === targetGroupId) {
      drafts.get(sourceGroupId)!.internalEdgeIds.push(edge.id);
      hiddenEdgeIds.add(edge.id);
      continue;
    }
    if (sourceGroupId) {
      const draft = drafts.get(sourceGroupId)!;
      draft.outgoingEdgeIds.push(edge.id);
      addPort(draft, "output", edge.sourceNodeId, edge.sourcePortId, edge.id);
    }
    if (targetGroupId) {
      const draft = drafts.get(targetGroupId)!;
      draft.incomingEdgeIds.push(edge.id);
      addPort(draft, "input", edge.targetNodeId, edge.targetPortId, edge.id);
    }
  }

  const groups: GraphEditorCollapsedGroup[] = [];
  const ports: GraphEditorCollapsedGroupPort[] = [];
  for (const draft of drafts.values()) {
    const memberOrder = new Map(draft.nodeIds.map((nodeId, index) => [nodeId, index] as const));
    const portOrder = (port: Omit<GraphEditorCollapsedGroupPort, "point">) => {
      const node = nodeById.get(port.nodeId);
      const declared = (port.direction === "input" ? node?.inputs : node?.outputs) ?? [];
      const index = declared.findIndex((candidate) => candidate.id === port.portId);
      return index === -1 ? declared.length : index;
    };
    const sorted = [...draft.ports.values()].sort(
      (left, right) =>
        (left.direction === right.direction ? 0 : left.direction === "input" ? -1 : 1) ||
        memberOrder.get(left.nodeId)! - memberOrder.get(right.nodeId)! ||
        portOrder(left) - portOrder(right) ||
        // Undeclared ports keep a stable order by id.
        (left.portId < right.portId ? -1 : left.portId > right.portId ? 1 : 0),
    );
    const bounds = {
      x: draft.frame.x,
      y: draft.frame.y,
      width: graphEditorCollapsedGroupWidth,
      height: getGraphEditorCollapsedGroupHeight(sorted.length),
    };
    const groupPorts = sorted.map((port, row) => ({
      id: port.id,
      direction: port.direction,
      nodeId: port.nodeId,
      portId: port.portId,
      nodeLabel: port.nodeLabel,
      portLabel: port.portLabel,
      edgeIds: port.edgeIds,
      point: {
        x: port.direction === "input" ? bounds.x : bounds.x + bounds.width,
        y:
          bounds.y +
          graphEditorCollapsedGroupHeaderHeight +
          row * graphEditorCollapsedGroupPortRowHeight +
          graphEditorCollapsedGroupPortRowHeight / 2,
      },
    }));
    ports.push(...groupPorts);
    groups.push({
      groupId: draft.group.id,
      label: draft.group.label,
      bounds,
      expandedBounds: draft.frame,
      nodeIds: draft.nodeIds,
      internalEdgeIds: draft.internalEdgeIds,
      incomingEdgeIds: draft.incomingEdgeIds,
      outgoingEdgeIds: draft.outgoingEdgeIds,
      ports: groupPorts,
    });
  }

  return {
    groups,
    groupById: new Map(groups.map((group) => [group.groupId, group] as const)),
    groupIdByNodeId,
    hiddenNodeIds: new Set(groupIdByNodeId.keys()),
    hiddenEdgeIds,
    ports,
  };
}

/** Collapsed groups whose `nodeIds` keep only the members they own (first listing group wins). */
function getCollapsedGroupsWithOwnedMembers(groups: readonly CollapseGroup[]): CollapseGroup[] {
  const ownerByNodeId = new Map<string, string>();
  for (const group of groups) {
    for (const nodeId of group.nodeIds) {
      if (!ownerByNodeId.has(nodeId)) ownerByNodeId.set(nodeId, group.id);
    }
  }
  return groups.flatMap((group) =>
    isGraphEditorGroupCollapsed(group)
      ? [{ ...group, nodeIds: group.nodeIds.filter((id) => ownerByNodeId.get(id) === group.id) }]
      : [],
  );
}

/**
 * Which nodes and Edges collapsed groups hide, without geometry: the same membership
 * `getGraphEditorGroupCollapseProjection` uses, for headless consumers such as selection folding
 * or commands.
 */
export function getGraphEditorCollapsedGroupMembership(
  document: GraphEditorGroupCollapseDocument,
  hiddenNodeIds: readonly string[] = [],
): Pick<GraphEditorGroupCollapseProjection, "groupIdByNodeId" | "hiddenNodeIds" | "hiddenEdgeIds"> {
  if (!hasGraphEditorCollapsedGroups(document.groups)) {
    return emptyProjection;
  }
  const existing = new Set(document.nodes.map((node) => node.id));
  const hostHidden = new Set(hiddenNodeIds);
  const groupIdByNodeId = new Map<string, string>();
  for (const group of getCollapsedGroupsWithOwnedMembers(document.groups ?? [])) {
    for (const nodeId of group.nodeIds) {
      if (existing.has(nodeId) && !hostHidden.has(nodeId)) groupIdByNodeId.set(nodeId, group.id);
    }
  }
  const hiddenEdgeIds = new Set<string>();
  for (const edge of document.edges) {
    const groupId = groupIdByNodeId.get(edge.sourceNodeId);
    if (groupId && groupId === groupIdByNodeId.get(edge.targetNodeId)) hiddenEdgeIds.add(edge.id);
  }
  return { groupIdByNodeId, hiddenNodeIds: new Set(groupIdByNodeId.keys()), hiddenEdgeIds };
}

/**
 * The selection a user can act on while groups are collapsed: a selected hidden member is
 * replaced by its collapsed group, and selected internal Edges are dropped, so no command edits
 * something that is not drawn. Returns the same selection when nothing is hidden.
 */
export function foldGraphEditorSelectionIntoCollapsedGroups(
  selection: GraphEditorSelectionState,
  projection: Pick<GraphEditorGroupCollapseProjection, "groupIdByNodeId" | "hiddenEdgeIds">,
): GraphEditorSelectionState {
  if (projection.groupIdByNodeId.size === 0) {
    return selection;
  }
  const hidesNode = selection.nodeIds.some((id) => projection.groupIdByNodeId.has(id));
  const hidesEdge = selection.edgeIds.some((id) => projection.hiddenEdgeIds.has(id));
  if (!hidesNode && !hidesEdge) {
    return selection;
  }
  const groupIds = [...(selection.groupIds ?? [])];
  const nodeIds: string[] = [];
  for (const nodeId of selection.nodeIds) {
    const groupId = projection.groupIdByNodeId.get(nodeId);
    if (!groupId) {
      nodeIds.push(nodeId);
    } else if (!groupIds.includes(groupId)) {
      groupIds.push(groupId);
    }
  }
  const edgeIds = selection.edgeIds.filter((id) => !projection.hiddenEdgeIds.has(id));
  const primary = selection.primary;
  const primaryGroupId =
    primary?.type === "node" ? projection.groupIdByNodeId.get(primary.id) : undefined;
  const nextPrimary =
    primaryGroupId !== undefined
      ? ({ type: "group", id: primaryGroupId } as const)
      : primary?.type === "edge" && projection.hiddenEdgeIds.has(primary.id)
        ? groupIds.length > 0
          ? ({ type: "group", id: groupIds.at(-1)! } as const)
          : undefined
        : primary;
  return {
    nodeIds,
    edgeIds,
    ...(groupIds.length > 0 ? { groupIds } : {}),
    ...(nextPrimary ? { primary: nextPrimary } : {}),
  };
}

/**
 * Plain-language summary of a collapsed group for assistive technology and tooltips, for example
 * "3 nodes; 2 incoming and 1 outgoing connection; 4 internal connections hidden".
 */
export function describeGraphEditorCollapsedGroup(
  group: Pick<
    GraphEditorCollapsedGroup,
    "nodeIds" | "incomingEdgeIds" | "outgoingEdgeIds" | "internalEdgeIds"
  >,
): string {
  const count = (value: number, singular: string, plural = `${singular}s`) =>
    `${value} ${value === 1 ? singular : plural}`;
  const parts = [count(group.nodeIds.length, "node")];
  const incoming = group.incomingEdgeIds.length;
  const outgoing = group.outgoingEdgeIds.length;
  parts.push(
    incoming + outgoing === 0
      ? "no outside connections"
      : `${incoming} incoming and ${count(outgoing, "outgoing connection")}`,
  );
  if (group.internalEdgeIds.length > 0) {
    parts.push(`${count(group.internalEdgeIds.length, "internal connection")} hidden`);
  }
  return parts.join("; ");
}
