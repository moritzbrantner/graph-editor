// src/core/adapter.ts
function createGraphEditorGraphAdapter() {
  return {
    getNodes: (document) => document.nodes.map(toEditorGraphNode),
    getEdges: (document) => document.edges.map(toEditorGraphEdge),
    getPorts: (node) => [
      ...(node.inputs ?? []).map((port) => toEditorGraphPort(port, "input")),
      ...(node.outputs ?? []).map((port) => toEditorGraphPort(port, "output"))
    ]
  };
}
function toEditorGraphNode(node) {
  return {
    ...node,
    type: node.type ?? node.kind ?? "graph-node"
  };
}
function toEditorGraphEdge(edge) {
  return {
    ...edge,
    sourceId: edge.sourceNodeId,
    targetId: edge.targetNodeId,
    properties: edge
  };
}
function toEditorGraphPort(port, direction) {
  return {
    ...port,
    direction
  };
}

// src/core/utils.ts
import { createUniqueEditorId } from "@moenarch/editor-core/entities";
function cloneGraphEditorNode(node) {
  return structuredCloneIfAvailable(node);
}
function cloneGraphEditorEdge(edge) {
  return structuredCloneIfAvailable(edge);
}
function cloneGraphEditorGroup(group) {
  return structuredCloneIfAvailable(group);
}
function structuredCloneIfAvailable(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}
var createUniqueId = createUniqueEditorId;
function orderedUnique(allowedIds, ids) {
  const requested = new Set(ids);
  const seen = /* @__PURE__ */ new Set();
  return allowedIds.filter((id) => {
    if (!requested.has(id) || seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}
function formatGraphEditorDocumentValidationMessage(diagnostics) {
  return diagnostics.length === 0 ? "Graph document is invalid" : `Graph document is invalid: ${diagnostics.map((diagnostic) => diagnostic.message).join("; ")}`;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function clamp(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(Math.max(value, min), max) : fallback;
}
var emptyIdSet = /* @__PURE__ */ new Set();
function toIdSet(ids) {
  if (!ids) {
    return emptyIdSet;
  }
  return ids instanceof Set ? ids : new Set(ids);
}

// src/core/wire-ties.ts
var emptyWireTies = [];
function normalizeGraphEditorWireTies(value, edgeIds) {
  if (!Array.isArray(value) || value.length === 0) {
    return emptyWireTies;
  }
  const seenTieIds = /* @__PURE__ */ new Set();
  const claimedEdgeIds = /* @__PURE__ */ new Set();
  const ties = [];
  for (const candidate of value) {
    if (!isRecord(candidate) || typeof candidate.id !== "string") {
      continue;
    }
    const id = candidate.id.trim();
    if (!id || seenTieIds.has(id) || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.y)) {
      continue;
    }
    const members = [];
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
      y: Number(candidate.y)
    });
  }
  return ties;
}
function applyGraphEditorWireTieChange(ties, change, edgeIds) {
  const current = ties ?? emptyWireTies;
  const next = applyChange(current, change);
  if (next === current) {
    return current;
  }
  return edgeIds ? normalizeGraphEditorWireTies(next, edgeIds) : next;
}
function applyChange(ties, change) {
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
        { ...change.tie, id, edgeIds: members, x: change.tie.x, y: change.tie.y }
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
        if (tie.id !== change.tieId || tie.x === change.x && tie.y === change.y) {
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
function withoutEdges(ties, edgeIds, keepTieId) {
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
function uniqueIds(ids) {
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const id of ids) {
    const trimmed = typeof id === "string" ? id.trim() : "";
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}
function createGraphEditorWireTieId(ties) {
  return createUniqueId("wire-tie", new Set((ties ?? []).map((tie) => tie.id)));
}
function getGraphEditorWireTieByEdgeId(ties) {
  const byEdgeId = /* @__PURE__ */ new Map();
  for (const tie of ties ?? emptyWireTies) {
    for (const edgeId of tie.edgeIds) {
      if (!byEdgeId.has(edgeId)) {
        byEdgeId.set(edgeId, tie);
      }
    }
  }
  return byEdgeId;
}
function planGraphEditorWireTieForEdges(ties, edgeIds, position, id = createGraphEditorWireTieId(ties)) {
  const members = uniqueIds(edgeIds);
  if (members.length === 0) {
    return null;
  }
  const byEdgeId = getGraphEditorWireTieByEdgeId(ties);
  const holdingTieIds = new Set(members.flatMap((edgeId) => byEdgeId.get(edgeId)?.id ?? []));
  if (holdingTieIds.size === 1) {
    const [tieId] = holdingTieIds;
    const untied = members.filter((edgeId) => !byEdgeId.has(edgeId));
    return untied.length > 0 ? { type: "extend", tieId, edgeIds: untied } : null;
  }
  return { type: "create", tie: { id, edgeIds: members, x: position.x, y: position.y } };
}
function followGraphEditorWireTiesToNodes(ties, edges, previousNodes, nextNodes, mode = "rigid") {
  if (!ties || ties.length === 0 || previousNodes === nextNodes) {
    return ties;
  }
  const previousById = new Map(previousNodes.map((node) => [node.id, node]));
  const deltaByNodeId = /* @__PURE__ */ new Map();
  for (const node of nextNodes) {
    const previous = previousById.get(node.id);
    if (previous && (previous.x !== node.x || previous.y !== node.y)) {
      deltaByNodeId.set(node.id, { x: node.x - previous.x, y: node.y - previous.y });
    }
  }
  if (deltaByNodeId.size === 0) {
    return ties;
  }
  const edgeById = new Map(edges.map((edge) => [edge.id, edge]));
  let changed = false;
  const next = ties.map((tie) => {
    const nodeIds = /* @__PURE__ */ new Set();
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
    let delta = null;
    if (mode === "rigid") {
      const first = deltas[0];
      delta = deltas.every((candidate) => candidate.x === first.x && candidate.y === first.y) ? first : null;
    } else {
      delta = {
        x: Math.round(deltas.reduce((sum, candidate) => sum + candidate.x, 0) / deltas.length),
        y: Math.round(deltas.reduce((sum, candidate) => sum + candidate.y, 0) / deltas.length)
      };
    }
    if (!delta || delta.x === 0 && delta.y === 0) {
      return tie;
    }
    changed = true;
    return { ...tie, x: tie.x + delta.x, y: tie.y + delta.y };
  });
  return changed ? next : ties;
}

// src/core/annotations.ts
var graphEditorAnnotationDefaultSize = { width: 220, height: 120 };
var graphEditorAnnotationMinSize = { width: 120, height: 56 };
var graphEditorAnnotationMaxSize = { width: 2400, height: 1600 };
var graphEditorAnnotationTargetGap = 24;
var emptyAnnotations = [];
function clampGraphEditorAnnotationSize(size) {
  return {
    width: clampDimension(
      size.width,
      graphEditorAnnotationMinSize.width,
      graphEditorAnnotationMaxSize.width,
      graphEditorAnnotationDefaultSize.width
    ),
    height: clampDimension(
      size.height,
      graphEditorAnnotationMinSize.height,
      graphEditorAnnotationMaxSize.height,
      graphEditorAnnotationDefaultSize.height
    )
  };
}
function clampDimension(value, min, max, fallback) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.min(Math.max(Math.round(value), min), max) : fallback;
}
function normalizeTarget(value, targets) {
  if (!isRecord(value) || value.type !== "node" && value.type !== "group") {
    return void 0;
  }
  const id = typeof value.id === "string" ? value.id.trim() : "";
  if (!id) {
    return void 0;
  }
  if (targets && !(value.type === "node" ? targets.nodeIds : targets.groupIds).has(id)) {
    return void 0;
  }
  return { type: value.type, id };
}
function normalizeGraphEditorAnnotations(value, targets) {
  if (!Array.isArray(value) || value.length === 0) {
    return emptyAnnotations;
  }
  const seen = /* @__PURE__ */ new Set();
  const annotations = [];
  for (const candidate of value) {
    if (!isRecord(candidate) || typeof candidate.id !== "string") {
      continue;
    }
    const id = candidate.id.trim();
    if (!id || seen.has(id) || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.y)) {
      continue;
    }
    seen.add(id);
    const { attachedTo, ...rest } = candidate;
    const target = normalizeTarget(attachedTo, targets);
    annotations.push({
      ...rest,
      id,
      text: typeof candidate.text === "string" ? candidate.text : "",
      x: Number(candidate.x),
      y: Number(candidate.y),
      ...clampGraphEditorAnnotationSize(candidate),
      ...target ? { attachedTo: target } : {}
    });
  }
  return annotations;
}
function applyGraphEditorAnnotationChange(annotations, change, targets) {
  const current = annotations ?? emptyAnnotations;
  const next = applyChange2(current, change, targets);
  if (next === current) {
    return current;
  }
  return targets ? normalizeGraphEditorAnnotations(next, targets) : next;
}
function applyChange2(annotations, change, targets) {
  switch (change.type) {
    case "create": {
      const [annotation] = normalizeGraphEditorAnnotations([change.annotation], targets);
      if (!annotation) {
        return annotations;
      }
      const id = createUniqueId(annotation.id, new Set(annotations.map((note) => note.id)));
      return [...annotations, { ...annotation, id }];
    }
    case "edit":
      return updateAnnotation(
        annotations,
        change.annotationId,
        (note) => typeof change.text === "string" && note.text !== change.text ? { ...note, text: change.text } : note
      );
    case "move":
      return updateAnnotation(
        annotations,
        change.annotationId,
        (note) => Number.isFinite(change.x) && Number.isFinite(change.y) && (note.x !== change.x || note.y !== change.y) ? { ...note, x: change.x, y: change.y } : note
      );
    case "resize":
      return updateAnnotation(annotations, change.annotationId, (note) => {
        const size = clampGraphEditorAnnotationSize({
          width: Number.isFinite(change.width) ? change.width : note.width,
          height: Number.isFinite(change.height) ? change.height : note.height
        });
        return size.width === note.width && size.height === note.height ? note : { ...note, ...size };
      });
    case "attach":
      return updateAnnotation(annotations, change.annotationId, (note) => {
        if (!change.target) {
          if (!note.attachedTo) {
            return note;
          }
          const { attachedTo: _attachedTo, ...rest } = note;
          return rest;
        }
        const target = normalizeTarget(change.target, targets);
        if (!target || note.attachedTo?.type === target.type && note.attachedTo.id === target.id) {
          return note;
        }
        return { ...note, attachedTo: target };
      });
    case "remove": {
      const removed = new Set(change.annotationIds);
      const next = annotations.filter((note) => !removed.has(note.id));
      return next.length === annotations.length ? annotations : next;
    }
    default:
      return annotations;
  }
}
function updateAnnotation(annotations, annotationId, update) {
  let changed = false;
  const next = annotations.map((note) => {
    if (note.id !== annotationId) {
      return note;
    }
    const updated = update(note);
    changed ||= updated !== note;
    return updated;
  });
  return changed ? next : annotations;
}
function createGraphEditorAnnotationId(annotations) {
  return createUniqueId("note", new Set((annotations ?? []).map((note) => note.id)));
}
function getGraphEditorAnnotationTargetIds(document) {
  return {
    nodeIds: new Set(document.nodes.map((node) => node.id)),
    groupIds: new Set((document.groups ?? []).map((group) => group.id))
  };
}
function detachGraphEditorAnnotationsFromMissingTargets(annotations, targets) {
  if (!annotations || annotations.length === 0) {
    return annotations;
  }
  let changed = false;
  const next = annotations.map((note) => {
    const target = note.attachedTo;
    if (!target || (target.type === "node" ? targets.nodeIds : targets.groupIds).has(target.id)) {
      return note;
    }
    changed = true;
    const { attachedTo: _attachedTo, ...rest } = note;
    return rest;
  });
  return changed ? next : annotations;
}
function followGraphEditorAnnotationsToNodes(annotations, groups, previousNodes, nextNodes, mode = "rigid") {
  if (!annotations || annotations.length === 0 || previousNodes === nextNodes || !annotations.some((note) => note.attachedTo)) {
    return annotations;
  }
  const previousById = new Map(previousNodes.map((node) => [node.id, node]));
  const deltaByNodeId = /* @__PURE__ */ new Map();
  for (const node of nextNodes) {
    const previous = previousById.get(node.id);
    if (previous && (previous.x !== node.x || previous.y !== node.y)) {
      deltaByNodeId.set(node.id, { x: node.x - previous.x, y: node.y - previous.y });
    }
  }
  if (deltaByNodeId.size === 0) {
    return annotations;
  }
  const groupById = new Map((groups ?? []).map((group) => [group.id, group]));
  let changed = false;
  const next = annotations.map((note) => {
    const target = note.attachedTo;
    if (!target) {
      return note;
    }
    let delta = null;
    if (target.type === "node") {
      delta = deltaByNodeId.get(target.id) ?? null;
    } else {
      const memberIds = (groupById.get(target.id)?.nodeIds ?? []).filter(
        (nodeId) => previousById.has(nodeId)
      );
      if (memberIds.length > 0) {
        const deltas = memberIds.map((nodeId) => deltaByNodeId.get(nodeId) ?? { x: 0, y: 0 });
        if (mode === "rigid") {
          const first = deltas[0];
          delta = deltas.every((candidate) => candidate.x === first.x && candidate.y === first.y) ? first : null;
        } else {
          delta = {
            x: Math.round(deltas.reduce((sum, candidate) => sum + candidate.x, 0) / deltas.length),
            y: Math.round(deltas.reduce((sum, candidate) => sum + candidate.y, 0) / deltas.length)
          };
        }
      }
    }
    if (!delta || delta.x === 0 && delta.y === 0) {
      return note;
    }
    changed = true;
    return { ...note, x: note.x + delta.x, y: note.y + delta.y };
  });
  return changed ? next : annotations;
}
function followGraphEditorAttachmentsToNodes(document, previousNodes, mode = "rigid") {
  const wireTies = followGraphEditorWireTiesToNodes(
    document.wireTies,
    document.edges,
    previousNodes,
    document.nodes,
    mode
  );
  const annotations = followGraphEditorAnnotationsToNodes(
    document.annotations,
    document.groups,
    previousNodes,
    document.nodes,
    mode
  );
  if (wireTies === document.wireTies && annotations === document.annotations) {
    return document;
  }
  return {
    ...document,
    ...wireTies === document.wireTies ? {} : { wireTies },
    ...annotations === document.annotations ? {} : { annotations }
  };
}
function getGraphEditorAnnotationBounds(annotation) {
  return { x: annotation.x, y: annotation.y, width: annotation.width, height: annotation.height };
}
function createGraphEditorAnnotation(annotations, options = {}) {
  const size = clampGraphEditorAnnotationSize({ width: options.width, height: options.height });
  let x = 0;
  let y = 0;
  if (options.targetBounds) {
    x = options.targetBounds.x + options.targetBounds.width + graphEditorAnnotationTargetGap;
    y = options.targetBounds.y;
  } else if (options.visibleBounds) {
    x = options.visibleBounds.x + (options.visibleBounds.width - size.width) / 2;
    y = options.visibleBounds.y + (options.visibleBounds.height - size.height) / 2;
  }
  x = Math.round(x);
  y = Math.round(y);
  const taken = new Set((annotations ?? []).map((note) => `${note.x},${note.y}`));
  for (let step = 0; step < 50 && taken.has(`${x},${y}`); step += 1) {
    x += graphEditorAnnotationTargetGap;
    y += graphEditorAnnotationTargetGap;
  }
  return {
    id: options.id ?? createGraphEditorAnnotationId(annotations),
    text: options.text ?? "",
    x,
    y,
    ...size,
    ...options.target ? { attachedTo: { ...options.target } } : {}
  };
}
function getGraphEditorAnnotationTitle(annotation, maxLength = 80) {
  const line = annotation.text.split(/\r?\n/).map((candidate) => candidate.trim()).find(Boolean) ?? "";
  return line.length > maxLength ? `${line.slice(0, maxLength - 1)}\u2026` : line;
}

// src/core/bounds.ts
function getGraphEditorGroupBounds(document, getNodeBounds, options = {}) {
  const padding = options.padding ?? 24;
  const hiddenNodeIds = new Set(options.hiddenNodeIds ?? []);
  const nodeById = new Map(document.nodes.map((node) => [node.id, node]));
  return (document.groups ?? []).flatMap((group) => {
    const boxes = group.nodeIds.flatMap((nodeId) => {
      const node = nodeById.get(nodeId);
      return node && !hiddenNodeIds.has(node.id) ? [getNodeBounds(node)] : [];
    });
    if (boxes.length === 0) {
      return [];
    }
    return [
      {
        groupId: group.id,
        nodeIds: group.nodeIds.filter(
          (nodeId) => nodeById.has(nodeId) && !hiddenNodeIds.has(nodeId)
        ),
        bounds: expandGraphEditorBounds(mergeGraphEditorBounds(boxes), padding)
      }
    ];
  });
}
function graphEditorBoundsContainPoint(bounds, point) {
  return point.x >= bounds.x && point.x <= bounds.x + bounds.width && point.y >= bounds.y && point.y <= bounds.y + bounds.height;
}
function graphEditorBoundsIntersect(left, right) {
  return left.x <= right.x + right.width && left.x + left.width >= right.x && left.y <= right.y + right.height && left.y + left.height >= right.y;
}
function normalizeGraphEditorBounds(bounds) {
  const x = bounds.width < 0 ? bounds.x + bounds.width : bounds.x;
  const y = bounds.height < 0 ? bounds.y + bounds.height : bounds.y;
  return {
    x,
    y,
    width: Math.abs(bounds.width),
    height: Math.abs(bounds.height)
  };
}
function mergeGraphEditorBounds(bounds) {
  const minX = Math.min(...bounds.map((box) => box.x));
  const minY = Math.min(...bounds.map((box) => box.y));
  const maxX = Math.max(...bounds.map((box) => box.x + box.width));
  const maxY = Math.max(...bounds.map((box) => box.y + box.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
function expandGraphEditorBounds(bounds, padding) {
  return {
    x: bounds.x - padding,
    y: bounds.y - padding,
    width: bounds.width + padding * 2,
    height: bounds.height + padding * 2
  };
}

// src/core/constants.ts
var graphEditorClipboardFormat = "@moritzbrantner/graph-editor/clipboard";
var graphEditorClipboardVersion = 1;
var graphEditorDocumentFormat = "@moritzbrantner/graph-editor/document";
var graphEditorSchemaVersion = 1;

// src/core/document.ts
import { createEditorViewportState } from "@moenarch/editor-core/viewport";

// src/core/document-io.ts
import {
  EditorJsonParseError
} from "@moenarch/editor-core/serialization";

// src/core/selection.ts
import {
  createEditorEntitySelection,
  getEditorSelectedEntityIds,
  getEditorSelectionPrimaryEntityId,
  normalizeEditorSelection
} from "@moenarch/editor-core/selection";
function normalizeGraphEditorSelection(document, selection) {
  const requested = graphEditorSelectionToEditorSelection(selection);
  const requestedIds = new Set(getEditorSelectedEntityIds(requested));
  const existingIds = /* @__PURE__ */ new Set();
  if (requestedIds.size > 0) {
    for (const entities of [document.nodes, document.edges, document.groups ?? []]) {
      for (const { id } of entities) {
        if (requestedIds.has(id)) {
          existingIds.add(id);
        }
      }
    }
  }
  const editorSelection = normalizeEditorSelection(requested, (id) => existingIds.has(id));
  const selectedIds = new Set(getEditorSelectedEntityIds(editorSelection));
  const nodeIds = selectedInDocumentOrder(document.nodes, selectedIds);
  const edgeIds = selectedInDocumentOrder(document.edges, selectedIds);
  const groupIds = selectedInDocumentOrder(document.groups ?? [], selectedIds);
  const primaryId = getEditorSelectionPrimaryEntityId(editorSelection);
  const primary = primaryId && nodeIds.includes(primaryId) ? { type: "node", id: primaryId } : primaryId && edgeIds.includes(primaryId) ? { type: "edge", id: primaryId } : primaryId && groupIds.includes(primaryId) ? { type: "group", id: primaryId } : groupIds.length > 0 ? { type: "group", id: groupIds.at(-1) } : nodeIds.length > 0 ? { type: "node", id: nodeIds.at(-1) } : edgeIds.length > 0 ? { type: "edge", id: edgeIds.at(-1) } : void 0;
  return {
    nodeIds,
    edgeIds,
    ...groupIds.length > 0 ? { groupIds } : {},
    ...primary ? { primary } : {}
  };
}
function selectedInDocumentOrder(entities, selectedIds) {
  const ids = [];
  if (selectedIds.size === 0) {
    return ids;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const { id } of entities) {
    if (selectedIds.has(id) && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}
function clearGraphEditorSelection() {
  return { nodeIds: [], edgeIds: [] };
}
function replaceGraphEditorSelection(document, item) {
  if (!item) {
    return clearGraphEditorSelection();
  }
  return normalizeGraphEditorSelection(document, {
    nodeIds: item.type === "node" ? [item.id] : [],
    edgeIds: item.type === "edge" ? [item.id] : [],
    groupIds: item.type === "group" ? [item.id] : [],
    primary: item
  });
}
function updateGraphEditorSelection(document, selection, item, mode = "replace") {
  if (mode === "replace") {
    return replaceGraphEditorSelection(document, item);
  }
  const normalized = normalizeGraphEditorSelection(document, selection);
  const nodeIds = new Set(normalized.nodeIds);
  const edgeIds = new Set(normalized.edgeIds);
  const groupIds = new Set(normalized.groupIds ?? []);
  const selectedSet = item.type === "node" ? nodeIds : item.type === "edge" ? edgeIds : groupIds;
  const selected = selectedSet.has(item.id);
  if (mode === "toggle" && selected) {
    selectedSet.delete(item.id);
  } else {
    selectedSet.add(item.id);
  }
  return normalizeGraphEditorSelection(document, {
    nodeIds: [...nodeIds],
    edgeIds: [...edgeIds],
    groupIds: [...groupIds],
    primary: selected && mode === "toggle" ? normalized.primary : item
  });
}
function getGraphEditorSelectionFromBounds(document, bounds, items, options = {}) {
  return selectGraphEditorItemsFromBoundsHits(
    document,
    items.filter((item) => graphEditorBoundsIntersect(bounds, item.bounds)),
    options
  );
}
function selectGraphEditorItemsFromBoundsHits(document, hits, options = {}) {
  const base = options.mode === "toggle" || options.mode === "extend" ? normalizeGraphEditorSelection(document, options.selection ?? clearGraphEditorSelection()) : clearGraphEditorSelection();
  if (hits.length === 0) {
    return normalizeGraphEditorSelection(document, base);
  }
  const extended = normalizeGraphEditorSelection(document, {
    nodeIds: [...base.nodeIds, ...hits.flatMap((hit) => hit.type === "node" ? [hit.id] : [])],
    edgeIds: [...base.edgeIds, ...hits.flatMap((hit) => hit.type === "edge" ? [hit.id] : [])],
    groupIds: [
      ...base.groupIds ?? [],
      ...hits.flatMap((hit) => hit.type === "group" ? [hit.id] : [])
    ],
    primary: hits.at(-1)
  });
  return normalizeGraphEditorSelection(document, extended);
}
function getGraphEditorSelectionFromSpatialIndex(document, bounds, index, options = {}) {
  const normalized = normalizeGraphEditorBounds(bounds);
  const excluded = toIdSet(options.excludeNodeIds);
  const hits = [];
  for (const nodeId of index.query(normalized)) {
    if (!excluded.has(nodeId)) {
      hits.push({ type: "node", id: nodeId });
    }
  }
  for (const item of options.items ?? []) {
    if (graphEditorBoundsIntersect(normalized, item.bounds)) {
      hits.push({ type: item.type, id: item.id });
    }
  }
  return selectGraphEditorItemsFromBoundsHits(document, hits, options);
}
function graphEditorSelectionToEditorSelection(selection) {
  if (!selection) {
    return { kind: "empty" };
  }
  const anchorId = selection.primary?.id ?? selection.groupIds?.at(-1) ?? selection.nodeIds.at(-1) ?? selection.edgeIds.at(-1);
  return createEditorEntitySelection(
    [...selection.nodeIds, ...selection.edgeIds, ...selection.groupIds ?? []],
    anchorId
  );
}
function editorSelectionToGraphEditorSelection(document, selection) {
  const selectedIds = new Set(getEditorSelectedEntityIds(selection ?? null));
  return normalizeGraphEditorSelection(document, {
    nodeIds: document.nodes.map((node) => node.id).filter((id) => selectedIds.has(id)),
    edgeIds: document.edges.map((edge) => edge.id).filter((id) => selectedIds.has(id)),
    groupIds: (document.groups ?? []).map((group) => group.id).filter((id) => selectedIds.has(id)),
    primary: getGraphEditorPrimarySelectionItem(document, selection ?? null) ?? void 0
  });
}
function getGraphEditorPrimarySelectionItem(document, selection) {
  const primaryId = getEditorSelectionPrimaryEntityId(selection);
  if (!primaryId) {
    return null;
  }
  if (document.nodes.some((node) => node.id === primaryId)) {
    return { type: "node", id: primaryId };
  }
  if (document.edges.some((edge) => edge.id === primaryId)) {
    return { type: "edge", id: primaryId };
  }
  if ((document.groups ?? []).some((group) => group.id === primaryId)) {
    return { type: "group", id: primaryId };
  }
  return null;
}

// src/core/mutations.ts
function addGraphEditorNode(document, node, validationOptions = {}) {
  if (document.nodes.some((candidate) => candidate.id === node.id)) {
    throw new Error(`Duplicate graph node id: ${node.id}`);
  }
  return normalizeGraphEditorDocument(
    { ...document, nodes: [...document.nodes, node] },
    validationOptions
  );
}
function updateGraphEditorNode(document, nodeId, patch, validationOptions = {}) {
  return normalizeGraphEditorDocument(
    {
      ...document,
      nodes: document.nodes.map(
        (node) => node.id === nodeId ? { ...node, ...patch, id: node.id } : node
      )
    },
    validationOptions
  );
}
function removeGraphEditorNode(document, nodeId, validationOptions = {}) {
  const edges = document.edges.filter(
    (edge) => edge.sourceNodeId !== nodeId && edge.targetNodeId !== nodeId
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
      })
    }),
    validationOptions
  );
}
function withDetachedAnnotations(document) {
  const annotations = detachGraphEditorAnnotationsFromMissingTargets(
    document.annotations,
    getGraphEditorAnnotationTargetIds(document)
  );
  return annotations === document.annotations ? document : { ...document, annotations };
}
function moveGraphEditorNode(document, nodeId, position, validationOptions = {}) {
  return updateGraphEditorNode(document, nodeId, position, validationOptions);
}
function addGraphEditorEdge(document, edge, validationOptions = {}) {
  if (document.edges.some((candidate) => candidate.id === edge.id)) {
    throw new Error(`Duplicate graph edge id: ${edge.id}`);
  }
  return normalizeGraphEditorDocument(
    { ...document, edges: [...document.edges, edge] },
    validationOptions
  );
}
function updateGraphEditorEdge(document, edgeId, patch, validationOptions = {}) {
  return normalizeGraphEditorDocument(
    {
      ...document,
      edges: document.edges.map(
        (edge) => edge.id === edgeId ? { ...edge, ...patch, id: edge.id } : edge
      )
    },
    validationOptions
  );
}
function removeGraphEditorEdge(document, edgeId, validationOptions = {}) {
  const edges = document.edges.filter((edge) => edge.id !== edgeId);
  return normalizeGraphEditorDocument(
    {
      ...document,
      edges,
      wireTies: pruneGraphEditorWireTies(document.wireTies, edges)
    },
    validationOptions
  );
}
function pruneGraphEditorWireTies(wireTies, edges) {
  return wireTies === void 0 ? void 0 : normalizeGraphEditorWireTies(wireTies, new Set(edges.map((edge) => edge.id)));
}
function changeGraphEditorWireTies(document, change, validationOptions = {}) {
  const wireTies = applyGraphEditorWireTieChange(
    document.wireTies,
    change,
    new Set(document.edges.map((edge) => edge.id))
  );
  if (wireTies === document.wireTies || wireTies.length === 0 && !document.wireTies?.length) {
    return document;
  }
  return normalizeGraphEditorDocument({ ...document, wireTies }, validationOptions);
}
function changeGraphEditorAnnotations(document, change, validationOptions = {}) {
  const annotations = applyGraphEditorAnnotationChange(
    document.annotations,
    change,
    getGraphEditorAnnotationTargetIds(document)
  );
  if (annotations === document.annotations || annotations.length === 0 && !document.annotations?.length) {
    return document;
  }
  return normalizeGraphEditorDocument({ ...document, annotations }, validationOptions);
}
function duplicateGraphEditorNode(document, nodeId, options = {}, validationOptions = {}) {
  const node = document.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) {
    return document;
  }
  const existingIds = new Set(document.nodes.map((candidate) => candidate.id));
  const id = options.createId?.(nodeId, existingIds) ?? createUniqueId(`${nodeId}-copy`, existingIds);
  return addGraphEditorNode(
    document,
    {
      ...cloneGraphEditorNode(node),
      id,
      label: `${node.label} Copy`,
      x: node.x + (options.offsetX ?? 48),
      y: node.y + (options.offsetY ?? 48)
    },
    validationOptions
  );
}
function createGraphEditorGroup(document, options, validationOptions = {}) {
  const existingIds = new Set((document.groups ?? []).map((group2) => group2.id));
  const nodeIds = orderedUnique(
    document.nodes.map((node) => node.id),
    options.nodeIds
  );
  if (nodeIds.length < 1) {
    return document;
  }
  const group = {
    id: options.id && !existingIds.has(options.id) ? options.id : createUniqueId("group", existingIds),
    label: options.label ?? "Group",
    nodeIds
  };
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
    validationOptions
  );
}
function updateGraphEditorGroup(document, groupId, patch, validationOptions = {}) {
  const groups = [];
  for (const group of document.groups ?? []) {
    groups.push(group.id === groupId ? { ...group, ...patch, id: group.id } : group);
  }
  return normalizeGraphEditorDocument(
    {
      ...document,
      groups
    },
    validationOptions
  );
}
function moveGraphEditorGroup(document, groupId, delta, validationOptions = {}) {
  const group = document.groups?.find((candidate) => candidate.id === groupId);
  if (!group) {
    return document;
  }
  const nodeIds = new Set(group.nodeIds);
  const nodes = document.nodes.map(
    (node) => nodeIds.has(node.id) ? { ...node, x: node.x + delta.x, y: node.y + delta.y } : node
  );
  return normalizeGraphEditorDocument(
    followGraphEditorAttachmentsToNodes({ ...document, nodes }, document.nodes),
    validationOptions
  );
}
function ungroupGraphEditorGroup(document, groupId, validationOptions = {}) {
  return normalizeGraphEditorDocument(
    withDetachedAnnotations({
      ...document,
      groups: (document.groups ?? []).filter((group) => group.id !== groupId)
    }),
    validationOptions
  );
}
function partitionGraphEditorEdgesForRemoval(edges, removal) {
  const kept = [];
  const removed = [];
  for (const edge of edges) {
    const goes = removal.edgeIds.has(edge.id) || removal.nodeIds.has(edge.sourceNodeId) || removal.nodeIds.has(edge.targetNodeId);
    (goes ? removed : kept).push(edge);
  }
  return { kept, removed };
}
function removeGraphEditorSelection(document, selection, validationOptions = {}) {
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
      groups: (document.groups ?? []).filter((group) => !groupIds.has(group.id)).flatMap((group) => {
        const selectedNodeIds = group.nodeIds.filter((id) => !nodeIds.has(id));
        return selectedNodeIds.length > 0 ? [{ ...group, nodeIds: selectedNodeIds }] : [];
      })
    }),
    validationOptions
  );
}

