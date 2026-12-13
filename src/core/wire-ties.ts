import type { GraphEditorEdge, GraphEditorNode, GraphEditorWireTie } from "./types";
import { createUniqueId, isRecord } from "./utils";

/**
 * One change to a document's wire ties. Every tie edit (canvas gesture, keyboard, command or
 * replayed operation) is expressed as one of these, so a completed edit is one operation.
 *
 * - `create`: a new tie; its members leave any tie they were in.
 * - `extend`: adds members to an existing tie (they leave their previous tie).
 * - `move`: moves a tie to graph coordinates `x`/`y`.
 * - `remove`: deletes ties; their member Edges are untouched.
 * - `untie`: removes Edges from whatever tie holds them; Edges are untouched.
 */
export type GraphEditorWireTieChange =
  | { type: "create"; tie: GraphEditorWireTie }
  | { type: "extend"; tieId: string; edgeIds: string[] }
  | { type: "move"; tieId: string; x: number; y: number }
  | { type: "remove"; tieIds: string[] }
  | { type: "untie"; edgeIds: string[] };

const emptyWireTies: GraphEditorWireTie[] = [];

/**
 * Canonical wire ties for a set of existing Edge ids: invalid entries and duplicate tie ids are
 * dropped, ids are trimmed, members that are not existing Edges (or already claimed by an earlier
 * tie) are dropped, and ties left without members disappear. Order is preserved, so the result is
 * deterministic for equal input.
 */
export function normalizeGraphEditorWireTies(
  value: unknown,
  edgeIds: ReadonlySet<string>,
): GraphEditorWireTie[] {
  if (!Array.isArray(value) || value.length === 0) {
    return emptyWireTies;
  }
  const seenTieIds = new Set<string>();
  const claimedEdgeIds = new Set<string>();
  const ties: GraphEditorWireTie[] = [];
  for (const candidate of value) {
    if (!isRecord(candidate) || typeof candidate.id !== "string") {
      continue;
    }
    const id = candidate.id.trim();
    if (
      !id ||
      seenTieIds.has(id) ||
      !Number.isFinite(candidate.x) ||
      !Number.isFinite(candidate.y)
    ) {
      continue;
    }
    const members: string[] = [];
    for (const edgeId of Array.isArray(candidate.edgeIds) ? candidate.edgeIds : []) {
      const memberId = typeof edgeId === "string" ? edgeId.trim() : "";
      if (memberId && edgeIds.has(memberId) && !claimedEdgeIds.has(memberId)) {
        claimedEdgeIds.add(memberId);
        members.push(memberId);
      }
    }
    if (members.length === 0) {
      continue;
    }
    seenTieIds.add(id);
    ties.push({
      ...candidate,
      id,
      edgeIds: members,
      x: Number(candidate.x),
      y: Number(candidate.y),
    });
  }
  return ties;
}

/**
 * Applies one change to a tie list and returns the next list (the same array when nothing
 * changes). With `edgeIds`, the result is also normalized against those existing Edges, so a
 * change can never introduce a dangling reference.
 */
export function applyGraphEditorWireTieChange(
  ties: readonly GraphEditorWireTie[] | undefined,
  change: GraphEditorWireTieChange,
  edgeIds?: ReadonlySet<string>,
): GraphEditorWireTie[] {
  const current = (ties ?? emptyWireTies) as GraphEditorWireTie[];
  const next = applyChange(current, change);
  if (next === current) {
    return current;
  }
  return edgeIds ? normalizeGraphEditorWireTies(next, edgeIds) : next;
}

function applyChange(ties: GraphEditorWireTie[], change: GraphEditorWireTieChange) {
  switch (change.type) {
    case "create": {
      const members = uniqueIds(change.tie.edgeIds);
      if (members.length === 0) {
        return ties;
      }
      const memberSet = new Set(members);
      const existingIds = new Set(ties.map((tie) => tie.id));
      const id = createUniqueId(change.tie.id.trim() || "wire-tie", existingIds);
      return [
        ...withoutEdges(ties, memberSet),
        { ...change.tie, id, edgeIds: members, x: change.tie.x, y: change.tie.y },
      ];
    }
    case "extend": {
      const target = ties.find((tie) => tie.id === change.tieId);
      if (!target) {
        return ties;
      }
      const added = uniqueIds(change.edgeIds).filter((edgeId) => !target.edgeIds.includes(edgeId));
      if (added.length === 0) {
        return ties;
      }
      const next = [...withoutEdges(ties, new Set(added), target.id)];
      const index = next.findIndex((tie) => tie.id === target.id);
      next[index] = { ...target, edgeIds: [...target.edgeIds, ...added] };
      return next;
    }
    case "move": {
      if (!Number.isFinite(change.x) || !Number.isFinite(change.y)) {
        return ties;
      }
      let changed = false;
      const next = ties.map((tie) => {
        if (tie.id !== change.tieId || (tie.x === change.x && tie.y === change.y)) {
          return tie;
        }
        changed = true;
        return { ...tie, x: change.x, y: change.y };
      });
      return changed ? next : ties;
    }
    case "remove": {
      const removed = new Set(change.tieIds);
      const next = ties.filter((tie) => !removed.has(tie.id));
      return next.length === ties.length ? ties : next;
    }
    case "untie": {
      const next = withoutEdges(ties, new Set(change.edgeIds));
      return next;
    }
    default:
      return ties;
  }
}

