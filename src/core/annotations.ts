import type {
  GraphEditorAnnotation,
  GraphEditorAnnotationTarget,
  GraphEditorBounds,
  GraphEditorDocument,
  GraphEditorGroup,
  GraphEditorNode,
} from "./types";
import { createUniqueId, isRecord } from "./utils";
import { followGraphEditorWireTiesToNodes } from "./wire-ties";

/**
 * Canvas annotations (#218): free-standing plain-text notes on the graph.
 *
 * A note is presentation metadata in `GraphEditorDocument.annotations`, like wire ties (#83) and
 * the collapse state (#162). It is never a node, port or Edge, so it never changes validation of
 * the graph's connectivity, layout semantics or what a host compiles. A note may be attached to a
 * node or a group: it then follows its target when the target moves, and when the target is
 * deleted the note stays where it is and becomes free-standing (no text is ever lost implicitly).
 */

/** Size of a new note, in graph units. */
export const graphEditorAnnotationDefaultSize = { width: 220, height: 120 } as const;
/** Smallest note, in graph units: room for one line of text and the note's controls. */
export const graphEditorAnnotationMinSize = { width: 120, height: 56 } as const;
/** Largest note, in graph units. */
export const graphEditorAnnotationMaxSize = { width: 2400, height: 1600 } as const;
/** Gap between a note created for a node or group and that target's bounds, in graph units. */
export const graphEditorAnnotationTargetGap = 24;

/**
 * One change to a document's notes. Every note edit (canvas gesture, keyboard, command or
 * replayed operation) is one of these, so a completed edit is one operation and one undo step.
 *
 * - `create`: a new note (its id is made unique if taken).
 * - `edit`: replaces a note's text.
 * - `move`: moves a note's top-left corner to graph coordinates `x`/`y`.
 * - `resize`: sets a note's size (clamped to the minimum and maximum size).
 * - `attach`: attaches a note to a node or group, or with `target: null` detaches it.
 * - `remove`: deletes notes.
 */
export type GraphEditorAnnotationChange =
  | { type: "create"; annotation: GraphEditorAnnotation }
  | { type: "edit"; annotationId: string; text: string }
  | { type: "move"; annotationId: string; x: number; y: number }
  | { type: "resize"; annotationId: string; width: number; height: number }
  | { type: "attach"; annotationId: string; target: GraphEditorAnnotationTarget | null }
  | { type: "remove"; annotationIds: string[] };

/** The existing ids a note may be attached to. */
export type GraphEditorAnnotationTargetIds = {
  nodeIds: { has(id: string): boolean };
  groupIds: { has(id: string): boolean };
};

const emptyAnnotations: GraphEditorAnnotation[] = [];

/** Clamps a note size into the minimum and maximum size; invalid values take the default. */
export function clampGraphEditorAnnotationSize(size: { width: unknown; height: unknown }) {
  return {
    width: clampDimension(
      size.width,
      graphEditorAnnotationMinSize.width,
      graphEditorAnnotationMaxSize.width,
      graphEditorAnnotationDefaultSize.width,
    ),
    height: clampDimension(
      size.height,
      graphEditorAnnotationMinSize.height,
      graphEditorAnnotationMaxSize.height,
      graphEditorAnnotationDefaultSize.height,
    ),
  };
}

function clampDimension(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.min(Math.max(Math.round(value), min), max)
    : fallback;
}

function normalizeTarget(
  value: unknown,
  targets?: GraphEditorAnnotationTargetIds,
): GraphEditorAnnotationTarget | undefined {
  if (!isRecord(value) || (value.type !== "node" && value.type !== "group")) {
    return undefined;
  }
  const id = typeof value.id === "string" ? value.id.trim() : "";
  if (!id) {
    return undefined;
  }
  if (targets && !(value.type === "node" ? targets.nodeIds : targets.groupIds).has(id)) {
    return undefined;
  }
  return { type: value.type, id };
}

/**
 * Canonical notes: entries that are not objects, lack a non-empty id or finite coordinates, or
 * repeat an earlier id are dropped; ids are trimmed; text that is not a string becomes empty;
 * sizes are clamped; and with `targets`, an attachment whose node or group is missing is removed
 * while the note itself stays. Order is preserved, so equal input gives equal output.
 */