// src/core/context.ts
function createGraphEditorDocumentContext(document) {
  const nodeById = /* @__PURE__ */ new Map();
  const edgeById = /* @__PURE__ */ new Map();
  const adjacencyByNodeId = /* @__PURE__ */ new Map();
  const incomingEdgesByNodeId = /* @__PURE__ */ new Map();
  const outgoingEdgesByNodeId = /* @__PURE__ */ new Map();
  for (const node of document.nodes) {
    nodeById.set(node.id, node);
    adjacencyByNodeId.set(node.id, []);
    incomingEdgesByNodeId.set(node.id, []);
    outgoingEdgesByNodeId.set(node.id, []);
  }
  for (const edge of document.edges) {
    edgeById.set(edge.id, edge);
    const outgoing = outgoingEdgesByNodeId.get(edge.sourceNodeId);
    const incoming = incomingEdgesByNodeId.get(edge.targetNodeId);
    const adjacent = adjacencyByNodeId.get(edge.sourceNodeId);
    if (outgoing) {
      outgoing.push(edge);
    }
    if (incoming) {
      incoming.push(edge);
    }
    if (adjacent) {
      adjacent.push(edge.targetNodeId);
    }
  }
  const context = {
    nodeById,
    edgeById,
    adjacencyByNodeId,
    incomingEdgesByNodeId,
    outgoingEdgesByNodeId,
    getInputPort(nodeId, portId) {
      return nodeById.get(nodeId)?.inputs?.find((port) => port.id === portId) ?? null;
    },
    getOutputPort(nodeId, portId) {
      return nodeById.get(nodeId)?.outputs?.find((port) => port.id === portId) ?? null;
    },
    getIncomingEdgeToPort(nodeId, portId) {
      return incomingEdgesByNodeId.get(nodeId)?.find((edge) => edge.targetNodeId === nodeId && edge.targetPortId === portId) ?? null;
    },
    canReach(sourceNodeId, targetNodeId) {
      const visited = /* @__PURE__ */ new Set([sourceNodeId]);
      const stack = [sourceNodeId];
      while (stack.length > 0) {
        const nodeId = stack.pop();
        if (nodeId === targetNodeId) {
          return true;
        }
        for (const next of adjacencyByNodeId.get(nodeId) ?? []) {
          if (!visited.has(next)) {
            visited.add(next);
            stack.push(next);
          }
        }
      }
      return false;
    }
  };
  return context;
}
function validateGraphEditorConnection(document, connection, options = {}) {
  const effectiveDocument = options.ignoreEdgeId === void 0 ? document : { ...document, edges: document.edges.filter((edge) => edge.id !== options.ignoreEdgeId) };
  const context = createGraphEditorDocumentContext(effectiveDocument);
  const sourceNode = context.nodeById.get(connection.sourceNodeId);
  const targetNode = context.nodeById.get(connection.targetNodeId);
  if (!sourceNode || !targetNode) {
    return { valid: false, reason: "missing-node" };
  }
  if (!options.allowSelfConnections && connection.sourceNodeId === connection.targetNodeId) {
    return { valid: false, reason: "self-connection" };
  }
  const sourcePort = context.getOutputPort(connection.sourceNodeId, connection.sourcePortId);
  const targetPort = context.getInputPort(connection.targetNodeId, connection.targetPortId);
  if (!sourcePort || !targetPort) {
    return { valid: false, reason: "missing-port" };
  }
  if (!options.allowDuplicateEdges && (context.outgoingEdgesByNodeId.get(connection.sourceNodeId) ?? []).some(
    (edge) => edge.id !== options.ignoreEdgeId && edge.sourcePortId === connection.sourcePortId && edge.targetNodeId === connection.targetNodeId && edge.targetPortId === connection.targetPortId
  )) {
    return { valid: false, reason: "duplicate" };
  }
  if (!options.allowOccupiedInputs && (context.incomingEdgesByNodeId.get(connection.targetNodeId) ?? []).some(
    (edge) => edge.id !== options.ignoreEdgeId && edge.targetPortId === connection.targetPortId
  )) {
    return { valid: false, reason: "input-occupied" };
  }
  if (sourcePort.kind && targetPort.kind && sourcePort.kind !== targetPort.kind) {
    return { valid: false, reason: "kind-mismatch" };
  }
  if (options.arePortsCompatible) {
    const compatible = options.arePortsCompatible(sourcePort, targetPort, context);
    if (typeof compatible === "object") {
      return compatible;
    }
    if (!compatible) {
      return { valid: false, reason: "type-mismatch" };
    }
  }
  if (!options.allowCycles && wouldCreateGraphEditorCycle(effectiveDocument, connection, context)) {
    return { valid: false, reason: "cycle" };
  }
  return { valid: true };
}
function connectGraphEditorNodes(document, connection, options = {}) {
  const { ignoreEdgeId: _ignoreEdgeId, ...appendOptions } = options;
  const validity = validateGraphEditorConnection(document, connection, appendOptions);
  if (!validity.valid) {
    return document;
  }
  return addGraphEditorEdge(document, {
    id: createGraphEditorEdgeId(document, connection),
    ...connection
  });
}
function createGraphEditorEdgeId(document, connection) {
  const existingIds = /* @__PURE__ */ new Set();
  for (const edge of document.edges) {
    existingIds.add(edge.id);
  }
  return createUniqueId(
    `${connection.sourceNodeId}:${connection.sourcePortId}->${connection.targetNodeId}:${connection.targetPortId}`,
    existingIds
  );
}

