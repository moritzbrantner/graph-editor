"use client";

import * as React from "react";

import {
  createGraphEditorAnnotation,
  getGraphEditorGroupBounds,
  type GraphEditorAnnotationChange,
  type GraphEditorAnnotationTarget,
  type GraphEditorBounds,
} from "../../core";
import { getGraphEditorNodeSize } from "../../node-metrics";
import { createGraphEditorAnnotationOperation } from "../../operations";
import type { GraphCanvasViewportControl } from "../graph-canvas/viewport";
import { graphWorkbenchCanvasLayoutOptions } from "./document-helpers";
import type { GraphWorkbenchEditContext } from "./runtime-state";
import { getGraphWorkbenchViewport } from "./view-state";

/** Adding and changing canvas notes (#218). */
export function useGraphWorkbenchAnnotationActions<TNodeData, TEdgeData, TPortType>({
  readLatest,
  dispatch,
  readOnly,
  enableAnnotations,
  viewportControlRef,
  setEditingAnnotationId,
}: Omit<GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType>, "commitDocument"> & {
  enableAnnotations: boolean;
  viewportControlRef: React.RefObject<GraphCanvasViewportControl | null>;
  setEditingAnnotationId: (annotationId: string | null) => void;
}) {
  const changeAnnotations = React.useCallback(
    (change: GraphEditorAnnotationChange) => {
      if (readOnly || !enableAnnotations) {
        return;
      }
      const { selection } = readLatest();
      dispatch(createGraphEditorAnnotationOperation(change, { selectionBefore: selection }));
    },
    [dispatch, enableAnnotations, readLatest, readOnly],
  );

  const addNote = React.useCallback(() => {
    if (readOnly || !enableAnnotations) {
      return;
    }
    const { document, selection } = readLatest();
    // Beside the primary selected node or group (attached to it), else in the middle of the view.
    const primary = selection.primary;
    let target: GraphEditorAnnotationTarget | undefined;
    let targetBounds: GraphEditorBounds | undefined;
    if (primary?.type === "node") {
      const node = document.nodes.find((candidate) => candidate.id === primary.id);
      if (node) {
        target = { type: "node", id: node.id };
        targetBounds = {
          x: node.x,
          y: node.y,
          ...getGraphEditorNodeSize(node, graphWorkbenchCanvasLayoutOptions),
        };
      }
    } else if (primary?.type === "group") {
      const bounds = getGraphEditorGroupBounds(document, (node) => ({
        x: node.x,
        y: node.y,
        ...getGraphEditorNodeSize(node, graphWorkbenchCanvasLayoutOptions),
      })).find((group) => group.groupId === primary.id)?.bounds;
      if (bounds) {
        target = { type: "group", id: primary.id };
        targetBounds = bounds;
      }
    }
    const viewport = getGraphWorkbenchViewport(document);
    const zoom = Math.max(viewport.zoom, 0.1);
    const visibleBounds = viewportControlRef.current?.getVisibleBounds?.() ?? {
      x: -viewport.x / zoom,
      y: -viewport.y / zoom,
      width: 480 / zoom,
      height: 360 / zoom,
    };
    const annotation = createGraphEditorAnnotation(document.annotations, {
      ...(target ? { target, targetBounds } : {}),
      visibleBounds,
    });
    dispatch(
      createGraphEditorAnnotationOperation(
        { type: "create", annotation },
        { selectionBefore: selection },
      ),
    );
    setEditingAnnotationId(annotation.id);
  }, [dispatch, enableAnnotations, readLatest, readOnly]);

  return { addNote, changeAnnotations };
}
