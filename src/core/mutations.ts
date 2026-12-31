import {
  applyGraphEditorAnnotationChange,
  detachGraphEditorAnnotationsFromMissingTargets,
  followGraphEditorAttachmentsToNodes,
  getGraphEditorAnnotationTargetIds,
  type GraphEditorAnnotationChange,
} from "./annotations";
import { normalizeGraphEditorDocument } from "./document";
import { normalizeGraphEditorSelection } from "./selection";
import type {
  GraphEditorCreateGroupOptions,
  GraphEditorDocument,
  GraphEditorDocumentValidationOptions,
  GraphEditorDuplicateNodeOptions,
  GraphEditorEdge,
  GraphEditorGroup,
  GraphEditorNode,
  GraphEditorSelectionState,
  GraphEditorWireTie,
} from "./types";
import { cloneGraphEditorNode, createUniqueId, orderedUnique } from "./utils";
import {
  applyGraphEditorWireTieChange,
  normalizeGraphEditorWireTies,
  type GraphEditorWireTieChange,
} from "./wire-ties";

export function addGraphEditorNode<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  node: GraphEditorNode<TNodeData, TPortType>,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  if (document.nodes.some((candidate) => candidate.id === node.id)) {
    throw new Error(`Duplicate graph node id: ${node.id}`);
  }
  return normalizeGraphEditorDocument(
    { ...document, nodes: [...document.nodes, node] },
    validationOptions,
  );
}

export function updateGraphEditorNode<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeId: string,
  patch: Partial<GraphEditorNode<TNodeData, TPortType>>,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  return normalizeGraphEditorDocument(
    {
      ...document,
      nodes: document.nodes.map((node) =>
        node.id === nodeId ? { ...node, ...patch, id: node.id } : node,
      ),
    },
    validationOptions,
  );
}

export function removeGraphEditorNode<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeId: string,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const edges = document.edges.filter(
    (edge) => edge.sourceNodeId !== nodeId && edge.targetNodeId !== nodeId,
  );
  return normalizeGraphEditorDocument(
    withDetachedAnnotations({
      ...document,
      nodes: document.nodes.filter((node) => node.id !== nodeId),
      edges,
      wireTies: pruneGraphEditorWireTies(document.wireTies, edges),
      groups: (document.groups ?? []).flatMap((group) => {
        const nodeIds = group.nodeIds.filter((id) => id !== nodeId);
        return nodeIds.length > 0 ? [{ ...group, nodeIds }] : [];
      }),
    }),
    validationOptions,
  );
}

/**
 * Notes attached to a node or group that is gone stay where they are, free-standing (#218), so a
 * removal never deletes a note's text and never leaves a dangling attachment.
 */
function withDetachedAnnotations<TDocument extends GraphEditorDocument<any, any, any>>(
  document: TDocument,
): TDocument {
  const annotations = detachGraphEditorAnnotationsFromMissingTargets(
    document.annotations,
    getGraphEditorAnnotationTargetIds(document),
  );
  return annotations === document.annotations ? document : { ...document, annotations };
}

export function moveGraphEditorNode<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeId: string,
  position: { x: number; y: number },
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  return updateGraphEditorNode(document, nodeId, position, validationOptions);
}

export function addGraphEditorEdge<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  edge: GraphEditorEdge<TEdgeData>,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  if (document.edges.some((candidate) => candidate.id === edge.id)) {
    throw new Error(`Duplicate graph edge id: ${edge.id}`);
  }
  return normalizeGraphEditorDocument(
    { ...document, edges: [...document.edges, edge] },
    validationOptions,
  );
}

export function updateGraphEditorEdge<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  edgeId: string,
  patch: Partial<GraphEditorEdge<TEdgeData>>,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  return normalizeGraphEditorDocument(
    {
      ...document,
      edges: document.edges.map((edge) =>
        edge.id === edgeId ? { ...edge, ...patch, id: edge.id } : edge,
      ),
    },
    validationOptions,
  );
}

export function removeGraphEditorEdge<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  edgeId: string,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const edges = document.edges.filter((edge) => edge.id !== edgeId);
  return normalizeGraphEditorDocument(
    {
      ...document,
      edges,
      wireTies: pruneGraphEditorWireTies(document.wireTies, edges),
    },
    validationOptions,
  );
}

/** Drops tie members whose Edge is gone, so removing Edges never leaves a dangling reference. */
function pruneGraphEditorWireTies<TEdgeData>(
  wireTies: GraphEditorWireTie[] | undefined,
  edges: readonly GraphEditorEdge<TEdgeData>[],
) {
  return wireTies === undefined
    ? undefined
    : normalizeGraphEditorWireTies(wireTies, new Set(edges.map((edge) => edge.id)));
}

/** Applies one wire-tie change (create, extend, move, remove, untie) to a document. */
export function changeGraphEditorWireTies<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  change: GraphEditorWireTieChange,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const wireTies = applyGraphEditorWireTieChange(
    document.wireTies,
    change,
    new Set(document.edges.map((edge) => edge.id)),
  );
  if (wireTies === document.wireTies || (wireTies.length === 0 && !document.wireTies?.length)) {
    return document;
  }
  return normalizeGraphEditorDocument({ ...document, wireTies }, validationOptions);
}

/** Applies one note change (create, edit, move, resize, attach, remove) to a document (#218). */
export function changeGraphEditorAnnotations<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  change: GraphEditorAnnotationChange,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const annotations = applyGraphEditorAnnotationChange(
    document.annotations,
    change,
    getGraphEditorAnnotationTargetIds(document),
  );
  if (
    annotations === document.annotations ||
    (annotations.length === 0 && !document.annotations?.length)
  ) {
    return document;
  }
  return normalizeGraphEditorDocument({ ...document, annotations }, validationOptions);
}

