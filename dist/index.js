import {
  createGraphEditorLocalStorage,
  createGraphEditorMemoryStorage,
  loadGraphEditorRuntimePersistence,
  saveGraphEditorRuntimePersistence
} from "./chunk-ZU43LLJE.js";
import {
  GraphCanvas,
  GraphCanvasMiniMap,
  GraphCanvasNode,
  GraphCanvasToolbar,
  GraphInputOnlyNode,
  GraphNode,
  GraphNodeActions,
  GraphNodeBody,
  GraphNodeDragHandle,
  GraphOutputOnlyNode,
  GraphWorkbench,
  GraphWorkbenchCanvas,
  GraphWorkbenchContextPad,
  GraphWorkbenchHotkeySettings,
  GraphWorkbenchInspector,
  GraphWorkbenchOverlayPanel,
  GraphWorkbenchPalette,
  GraphWorkbenchToolbar,
  InspectorPanel,
  clampGraphOverlayPosition,
  createGraphCanvasWorkCounters,
  createGraphWorkbenchPaletteCategoryGroups,
  describeGraphCanvasConnectionRejection,
  describeGraphNodeOverview,
  diffGraphCanvasWorkCounters,
  filterGraphWorkbenchPaletteTemplates,
  findGraphCanvasEdgeNearPoint,
  getGraphCanvasConnectionTargets,
  getGraphCanvasConnectionValidity,
  getGraphCanvasCubicsDistance,
  getGraphCanvasCubicsPath,
  getGraphCanvasDetailLevel,
  getGraphCanvasEdgeAnchorPoint,
  getGraphCanvasEdgeCubics,
  getGraphCanvasEdgeCurveBounds,
  getGraphCanvasEdgeDropTolerance,
  getGraphCanvasNodeDetailLevel,
  getGraphCanvasRoutedEdgeCurveBounds,
  getGraphCanvasStrokeCrossing,
  getGraphCanvasSurfaceGesturesFromBindings,
  getGraphCanvasVisibleGraphBounds,
  getGraphCanvasWireTieBounds,
  getGraphCanvasWireTieHandleSize,
  getGraphCanvasWireTieRoutes,
  getGraphCanvasWireTieSlotOffset,
  getGraphNodeBodyHeight,
  getGraphNodeConnectionTargetState,
  getGraphNodeDragOwnership,
  getGraphNodePortCenterOffset,
  getGraphNodePortTypeLabel,
  getGraphNodePortTypeSource,
  getGraphNodeSize,
  getGraphOverlayMaxHeight,
  getGraphPalettePinnedStyle,
  getGraphWorkbenchPaletteCategoryPath,
  getGraphWorkbenchPaletteTemplateSearchText,
  graphCanvasDefaultSurfaceGestures,
  graphCanvasEdgeCurveMargin,
  graphCanvasEdgeDropScreenTolerance,
  graphCanvasSemanticZoomDefaults,
  graphCanvasVirtualizationDefaultOverscan,
  graphCanvasVirtualizationDefaultThreshold,
  graphCanvasWireTieSlotSpacing,
  graphCanvasWorkCounterNames,
  graphConnectionDragEnterEvent,
  graphConnectionDragHoverAttribute,
  graphConnectionDragLeaveEvent,
  graphNodeDetailLevels,
  graphNodeDragAttribute,
  graphNodeInteractiveSelector,
  graphWorkbenchOverlayMargin,
  isGraphCanvasWireTieKeyboardEvent,
  isGraphNodeContentTarget,
  isGraphNodeDragTarget,
  maxGraphNodeDetailLevel,
  planGraphCanvasEdgeRender,
  planGraphCanvasNodeRender,
  planGraphCanvasWireTieFromEndpoints,
  planGraphCanvasWireTieFromStroke,
  resetGraphCanvasWorkCounters,
  resolveGraphCanvasSemanticZoom,
  resolveGraphCanvasSurfaceDragAction,
  resolveGraphCanvasVirtualization,
  resolveGraphCanvasWheelAction,
  useGraphWorkbenchController
} from "./chunk-YXU5A3RW.js";
import {
  parseGraphEditorDocumentJson,
  readSerializedGraphEditorDocument,
  serializeGraphEditorDocument
} from "./chunk-FJQGDKI3.js";
import {
  getGraphEditorHotkeyConflicts,
  graphEditorDefaultHotkeys,
  graphEditorHotkeyDefinitions,
  resolveGraphEditorHotkeys
} from "./chunk-BVYHQQUP.js";
import {
  createGraphEditorCommands,
  getGraphEditorCommandFromKeyboardEvent,
  getGraphEditorShortcutLabel,
  graphEditorCommandShortcuts,
  isGraphEditorEditableTarget
} from "./chunk-P5D7OFKH.js";
import {
  beginGraphEditorMoveInteraction,
  cancelGraphEditorInteraction,
  commitGraphEditorInteraction,
  commitGraphEditorInteractionOperation,
  createGraphEditorInteractionSession,
  previewGraphEditorMoveInteraction
} from "./chunk-QFEKTAFW.js";
import {
  applyGraphEditorOperation,
  createGraphEditorRuntime,
  markGraphEditorRuntimeSaved,
  redoGraphEditorRuntime,
  replaceGraphEditorRuntimeCoreState,
  resetGraphEditorRuntime,
  setGraphEditorRuntimeSelection,
  undoGraphEditorRuntime
} from "./chunk-EKPYAAO3.js";
import {
  createGraphEditorPluginRegistry,
  getGraphEditorPluginDiagnostics,
  resolveGraphEditorPluginCommands,
  resolveGraphEditorPluginRuntimeOptions
} from "./chunk-MJ455LDW.js";
import {
  graphEditorOperationFromSerializedOperation,
  graphEditorOperationLogAdapter,
  graphEditorOperationLogFormat,
  graphEditorOperationLogSchemaVersion,
  readGraphEditorOperationLog,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog
} from "./chunk-2FVQ3DCY.js";
import {
  createGraphEditorAddEdgeOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorLayoutOperation,
  createGraphEditorMoveNodesOperation,
  createGraphEditorPasteOperation,
  createGraphEditorPatchOperation,
  createGraphEditorRemoveEdgeOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorSelectOperation,
  createGraphEditorUngroupOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorWireTieOperation
} from "./chunk-F33RMIGG.js";
import {
  applyGraphEditorDocumentPatch,
  diffGraphEditorDocuments,
  invertEditorPatch,
  isEditorPatchEmpty
} from "./chunk-VJV57YTX.js";
import {
  getGraphEditorNodeBodyHeight,
  getGraphEditorNodeGeometry,
  getGraphEditorNodePortCenterOffset,
  getGraphEditorNodePresentation,
  getGraphEditorNodeSize,
  graphEditorNodeCompactHeight,
  graphEditorNodeCompactWidth,
  graphEditorNodeMinimizedHeight,
  graphEditorNodeMinimizedWidth,
  graphEditorNodePortRowGap,
  graphEditorNodePortRowHeight,
  layoutGraphEditorDocument
} from "./chunk-GH3JMDVQ.js";
import {
  GraphEditorDocumentValidationError,
  addGraphEditorEdge,
  addGraphEditorNode,
  applyGraphEditorWireTieChange,
  assertGraphEditorDocument,
  changeGraphEditorWireTies,
  clearGraphEditorSelection,
  connectGraphEditorNodes,
  copyGraphEditorSelection,
  createGraphEditorDocumentContext,
  createGraphEditorGraphAdapter,
  createGraphEditorGraphIndex,
  createGraphEditorGroup,
  createGraphEditorSpatialIndex,
  createGraphEditorWireTieId,
  describeGraphEditorConnectionRejection,
  detectGraphEditorCycles,
  duplicateGraphEditorNode,
  duplicateGraphEditorSelection,
  editorSelectionToGraphEditorSelection,
  findGraphEditorNodeInDirection,
  followGraphEditorWireTiesToNodes,
  getGraphEditorGroupBounds,
  getGraphEditorSelectionFromBounds,
  getGraphEditorSelectionFromSpatialIndex,
  getGraphEditorWireTieByEdgeId,
  graphEditorBoundsContainPoint,
  graphEditorBoundsIntersect,
  graphEditorClipboardFormat,
  graphEditorClipboardVersion,
  graphEditorConnectionRejectionFallbackText,
  graphEditorConnectionRejectionReasonText,
  graphEditorDocumentAdapter,
  graphEditorDocumentFormat,
  graphEditorSchemaVersion,
  graphEditorSelectionToEditorSelection,
  isGraphEditorDirectedAcyclicGraph,
  moveGraphEditorGroup,
  moveGraphEditorNode,
  normalizeGraphEditorBounds,
  normalizeGraphEditorDocument,
  normalizeGraphEditorSelection,
  normalizeGraphEditorWireTies,
  pasteGraphEditorClipboardPayload,
  planGraphEditorWireTieForEdges,
  queryGraphEditorNodesNearBounds,
  readGraphEditorDocument,
  removeGraphEditorEdge,
  removeGraphEditorNode,
  removeGraphEditorSelection,
  replaceGraphEditorSelection,
  toEditorGraphEdge,
  toEditorGraphNode,
  toEditorGraphPort,
  topologicallySortGraphEditorNodes,
  ungroupGraphEditorGroup,
  updateGraphEditorEdge,
  updateGraphEditorGroup,
  updateGraphEditorNode,
  updateGraphEditorSelection,
  validateGraphEditorConnection,
  validateGraphEditorDocument,
  wouldCreateGraphEditorCycle
} from "./chunk-PLQ3AJCF.js";