// src/core/graph.ts
function createGraphEditorGraphIndex(document) {
  const nodes = [];
  const nodeLookup = /* @__PURE__ */ new Map();
  for (let index = 0; index < document.nodes.length; index += 1) {
    const node = document.nodes[index];
    const indexedNode = {
      id: node.id,
      index,
      label: node.label,
      properties: node
    };
    nodes.push(indexedNode);
    nodeLookup.set(indexedNode.id, indexedNode);
  }
  const edges = [];
  const edgeLookup = /* @__PURE__ */ new Map();
  for (let index = 0; index < document.edges.length; index += 1) {
    const edge = document.edges[index];
    if (!nodeLookup.has(edge.sourceNodeId) || !nodeLookup.has(edge.targetNodeId)) {
      continue;
    }
    const indexedEdge = {
      directed: true,
      id: edge.id,
      index,
      source: edge.sourceNodeId,
      target: edge.targetNodeId,
      properties: edge
    };
    edges.push(indexedEdge);
    edgeLookup.set(indexedEdge.id, indexedEdge);
  }
  return {
    getEdgeById(edgeId) {
      return edgeLookup.get(edgeId) ?? null;
    },
    getNodeById(nodeId) {
      return nodeLookup.get(nodeId) ?? null;
    },
    getSubgraph(query) {
      const offset = Math.max(0, Math.trunc(query.offset ?? 0));
      const limit = Math.max(0, Math.trunc(query.limit ?? nodes.length));
      const selectedNodes = nodes.slice(offset, offset + limit);
      const selectedNodeIds = new Set(selectedNodes.map((node) => node.id));
      const selectedEdges = edges.filter(
        (edge) => selectedNodeIds.has(edge.source) && selectedNodeIds.has(edge.target)
      );
      return {
        edges: selectedEdges,
        nodes: selectedNodes,
        summary: {
          edgeCount: selectedEdges.length,
          offset,
          selectedNodeCount: selectedNodes.length,
          totalCount: nodes.length
        }
      };
    }
  };
}
function walkGraph(document, operation) {
  const context = createGraphEditorDocumentContext(document);
  const reverse = operation.kind === "order";
  const adjacency = reverse ? context.incomingEdgesByNodeId : context.outgoingEdgesByNodeId;
  const stack = [];
  const positions = /* @__PURE__ */ new Map();
  function enter(node) {
    positions.set(node.id, stack.length);
    stack.push({ node, edges: adjacency.get(node.id) ?? [], index: 0 });
  }
  for (const root of document.nodes) {
    if (positions.has(root.id)) continue;
    enter(root);
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      if (frame.index === frame.edges.length) {
        stack.pop();
        positions.set(frame.node.id, -1);
        if (operation.kind === "order") operation.nodes.push(frame.node);
        continue;
      }
      const edge = frame.edges[frame.index++];
      const id = reverse ? edge.sourceNodeId : edge.targetNodeId;
      const start = positions.get(id);
      if (start === void 0) {
        const node = context.nodeById.get(id);
        if (node) enter(node);
      } else if (start >= 0) {
        if (operation.kind === "acyclic") return false;
        if (operation.kind === "cycles") {
          const cycle = stack.slice(start).map((step) => step.node.id);
          cycle.push(id);
          operation.paths.push(cycle);
        }
      }
    }
  }
  return true;
}
function detectGraphEditorCycles(document) {
  const cycles = [];
  walkGraph(document, { kind: "cycles", paths: cycles });
  return cycles;
}
function wouldCreateGraphEditorCycle(document, connection, context = createGraphEditorDocumentContext(document)) {
  if (connection.sourceNodeId === connection.targetNodeId) {
    return true;
  }
  return context.canReach(connection.targetNodeId, connection.sourceNodeId);
}
function isGraphEditorDirectedAcyclicGraph(document) {
  return walkGraph(document, { kind: "acyclic" });
}
function topologicallySortGraphEditorNodes(document) {
  const sorted = [];
  walkGraph(document, { kind: "order", nodes: sorted });
  return sorted;
}

