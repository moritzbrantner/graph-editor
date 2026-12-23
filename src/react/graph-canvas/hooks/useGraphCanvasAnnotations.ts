"use client";

import * as React from "react";

import {
  applyGraphEditorAnnotationChange,
  createGraphEditorAnnotation,
  getGraphEditorAnnotationTitle,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationChange,
  type GraphEditorAnnotationTarget,
  type GraphEditorSelectionState,
} from "../../../core";
import {
  getGraphCanvasAnnotationAttachCandidates,
  getGraphCanvasRenderedAnnotations,
} from "../annotations";
import { captureGraphCanvasGesturePointer } from "../gesture-capture";
import { getWorkflowPointer } from "../input-targets";
import type { GraphCanvasDetailLevel } from "../semantic-zoom";
import type { GraphCanvasGroup, GraphCanvasProps } from "../types";
import { useGraphCanvasAnnouncement } from "./useGraphCanvasAnnouncement";
import { useGraphCanvasInteractionSelector } from "./useGraphCanvasInteractionSelector";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasViewportCommands } from "./useGraphCanvasViewportCommands";

/** Canvas notes (#218): which are drawn, the open editor, their edits and announcements. */
export function useGraphCanvasAnnotations({
  runtime: { interaction, surfaceRef, gestureCaptureRef, workRef },
  nodes,
  groups,
  committedAnnotations,
  canEditAnnotations,
  onAnnotationsChange,
  editingAnnotationId,
  onEditingAnnotationIdChange,
  currentSelection,
  canvasDetailLevel,
  nodeScene: { groupBounds, hiddenNodeIdSet, nodeBounds, nodeById, renderPlan },
  getVisibleGraphBounds,
}: Pick<
  GraphCanvasProps,
  "nodes" | "onAnnotationsChange" | "editingAnnotationId" | "onEditingAnnotationIdChange"
> & {
  runtime: GraphCanvasRuntime;
  groups: GraphCanvasGroup[];
  committedAnnotations: GraphEditorAnnotation[];
  canEditAnnotations: boolean;
  currentSelection: GraphEditorSelectionState;
  canvasDetailLevel: GraphCanvasDetailLevel;
  nodeScene: GraphCanvasNodeScene;
  getVisibleGraphBounds: GraphCanvasViewportCommands["getVisibleGraphBounds"];
}) {
  // Canvas notes (#218): drawn like ties (culled to the rendered area), with the focused, edited
  // or dragged note pinned so keyboard focus and an open editor are never unmounted.
  const [internalEditingAnnotationId, setInternalEditingAnnotationId] = React.useState<
    string | null
  >(null);
  const currentEditingAnnotationId = canEditAnnotations
    ? editingAnnotationId !== undefined
      ? editingAnnotationId
      : internalEditingAnnotationId
    : null;
  const setEditingAnnotation = (annotationId: string | null) => {
    if (editingAnnotationId === undefined) {
      setInternalEditingAnnotationId(annotationId);
    }
    onEditingAnnotationIdChange?.(annotationId);
  };
  // An editor whose note is gone (deleted, or its creation undone) closes, so the same id never
  // reopens it later.
  const editingAnnotationMissing =
    currentEditingAnnotationId !== null &&
    !committedAnnotations.some((annotation) => annotation.id === currentEditingAnnotationId);
  const setEditingAnnotationRef = React.useRef(setEditingAnnotation);
  setEditingAnnotationRef.current = setEditingAnnotation;
  React.useEffect(() => {
    if (editingAnnotationMissing) {
      setEditingAnnotationRef.current(null);
    }
  }, [editingAnnotationMissing]);
  const [focusedAnnotationId, setFocusedAnnotationId] = React.useState<string | null>(null);
  const draggedAnnotationId = useGraphCanvasInteractionSelector(
    interaction,
    "annotation",
    (current) => current.getState().annotation.drag?.annotationId ?? null,
  );
  const annotationsIconOnly = canvasDetailLevel === "overview";
  const renderedAnnotations = React.useMemo(
    () =>
      getGraphCanvasRenderedAnnotations(committedAnnotations, {
        hiddenNodeIds: hiddenNodeIdSet,
        queryBounds: renderPlan.queryBounds,
        pinnedIds: [focusedAnnotationId, currentEditingAnnotationId, draggedAnnotationId],
        iconOnly: annotationsIconOnly,
      }),
    [
      annotationsIconOnly,
      committedAnnotations,
      currentEditingAnnotationId,
      draggedAnnotationId,
      focusedAnnotationId,
      hiddenNodeIdSet,
      renderPlan.queryBounds,
    ],
  );

  // The outcome of the last note edit that is not visible where focus is (#218).
  const [annotationStatus, announceAnnotation] = useGraphCanvasAnnouncement();

  /** Reports one note change (#218); returns false when notes are read-only or nothing changes. */
  const commitAnnotationChange = (change: GraphEditorAnnotationChange) => {
    if (!onAnnotationsChange || !canEditAnnotations) {
      return false;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    const nextAnnotations = applyGraphEditorAnnotationChange(committedAnnotations, change, {
      nodeIds: nodeById,
      groupIds: new Set(groups.map((group) => group.id)),
    });
    if (nextAnnotations === committedAnnotations) {
      return false;
    }
    onAnnotationsChange(nextAnnotations, change);
    return true;
  };

  const describeAnnotationTarget = (target: GraphEditorAnnotationTarget) =>
    target.type === "node"
      ? nodeById.get(target.id)?.label || undefined
      : groups.find((group) => group.id === target.id)?.label || undefined;

  /** Every node and group a note can be attached to, nearest first (menu open only). */
  const getAnnotationAttachCandidates = (annotation: GraphEditorAnnotation) =>
    getGraphCanvasAnnotationAttachCandidates(annotation, [
      ...nodes.flatMap((node) => {
        const bounds = hiddenNodeIdSet.has(node.id) ? undefined : nodeBounds.get(node.id);
        return bounds
          ? [
              {
                target: { type: "node" as const, id: node.id },
                label: node.label || node.id,
                bounds,
              },
            ]
          : [];
      }),
      ...groupBounds.map((group) => ({
        target: { type: "group" as const, id: group.groupId },
        label: groups.find((candidate) => candidate.id === group.groupId)?.label || group.groupId,
        bounds: group.bounds,
      })),
    ]);

  const removeAnnotation = (annotation: GraphEditorAnnotation) => {
    if (commitAnnotationChange({ type: "remove", annotationIds: [annotation.id] })) {
      const title = getGraphEditorAnnotationTitle(annotation, 40);
      announceAnnotation(title ? `Deleted note “${title}”.` : "Deleted note.");
      surfaceRef.current?.focus({ preventScroll: true });
    }
  };

  /** A change from the note itself; attaching is announced, as focus shows nothing of it. */
  const changeAnnotation = (change: GraphEditorAnnotationChange) => {
    const committed = commitAnnotationChange(change);
    if (committed && change.type === "attach") {
      const label = change.target ? describeAnnotationTarget(change.target) : undefined;
      announceAnnotation(
        change.target ? `Note attached to ${label ?? change.target.id}.` : "Note detached.",
      );
    }
    return committed;
  };

  /**
   * Adds a note (#218) with its editor open: attached beside the primary selected node or group,
   * else centered in the visible area. One undoable step; the text is a second one.
   */
  const addAnnotation = () => {
    if (!canEditAnnotations) {
      return;
    }
    const primary = currentSelection.primary;
    const target: GraphEditorAnnotationTarget | undefined =
      primary?.type === "node" && nodeBounds.has(primary.id) && !hiddenNodeIdSet.has(primary.id)
        ? { type: "node", id: primary.id }
        : primary?.type === "group" && groupBounds.some((group) => group.groupId === primary.id)
          ? { type: "group", id: primary.id }
          : undefined;
    const annotation = createGraphEditorAnnotation(committedAnnotations, {
      ...(target
        ? {
            target,
            targetBounds:
              target.type === "node"
                ? nodeBounds.get(target.id)
                : groupBounds.find((group) => group.groupId === target.id)?.bounds,
          }
        : {}),
      visibleBounds: getVisibleGraphBounds() ?? undefined,
    });
    if (commitAnnotationChange({ type: "create", annotation })) {
      setEditingAnnotation(annotation.id);
    }
  };

  const beginAnnotationDrag = (
    annotation: GraphEditorAnnotation,
    mode: "move" | "resize",
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
  ) => {
    interaction.beginAnnotationDrag(annotation.id, mode, getWorkflowPointer(event), {
      x: annotation.x,
      y: annotation.y,
      width: annotation.width,
      height: annotation.height,
    });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
  };

  /** Ends a note move or resize: a press that moved commits one change, a tap only focuses. */
  const finishAnnotationDrag = () => {
    const drag = interaction.endAnnotationDrag();
    if (!drag || !drag.moved) {
      return;
    }
    if (drag.mode === "move") {
      if (drag.rect.x !== drag.origin.x || drag.rect.y !== drag.origin.y) {
        commitAnnotationChange({
          type: "move",
          annotationId: drag.annotationId,
          x: drag.rect.x,
          y: drag.rect.y,
        });
      }
    } else if (drag.rect.width !== drag.origin.width || drag.rect.height !== drag.origin.height) {
      commitAnnotationChange({
        type: "resize",
        annotationId: drag.annotationId,
        width: drag.rect.width,
        height: drag.rect.height,
      });
    }
  };

  return {
    addAnnotation,
    annotationStatus,
    annotationsIconOnly,
    beginAnnotationDrag,
    changeAnnotation,
    currentEditingAnnotationId,
    describeAnnotationTarget,
    finishAnnotationDrag,
    getAnnotationAttachCandidates,
    removeAnnotation,
    renderedAnnotations,
    setEditingAnnotation,
    setFocusedAnnotationId,
  };
}
