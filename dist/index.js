import {
  createGraphEditorLocalStorage,
  createGraphEditorMemoryStorage,
  loadGraphEditorRuntimePersistence,
  saveGraphEditorRuntimePersistence
} from "./chunk-WPFCCGZD.js";
import {
  GraphCanvas,
  GraphCanvasDependencyTraceBar,
  GraphCanvasMiniMap,
  GraphCanvasNode,
  GraphCanvasNodeFinder,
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
  describeGraphCanvasNodeFinderResult,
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
  getGraphCanvasViewportForBounds,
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
  graphCanvasChromeAttribute,
  graphCanvasDefaultSurfaceGestures,
  graphCanvasEdgeCurveMargin,
  graphCanvasEdgeDropScreenTolerance,
  graphCanvasNodeFinderDefaults,
  graphCanvasSemanticZoomDefaults,
  graphCanvasViewportPadding,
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
  isGraphCanvasBoundsInView,
  isGraphCanvasChromeTarget,
  isGraphCanvasWireTieKeyboardEvent,
  isGraphNodeContentTarget,
  isGraphNodeDragTarget,
  maxGraphNodeDetailLevel,
  planGraphCanvasEdgeRender,
  planGraphCanvasNodeRender,
  planGraphCanvasWireTieFromEndpoints,
  planGraphCanvasWireTieFromStroke,
  resetGraphCanvasWorkCounters,
  resolveGraphCanvasNodeFinder,
  resolveGraphCanvasSemanticZoom,
  resolveGraphCanvasSurfaceDragAction,
  resolveGraphCanvasVirtualization,
  resolveGraphCanvasWheelAction,
  useGraphWorkbenchController
} from "./chunk-YS23MDDF.js";
import {
  parseGraphEditorDocumentJson,
  readSerializedGraphEditorDocument,
  serializeGraphEditorDocument
} from "./chunk-KX23X3PD.js";
import {
  getGraphEditorHotkeyConflicts,
  graphEditorDefaultHotkeys,
  graphEditorHotkeyDefinitions,
  resolveGraphEditorHotkeys
} from "./chunk-FUQQE4PN.js";
import {
  createGraphEditorCommands,
  getGraphEditorCommandFromKeyboardEvent,
  getGraphEditorShortcutLabel,
  graphEditorCommandShortcuts,
  isGraphEditorEditableTarget
} from "./chunk-EXKDOHMS.js";
import {
  beginGraphEditorMoveInteraction,
  cancelGraphEditorInteraction,
  commitGraphEditorInteraction,
  commitGraphEditorInteractionOperation,
  createGraphEditorInteractionSession,
  previewGraphEditorMoveInteraction
} from "./chunk-7JP3LCLC.js";
import {
  applyGraphEditorOperation,
  createGraphEditorRuntime,
  markGraphEditorRuntimeSaved,
  redoGraphEditorRuntime,
  replaceGraphEditorRuntimeCoreState,
  resetGraphEditorRuntime,
  setGraphEditorRuntimeSelection,
  undoGraphEditorRuntime
} from "./chunk-BPLPAV2B.js";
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
} from "./chunk-C7RXQB4R.js";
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
} from "./chunk-3MKV43NA.js";
import {
  applyGraphEditorDocumentPatch,
  diffGraphEditorDocuments,
  invertEditorPatch,
  isEditorPatchEmpty
} from "./chunk-VXDOXZFO.js";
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
} from "./chunk-IW7ZKM6H.js";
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
  createGraphEditorNodeSearch,
  createGraphEditorSpatialIndex,
  createGraphEditorWireTieId,
  describeGraphEditorConnectionRejection,
  describeGraphEditorDependencyTrace,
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
  graphEditorNodeSearchDefaultLimit,
  graphEditorSchemaVersion,
  graphEditorSelectionToEditorSelection,
  isGraphEditorDirectedAcyclicGraph,
  moveGraphEditorGroup,
  moveGraphEditorNode,
  normalizeGraphEditorBounds,
  normalizeGraphEditorDocument,
  normalizeGraphEditorSearchText,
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
  traceGraphEditorDependencies,
  ungroupGraphEditorGroup,
  updateGraphEditorEdge,
  updateGraphEditorGroup,
  updateGraphEditorNode,
  updateGraphEditorSelection,
  validateGraphEditorConnection,
  validateGraphEditorDocument,
  wouldCreateGraphEditorCycle
} from "./chunk-JKOOWU42.js";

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
  GraphCanvasDependencyTraceBar,
  GraphCanvasMiniMap,
  GraphCanvasNode,
  GraphCanvasNodeFinder,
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
  createGraphEditorNodeSearch,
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
  describeGraphCanvasNodeFinderResult,
  describeGraphEditorConnectionRejection,
  describeGraphEditorDependencyTrace,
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
  getGraphCanvasViewportForBounds,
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
  graphCanvasChromeAttribute,
  graphCanvasDefaultSurfaceGestures,
  graphCanvasEdgeCurveMargin,
  graphCanvasEdgeDropScreenTolerance,
  graphCanvasNodeFinderDefaults,
  graphCanvasSemanticZoomDefaults,
  graphCanvasViewportPadding,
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
  graphEditorNodeSearchDefaultLimit,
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
  isGraphCanvasBoundsInView,
  isGraphCanvasChromeTarget,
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
  normalizeGraphEditorSearchText,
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
  resolveGraphCanvasNodeFinder,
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
  traceGraphEditorDependencies,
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