/** Removes `edgeIds` from every tie except `keepTieId`; ties left empty disappear. */
function withoutEdges(
  ties: GraphEditorWireTie[],
  edgeIds: ReadonlySet<string>,
  keepTieId?: string,
): GraphEditorWireTie[] {
  let changed = false;
  const next = ties.flatMap((tie) => {
    if (tie.id === keepTieId || !tie.edgeIds.some((edgeId) => edgeIds.has(edgeId))) {
      return [tie];
    }
    changed = true;
    const remaining = tie.edgeIds.filter((edgeId) => !edgeIds.has(edgeId));
    return remaining.length > 0 ? [{ ...tie, edgeIds: remaining }] : [];
  });
  return changed ? next : ties;
}

function uniqueIds(ids: readonly string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of ids) {
    const trimmed = typeof id === "string" ? id.trim() : "";
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

/** A new tie id that no tie in `ties` uses: `wire-tie`, then `wire-tie-2`, ... */
export function createGraphEditorWireTieId(ties: readonly GraphEditorWireTie[] | undefined) {
  return createUniqueId("wire-tie", new Set((ties ?? []).map((tie) => tie.id)));
}

/** The tie holding each tied Edge. */
export function getGraphEditorWireTieByEdgeId(
  ties: readonly GraphEditorWireTie[] | undefined,
): ReadonlyMap<string, GraphEditorWireTie> {
  const byEdgeId = new Map<string, GraphEditorWireTie>();
  for (const tie of ties ?? emptyWireTies) {
    for (const edgeId of tie.edgeIds) {
      if (!byEdgeId.has(edgeId)) {
        byEdgeId.set(edgeId, tie);
      }
    }
  }
  return byEdgeId;
}

/**
 * The change that ties the given Edges, for a "tie selected connections" command: when the Edges
 * already tied are all in one tie, the others join it (it keeps its id and position); otherwise a
 * new tie is created at `position`. Returns null when there is nothing to change.
 */
export function planGraphEditorWireTieForEdges(
  ties: readonly GraphEditorWireTie[] | undefined,
  edgeIds: readonly string[],
  position: { x: number; y: number },
  id = createGraphEditorWireTieId(ties),
): GraphEditorWireTieChange | null {
  const members = uniqueIds(edgeIds);
  if (members.length === 0) {
    return null;
  }
  const byEdgeId = getGraphEditorWireTieByEdgeId(ties);
  const holdingTieIds = new Set(members.flatMap((edgeId) => byEdgeId.get(edgeId)?.id ?? []));
  if (holdingTieIds.size === 1) {
    const [tieId] = holdingTieIds as Set<string>;
    const untied = members.filter((edgeId) => !byEdgeId.has(edgeId));
    return untied.length > 0 ? { type: "extend", tieId: tieId!, edgeIds: untied } : null;
  }
  return { type: "create", tie: { id, edgeIds: members, x: position.x, y: position.y } };
}

/**
 * Keeps ties attached to moved nodes. `rigid` (node and group drags) translates a tie only when
 * every endpoint node of every member moved by the same offset, so a tie never drifts while one
 * endpoint moves. `average` (automatic layout) translates each tie by the mean offset of its
 * members' endpoint nodes. Returns `ties` itself when no tie moves.
 */
export function followGraphEditorWireTiesToNodes<TNodeData, TEdgeData, TPortType>(
  ties: readonly GraphEditorWireTie[] | undefined,
  edges: readonly GraphEditorEdge<TEdgeData>[],
  previousNodes: readonly GraphEditorNode<TNodeData, TPortType>[],
  nextNodes: readonly GraphEditorNode<TNodeData, TPortType>[],
  mode: "rigid" | "average" = "rigid",
): GraphEditorWireTie[] | undefined {
  if (!ties || ties.length === 0 || previousNodes === nextNodes) {
    return ties as GraphEditorWireTie[] | undefined;
  }
  const previousById = new Map(previousNodes.map((node) => [node.id, node] as const));
  const deltaByNodeId = new Map<string, { x: number; y: number }>();
  for (const node of nextNodes) {
    const previous = previousById.get(node.id);
    if (previous && (previous.x !== node.x || previous.y !== node.y)) {
      deltaByNodeId.set(node.id, { x: node.x - previous.x, y: node.y - previous.y });
    }
  }
  if (deltaByNodeId.size === 0) {
    return ties as GraphEditorWireTie[];
  }
  const edgeById = new Map(edges.map((edge) => [edge.id, edge] as const));
  let changed = false;
  const next = ties.map((tie) => {
    const nodeIds = new Set<string>();
    for (const edgeId of tie.edgeIds) {
      const edge = edgeById.get(edgeId);
      if (edge) {
        nodeIds.add(edge.sourceNodeId);
        nodeIds.add(edge.targetNodeId);
      }
    }
    if (nodeIds.size === 0) {
      return tie;
    }
    const deltas = [...nodeIds].map((nodeId) => deltaByNodeId.get(nodeId) ?? { x: 0, y: 0 });
    let delta: { x: number; y: number } | null = null;
    if (mode === "rigid") {
      const first = deltas[0]!;
      delta = deltas.every((candidate) => candidate.x === first.x && candidate.y === first.y)
        ? first
        : null;
    } else {
      delta = {
        x: Math.round(deltas.reduce((sum, candidate) => sum + candidate.x, 0) / deltas.length),
        y: Math.round(deltas.reduce((sum, candidate) => sum + candidate.y, 0) / deltas.length),
      };
    }
    if (!delta || (delta.x === 0 && delta.y === 0)) {
      return tie;
    }
    changed = true;
    return { ...tie, x: tie.x + delta.x, y: tie.y + delta.y };
  });
  return changed ? next : (ties as GraphEditorWireTie[]);
}
