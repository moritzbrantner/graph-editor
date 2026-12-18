import {
  getGraphEditorAnnotationBounds,
  graphEditorBoundsIntersect,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationTarget,
  type GraphEditorBounds,
} from "../../core";

/**
 * Canvas notes for `GraphCanvas` (#218): what is drawn, what a note may be attached to, and which
 * keys a focused note owns. Everything here is a pure function of graph coordinates.
 */

/** Pointer distance, in screen pixels, before a press on a note becomes a move or resize. */
export const graphCanvasAnnotationDragThreshold = 3;
/** A note drawn as an icon below the `labels` detail level: its square size in graph units. */
export const graphCanvasAnnotationIconSize = 48;
/** Distance a focused note moves or resizes per arrow key, in graph units (Alt: 1). */
export const graphCanvasAnnotationKeyboardStep = 10;
/** Targets listed in a note's "Attach to" menu, nearest first. */
export const graphCanvasAnnotationAttachCandidateLimit = 8;

const graphCanvasAnnotationKeys = new Set([
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "Delete",
  "Backspace",
  "Enter",
  "F2",
]);

/**
 * True when a focused note owns this key: arrows move it (Shift+arrows resize it), Enter or F2
 * opens its editor, and Delete/Backspace delete it. Hosts that capture editor hotkeys above the
 * canvas skip these, so the note, not the selection, acts. Keys typed in the open editor belong
 * to the editor (an editable target).
 */
export function isGraphCanvasAnnotationKeyboardEvent(event: {
  key: string;
  target: EventTarget | null;
}) {
  return (
    graphCanvasAnnotationKeys.has(event.key) &&
    event.target instanceof Element &&
    event.target.closest("[data-slot='workflow-builder-annotation']") !== null
  );
}

/** The bounds a note occupies at a detail level: its box, or its icon below `labels`. */
export function getGraphCanvasAnnotationBounds(
  annotation: GraphEditorAnnotation,
  iconOnly: boolean,
): GraphEditorBounds {
  return iconOnly
    ? {
        x: annotation.x,
        y: annotation.y,
        width: graphCanvasAnnotationIconSize,
        height: graphCanvasAnnotationIconSize,
      }
    : getGraphEditorAnnotationBounds(annotation);
}

/**
 * The notes to draw: never one attached to a hidden node (it follows its target out of view);
 * while culling (`queryBounds`), only notes intersecting the rendered area, plus `pinnedIds` (the
 * focused, edited or dragged note), so keyboard focus and an open editor are never unmounted.
 */
export function getGraphCanvasRenderedAnnotations(
  annotations: readonly GraphEditorAnnotation[],
  options: {
    hiddenNodeIds?: { has(id: string): boolean };
    queryBounds?: GraphEditorBounds | null;
    pinnedIds?: readonly (string | null | undefined)[];
    iconOnly?: boolean;
  } = {},
): GraphEditorAnnotation[] {
  if (annotations.length === 0) {
    return annotations as GraphEditorAnnotation[];
  }
  const pinned = new Set(options.pinnedIds?.filter(Boolean) as string[] | undefined);
  return annotations.filter((annotation) => {
    if (isGraphCanvasAnnotationHidden(annotation, options.hiddenNodeIds)) {
      return false;
    }
    return (
      !options.queryBounds ||
      pinned.has(annotation.id) ||
      graphEditorBoundsIntersect(
        getGraphCanvasAnnotationBounds(annotation, options.iconOnly === true),
        options.queryBounds,
      )
    );
  });
}

/** Whether a note follows a hidden node out of view. */
export function isGraphCanvasAnnotationHidden(
  annotation: GraphEditorAnnotation,
  hiddenNodeIds: { has(id: string): boolean } | undefined,
) {
  return annotation.attachedTo?.type === "node" && hiddenNodeIds?.has(annotation.attachedTo.id);
}

export type GraphCanvasAnnotationAttachCandidate = {
  target: GraphEditorAnnotationTarget;
  label: string;
  /** Distance from the note's center to the target's bounds, in graph units. */
  distance: number;
};

/**
 * The nodes and groups a note can be attached to, nearest first (distance from the note's center
 * to each target's bounds; ties by label, then id), at most `limit`. The note's current target is
 * left out.
 */
export function getGraphCanvasAnnotationAttachCandidates(
  annotation: GraphEditorAnnotation,
  targets: Iterable<{
    target: GraphEditorAnnotationTarget;
    label: string;
    bounds: GraphEditorBounds;
  }>,
  limit = graphCanvasAnnotationAttachCandidateLimit,
): GraphCanvasAnnotationAttachCandidate[] {
  const center = {
    x: annotation.x + annotation.width / 2,
    y: annotation.y + annotation.height / 2,
  };
  const candidates: GraphCanvasAnnotationAttachCandidate[] = [];
  for (const { target, label, bounds } of targets) {
    if (annotation.attachedTo?.type === target.type && annotation.attachedTo.id === target.id) {
      continue;
    }
    const dx = Math.max(bounds.x - center.x, 0, center.x - (bounds.x + bounds.width));
    const dy = Math.max(bounds.y - center.y, 0, center.y - (bounds.y + bounds.height));
    candidates.push({ target, label, distance: Math.hypot(dx, dy) });
  }
  candidates.sort(
    (left, right) =>
      left.distance - right.distance ||
      compareText(left.label, right.label) ||
      compareText(left.target.id, right.target.id),
  );
  return candidates.slice(0, Math.max(0, limit));
}

function compareText(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0;
}