export function duplicateGraphEditorNode<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  nodeId: string,
  options: GraphEditorDuplicateNodeOptions = {},
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const node = document.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) {
    return document;
  }
  const existingIds = new Set(document.nodes.map((candidate) => candidate.id));
  const id =
    options.createId?.(nodeId, existingIds) ?? createUniqueId(`${nodeId}-copy`, existingIds);
  return addGraphEditorNode(
    document,
    {
      ...cloneGraphEditorNode(node),
      id,
      label: `${node.label} Copy`,
      x: node.x + (options.offsetX ?? 48),
      y: node.y + (options.offsetY ?? 48),
    },
    validationOptions,
  );
}

export function createGraphEditorGroup<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  options: GraphEditorCreateGroupOptions,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const existingIds = new Set((document.groups ?? []).map((group) => group.id));
  const nodeIds = orderedUnique(
    document.nodes.map((node) => node.id),
    options.nodeIds,
  );
  if (nodeIds.length < 1) {
    return document;
  }
  const group: GraphEditorGroup = {
    id:
      options.id && !existingIds.has(options.id)
        ? options.id
        : createUniqueId("group", existingIds),
    label: options.label ?? "Group",
    nodeIds,
  };
  // A node belongs to one group, so grouping moves it (#233). A group that loses members and is
  // left with fewer than two is dropped; a group that loses none stays as it is.
  const movedNodeIds = new Set(nodeIds);
  const groups = (document.groups ?? []).flatMap((current) => {
    const remaining = current.nodeIds.filter((nodeId) => !movedNodeIds.has(nodeId));
    if (remaining.length === current.nodeIds.length) {
      return [current];
    }
    return remaining.length < 2 ? [] : [{ ...current, nodeIds: remaining }];
  });
  return normalizeGraphEditorDocument(
    withDetachedAnnotations({ ...document, groups: [...groups, group] }),
    validationOptions,
  );
}

export function updateGraphEditorGroup<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  groupId: string,
  patch: Partial<GraphEditorGroup>,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const groups: GraphEditorGroup[] = [];
  for (const group of document.groups ?? []) {
    groups.push(group.id === groupId ? { ...group, ...patch, id: group.id } : group);
  }

  return normalizeGraphEditorDocument(
    {
      ...document,
      groups,
    },
    validationOptions,
  );
}

export function moveGraphEditorGroup<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  groupId: string,
  delta: { x: number; y: number },
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const group = document.groups?.find((candidate) => candidate.id === groupId);
  if (!group) {
    return document;
  }
  const nodeIds = new Set(group.nodeIds);
  const nodes = document.nodes.map((node) =>
    nodeIds.has(node.id) ? { ...node, x: node.x + delta.x, y: node.y + delta.y } : node,
  );
  // A tie whose members all start and end inside the group moves with it, and so do notes
  // attached to the group or to its members (#218).
  return normalizeGraphEditorDocument(
    followGraphEditorAttachmentsToNodes({ ...document, nodes }, document.nodes),
    validationOptions,
  );
}

export function ungroupGraphEditorGroup<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  groupId: string,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  return normalizeGraphEditorDocument(
    withDetachedAnnotations({
      ...document,
      groups: (document.groups ?? []).filter((group) => group.id !== groupId),
    }),
    validationOptions,
  );
}

/**
 * Splits Edges by what removing these nodes and Edges does to them: an Edge goes when it is named
 * or when one of its ends goes. `removeGraphEditorSelection` and `GraphCanvas`, which has node
 * and Edge lists instead of a document, both remove by this rule.
 */
export function partitionGraphEditorEdgesForRemoval<
  TEdge extends Pick<GraphEditorEdge, "id" | "sourceNodeId" | "targetNodeId">,
>(
  edges: readonly TEdge[],
  removal: { nodeIds: ReadonlySet<string>; edgeIds: ReadonlySet<string> },
) {
  const kept: TEdge[] = [];
  const removed: TEdge[] = [];
  for (const edge of edges) {
    const goes =
      removal.edgeIds.has(edge.id) ||
      removal.nodeIds.has(edge.sourceNodeId) ||
      removal.nodeIds.has(edge.targetNodeId);
    (goes ? removed : kept).push(edge);
  }
  return { kept, removed };
}

export function removeGraphEditorSelection<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  selection: GraphEditorSelectionState,
  validationOptions: GraphEditorDocumentValidationOptions = {},
) {
  const normalized = normalizeGraphEditorSelection(document, selection);
  const nodeIds = new Set(normalized.nodeIds);
  const edgeIds = new Set(normalized.edgeIds);
  const groupIds = new Set(normalized.groupIds ?? []);
  const edges = partitionGraphEditorEdgesForRemoval(document.edges, { nodeIds, edgeIds }).kept;
  return normalizeGraphEditorDocument(
    withDetachedAnnotations({
      ...document,
      nodes: document.nodes.filter((node) => !nodeIds.has(node.id)),
      edges,
      wireTies: pruneGraphEditorWireTies(document.wireTies, edges),
      groups: (document.groups ?? [])
        .filter((group) => !groupIds.has(group.id))
        .flatMap((group) => {
          const selectedNodeIds = group.nodeIds.filter((id) => !nodeIds.has(id));
          return selectedNodeIds.length > 0 ? [{ ...group, nodeIds: selectedNodeIds }] : [];
        }),
    }),
    validationOptions,
  );
}