// src/core/validation.ts
function validateGraphEditorDocument(value, options = {}) {
  const diagnostics = [];
  if (!isRecord(value)) {
    return [
      {
        code: "invalid-document",
        message: "Graph document must be an object",
        path: "$"
      }
    ];
  }
  if (!Array.isArray(value.nodes)) {
    diagnostics.push({
      code: "invalid-document",
      message: "Graph document nodes must be an array",
      path: "$.nodes"
    });
  }
  if (!Array.isArray(value.edges)) {
    diagnostics.push({
      code: "invalid-document",
      message: "Graph document edges must be an array",
      path: "$.edges"
    });
  }
  if (value.groups !== void 0 && !Array.isArray(value.groups)) {
    diagnostics.push({
      code: "invalid-group",
      message: "Graph document groups must be an array",
      path: "$.groups"
    });
  }
  validateGraphEditorViewport(value.viewport, diagnostics);
  if (!Array.isArray(value.nodes) || !Array.isArray(value.edges)) {
    return diagnostics;
  }
  const nodeIds = /* @__PURE__ */ new Set();
  const canonicalNodeIds = /* @__PURE__ */ new Set();
  const validInputPortIdsByNodeId = /* @__PURE__ */ new Map();
  const validOutputPortIdsByNodeId = /* @__PURE__ */ new Map();
  value.nodes.forEach((node, index) => {
    const path = `$.nodes[${index}]`;
    if (!isRecord(node)) {
      diagnostics.push({ code: "invalid-node", message: "Graph node must be an object", path });
      return;
    }
    const nodeId = typeof node.id === "string" ? node.id : void 0;
    const canonicalNodeId = nodeId?.trim();
    if (!canonicalNodeId) {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node id must be a non-empty string",
        path: `${path}.id`
      });
    } else if (canonicalNodeIds.has(canonicalNodeId)) {
      diagnostics.push({
        code: "duplicate-node-id",
        message: `Duplicate graph node id: ${canonicalNodeId}`,
        path: `${path}.id`,
        nodeId: canonicalNodeId
      });
    } else {
      canonicalNodeIds.add(canonicalNodeId);
    }
    if (nodeId?.trim()) {
      nodeIds.add(nodeId);
      const inputPortIds = validateGraphEditorPorts(
        node.inputs,
        `${path}.inputs`,
        nodeId,
        diagnostics
      );
      const outputPortIds = validateGraphEditorPorts(
        node.outputs,
        `${path}.outputs`,
        nodeId,
        diagnostics
      );
      if (inputPortIds) {
        validInputPortIdsByNodeId.set(nodeId, inputPortIds);
      }
      if (outputPortIds) {
        validOutputPortIdsByNodeId.set(nodeId, outputPortIds);
      }
    } else {
      validateGraphEditorPorts(node.inputs, `${path}.inputs`, nodeId, diagnostics);
      validateGraphEditorPorts(node.outputs, `${path}.outputs`, nodeId, diagnostics);
    }
    if (typeof node.label !== "string") {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node label must be a string",
        path: `${path}.label`,
        nodeId
      });
    }
    if (!Number.isFinite(node.x)) {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node x must be a finite number",
        path: `${path}.x`,
        nodeId
      });
    }
    if (!Number.isFinite(node.y)) {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node y must be a finite number",
        path: `${path}.y`,
        nodeId
      });
    }
  });
  const edgeIds = /* @__PURE__ */ new Set();
  value.edges.forEach((edge, index) => {
    const path = `$.edges[${index}]`;
    if (!isRecord(edge)) {
      diagnostics.push({ code: "invalid-edge", message: "Graph edge must be an object", path });
      return;
    }
    const edgeId = typeof edge.id === "string" ? edge.id : void 0;
    const canonicalEdgeId = edgeId?.trim();
    const sourceNodeId = typeof edge.sourceNodeId === "string" ? edge.sourceNodeId : void 0;
    const targetNodeId = typeof edge.targetNodeId === "string" ? edge.targetNodeId : void 0;
    const sourcePortId = typeof edge.sourcePortId === "string" ? edge.sourcePortId : void 0;
    const targetPortId = typeof edge.targetPortId === "string" ? edge.targetPortId : void 0;
    if (!canonicalEdgeId) {
      diagnostics.push({
        code: "invalid-edge",
        message: "Graph edge id must be a non-empty string",
        path: `${path}.id`
      });
    } else if (edgeIds.has(canonicalEdgeId)) {
      diagnostics.push({
        code: "duplicate-edge-id",
        message: `Duplicate graph edge id: ${canonicalEdgeId}`,
        path: `${path}.id`,
        edgeId: canonicalEdgeId
      });
    } else {
      edgeIds.add(canonicalEdgeId);
    }
    if (!sourceNodeId || !nodeIds.has(sourceNodeId)) {
      diagnostics.push({
        code: "missing-edge-node",
        message: `Graph edge source node is missing: ${sourceNodeId ?? ""}`,
        path: `${path}.sourceNodeId`,
        edgeId,
        sourceNodeId
      });
    }
    if (!targetNodeId || !nodeIds.has(targetNodeId)) {
      diagnostics.push({
        code: "missing-edge-node",
        message: `Graph edge target node is missing: ${targetNodeId ?? ""}`,
        path: `${path}.targetNodeId`,
        edgeId,
        targetNodeId
      });
    }
    if (!sourcePortId?.trim()) {
      diagnostics.push({
        code: "invalid-edge",
        message: "Graph edge source port id must be a non-empty string",
        path: `${path}.sourcePortId`,
        edgeId,
        sourceNodeId,
        sourcePortId
      });
    }
    if (!targetPortId?.trim()) {
      diagnostics.push({
        code: "invalid-edge",
        message: "Graph edge target port id must be a non-empty string",
        path: `${path}.targetPortId`,
        edgeId,
        targetNodeId,
        targetPortId
      });
    }
    if (!options.allowMissingDeclaredPorts && sourceNodeId && nodeIds.has(sourceNodeId)) {
      const validOutputPortIds = validOutputPortIdsByNodeId.get(sourceNodeId);
      if (validOutputPortIds && (!sourcePortId || !validOutputPortIds.has(sourcePortId))) {
        diagnostics.push({
          code: "missing-edge-port",
          message: `Graph edge source port is missing: ${sourcePortId ?? ""}`,
          path: `${path}.sourcePortId`,
          edgeId,
          sourceNodeId,
          sourcePortId
        });
      }
    }
    if (!options.allowMissingDeclaredPorts && targetNodeId && nodeIds.has(targetNodeId)) {
      const validInputPortIds = validInputPortIdsByNodeId.get(targetNodeId);
      if (validInputPortIds && (!targetPortId || !validInputPortIds.has(targetPortId))) {
        diagnostics.push({
          code: "missing-edge-port",
          message: `Graph edge target port is missing: ${targetPortId ?? ""}`,
          path: `${path}.targetPortId`,
          edgeId,
          targetNodeId,
          targetPortId
        });
      }
    }
    if (!options.allowSelfEdges && sourceNodeId && targetNodeId && sourceNodeId === targetNodeId) {
      diagnostics.push({
        code: "self-edge",
        message: `Graph edge cannot connect node to itself: ${sourceNodeId}`,
        path,
        edgeId,
        sourceNodeId,
        targetNodeId
      });
    }
  });
  const groupIds = /* @__PURE__ */ new Set();
  (Array.isArray(value.groups) ? value.groups : []).forEach((group, index) => {
    const path = `$.groups[${index}]`;
    if (!isRecord(group)) {
      diagnostics.push({ code: "invalid-group", message: "Graph group must be an object", path });
      return;
    }
    const groupId = typeof group.id === "string" ? group.id : void 0;
    const canonicalGroupId = groupId?.trim();
    if (!canonicalGroupId) {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group id must be a non-empty string",
        path: `${path}.id`
      });
    } else if (groupIds.has(canonicalGroupId)) {
      diagnostics.push({
        code: "duplicate-group-id",
        message: `Duplicate graph group id: ${canonicalGroupId}`,
        path: `${path}.id`,
        groupId: canonicalGroupId
      });
    } else {
      groupIds.add(canonicalGroupId);
    }
    if (typeof group.label !== "string") {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group label must be a string",
        path: `${path}.label`
      });
    }
    if (group.minimized !== void 0 && typeof group.minimized !== "boolean") {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group minimized (collapse state) must be a boolean",
        path: `${path}.minimized`
      });
    }
    if (!Array.isArray(group.nodeIds)) {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group nodeIds must be an array",
        path: `${path}.nodeIds`
      });
      return;
    }
    const groupNodeIds = /* @__PURE__ */ new Set();
    group.nodeIds.forEach((nodeId, nodeIndex) => {
      if (typeof nodeId !== "string" || !nodeIds.has(nodeId)) {
        diagnostics.push({
          code: "missing-group-node",
          message: `Graph group node is missing: ${String(nodeId)}`,
          path: `${path}.nodeIds[${nodeIndex}]`,
          groupId,
          nodeId: typeof nodeId === "string" ? nodeId : void 0
        });
        return;
      }
      const canonicalNodeId = nodeId.trim();
      if (groupNodeIds.has(canonicalNodeId)) {
        diagnostics.push({
          code: "duplicate-group-node",
          message: `Graph group contains duplicate node: ${canonicalNodeId}`,
          path: `${path}.nodeIds[${nodeIndex}]`,
          groupId,
          nodeId: canonicalNodeId
        });
        return;
      }
      groupNodeIds.add(canonicalNodeId);
    });
  });
  validateGraphEditorWireTies(value.wireTies, edgeIds, diagnostics);
  validateGraphEditorAnnotations(value.annotations, canonicalNodeIds, groupIds, diagnostics);
  if (!options.allowCycles) {
    const cycleDocument = createGraphEditorCycleValidationDocument(value.nodes, value.edges);
    for (const cycle of detectGraphEditorCycles(cycleDocument)) {
      diagnostics.push({
        code: "cycle",
        message: `Graph contains a cycle: ${cycle.join(" -> ")}`,
        path: "$.edges",
        nodeId: cycle[0]
      });
    }
  }
  return diagnostics;
}
function validateGraphEditorWireTies(wireTies, edgeIds, diagnostics) {
  if (wireTies === void 0) {
    return;
  }
  if (!Array.isArray(wireTies)) {
    diagnostics.push({
      code: "invalid-wire-tie",
      message: "Graph document wireTies must be an array",
      path: "$.wireTies"
    });
    return;
  }
  const tieIds = /* @__PURE__ */ new Set();
  const tiedEdgeIds = /* @__PURE__ */ new Set();
  wireTies.forEach((tie, index) => {
    const path = `$.wireTies[${index}]`;
    if (!isRecord(tie)) {
      diagnostics.push({ code: "invalid-wire-tie", message: "Wire tie must be an object", path });
      return;
    }
    const tieId = typeof tie.id === "string" ? tie.id.trim() : "";
    if (!tieId) {
      diagnostics.push({
        code: "invalid-wire-tie",
        message: "Wire tie id must be a non-empty string",
        path: `${path}.id`
      });
    } else if (tieIds.has(tieId)) {
      diagnostics.push({
        code: "duplicate-wire-tie-id",
        message: `Duplicate wire tie id: ${tieId}`,
        path: `${path}.id`,
        wireTieId: tieId
      });
    } else {
      tieIds.add(tieId);
    }
    for (const axis of ["x", "y"]) {
      if (typeof tie[axis] !== "number" || !Number.isFinite(tie[axis])) {
        diagnostics.push({
          code: "invalid-wire-tie",
          message: `Wire tie ${axis} must be a finite number`,
          path: `${path}.${axis}`,
          wireTieId: tieId || void 0
        });
      }
    }
    if (!Array.isArray(tie.edgeIds) || tie.edgeIds.length === 0) {
      diagnostics.push({
        code: "invalid-wire-tie",
        message: "Wire tie edgeIds must be a non-empty array",
        path: `${path}.edgeIds`,
        wireTieId: tieId || void 0
      });
      return;
    }
    tie.edgeIds.forEach((edgeId, edgeIndex) => {
      const memberPath = `${path}.edgeIds[${edgeIndex}]`;
      const canonicalEdgeId = typeof edgeId === "string" ? edgeId.trim() : "";
      if (!canonicalEdgeId || !edgeIds.has(canonicalEdgeId)) {
        diagnostics.push({
          code: "missing-wire-tie-edge",
          message: `Wire tie edge is missing: ${String(edgeId)}`,
          path: memberPath,
          wireTieId: tieId || void 0,
          edgeId: canonicalEdgeId || void 0
        });
        return;
      }
      if (tiedEdgeIds.has(canonicalEdgeId)) {
        diagnostics.push({
          code: "duplicate-wire-tie-edge",
          message: `Edge belongs to more than one wire tie slot: ${canonicalEdgeId}`,
          path: memberPath,
          wireTieId: tieId || void 0,
          edgeId: canonicalEdgeId
        });
        return;
      }
      tiedEdgeIds.add(canonicalEdgeId);
    });
  });
}
function validateGraphEditorAnnotations(annotations, nodeIds, groupIds, diagnostics) {
  if (annotations === void 0) {
    return;
  }
  if (!Array.isArray(annotations)) {
    diagnostics.push({
      code: "invalid-annotation",
      message: "Graph document annotations must be an array",
      path: "$.annotations"
    });
    return;
  }
  const annotationIds = /* @__PURE__ */ new Set();
  annotations.forEach((annotation, index) => {
    const path = `$.annotations[${index}]`;
    if (!isRecord(annotation)) {
      diagnostics.push({ code: "invalid-annotation", message: "Note must be an object", path });
      return;
    }
    const annotationId = typeof annotation.id === "string" ? annotation.id.trim() : "";
    if (!annotationId) {
      diagnostics.push({
        code: "invalid-annotation",
        message: "Note id must be a non-empty string",
        path: `${path}.id`
      });
    } else if (annotationIds.has(annotationId)) {
      diagnostics.push({
        code: "duplicate-annotation-id",
        message: `Duplicate note id: ${annotationId}`,
        path: `${path}.id`,
        annotationId
      });
    } else {
      annotationIds.add(annotationId);
    }
    if (typeof annotation.text !== "string") {
      diagnostics.push({
        code: "invalid-annotation",
        message: "Note text must be a string",
        path: `${path}.text`,
        annotationId: annotationId || void 0
      });
    }
    for (const key of ["x", "y", "width", "height"]) {
      const number = annotation[key];
      if (typeof number !== "number" || !Number.isFinite(number) || (key === "width" || key === "height") && number <= 0) {
        diagnostics.push({
          code: "invalid-annotation",
          message: `Note ${key} must be a ${key === "x" || key === "y" ? "finite" : "positive finite"} number`,
          path: `${path}.${key}`,
          annotationId: annotationId || void 0
        });
      }
    }
    const target = annotation.attachedTo;
    if (target === void 0) {
      return;
    }
    if (!isRecord(target) || target.type !== "node" && target.type !== "group" || typeof target.id !== "string" || !target.id.trim()) {
      diagnostics.push({
        code: "invalid-annotation",
        message: "Note attachedTo must be { type: 'node' | 'group', id }",
        path: `${path}.attachedTo`,
        annotationId: annotationId || void 0
      });
      return;
    }
    const targetId = target.id.trim();
    if (!(target.type === "node" ? nodeIds : groupIds).has(targetId)) {
      diagnostics.push({
        code: "missing-annotation-target",
        message: `Note ${target.type} is missing: ${targetId}`,
        path: `${path}.attachedTo.id`,
        annotationId: annotationId || void 0,
        ...target.type === "node" ? { nodeId: targetId } : { groupId: targetId }
      });
    }
  });
}
function createGraphEditorCycleValidationDocument(nodes, edges) {
  const projectedNodes = [];
  const nodeIds = /* @__PURE__ */ new Set();
  for (const node of nodes) {
    if (!isRecord(node) || typeof node.id !== "string" || !node.id.trim() || nodeIds.has(node.id)) {
      continue;
    }
    nodeIds.add(node.id);
    projectedNodes.push({
      id: node.id,
      label: typeof node.label === "string" ? node.label : "",
      x: Number.isFinite(node.x) ? Number(node.x) : 0,
      y: Number.isFinite(node.y) ? Number(node.y) : 0
    });
  }
  const projectedEdges = [];
  for (const edge of edges) {
    if (!isRecord(edge)) {
      continue;
    }
    const sourceNodeId = typeof edge.sourceNodeId === "string" ? edge.sourceNodeId : void 0;
    const targetNodeId = typeof edge.targetNodeId === "string" ? edge.targetNodeId : void 0;
    if (!sourceNodeId || !targetNodeId || !nodeIds.has(sourceNodeId) || !nodeIds.has(targetNodeId)) {
      continue;
    }
    projectedEdges.push({
      id: typeof edge.id === "string" ? edge.id : "",
      sourceNodeId,
      sourcePortId: typeof edge.sourcePortId === "string" ? edge.sourcePortId : "",
      targetNodeId,
      targetPortId: typeof edge.targetPortId === "string" ? edge.targetPortId : ""
    });
  }
  return { nodes: projectedNodes, edges: projectedEdges };
}
function validateGraphEditorPorts(ports, path, nodeId, diagnostics) {
  if (ports === void 0) {
    return void 0;
  }
  if (!Array.isArray(ports)) {
    diagnostics.push({
      code: "invalid-port",
      message: "Graph node ports must be an array",
      path,
      nodeId
    });
    return /* @__PURE__ */ new Set();
  }
  const portIds = /* @__PURE__ */ new Set();
  const canonicalPortIds = /* @__PURE__ */ new Set();
  ports.forEach((port, index) => {
    const portPath = `${path}[${index}]`;
    if (!isRecord(port)) {
      diagnostics.push({
        code: "invalid-port",
        message: "Graph port must be an object",
        path: portPath,
        nodeId
      });
      return;
    }
    const portId = typeof port.id === "string" ? port.id : void 0;
    const canonicalPortId = portId?.trim();
    if (!canonicalPortId) {
      diagnostics.push({
        code: "invalid-port",
        message: "Graph port id must be a non-empty string",
        path: `${portPath}.id`,
        nodeId
      });
    } else if (canonicalPortIds.has(canonicalPortId)) {
      diagnostics.push({
        code: "duplicate-port-id",
        message: `Duplicate graph port id: ${canonicalPortId}`,
        path: `${portPath}.id`,
        nodeId
      });
    } else {
      canonicalPortIds.add(canonicalPortId);
      portIds.add(portId);
    }
    if (typeof port.label !== "string") {
      diagnostics.push({
        code: "invalid-port",
        message: "Graph port label must be a string",
        path: `${portPath}.label`,
        nodeId
      });
    }
  });
  return portIds;
}
function validateGraphEditorViewport(viewport, diagnostics) {
  if (viewport === void 0) {
    return;
  }
  if (!isRecord(viewport)) {
    diagnostics.push({
      code: "invalid-viewport",
      message: "Graph viewport must be an object",
      path: "$.viewport"
    });
    return;
  }
  for (const field of ["x", "y", "zoom"]) {
    if (!Number.isFinite(viewport[field])) {
      diagnostics.push({
        code: "invalid-viewport",
        message: `Graph viewport ${field} must be a finite number`,
        path: `$.viewport.${field}`
      });
    }
  }
}