export function normalizeGraphEditorAnnotations(
  value: unknown,
  targets?: GraphEditorAnnotationTargetIds,
): GraphEditorAnnotation[] {
  if (!Array.isArray(value) || value.length === 0) {
    return emptyAnnotations;
  }
  const seen = new Set<string>();
  const annotations: GraphEditorAnnotation[] = [];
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
      ...clampGraphEditorAnnotationSize(candidate as { width: unknown; height: unknown }),
      ...(target ? { attachedTo: target } : {}),
    });
  }
  return annotations;
}

/**
 * Applies one change to a note list and returns the next list (the same array when nothing
 * changes). With `targets`, the result is normalized against those nodes and groups, so a change
 * never introduces a dangling attachment.
 */
export function applyGraphEditorAnnotationChange(
  annotations: readonly GraphEditorAnnotation[] | undefined,
  change: GraphEditorAnnotationChange,
  targets?: GraphEditorAnnotationTargetIds,
): GraphEditorAnnotation[] {
  const current = (annotations ?? emptyAnnotations) as GraphEditorAnnotation[];
  const next = applyChange(current, change, targets);
  if (next === current) {
    return current;
  }
  return targets ? normalizeGraphEditorAnnotations(next, targets) : next;
}

function applyChange(
  annotations: GraphEditorAnnotation[],
  change: GraphEditorAnnotationChange,
  targets: GraphEditorAnnotationTargetIds | undefined,
): GraphEditorAnnotation[] {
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
      return updateAnnotation(annotations, change.annotationId, (note) =>
        typeof change.text === "string" && note.text !== change.text
          ? { ...note, text: change.text }
          : note,
      );
    case "move":
      return updateAnnotation(annotations, change.annotationId, (note) =>
        Number.isFinite(change.x) &&
        Number.isFinite(change.y) &&
        (note.x !== change.x || note.y !== change.y)
          ? { ...note, x: change.x, y: change.y }
          : note,
      );
    case "resize":
      return updateAnnotation(annotations, change.annotationId, (note) => {
        const size = clampGraphEditorAnnotationSize({
          width: Number.isFinite(change.width) ? change.width : note.width,
          height: Number.isFinite(change.height) ? change.height : note.height,
        });
        return size.width === note.width && size.height === note.height
          ? note
          : { ...note, ...size };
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
        if (
          !target ||
          (note.attachedTo?.type === target.type && note.attachedTo.id === target.id)
        ) {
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

function updateAnnotation(
  annotations: GraphEditorAnnotation[],
  annotationId: string,
  update: (note: GraphEditorAnnotation) => GraphEditorAnnotation,
) {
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

/** A new note id that no note in `annotations` uses: `note`, then `note-2`, ... */
export function createGraphEditorAnnotationId(
  annotations: readonly GraphEditorAnnotation[] | undefined,
) {
  return createUniqueId("note", new Set((annotations ?? []).map((note) => note.id)));
}

/** The node and group ids of a document, for attachment checks. */
export function getGraphEditorAnnotationTargetIds(
  document: Pick<GraphEditorDocument<any, any, any>, "nodes" | "groups">,
): GraphEditorAnnotationTargetIds {
  return {
    nodeIds: new Set(document.nodes.map((node) => node.id)),
    groupIds: new Set((document.groups ?? []).map((group) => group.id)),
  };
}

/**
 * Drops attachments whose node or group is gone; the notes themselves stay where they are. Use it
 * before a strict normalization of a document whose nodes or groups were removed.
 */
export function detachGraphEditorAnnotationsFromMissingTargets(
  annotations: GraphEditorAnnotation[] | undefined,
  targets: GraphEditorAnnotationTargetIds,
): GraphEditorAnnotation[] | undefined {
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

/**
 * Keeps attached notes on their targets after nodes moved. A note on a node moves by that node's
 * offset. A note on a group moves, in `rigid` mode (drags, nudges, align), only when every member
 * moved by the same offset, so it never drifts while one member is dragged; in `average` mode
 * (automatic layout) it moves by the mean offset of the members. Free-standing notes never move.
 * Returns `annotations` itself when no note moves.
 */
export function followGraphEditorAnnotationsToNodes<TNodeData, TPortType>(
  annotations: readonly GraphEditorAnnotation[] | undefined,
  groups: readonly GraphEditorGroup[] | undefined,
  previousNodes: readonly GraphEditorNode<TNodeData, TPortType>[],
  nextNodes: readonly GraphEditorNode<TNodeData, TPortType>[],
  mode: "rigid" | "average" = "rigid",
): GraphEditorAnnotation[] | undefined {
  if (
    !annotations ||
    annotations.length === 0 ||
    previousNodes === nextNodes ||
    !annotations.some((note) => note.attachedTo)
  ) {
    return annotations as GraphEditorAnnotation[] | undefined;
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
    return annotations as GraphEditorAnnotation[];
  }
  const groupById = new Map((groups ?? []).map((group) => [group.id, group] as const));
  let changed = false;
  const next = annotations.map((note) => {
    const target = note.attachedTo;
    if (!target) {
      return note;
    }
    let delta: { x: number; y: number } | null = null;
    if (target.type === "node") {
      delta = deltaByNodeId.get(target.id) ?? null;
    } else {
      const memberIds = (groupById.get(target.id)?.nodeIds ?? []).filter((nodeId) =>
        previousById.has(nodeId),
      );
      if (memberIds.length > 0) {
        const deltas = memberIds.map((nodeId) => deltaByNodeId.get(nodeId) ?? { x: 0, y: 0 });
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
      }
    }
    if (!delta || (delta.x === 0 && delta.y === 0)) {
      return note;
    }
    changed = true;
    return { ...note, x: note.x + delta.x, y: note.y + delta.y };
  });
  return changed ? next : (annotations as GraphEditorAnnotation[]);
}

/**
 * Keeps everything that hangs on nodes in place after nodes moved: wire ties (#83) and attached
 * notes (#218). `document` already holds the moved nodes; `previousNodes` are the nodes before the
 * move. Returns `document` itself when nothing follows.
 */
export function followGraphEditorAttachmentsToNodes<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  previousNodes: readonly GraphEditorNode<TNodeData, TPortType>[],
  mode: "rigid" | "average" = "rigid",
): GraphEditorDocument<TNodeData, TEdgeData, TPortType> {
  const wireTies = followGraphEditorWireTiesToNodes(
    document.wireTies,
    document.edges,
    previousNodes,
    document.nodes,
    mode,
  );
  const annotations = followGraphEditorAnnotationsToNodes(
    document.annotations,
    document.groups,
    previousNodes,
    document.nodes,
    mode,
  );
  if (wireTies === document.wireTies && annotations === document.annotations) {
    return document;
  }
  return {
    ...document,
    ...(wireTies === document.wireTies ? {} : { wireTies }),
    ...(annotations === document.annotations ? {} : { annotations }),
  };
}

/** Bounds of a note, in graph coordinates. */
export function getGraphEditorAnnotationBounds(
  annotation: Pick<GraphEditorAnnotation, "x" | "y" | "width" | "height">,
): GraphEditorBounds {
  return { x: annotation.x, y: annotation.y, width: annotation.width, height: annotation.height };
}

export type CreateGraphEditorAnnotationOptions = {
  id?: string;
  text?: string;
  /** Attaches the new note to this node or group. */
  target?: GraphEditorAnnotationTarget;
  /** The target's bounds: the note is placed beside them, to the right of their top edge. */
  targetBounds?: GraphEditorBounds;
  /** The visible graph area: without target bounds, the note is centered in it. */
  visibleBounds?: GraphEditorBounds;
  width?: number;
  height?: number;
};

/**
 * A new note for a `create` change, placed beside its target or in the middle of the visible
 * area, and stepped down and right past any note already at that exact spot so notes created one
 * after another never hide each other. Every entry point that adds a note (workbench command,
 * canvas toolbar, host code) uses this one placement.
 */
export function createGraphEditorAnnotation(
  annotations: readonly GraphEditorAnnotation[] | undefined,
  options: CreateGraphEditorAnnotationOptions = {},
): GraphEditorAnnotation {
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
    ...(options.target ? { attachedTo: { ...options.target } } : {}),
  };
}

/** The first non-empty line of a note, for labels, finder results and announcements. */
export function getGraphEditorAnnotationTitle(
  annotation: Pick<GraphEditorAnnotation, "text">,
  maxLength = 80,
) {
  const line =
    annotation.text
      .split(/\r?\n/)
      .map((candidate) => candidate.trim())
      .find(Boolean) ?? "";
  return line.length > maxLength ? `${line.slice(0, maxLength - 1)}…` : line;
}