// src/spatial.ts
function nudgeGraphEditorNodes(document, nodeIds, delta) {
  if (!Number.isFinite(delta.x) || !Number.isFinite(delta.y)) {
    return { document, changedNodeIds: [] };
  }
  return updateSelectedNodes(document, nodeIds, (node) => ({
    x: node.x + delta.x,
    y: node.y + delta.y
  }));
}
function snapGraphEditorNodesToGrid(document, nodeIds, options = {}) {
  const fallback = positiveFinite(options.size) ?? 16;
  const sizeX = positiveFinite(options.sizeX) ?? fallback;
  const sizeY = positiveFinite(options.sizeY) ?? fallback;
  const originX = finiteOr(options.originX, 0);
  const originY = finiteOr(options.originY, 0);
  return updateSelectedNodes(document, nodeIds, (node) => ({
    x: snapCoordinate(node.x, originX, sizeX),
    y: snapCoordinate(node.y, originY, sizeY)
  }));
}
function alignGraphEditorNodes(document, nodeIds, alignment, layoutOptions = {}) {
  const nodes = selectedNodes(document, nodeIds);
  if (nodes.length < 2) {
    return { document, changedNodeIds: [] };
  }
  const measured = nodes.map((node) => ({
    node,
    size: getGraphEditorNodeSize(node, layoutOptions)
  }));
  const left = Math.min(...measured.map(({ node }) => node.x));
  const top = Math.min(...measured.map(({ node }) => node.y));
  const right = Math.max(...measured.map(({ node, size }) => node.x + size.width));
  const bottom = Math.max(...measured.map(({ node, size }) => node.y + size.height));
  const centerX = left + (right - left) / 2;
  const centerY = top + (bottom - top) / 2;
  const targetIds = new Set(nodes.map((node) => node.id));
  return updateSelectedNodes(document, [...targetIds], (node) => {
    const size = getGraphEditorNodeSize(node, layoutOptions);
    switch (alignment) {
      case "left":
        return { x: left, y: node.y };
      case "center-x":
        return { x: centerX - size.width / 2, y: node.y };
      case "right":
        return { x: right - size.width, y: node.y };
      case "top":
        return { x: node.x, y: top };
      case "center-y":
        return { x: node.x, y: centerY - size.height / 2 };
      case "bottom":
        return { x: node.x, y: bottom - size.height };
    }
  });
}
function distributeGraphEditorNodes(document, nodeIds, axis, layoutOptions = {}) {
  const nodes = selectedNodes(document, nodeIds);
  if (nodes.length < 3) {
    return { document, changedNodeIds: [] };
  }
  const measured = nodes.map((node) => ({
    node,
    size: getGraphEditorNodeSize(node, layoutOptions)
  }));
  const ordered = [...measured].sort(
    (a, b) => axis === "horizontal" ? a.node.x - b.node.x || a.node.id.localeCompare(b.node.id) : a.node.y - b.node.y || a.node.id.localeCompare(b.node.id)
  );
  const first = ordered[0];
  const last = ordered.at(-1);
  const totalSize = ordered.reduce(
    (sum, item) => sum + (axis === "horizontal" ? item.size.width : item.size.height),
    0
  );
  const start = axis === "horizontal" ? first.node.x : first.node.y;
  const end = axis === "horizontal" ? last.node.x + last.size.width : last.node.y + last.size.height;
  const gap = (end - start - totalSize) / (ordered.length - 1);
  let cursor = start;
  const positionByNodeId = /* @__PURE__ */ new Map();
  for (const item of ordered) {
    positionByNodeId.set(item.node.id, cursor);
    cursor += (axis === "horizontal" ? item.size.width : item.size.height) + gap;
  }
  return updateSelectedNodes(document, nodeIds, (node) => {
    const position = positionByNodeId.get(node.id);
    if (position === void 0) {
      return { x: node.x, y: node.y };
    }
    return axis === "horizontal" ? { x: position, y: node.y } : { x: node.x, y: position };
  });
}
function selectedNodes(document, nodeIds) {
  const selected = new Set(nodeIds);
  return document.nodes.filter((node) => selected.has(node.id));
}
function updateSelectedNodes(document, nodeIds, position) {
  const selected = new Set(nodeIds);
  const changedNodeIds = [];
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
    document: normalizeGraphEditorDocument({ ...document, nodes }, { allowCycles: true }),
    changedNodeIds
  };
}
function snapCoordinate(value, origin, size) {
  return normalizePosition(origin + Math.round((value - origin) / size) * size);
}
function normalizePosition(value) {
  return Number.isFinite(value) ? Math.round(value * 1e3) / 1e3 : 0;
}
function positiveFinite(value) {
  return Number.isFinite(value) && Number(value) > 0 ? Number(value) : void 0;
}
function finiteOr(value, fallback) {
  return Number.isFinite(value) ? Number(value) : fallback;
}
export {
  GraphCanvas,
  GraphCanvasMiniMap,
  GraphCanvasNode,
  GraphCanvasToolbar,
  GraphEditorDocumentValidationError,
  GraphInputOnlyNode,
  GraphNode,
  GraphNodeActions,
  GraphNodeBody,
  GraphNodeDragHandle,
  GraphOutputOnlyNode,
  GraphWorkbench,
  GraphWorkbenchCanvas,
  GraphWorkbenchContextPad,
  GraphWorkbenchHotkeySettings,
  GraphWorkbenchInspector,
  GraphWorkbenchOverlayPanel,
  GraphWorkbenchPalette,
  GraphWorkbenchToolbar,
  InspectorPanel,
  addGraphEditorEdge,
  addGraphEditorNode,
  alignGraphEditorNodes,
  applyGraphEditorDocumentPatch,
  applyGraphEditorOperation,
  applyGraphEditorWireTieChange,
  assertGraphEditorDocument,
  beginGraphEditorMoveInteraction,
  cancelGraphEditorInteraction,
  changeGraphEditorWireTies,
  clampGraphOverlayPosition,
  clearGraphEditorSelection,
  commitGraphEditorInteraction,
  commitGraphEditorInteractionOperation,
  connectGraphEditorNodes,
  copyGraphEditorSelection,
  createGraphCanvasWorkCounters,
  createGraphEditorAddEdgeOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorCommands,
  createGraphEditorCreateGroupOperation,
  createGraphEditorDocumentContext,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorGraphAdapter,
  createGraphEditorGraphIndex,
  createGraphEditorGroup,
  createGraphEditorInteractionSession,
  createGraphEditorLayoutOperation,
  createGraphEditorLocalStorage,
  createGraphEditorMemoryStorage,
  createGraphEditorMoveNodesOperation,
  createGraphEditorPasteOperation,
  createGraphEditorPatchOperation,
  createGraphEditorPluginRegistry,
  createGraphEditorRemoveEdgeOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorRuntime,
  createGraphEditorSelectOperation,
  createGraphEditorSpatialIndex,
  createGraphEditorUngroupOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorWireTieId,
  createGraphEditorWireTieOperation,
  createGraphWorkbenchPaletteCategoryGroups,
  describeGraphCanvasConnectionRejection,
  describeGraphEditorConnectionRejection,
  describeGraphNodeOverview,
  detectGraphEditorCycles,
  diffGraphCanvasWorkCounters,
  diffGraphEditorDocuments,
  distributeGraphEditorNodes,
  duplicateGraphEditorNode,
  duplicateGraphEditorSelection,
  editorSelectionToGraphEditorSelection,
  filterGraphWorkbenchPaletteTemplates,
  findGraphCanvasEdgeNearPoint,
  findGraphEditorNodeInDirection,
  followGraphEditorWireTiesToNodes,
  getGraphCanvasConnectionTargets,
  getGraphCanvasConnectionValidity,
  getGraphCanvasCubicsDistance,
  getGraphCanvasCubicsPath,
  getGraphCanvasDetailLevel,
  getGraphCanvasEdgeAnchorPoint,
  getGraphCanvasEdgeCubics,
  getGraphCanvasEdgeCurveBounds,
  getGraphCanvasEdgeDropTolerance,
  getGraphCanvasNodeDetailLevel,
  getGraphCanvasRoutedEdgeCurveBounds,
  getGraphCanvasStrokeCrossing,
  getGraphCanvasSurfaceGesturesFromBindings,
  getGraphCanvasVisibleGraphBounds,
  getGraphCanvasWireTieBounds,
  getGraphCanvasWireTieHandleSize,
  getGraphCanvasWireTieRoutes,
  getGraphCanvasWireTieSlotOffset,
  getGraphEditorCommandFromKeyboardEvent,
  getGraphEditorGroupBounds,
  getGraphEditorHotkeyConflicts,
  getGraphEditorNodeBodyHeight,
  getGraphEditorNodeGeometry,
  getGraphEditorNodePortCenterOffset,
  getGraphEditorNodePresentation,
  getGraphEditorNodeSize,
  getGraphEditorPluginDiagnostics,
  getGraphEditorSelectionFromBounds,
  getGraphEditorSelectionFromSpatialIndex,
  getGraphEditorShortcutLabel,
  getGraphEditorWireTieByEdgeId,
  getGraphNodeBodyHeight,
  getGraphNodeConnectionTargetState,
  getGraphNodeDragOwnership,
  getGraphNodePortCenterOffset,
  getGraphNodePortTypeLabel,
  getGraphNodePortTypeSource,
  getGraphNodeSize,
  getGraphOverlayMaxHeight,
  getGraphPalettePinnedStyle,
  getGraphEditorCommandFromKeyboardEvent as getGraphWorkbenchCommandFromKeyboardEvent,
  getGraphWorkbenchPaletteCategoryPath,
  getGraphWorkbenchPaletteTemplateSearchText,
  getGraphEditorShortcutLabel as getGraphWorkbenchShortcutLabel,
  graphCanvasDefaultSurfaceGestures,
  graphCanvasEdgeCurveMargin,
  graphCanvasEdgeDropScreenTolerance,
  graphCanvasSemanticZoomDefaults,
  graphCanvasVirtualizationDefaultOverscan,
  graphCanvasVirtualizationDefaultThreshold,
  graphCanvasWireTieSlotSpacing,
  graphCanvasWorkCounterNames,
  graphConnectionDragEnterEvent,
  graphConnectionDragHoverAttribute,
  graphConnectionDragLeaveEvent,
  graphEditorBoundsContainPoint,
  graphEditorBoundsIntersect,
  graphEditorClipboardFormat,
  graphEditorClipboardVersion,
  graphEditorCommandShortcuts,
  graphEditorConnectionRejectionFallbackText,
  graphEditorConnectionRejectionReasonText,
  graphEditorDefaultHotkeys,
  graphEditorDocumentAdapter,
  graphEditorDocumentFormat,
  graphEditorHotkeyDefinitions,
  graphEditorNodeCompactHeight,
  graphEditorNodeCompactWidth,
  graphEditorNodeMinimizedHeight,
  graphEditorNodeMinimizedWidth,
  graphEditorNodePortRowGap,
  graphEditorNodePortRowHeight,
  graphEditorOperationFromSerializedOperation,
  graphEditorOperationLogAdapter,
  graphEditorOperationLogFormat,
  graphEditorOperationLogSchemaVersion,
  graphEditorSchemaVersion,
  graphEditorSelectionToEditorSelection,
  graphNodeDetailLevels,
  graphNodeDragAttribute,
  graphNodeInteractiveSelector,
  graphEditorCommandShortcuts as graphWorkbenchCommandShortcuts,
  graphWorkbenchOverlayMargin,
  invertEditorPatch as invertGraphEditorDocumentPatch,
  isGraphCanvasWireTieKeyboardEvent,
  isGraphEditorDirectedAcyclicGraph,
  isEditorPatchEmpty as isGraphEditorDocumentPatchEmpty,
  isGraphEditorEditableTarget,
  isGraphNodeContentTarget,
  isGraphNodeDragTarget,
  isGraphEditorEditableTarget as isGraphWorkbenchEditableTarget,
  layoutGraphEditorDocument,
  loadGraphEditorRuntimePersistence,
  markGraphEditorRuntimeSaved,
  maxGraphNodeDetailLevel,
  moveGraphEditorGroup,
  moveGraphEditorNode,
  normalizeGraphEditorBounds,
  normalizeGraphEditorDocument,
  normalizeGraphEditorSelection,
  normalizeGraphEditorWireTies,
  nudgeGraphEditorNodes,
  parseGraphEditorDocumentJson,
  pasteGraphEditorClipboardPayload,
  planGraphCanvasEdgeRender,
  planGraphCanvasNodeRender,
  planGraphCanvasWireTieFromEndpoints,
  planGraphCanvasWireTieFromStroke,
  planGraphEditorWireTieForEdges,
  previewGraphEditorMoveInteraction,
  queryGraphEditorNodesNearBounds,
  readGraphEditorDocument,
  readGraphEditorOperationLog,
  readSerializedGraphEditorDocument,
  redoGraphEditorRuntime,
  removeGraphEditorEdge,
  removeGraphEditorNode,
  removeGraphEditorSelection,
  replaceGraphEditorRuntimeCoreState,
  replaceGraphEditorSelection,
  resetGraphCanvasWorkCounters,
  resetGraphEditorRuntime,
  resolveGraphCanvasSemanticZoom,
  resolveGraphCanvasSurfaceDragAction,
  resolveGraphCanvasVirtualization,
  resolveGraphCanvasWheelAction,
  resolveGraphEditorHotkeys,
  resolveGraphEditorPluginCommands,
  resolveGraphEditorPluginRuntimeOptions,
  saveGraphEditorRuntimePersistence,
  serializeGraphEditorDocument,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  setGraphEditorRuntimeSelection,
  snapGraphEditorNodesToGrid,
  toEditorGraphEdge,
  toEditorGraphNode,
  toEditorGraphPort,
  topologicallySortGraphEditorNodes,
  undoGraphEditorRuntime,
  ungroupGraphEditorGroup,
  updateGraphEditorEdge,
  updateGraphEditorGroup,
  updateGraphEditorNode,
  updateGraphEditorSelection,
  useGraphWorkbenchController,
  validateGraphEditorConnection,
  validateGraphEditorDocument,
  wouldCreateGraphEditorCycle
};