// src/core/document-io.ts
var GraphEditorDocumentValidationError = class extends Error {
  name = "GraphEditorDocumentValidationError";
  diagnostics;
  constructor(diagnostics) {
    super(formatGraphEditorDocumentValidationMessage(diagnostics));
    this.diagnostics = diagnostics;
  }
};
function assertGraphEditorDocument(value, options = {}) {
  const diagnostics = validateGraphEditorDocument(value, options);
  if (diagnostics.length > 0) {
    throw new GraphEditorDocumentValidationError(diagnostics);
  }
}
var graphEditorDocumentAdapter = {
  format: graphEditorDocumentFormat,
  schemaVersion: graphEditorSchemaVersion,
  normalize: (document) => normalizeGraphEditorDocument(document),
  read: readGraphEditorDocument,
  validate: (document) => validateGraphEditorDocument(document)
};
function readGraphEditorDocument(input, path = "$") {
  const diagnostics = validateGraphEditorDocument(input);
  if (diagnostics.length > 0) {
    throw new EditorJsonParseError(
      diagnostics.map((diagnostic) => ({
        path: rebaseGraphEditorDiagnosticPath(path, diagnostic.path),
        message: diagnostic.message
      }))
    );
  }
  return input;
}
function rebaseGraphEditorDiagnosticPath(root, diagnosticPath) {
  if (!root || root === "$") {
    return diagnosticPath;
  }
  if (diagnosticPath === "$") {
    return root;
  }
  let suffix = diagnosticPath;
  if (suffix.startsWith("$.")) {
    suffix = suffix.slice(2);
  } else if (suffix.startsWith("$")) {
    suffix = suffix.slice(1);
  }
  if (!suffix) {
    return root;
  }
  return suffix.startsWith("[") ? `${root}${suffix}` : `${root}.${suffix}`;
}

// src/core/document.ts
function normalizeGraphEditorDocument(document, options = {}) {
  const mode = options.mode ?? "strict";
  const diagnostics = validateGraphEditorDocument(document, options);
  if (!isRecord(document) || mode === "strict" && diagnostics.length > 0) {
    throw new GraphEditorDocumentValidationError(diagnostics);
  }
  const seenNodeIds = /* @__PURE__ */ new Set();
  const nodes = Array.isArray(document.nodes) ? document.nodes.flatMap((node) => {
    if (!isRecord(node)) {
      return [];
    }
    const id = String(node.id ?? "").trim();
    if (!id || seenNodeIds.has(id)) {
      return [];
    }
    seenNodeIds.add(id);
    const normalizedNode = {
      ...node,
      id,
      label: typeof node.label === "string" ? node.label : "",
      x: Number.isFinite(node.x) ? Number(node.x) : 0,
      y: Number.isFinite(node.y) ? Number(node.y) : 0
    };
    if (node.inputs !== void 0) {
      normalizedNode.inputs = normalizeGraphEditorPorts(node.inputs);
    } else {
      delete normalizedNode.inputs;
    }
    if (node.outputs !== void 0) {
      normalizedNode.outputs = normalizeGraphEditorPorts(node.outputs);
    } else {
      delete normalizedNode.outputs;
    }
    return [normalizedNode];
  }) : [];
  const nodeIds = new Set(nodes.map((node) => node.id));
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const seenEdgeIds = /* @__PURE__ */ new Set();
  const edges = (Array.isArray(document.edges) ? document.edges : []).flatMap((edge) => {
    if (!isRecord(edge) || typeof edge.id !== "string") {
      return [];
    }
    const id = edge.id.trim();
    const sourceNodeId = typeof edge.sourceNodeId === "string" ? edge.sourceNodeId.trim() : "";
    const targetNodeId = typeof edge.targetNodeId === "string" ? edge.targetNodeId.trim() : "";
    const sourcePortId = typeof edge.sourcePortId === "string" ? edge.sourcePortId.trim() : "";
    const targetPortId = typeof edge.targetPortId === "string" ? edge.targetPortId.trim() : "";
    if (!id || seenEdgeIds.has(id)) {
      return [];
    }
    if (!sourceNodeId || !targetNodeId || !sourcePortId || !targetPortId || !nodeIds.has(sourceNodeId) || !nodeIds.has(targetNodeId) || !options.allowSelfEdges && sourceNodeId === targetNodeId) {
      return [];
    }
    const normalizedEdge = {
      ...edge,
      id,
      sourceNodeId,
      sourcePortId,
      targetNodeId,
      targetPortId
    };
    if (!options.allowMissingDeclaredPorts && !graphEditorEdgeReferencesDeclaredPorts(normalizedEdge, nodeById)) {
      return [];
    }
    seenEdgeIds.add(id);
    return [normalizedEdge];
  });
  const groups = normalizeGraphEditorGroups(document.groups, nodeIds);
  const wireTies = normalizeGraphEditorWireTies(document.wireTies, seenEdgeIds);
  const annotations = normalizeGraphEditorAnnotations(document.annotations, {
    nodeIds,
    groupIds: new Set(groups.map((group) => group.id))
  });
  const normalizedDocument = {
    ...document,
    nodes,
    edges,
    viewport: document.viewport ? {
      ...createEditorViewportState({
        x: Number.isFinite(document.viewport.x) ? document.viewport.x : 0,
        y: Number.isFinite(document.viewport.y) ? document.viewport.y : 0,
        zoom: document.viewport.zoom
      }),
      zoom: clamp(document.viewport.zoom, 0.1, 4, 1)
    } : void 0
  };
  if (groups.length > 0) {
    normalizedDocument.groups = groups;
  } else {
    delete normalizedDocument.groups;
  }
  if (wireTies.length > 0) {
    normalizedDocument.wireTies = wireTies;
  } else {
    delete normalizedDocument.wireTies;
  }
  if (annotations.length > 0) {
    normalizedDocument.annotations = annotations;
  } else {
    delete normalizedDocument.annotations;
  }
  return normalizedDocument;
}
function normalizeGraphEditorPorts(ports) {
  const seenPortIds = /* @__PURE__ */ new Set();
  return (Array.isArray(ports) ? ports : []).flatMap((port) => {
    if (!isRecord(port) || typeof port.id !== "string") {
      return [];
    }
    const id = port.id.trim();
    if (!id || seenPortIds.has(id)) {
      return [];
    }
    seenPortIds.add(id);
    return [
      {
        ...port,
        id,
        label: typeof port.label === "string" ? port.label : ""
      }
    ];
  });
}
function normalizeGraphEditorGroups(groups, nodeIds) {
  const seenGroupIds = /* @__PURE__ */ new Set();
  const seenNodeIds = /* @__PURE__ */ new Set();
  return (Array.isArray(groups) ? groups : []).flatMap((group) => {
    if (!isRecord(group) || typeof group.id !== "string") {
      return [];
    }
    const id = group.id.trim();
    if (!id || seenGroupIds.has(id)) {
      return [];
    }
    const requestedNodeIds = Array.isArray(group.nodeIds) ? group.nodeIds.flatMap(
      (nodeId) => typeof nodeId === "string" && nodeId.trim() ? [nodeId.trim()] : []
    ) : [];
    const groupNodeIds = orderedUnique([...nodeIds], requestedNodeIds).filter(
      (nodeId) => !seenNodeIds.has(nodeId)
    );
    for (const nodeId of groupNodeIds) {
      seenNodeIds.add(nodeId);
    }
    if (groupNodeIds.length === 0) {
      return [];
    }
    seenGroupIds.add(id);
    const { minimized, ...rest } = group;
    return [
      {
        ...rest,
        ...typeof minimized === "boolean" ? { minimized } : {},
        id,
        label: typeof group.label === "string" ? group.label : "Group",
        nodeIds: groupNodeIds
      }
    ];
  });
}
function graphEditorEdgeReferencesDeclaredPorts(edge, nodeById) {
  const sourceNode = nodeById.get(edge.sourceNodeId);
  const targetNode = nodeById.get(edge.targetNodeId);
  if (!sourceNode || !targetNode) {
    return false;
  }
  const sourcePortIds = Array.isArray(sourceNode.outputs) ? new Set(sourceNode.outputs.map((port) => port.id)) : null;
  const targetPortIds = Array.isArray(targetNode.inputs) ? new Set(targetNode.inputs.map((port) => port.id)) : null;
  return (!sourcePortIds || sourcePortIds.has(edge.sourcePortId)) && (!targetPortIds || targetPortIds.has(edge.targetPortId));
}

