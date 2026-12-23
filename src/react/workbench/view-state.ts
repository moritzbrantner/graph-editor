"use client";

import * as React from "react";

import type {
  GraphEditorDependencyDirection,
  GraphEditorDocument,
  GraphEditorViewport,
} from "../../core";
import { createGraphEditorUpdateViewportOperation } from "../../operations";
import type { GraphCanvasDependencyTrace } from "../graph-canvas/types";
import type { GraphCanvasViewportControl } from "../graph-canvas/viewport";
import { getGraphWorkbenchDocumentBounds } from "./document-helpers";
import type { GraphWorkbenchEditContext } from "./runtime-state";
import type { GraphWorkbenchProps } from "./types";

/** Where the workbench looks when the document has no viewport yet. */
const graphWorkbenchDefaultZoom = 0.9;

/** The document's viewport, or where the workbench starts without one. */
export function getGraphWorkbenchViewport(
  document: GraphEditorDocument<any, any, any>,
): GraphEditorViewport {
  return document.viewport ?? { x: 0, y: 0, zoom: graphWorkbenchDefaultZoom };
}

/**
 * What the workbench shows, as opposed to what it edits: panels, tool modes, the viewport and the
 * navigation aids (#161). None of it is recorded in the document's history.
 */
export function useGraphWorkbenchViewState<TNodeData, TEdgeData, TPortType>({
  showMiniMap,
  minZoom,
  maxZoom,
  onViewportChange,
  readLatest,
  dispatch,
}: Pick<GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>, "onViewportChange"> &
  Required<
    Pick<
      GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>,
      "showMiniMap" | "minZoom" | "maxZoom"
    >
  > &
  Pick<GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType>, "readLatest" | "dispatch">) {
  const [showPalette, setShowPalette] = React.useState(true);
  const [showInspector, setShowInspector] = React.useState(true);
  const [internalShowMiniMap, setShowMiniMap] = React.useState(showMiniMap);
  const [wireTieMode, setWireTieMode] = React.useState(false);
  // The note whose editor is open (#218): view state, never part of the document or history.
  const [editingAnnotationId, setEditingAnnotationId] = React.useState<string | null>(null);
  // Navigation view state (#161): never part of the document or its history.
  const [nodeFinderOpen, setNodeFinderOpen] = React.useState(false);
  const [dependencyTrace, setDependencyTrace] = React.useState<GraphCanvasDependencyTrace | null>(
    null,
  );

  React.useEffect(() => {
    setShowMiniMap(showMiniMap);
  }, [showMiniMap]);

  const getViewportCenterPosition = React.useCallback(() => {
    const viewport = getGraphWorkbenchViewport(readLatest().document);
    return {
      x: Math.round((240 - viewport.x) / Math.max(viewport.zoom, 0.1)),
      y: Math.round((180 - viewport.y) / Math.max(viewport.zoom, 0.1)),
    };
  }, [readLatest]);

  const updateViewport = React.useCallback(
    (viewport: GraphEditorViewport) => {
      dispatch(
        createGraphEditorUpdateViewportOperation<TNodeData, TEdgeData, TPortType>(viewport, {
          history: false,
          selectionAfter: readLatest().selection,
        }),
      );
      onViewportChange?.(viewport);
    },
    [dispatch, onViewportChange, readLatest],
  );

  // The canvas's own zoom and Fit view (#206), wired by the workbench canvas.
  const viewportControlRef = React.useRef<GraphCanvasViewportControl | null>(null);

  const fitView = React.useCallback(() => {
    if (viewportControlRef.current) {
      viewportControlRef.current.fitView();
      return;
    }
    const bounds = getGraphWorkbenchDocumentBounds(readLatest().document);
    const viewport = {
      x: Math.round(48 - bounds.x * graphWorkbenchDefaultZoom),
      y: Math.round(48 - bounds.y * graphWorkbenchDefaultZoom),
      zoom: graphWorkbenchDefaultZoom,
    };
    updateViewport(viewport);
  }, [readLatest, updateViewport]);

  const findNode = React.useCallback(() => setNodeFinderOpen(true), []);
  const clearDependencyTrace = React.useCallback(() => setDependencyTrace(null), []);
  const traceSelection = React.useCallback(
    (direction: GraphEditorDependencyDirection) => {
      const { nodeIds } = readLatest().selection;
      if (nodeIds.length === 0) {
        return;
      }
      setDependencyTrace((current) =>
        current &&
        current.direction === direction &&
        current.nodeIds.length === nodeIds.length &&
        current.nodeIds.every((nodeId, index) => nodeId === nodeIds[index])
          ? null
          : { nodeIds: [...nodeIds], direction },
      );
    },
    [readLatest],
  );

  const setZoom = React.useCallback(
    (zoom: number) => {
      if (viewportControlRef.current) {
        viewportControlRef.current.zoomTo(zoom);
        return;
      }
      const safeZoom = Math.min(Math.max(zoom, minZoom), maxZoom);
      const viewport = {
        ...(readLatest().document.viewport ?? { x: 0, y: 0, zoom: 1 }),
        zoom: safeZoom,
      };
      updateViewport(viewport);
    },
    [maxZoom, minZoom, readLatest, updateViewport],
  );

  return {
    clearDependencyTrace,
    dependencyTrace,
    editingAnnotationId,
    findNode,
    fitView,
    getViewportCenterPosition,
    nodeFinderOpen,
    setDependencyTrace,
    setEditingAnnotationId,
    setNodeFinderOpen,
    setShowInspector,
    setShowMiniMap,
    setShowPalette,
    setWireTieMode,
    setZoom,
    showInspector,
    showMiniMap: internalShowMiniMap,
    showPalette,
    traceSelection,
    viewportControlRef,
    wireTieMode,
  };
}