// src/core/clipboard.ts
function copyGraphEditorSelection(document, selection, options = {}) {
  const normalized = normalizeGraphEditorSelection(document, selection);
  const nodeIds = new Set(normalized.nodeIds);
  for (const group of document.groups ?? []) {
    if (normalized.groupIds?.includes(group.id)) {
      for (const nodeId of group.nodeIds) {
        nodeIds.add(nodeId);
      }
    }
  }
  const nodes = document.nodes.filter((node) => nodeIds.has(node.id)).map(cloneGraphEditorNode);
  const edges = document.edges.filter((edge) => nodeIds.has(edge.sourceNodeId) && nodeIds.has(edge.targetNodeId)).map(cloneGraphEditorEdge);
  const groups = (document.groups ?? []).filter((group) => group.nodeIds.every((nodeId) => nodeIds.has(nodeId))).map(cloneGraphEditorGroup);
  return {
    format: graphEditorClipboardFormat,
    version: graphEditorClipboardVersion,
    copiedAt: options.copiedAt ?? (/* @__PURE__ */ new Date()).toISOString(),
    ...options.sourceDocumentId ? { sourceDocumentId: options.sourceDocumentId } : {},
    nodes,
    edges,
    ...groups.length > 0 ? { groups } : {}
  };
}
function pasteGraphEditorClipboardPayload(document, payload, options = {}) {
  if (payload.format !== graphEditorClipboardFormat || payload.version !== graphEditorClipboardVersion) {
    throw new Error("Unsupported graph editor clipboard payload");
  }
  const offsetX = options.offsetX ?? 48;
  const offsetY = options.offsetY ?? 48;
  const existingNodeIds = new Set(document.nodes.map((node) => node.id));
  const existingEdgeIds = new Set(document.edges.map((edge) => edge.id));
  const existingGroupIds = new Set((document.groups ?? []).map((group) => group.id));
  const nodeIdMap = /* @__PURE__ */ new Map();
  const nodes = payload.nodes.map((node) => {
    const id = options.createNodeId?.(node.id, existingNodeIds) ?? createUniqueId(node.id, existingNodeIds);
    existingNodeIds.add(id);
    nodeIdMap.set(node.id, id);
    return { ...cloneGraphEditorNode(node), id, x: node.x + offsetX, y: node.y + offsetY };
  });
  const edges = payload.edges.flatMap((edge) => {
    const sourceNodeId = nodeIdMap.get(edge.sourceNodeId);
    const targetNodeId = nodeIdMap.get(edge.targetNodeId);
    if (!sourceNodeId || !targetNodeId) {
      return [];
    }
    const id = options.createEdgeId?.(edge.id, existingEdgeIds) ?? createUniqueId(edge.id, existingEdgeIds);
    existingEdgeIds.add(id);
    return [{ ...cloneGraphEditorEdge(edge), id, sourceNodeId, targetNodeId }];
  });
  const groups = (payload.groups ?? []).flatMap((group) => {
    const nodeIds = group.nodeIds.flatMap((nodeId) => {
      const mapped = nodeIdMap.get(nodeId);
      return mapped ? [mapped] : [];
    });
    if (nodeIds.length === 0) {
      return [];
    }
    const id = createUniqueId(group.id, existingGroupIds);
    existingGroupIds.add(id);
    return [{ ...cloneGraphEditorGroup(group), id, nodeIds }];
  });
  return {
    document: normalizeGraphEditorDocument(
      {
        ...document,
        nodes: [...document.nodes, ...nodes],
        edges: [...document.edges, ...edges],
        groups: [...document.groups ?? [], ...groups]
      },
      options.validationOptions
    ),
    nodeIds: nodes.map((node) => node.id),
    edgeIds: edges.map((edge) => edge.id),
    ...groups.length > 0 ? { groupIds: groups.map((group) => group.id) } : {}
  };
}
function duplicateGraphEditorSelection(document, selection, options = {}) {
  return pasteGraphEditorClipboardPayload(
    document,
    copyGraphEditorSelection(document, selection),
    options
  );
}

// src/core/connection-diagnostics.ts
var graphEditorConnectionRejectionReasonText = {
  cycle: "it would create a cycle",
  duplicate: "these ports are already connected",
  "input-occupied": "the input already has a connection",
  "kind-mismatch": "the port kinds do not match",
  "missing-node": "a node no longer exists",
  "missing-port": "a port no longer exists",
  "self-connection": "a node cannot connect to itself",
  "type-mismatch": "the port types are incompatible"
};
var graphEditorConnectionRejectionFallbackText = "the connection is not allowed";
function describeGraphEditorConnectionRejection(validity, reasonText = {}) {
  if (validity.valid) {
    return null;
  }
  const hostMessage = typeof validity.message === "string" ? validity.message.trim() : "";
  const text = hostMessage || (validity.reason ? reasonText[validity.reason] ?? graphEditorConnectionRejectionReasonText[validity.reason] : void 0) || graphEditorConnectionRejectionFallbackText;
  return text.replace(/\.+$/, "");
}

// src/core/dependency-trace.ts
function traceGraphEditorDependencies(adjacency, rootNodeIds, direction) {
  const roots = [...new Set(rootNodeIds)];
  const nodes = /* @__PURE__ */ new Map();
  const edges = /* @__PURE__ */ new Map();
  for (const rootNodeId of roots) {
    nodes.set(rootNodeId, "root");
  }
  let visits = 0;
  let upstreamNodeCount = 0;
  let downstreamNodeCount = 0;
  const walk = (way) => {
    const edgesByNodeId = way === "upstream" ? adjacency.incomingEdgesByNodeId : adjacency.outgoingEdgesByNodeId;
    const reached = new Set(roots);
    const queue = [...roots];
    for (let index = 0; index < queue.length; index += 1) {
      for (const edge of edgesByNodeId.get(queue[index]) ?? []) {
        visits += 1;
        const edgeRole = edges.get(edge.id);
        edges.set(edge.id, edgeRole && edgeRole !== way ? "both" : way);
        const nextNodeId = way === "upstream" ? edge.sourceNodeId : edge.targetNodeId;
        if (reached.has(nextNodeId)) {
          continue;
        }
        reached.add(nextNodeId);
        queue.push(nextNodeId);
        const nodeRole = nodes.get(nextNodeId);
        if (nodeRole === "root") {
          continue;
        }
        nodes.set(nextNodeId, nodeRole && nodeRole !== way ? "both" : way);
        if (way === "upstream") {
          upstreamNodeCount += 1;
        } else {
          downstreamNodeCount += 1;
        }
      }
    }
  };
  if (direction !== "downstream") {
    walk("upstream");
  }
  if (direction !== "upstream") {
    walk("downstream");
  }
  return {
    direction,
    rootNodeIds: roots,
    nodes,
    edges,
    upstreamNodeCount,
    downstreamNodeCount,
    visits
  };
}
function describeGraphEditorDependencyTrace(trace, rootLabel) {
  const heading = trace.direction === "upstream" ? "Upstream" : trace.direction === "downstream" ? "Downstream" : "Upstream and downstream";
  const nodeCount = trace.nodes.size - trace.rootNodeIds.length;
  return `${heading} of ${rootLabel}: ${countLabel(nodeCount, "node")}, ${countLabel(
    trace.edges.size,
    "connection"
  )}`;
}
function countLabel(count, noun) {
  return `${count.toLocaleString("en-US")} ${noun}${count === 1 ? "" : "s"}`;
}

// src/core/group-collapse.ts
var graphEditorCollapsedGroupWidth = 240;
var graphEditorCollapsedGroupHeaderHeight = 44;
var graphEditorCollapsedGroupPortRowHeight = 26;
var graphEditorCollapsedGroupPaddingBottom = 8;
var graphEditorGroupFramePadding = 24;
function isGraphEditorGroupCollapsed(group) {
  return group.minimized === true;
}
function hasGraphEditorCollapsedGroups(groups) {
  return groups?.some(isGraphEditorGroupCollapsed) ?? false;
}
function setGraphEditorGroupsCollapsed(document, groupIds, collapsed) {
  const targets = new Set(groupIds);
  let changed = false;
  const groups = [];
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
function getGraphEditorGroupCollapseTargets(document, selection, collapsed) {
  const groupIds = new Set(selection.groupIds ?? []);
  const nodeIds = new Set(selection.nodeIds);
  return (document.groups ?? []).flatMap(
    (group) => isGraphEditorGroupCollapsed(group) !== collapsed && group.nodeIds.length > 0 && (groupIds.has(group.id) || group.nodeIds.some((nodeId) => nodeIds.has(nodeId))) ? [group.id] : []
  );
}
function getGraphEditorCollapsedGroupIdsForNodes(document, nodeIds) {
  if (nodeIds.length === 0) {
    return [];
  }
  const wanted = new Set(nodeIds);
  const claimed = /* @__PURE__ */ new Set();
  const groupIds = [];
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
function getGraphEditorCollapsedGroupHeight(portCount) {
  return graphEditorCollapsedGroupHeaderHeight + portCount * graphEditorCollapsedGroupPortRowHeight + (portCount > 0 ? graphEditorCollapsedGroupPaddingBottom : 0);
}
var emptyProjection = {
  groups: [],
  groupById: /* @__PURE__ */ new Map(),
  groupIdByNodeId: /* @__PURE__ */ new Map(),
  hiddenNodeIds: /* @__PURE__ */ new Set(),
  hiddenEdgeIds: /* @__PURE__ */ new Set(),
  ports: []
};
function getGraphEditorGroupCollapseProjection(document, options) {
  if (!hasGraphEditorCollapsedGroups(document.groups)) {
    return emptyProjection;
  }
  const padding = options.padding ?? graphEditorGroupFramePadding;
  const nodeById = new Map(document.nodes.map((node) => [node.id, node]));
  const collapsedGroups = getCollapsedGroupsWithOwnedMembers(document.groups ?? []);
  const frames = getGraphEditorGroupBounds(
    { nodes: document.nodes, edges: [], groups: collapsedGroups },
    options.getNodeBounds,
    { padding, hiddenNodeIds: options.hiddenNodeIds }
  );
  const groupIdByNodeId = /* @__PURE__ */ new Map();
  const drafts = /* @__PURE__ */ new Map();
  const groupById = new Map(collapsedGroups.map((group) => [group.id, group]));
  for (const frame of frames) {
    const group = groupById.get(frame.groupId);
    for (const nodeId of frame.nodeIds) groupIdByNodeId.set(nodeId, group.id);
    drafts.set(group.id, {
      group,
      frame: frame.bounds,
      nodeIds: frame.nodeIds,
      internalEdgeIds: [],
      incomingEdgeIds: [],
      outgoingEdgeIds: [],
      ports: /* @__PURE__ */ new Map()
    });
  }
  if (drafts.size === 0) {
    return emptyProjection;
  }
  const hiddenEdgeIds = /* @__PURE__ */ new Set();
  const addPort = (draft, direction, nodeId, portId, edgeId) => {
    const id = `${direction}:${nodeId}:${portId}`;
    const existing = draft.ports.get(id);
    if (existing) {
      existing.edgeIds.push(edgeId);
      return;
    }
    const node = nodeById.get(nodeId);
    const port = (direction === "input" ? node?.inputs : node?.outputs)?.find(
      (candidate) => candidate.id === portId
    );
    draft.ports.set(id, {
      id,
      direction,
      nodeId,
      portId,
      nodeLabel: node?.label || nodeId,
      portLabel: port?.label || portId,
      edgeIds: [edgeId]
    });
  };
  for (const edge of document.edges) {
    const sourceGroupId = groupIdByNodeId.get(edge.sourceNodeId);
    const targetGroupId = groupIdByNodeId.get(edge.targetNodeId);
    if (!sourceGroupId && !targetGroupId) continue;
    if (sourceGroupId && sourceGroupId === targetGroupId) {
      drafts.get(sourceGroupId).internalEdgeIds.push(edge.id);
      hiddenEdgeIds.add(edge.id);
      continue;
    }
    if (sourceGroupId) {
      const draft = drafts.get(sourceGroupId);
      draft.outgoingEdgeIds.push(edge.id);
      addPort(draft, "output", edge.sourceNodeId, edge.sourcePortId, edge.id);
    }
    if (targetGroupId) {
      const draft = drafts.get(targetGroupId);
      draft.incomingEdgeIds.push(edge.id);
      addPort(draft, "input", edge.targetNodeId, edge.targetPortId, edge.id);
    }
  }
  const groups = [];
  const ports = [];
  for (const draft of drafts.values()) {
    const memberOrder = new Map(draft.nodeIds.map((nodeId, index) => [nodeId, index]));
    const portOrder = (port) => {
      const node = nodeById.get(port.nodeId);
      const declared = (port.direction === "input" ? node?.inputs : node?.outputs) ?? [];
      const index = declared.findIndex((candidate) => candidate.id === port.portId);
      return index === -1 ? declared.length : index;
    };
    const sorted = [...draft.ports.values()].sort(
      (left, right) => (left.direction === right.direction ? 0 : left.direction === "input" ? -1 : 1) || memberOrder.get(left.nodeId) - memberOrder.get(right.nodeId) || portOrder(left) - portOrder(right) || // Undeclared ports keep a stable order by id.
      (left.portId < right.portId ? -1 : left.portId > right.portId ? 1 : 0)
    );
    const bounds = {
      x: draft.frame.x,
      y: draft.frame.y,
      width: graphEditorCollapsedGroupWidth,
      height: getGraphEditorCollapsedGroupHeight(sorted.length)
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
        y: bounds.y + graphEditorCollapsedGroupHeaderHeight + row * graphEditorCollapsedGroupPortRowHeight + graphEditorCollapsedGroupPortRowHeight / 2
      }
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
      ports: groupPorts
    });
  }
  return {
    groups,
    groupById: new Map(groups.map((group) => [group.groupId, group])),
    groupIdByNodeId,
    hiddenNodeIds: new Set(groupIdByNodeId.keys()),
    hiddenEdgeIds,
    ports
  };
}
function getCollapsedGroupsWithOwnedMembers(groups) {
  const ownerByNodeId = /* @__PURE__ */ new Map();
  for (const group of groups) {
    for (const nodeId of group.nodeIds) {
      if (!ownerByNodeId.has(nodeId)) ownerByNodeId.set(nodeId, group.id);
    }
  }
  return groups.flatMap(
    (group) => isGraphEditorGroupCollapsed(group) ? [{ ...group, nodeIds: group.nodeIds.filter((id) => ownerByNodeId.get(id) === group.id) }] : []
  );
}
function getGraphEditorCollapsedGroupMembership(document, hiddenNodeIds = []) {
  if (!hasGraphEditorCollapsedGroups(document.groups)) {
    return emptyProjection;
  }
  const existing = new Set(document.nodes.map((node) => node.id));
  const hostHidden = new Set(hiddenNodeIds);
  const groupIdByNodeId = /* @__PURE__ */ new Map();
  for (const group of getCollapsedGroupsWithOwnedMembers(document.groups ?? [])) {
    for (const nodeId of group.nodeIds) {
      if (existing.has(nodeId) && !hostHidden.has(nodeId)) groupIdByNodeId.set(nodeId, group.id);
    }
  }
  const hiddenEdgeIds = /* @__PURE__ */ new Set();
  for (const edge of document.edges) {
    const groupId = groupIdByNodeId.get(edge.sourceNodeId);
    if (groupId && groupId === groupIdByNodeId.get(edge.targetNodeId)) hiddenEdgeIds.add(edge.id);
  }
  return { groupIdByNodeId, hiddenNodeIds: new Set(groupIdByNodeId.keys()), hiddenEdgeIds };
}
function foldGraphEditorSelectionIntoCollapsedGroups(selection, projection) {
  if (projection.groupIdByNodeId.size === 0) {
    return selection;
  }
  const hidesNode = selection.nodeIds.some((id) => projection.groupIdByNodeId.has(id));
  const hidesEdge = selection.edgeIds.some((id) => projection.hiddenEdgeIds.has(id));
  if (!hidesNode && !hidesEdge) {
    return selection;
  }
  const groupIds = [...selection.groupIds ?? []];
  const nodeIds = [];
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
  const primaryGroupId = primary?.type === "node" ? projection.groupIdByNodeId.get(primary.id) : void 0;
  const nextPrimary = primaryGroupId !== void 0 ? { type: "group", id: primaryGroupId } : primary?.type === "edge" && projection.hiddenEdgeIds.has(primary.id) ? groupIds.length > 0 ? { type: "group", id: groupIds.at(-1) } : void 0 : primary;
  return {
    nodeIds,
    edgeIds,
    ...groupIds.length > 0 ? { groupIds } : {},
    ...nextPrimary ? { primary: nextPrimary } : {}
  };
}
function describeGraphEditorCollapsedGroup(group) {
  const count = (value, singular, plural = `${singular}s`) => `${value} ${value === 1 ? singular : plural}`;
  const parts = [count(group.nodeIds.length, "node")];
  const incoming = group.incomingEdgeIds.length;
  const outgoing = group.outgoingEdgeIds.length;
  parts.push(
    incoming + outgoing === 0 ? "no outside connections" : `${incoming} incoming and ${count(outgoing, "outgoing connection")}`
  );
  if (group.internalEdgeIds.length > 0) {
    parts.push(`${count(group.internalEdgeIds.length, "internal connection")} hidden`);
  }
  return parts.join("; ");
}

// src/core/node-search.ts
var graphEditorNodeSearchDefaultLimit = 50;
function createGraphEditorNodeSearch(nodes, options = {}) {
  const groupByNodeId = /* @__PURE__ */ new Map();
  for (const group of options.groups ?? []) {
    for (const nodeId of group.nodeIds) {
      if (!groupByNodeId.has(nodeId)) {
        groupByNodeId.set(nodeId, group);
      }
    }
  }
  const entries = [];
  const annotations = options.annotations ?? [];
  const nodeLabelById = annotations.length > 0 ? /* @__PURE__ */ new Map() : null;
  for (const node of nodes) {
    nodeLabelById?.set(node.id, node.label);
    if (options.excludeNodeIds?.has(node.id)) {
      continue;
    }
    const text = options.getNodeSearchText?.(node);
    const label = text?.label ?? node.label;
    const detail = text?.detail ?? getDefaultNodeSearchDetail(node);
    const group = groupByNodeId.get(node.id);
    const normalizedLabel = normalizeGraphEditorSearchText(label);
    entries.push({
      result: {
        kind: "node",
        nodeId: node.id,
        label,
        ...detail ? { detail } : {},
        ...group ? { groupId: group.id, groupLabel: group.label } : {}
      },
      label: normalizedLabel,
      labelWords: normalizedLabel.split(/[^\p{L}\p{N}]+/u).filter(Boolean),
      id: normalizeGraphEditorSearchText(node.id),
      detail: normalizeGraphEditorSearchText(
        [detail, ...node.tags ?? []].filter(Boolean).join(" ")
      ),
      group: group ? normalizeGraphEditorSearchText(group.label) : "",
      keywords: normalizeGraphEditorSearchText((text?.keywords ?? []).join(" "))
    });
  }
  for (const annotation of annotations) {
    const lines = annotation.text.split(/\r?\n/).map((line) => line.trim());
    const firstLine = lines.find(Boolean) ?? "";
    const label = firstLine || "Empty note";
    const target = annotation.attachedTo;
    const targetLabel = target ? target.type === "node" ? nodeLabelById?.get(target.id) || target.id : options.groups?.find((group) => group.id === target.id)?.label || target.id : void 0;
    const detail = targetLabel ? `Note on ${targetLabel}` : "Note";
    const normalizedLabel = normalizeGraphEditorSearchText(firstLine);
    entries.push({
      result: { kind: "annotation", nodeId: annotation.id, label, detail },
      label: normalizedLabel,
      labelWords: normalizedLabel.split(/[^\p{L}\p{N}]+/u).filter(Boolean),
      id: normalizeGraphEditorSearchText(annotation.id),
      detail: normalizeGraphEditorSearchText(detail),
      group: "",
      keywords: normalizeGraphEditorSearchText(annotation.text)
    });
  }
  return {
    size: entries.length,
    search(query, { limit = graphEditorNodeSearchDefaultLimit } = {}) {
      const normalizedQuery = normalizeGraphEditorSearchText(query);
      if (!normalizedQuery) {
        return { results: [], total: 0, candidates: 0 };
      }
      const tokens = normalizedQuery.split(" ");
      const matches = [];
      for (const entry of entries) {
        const match = matchGraphEditorNodeSearchEntry(entry, normalizedQuery, tokens);
        if (match) {
          matches.push({ result: { ...entry.result, ...match }, label: entry.label });
        }
      }
      matches.sort(compareGraphEditorNodeSearchMatches);
      return {
        results: matches.slice(0, Math.max(0, limit)).map((match) => match.result),
        total: matches.length,
        candidates: entries.length
      };
    }
  };
}
function normalizeGraphEditorSearchText(value) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}
function getDefaultNodeSearchDetail(node) {
  if (node.categoryPath && node.categoryPath.length > 0) {
    return node.categoryPath.join(" / ");
  }
  return node.category ?? node.kind;
}
function matchGraphEditorNodeSearchEntry(entry, query, tokens) {
  if (entry.label === query) {
    return { field: "label", rank: 0 };
  }
  if (entry.id === query) {
    return { field: "id", rank: 1 };
  }
  if (entry.label.startsWith(query)) {
    return { field: "label", rank: 2 };
  }
  if (tokens.every((token) => entry.labelWords.some((word) => word.startsWith(token)))) {
    return { field: "label", rank: 3 };
  }
  if (tokens.every((token) => entry.label.includes(token))) {
    return { field: "label", rank: 4 };
  }
  if (entry.id.includes(query)) {
    return { field: "id", rank: 5 };
  }
  let field = null;
  for (const token of tokens) {
    const tokenField = entry.label.includes(token) ? "label" : entry.id.includes(token) ? "id" : entry.detail.includes(token) ? "detail" : entry.group.includes(token) ? "group" : entry.keywords.includes(token) ? "keyword" : null;
    if (!tokenField) {
      return null;
    }
    if (!field || graphEditorNodeSearchFieldOrder[tokenField] < graphEditorNodeSearchFieldOrder[field]) {
      field = tokenField;
    }
  }
  return field ? { field, rank: 6 + graphEditorNodeSearchFieldOrder[field] } : null;
}
var graphEditorNodeSearchFieldOrder = {
  label: 0,
  id: 1,
  detail: 2,
  group: 3,
  keyword: 4
};
function compareGraphEditorNodeSearchMatches(left, right) {
  return left.result.rank - right.result.rank || compareText(left.label, right.label) || compareText(left.result.nodeId, right.result.nodeId);
}
function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

// src/core/spatial-index.ts
var defaultCellSize = 512;
var maxCellsPerNode = 256;
function createGraphEditorSpatialIndex(document, options) {
  const cellSize = options.cellSize !== void 0 && Number.isFinite(options.cellSize) && options.cellSize > 0 ? options.cellSize : defaultCellSize;
  const hiddenNodeIds = new Set(options.hiddenNodeIds ?? []);
  const entries = /* @__PURE__ */ new Map();
  const cells = /* @__PURE__ */ new Map();
  const oversizedNodeIds = /* @__PURE__ */ new Set();
  const stats = {
    indexedNodes: 0,
    rebuilds: 0,
    updates: 0,
    queries: 0,
    candidateVisits: 0
  };
  let source = document;
  let orderedIds = [];
  let extent = null;
  let extentStale = false;
  function extendExtent(bounds) {
    if (extentStale) {
      return;
    }
    const maxX = bounds.x + bounds.width;
    const maxY = bounds.y + bounds.height;
    if (!extent) {
      extent = { minX: bounds.x, minY: bounds.y, maxX, maxY };
      return;
    }
    extent.minX = Math.min(extent.minX, bounds.x);
    extent.minY = Math.min(extent.minY, bounds.y);
    extent.maxX = Math.max(extent.maxX, maxX);
    extent.maxY = Math.max(extent.maxY, maxY);
  }
  function getIndexedBounds() {
    if (extentStale) {
      extent = null;
      extentStale = false;
      entries.forEach((entry) => extendExtent(entry.bounds));
    }
    return extent ? {
      x: extent.minX,
      y: extent.minY,
      width: extent.maxX - extent.minX,
      height: extent.maxY - extent.minY
    } : void 0;
  }
  function readBounds(node) {
    const bounds = options.getNodeBounds(node);
    if (!Number.isFinite(bounds.x) || !Number.isFinite(bounds.y) || !Number.isFinite(bounds.width) || !Number.isFinite(bounds.height)) {
      return void 0;
    }
    return normalizeGraphEditorBounds(bounds);
  }
  function insert(nodeId, order, bounds) {
    extendExtent(bounds);
    const range = cellRange(bounds, cellSize);
    if (rangeCellCount(range) > maxCellsPerNode) {
      oversizedNodeIds.add(nodeId);
      entries.set(nodeId, { order, bounds, cells: [] });
      return;
    }
    const keys = cellKeys(range);
    for (const key of keys) {
      let bucket = cells.get(key);
      if (!bucket) {
        bucket = /* @__PURE__ */ new Set();
        cells.set(key, bucket);
      }
      bucket.add(nodeId);
    }
    entries.set(nodeId, { order, bounds, cells: keys });
  }
  function remove(nodeId) {
    const entry = entries.get(nodeId);
    if (!entry) {
      return;
    }
    if (extent && !extentStale && touchesExtentEdge(extent, entry.bounds)) {
      extentStale = true;
    }
    for (const key of entry.cells) {
      const bucket = cells.get(key);
      bucket?.delete(nodeId);
      if (bucket?.size === 0) {
        cells.delete(key);
      }
    }
    oversizedNodeIds.delete(nodeId);
    entries.delete(nodeId);
  }
  function rebuild(next) {
    entries.clear();
    cells.clear();
    oversizedNodeIds.clear();
    extent = null;
    extentStale = false;
    source = next;
    orderedIds = [];
    next.nodes.forEach((node, order) => {
      orderedIds.push(node.id);
      if (hiddenNodeIds.has(node.id)) {
        return;
      }
      const bounds = readBounds(node);
      if (bounds) {
        insert(node.id, order, bounds);
      }
    });
    stats.rebuilds += 1;
    stats.indexedNodes = entries.size;
  }
  function updateNodes(next, nodeIds) {
    if (next.nodes.length !== orderedIds.length) {
      rebuild(next);
      return;
    }
    const requested = new Set(nodeIds);
    for (let order = 0; order < next.nodes.length; order += 1) {
      const node = next.nodes[order];
      if (node.id !== orderedIds[order]) {
        rebuild(next);
        return;
      }
      if (!requested.has(node.id) || hiddenNodeIds.has(node.id)) {
        continue;
      }
      remove(node.id);
      const bounds = readBounds(node);
      if (bounds) {
        insert(node.id, order, bounds);
      }
    }
    source = next;
    stats.updates += 1;
    stats.indexedNodes = entries.size;
  }
  function query(bounds, queryOptions = {}) {
    stats.queries += 1;
    const overscan = queryOptions.overscan !== void 0 && Number.isFinite(queryOptions.overscan) ? Math.max(0, queryOptions.overscan) : 0;
    const normalized = normalizeGraphEditorBounds(bounds);
    const area = {
      minX: normalized.x - overscan,
      minY: normalized.y - overscan,
      maxX: normalized.x + normalized.width + overscan,
      maxY: normalized.y + normalized.height + overscan
    };
    if (Number.isNaN(area.minX) || Number.isNaN(area.minY) || Number.isNaN(area.maxX) || Number.isNaN(area.maxY)) {
      return [];
    }
    const range = extentCellRange(area, cellSize);
    if (rangeCellCount(range) > entries.size) {
      return scanAll(area);
    }
    const visited = /* @__PURE__ */ new Set();
    const matches = [];
    const visit = (nodeId) => {
      if (visited.has(nodeId)) {
        return;
      }
      visited.add(nodeId);
      stats.candidateVisits += 1;
      const entry = entries.get(nodeId);
      if (extentIntersects(area, entry.bounds)) {
        matches.push({ nodeId, order: entry.order });
      }
    };
    oversizedNodeIds.forEach(visit);
    for (let cellX = range.minX; cellX <= range.maxX; cellX += 1) {
      for (let cellY = range.minY; cellY <= range.maxY; cellY += 1) {
        cells.get(cellKey(cellX, cellY))?.forEach(visit);
      }
    }
    return matches.sort((left, right) => left.order - right.order).map((match) => match.nodeId);
  }
  function scanAll(area) {
    const matches = [];
    for (const nodeId of orderedIds) {
      const entry = entries.get(nodeId);
      if (!entry) {
        continue;
      }
      stats.candidateVisits += 1;
      if (extentIntersects(area, entry.bounds)) {
        matches.push(nodeId);
      }
    }
    return matches;
  }
  rebuild(document);
  return {
    get source() {
      return source;
    },
    query,
    getNodeBounds: (nodeId) => {
      const bounds = entries.get(nodeId)?.bounds;
      return bounds ? { ...bounds } : void 0;
    },
    getIndexedBounds,
    rebuild,
    updateNodes,
    getStats: () => ({ ...stats }),
    resetStats: () => {
      stats.rebuilds = 0;
      stats.updates = 0;
      stats.queries = 0;
      stats.candidateVisits = 0;
    }
  };
}
function cellRange(bounds, cellSize) {
  return extentCellRange(
    {
      minX: bounds.x,
      minY: bounds.y,
      maxX: bounds.x + bounds.width,
      maxY: bounds.y + bounds.height
    },
    cellSize
  );
}
function extentCellRange(extent, cellSize) {
  return {
    minX: Math.floor(extent.minX / cellSize),
    minY: Math.floor(extent.minY / cellSize),
    maxX: Math.floor(extent.maxX / cellSize),
    maxY: Math.floor(extent.maxY / cellSize)
  };
}
function extentIntersects(extent, bounds) {
  return extent.minX <= bounds.x + bounds.width && extent.maxX >= bounds.x && extent.minY <= bounds.y + bounds.height && extent.maxY >= bounds.y;
}
function touchesExtentEdge(extent, bounds) {
  return bounds.x <= extent.minX || bounds.y <= extent.minY || bounds.x + bounds.width >= extent.maxX || bounds.y + bounds.height >= extent.maxY;
}
function rangeCellCount(range) {
  if (!Number.isSafeInteger(range.minX) || !Number.isSafeInteger(range.minY) || !Number.isSafeInteger(range.maxX) || !Number.isSafeInteger(range.maxY)) {
    return Number.POSITIVE_INFINITY;
  }
  return (range.maxX - range.minX + 1) * (range.maxY - range.minY + 1);
}
function cellKeys(range) {
  const keys = [];
  for (let cellX = range.minX; cellX <= range.maxX; cellX += 1) {
    for (let cellY = range.minY; cellY <= range.maxY; cellY += 1) {
      keys.push(cellKey(cellX, cellY));
    }
  }
  return keys;
}
function cellKey(cellX, cellY) {
  return `${cellX}:${cellY}`;
}

// src/core/spatial-queries.ts
function queryGraphEditorNodesNearBounds(index, bounds, options = {}) {
  const excluded = toIdSet(options.excludeNodeIds);
  const nodeIds = index.query(bounds, { overscan: options.distance ?? 0 });
  return excluded.size === 0 ? nodeIds : nodeIds.filter((nodeId) => !excluded.has(nodeId));
}
var directionalBandBase = 64;
var directionalChunkBase = 512;
function findGraphEditorNodeInDirection(index, fromNodeId, direction, options = {}) {
  const from = index.getNodeBounds(fromNodeId);
  const extent = index.getIndexedBounds();
  if (!from || !extent) {
    return null;
  }
  const excluded = toIdSet(options.excludeNodeIds);
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "right" || direction === "down" ? 1 : -1;
  const originPrimary = horizontal ? from.x + from.width / 2 : from.y + from.height / 2;
  const originPerpendicular = horizontal ? from.y + from.height / 2 : from.x + from.width / 2;
  const extentPrimaryMin = horizontal ? extent.x : extent.y;
  const extentPrimaryMax = horizontal ? extent.x + extent.width : extent.y + extent.height;
  const extentPerpendicularMin = horizontal ? extent.y : extent.x;
  const extentPerpendicularMax = horizontal ? extent.y + extent.height : extent.x + extent.width;
  const primaryReach = sign > 0 ? extentPrimaryMax - originPrimary : originPrimary - extentPrimaryMin;
  if (!(primaryReach > 0)) {
    return null;
  }
  const perpendicularReach = Math.max(
    originPerpendicular - extentPerpendicularMin,
    extentPerpendicularMax - originPerpendicular,
    0
  );
  let best = null;
  const evaluated = /* @__PURE__ */ new Set();
  const consider = (nodeId, bandHalfWidth2) => {
    if (nodeId === fromNodeId || excluded.has(nodeId) || evaluated.has(nodeId)) {
      return;
    }
    const bounds = index.getNodeBounds(nodeId);
    if (!bounds) {
      return;
    }
    const centerPrimary = horizontal ? bounds.x + bounds.width / 2 : bounds.y + bounds.height / 2;
    const centerPerpendicular = horizontal ? bounds.y + bounds.height / 2 : bounds.x + bounds.width / 2;
    const primary = sign > 0 ? centerPrimary - originPrimary : originPrimary - centerPrimary;
    if (primary <= 0) {
      evaluated.add(nodeId);
      return;
    }
    const perpendicular = Math.abs(centerPerpendicular - originPerpendicular);
    if (perpendicular > bandHalfWidth2) {
      return;
    }
    const candidate = { nodeId, perpendicular, primary };
    evaluated.add(nodeId);
    if (!best || compareDirectionalCandidates(candidate, best) < 0) {
      best = candidate;
    }
  };
  const sweep = (bandHalfWidth2) => {
    let offset = 0;
    let length = directionalChunkBase;
    while (offset < primaryReach) {
      const current = best;
      if (current && current.perpendicular === 0 && current.primary <= offset) {
        return;
      }
      const halfWidth = current ? current.perpendicular : bandHalfWidth2;
      const end = Math.min(offset + length, primaryReach);
      const primaryStart = sign > 0 ? originPrimary + offset : originPrimary - end;
      const primaryLength = end - offset;
      const queryBounds = horizontal ? {
        x: primaryStart,
        y: originPerpendicular - halfWidth,
        width: primaryLength,
        height: halfWidth * 2
      } : {
        x: originPerpendicular - halfWidth,
        y: primaryStart,
        width: halfWidth * 2,
        height: primaryLength
      };
      for (const nodeId of index.query(queryBounds)) {
        consider(nodeId, bandHalfWidth2);
      }
      offset = end;
      length *= 2;
    }
  };
  let bandHalfWidth = 0;
  for (; ; ) {
    sweep(bandHalfWidth);
    if (best || bandHalfWidth >= perpendicularReach) {
      break;
    }
    bandHalfWidth = Math.min(
      bandHalfWidth === 0 ? directionalBandBase : bandHalfWidth * 2,
      perpendicularReach
    );
  }
  return best?.nodeId ?? null;
}
function compareDirectionalCandidates(left, right) {
  return left.perpendicular - right.perpendicular || left.primary - right.primary || left.nodeId.localeCompare(right.nodeId);
}

export {
  createGraphEditorGraphAdapter,
  toEditorGraphNode,
  toEditorGraphEdge,
  toEditorGraphPort,
  normalizeGraphEditorWireTies,
  applyGraphEditorWireTieChange,
  createGraphEditorWireTieId,
  getGraphEditorWireTieByEdgeId,
  planGraphEditorWireTieForEdges,
  followGraphEditorWireTiesToNodes,
  graphEditorAnnotationDefaultSize,
  graphEditorAnnotationMinSize,
  graphEditorAnnotationMaxSize,
  graphEditorAnnotationTargetGap,
  clampGraphEditorAnnotationSize,
  normalizeGraphEditorAnnotations,
  applyGraphEditorAnnotationChange,
  createGraphEditorAnnotationId,
  getGraphEditorAnnotationTargetIds,
  detachGraphEditorAnnotationsFromMissingTargets,
  followGraphEditorAnnotationsToNodes,
  followGraphEditorAttachmentsToNodes,
  getGraphEditorAnnotationBounds,
  createGraphEditorAnnotation,
  getGraphEditorAnnotationTitle,
  getGraphEditorGroupBounds,
  graphEditorBoundsContainPoint,
  graphEditorBoundsIntersect,
  normalizeGraphEditorBounds,
  graphEditorClipboardFormat,
  graphEditorClipboardVersion,
  graphEditorDocumentFormat,
  graphEditorSchemaVersion,
  normalizeGraphEditorSelection,
  clearGraphEditorSelection,
  replaceGraphEditorSelection,
  updateGraphEditorSelection,
  getGraphEditorSelectionFromBounds,
  getGraphEditorSelectionFromSpatialIndex,
  graphEditorSelectionToEditorSelection,
  editorSelectionToGraphEditorSelection,
  addGraphEditorNode,
  updateGraphEditorNode,
  removeGraphEditorNode,
  moveGraphEditorNode,
  addGraphEditorEdge,
  updateGraphEditorEdge,
  removeGraphEditorEdge,
  changeGraphEditorWireTies,
  changeGraphEditorAnnotations,
  duplicateGraphEditorNode,
  createGraphEditorGroup,
  updateGraphEditorGroup,
  moveGraphEditorGroup,
  ungroupGraphEditorGroup,
  partitionGraphEditorEdgesForRemoval,
  removeGraphEditorSelection,
  createGraphEditorDocumentContext,
  validateGraphEditorConnection,
  connectGraphEditorNodes,
  createGraphEditorGraphIndex,
  detectGraphEditorCycles,
  wouldCreateGraphEditorCycle,
  isGraphEditorDirectedAcyclicGraph,
  topologicallySortGraphEditorNodes,
  validateGraphEditorDocument,
  GraphEditorDocumentValidationError,
  assertGraphEditorDocument,
  graphEditorDocumentAdapter,
  readGraphEditorDocument,
  normalizeGraphEditorDocument,
  copyGraphEditorSelection,
  pasteGraphEditorClipboardPayload,
  duplicateGraphEditorSelection,
  graphEditorConnectionRejectionReasonText,
  graphEditorConnectionRejectionFallbackText,
  describeGraphEditorConnectionRejection,
  traceGraphEditorDependencies,
  describeGraphEditorDependencyTrace,
  graphEditorCollapsedGroupWidth,
  graphEditorCollapsedGroupHeaderHeight,
  graphEditorCollapsedGroupPortRowHeight,
  graphEditorCollapsedGroupPaddingBottom,
  graphEditorGroupFramePadding,
  isGraphEditorGroupCollapsed,
  hasGraphEditorCollapsedGroups,
  setGraphEditorGroupsCollapsed,
  getGraphEditorGroupCollapseTargets,
  getGraphEditorCollapsedGroupIdsForNodes,
  getGraphEditorCollapsedGroupHeight,
  getGraphEditorGroupCollapseProjection,
  getGraphEditorCollapsedGroupMembership,
  foldGraphEditorSelectionIntoCollapsedGroups,
  describeGraphEditorCollapsedGroup,
  graphEditorNodeSearchDefaultLimit,
  createGraphEditorNodeSearch,
  normalizeGraphEditorSearchText,
  createGraphEditorSpatialIndex,
  queryGraphEditorNodesNearBounds,
  findGraphEditorNodeInDirection
};
