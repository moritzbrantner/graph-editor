import {
  getGraphEditorHotkeyConflicts,
  graphEditorDefaultHotkeys,
  graphEditorHotkeyDefinitions,
  resolveGraphEditorHotkeys
} from "./chunk-UPZ2WWPF.js";
import {
  getGraphEditorShortcutLabel,
  graphEditorCommandShortcuts
} from "./chunk-4322N7BK.js";
import {
  applyGraphEditorOperation,
  createGraphEditorRuntime,
  redoGraphEditorRuntime,
  resetGraphEditorRuntime,
  setGraphEditorRuntimeSelection,
  undoGraphEditorRuntime
} from "./chunk-XKCWUWUA.js";
import {
  createGraphEditorAddEdgeOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorAlignOperation,
  createGraphEditorAnnotationOperation,
  createGraphEditorCollapseGroupsOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorLayoutOperation,
  createGraphEditorPasteOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorUngroupOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorWireTieOperation
} from "./chunk-G5LATSNV.js";
import {
  alignGraphEditorItems,
  getGraphEditorAlignItems,
  getGraphEditorAlignMinimumItems,
  graphEditorAlignModeLabels,
  graphEditorAlignModes
} from "./chunk-KSTBUIJ4.js";
import {
  getGraphEditorNodeBodyHeight,
  getGraphEditorNodeGeometry,
  getGraphEditorNodePortCenterOffset,
  getGraphEditorNodePortPadding,
  getGraphEditorNodePortRowHeight,
  getGraphEditorNodeSize,
  graphEditorNodePortColumnLabelHeight,
  graphEditorNodePortRowGap,
  graphEditorNodePortRowHeight
} from "./chunk-RPLCJ5G7.js";
import {
  addGraphEditorEdge,
  applyGraphEditorAnnotationChange,
  applyGraphEditorWireTieChange,
  clearGraphEditorSelection,
  copyGraphEditorSelection,
  createGraphEditorAnnotation,
  createGraphEditorDocumentContext,
  createGraphEditorNodeSearch,
  createGraphEditorSpatialIndex,
  createGraphEditorWireTieId,
  describeGraphEditorCollapsedGroup,
  describeGraphEditorConnectionRejection,
  describeGraphEditorDependencyTrace,
  findGraphEditorNodeInDirection,
  foldGraphEditorSelectionIntoCollapsedGroups,
  followGraphEditorAttachmentsToNodes,
  getGraphEditorAnnotationBounds,
  getGraphEditorAnnotationTitle,
  getGraphEditorCollapsedGroupIdsForNodes,
  getGraphEditorCollapsedGroupMembership,
  getGraphEditorGroupBounds,
  getGraphEditorGroupCollapseProjection,
  getGraphEditorGroupCollapseTargets,
  getGraphEditorSelectionFromSpatialIndex,
  getGraphEditorWireTieByEdgeId,
  graphEditorAnnotationMinSize,
  graphEditorBoundsIntersect,
  graphEditorClipboardFormat,
  graphEditorCollapsedGroupHeaderHeight,
  graphEditorCollapsedGroupPortRowHeight,
  graphEditorConnectionRejectionFallbackText,
  graphEditorNodeSearchDefaultLimit,
  hasGraphEditorCollapsedGroups,
  normalizeGraphEditorBounds,
  normalizeGraphEditorDocument,
  normalizeGraphEditorSelection,
  planGraphEditorWireTieForEdges,
  queryGraphEditorNodesNearBounds,
  replaceGraphEditorSelection,
  setGraphEditorGroupsCollapsed,
  traceGraphEditorDependencies,
  updateGraphEditorEdge,
  updateGraphEditorGroup,
  updateGraphEditorNode,
  updateGraphEditorSelection,
  validateGraphEditorConnection
} from "./chunk-6GQEM2D5.js";

// src/react/graph-canvas/connections.ts
function getGraphCanvasConnectionValidity({
  nodes,
  edges,
  sourceNodeId,
  sourcePortId,
  targetNodeId,
  targetPortId,
  ignoreEdgeId
}) {
  return validateGraphEditorConnection(
    { nodes, edges },
    {
      sourceNodeId,
      sourcePortId,
      targetNodeId,
      targetPortId
    },
    {
      ...ignoreEdgeId === void 0 ? {} : { ignoreEdgeId },
      arePortsCompatible: haveCompatibleGraphCanvasPortTypes
    }
  );
}
function describeGraphCanvasConnectionRejection({
  nodes,
  connection,
  validity
}) {
  const getNode = (nodeId) => "get" in nodes ? nodes.get(nodeId) : nodes.find((node) => node.id === nodeId);
  const describeEndpoint2 = (nodeId, portId, direction) => {
    const node = getNode(nodeId);
    const port = (direction === "output" ? node?.outputs : node?.inputs)?.find(
      (candidate) => candidate.id === portId
    );
    return `${node?.label ?? nodeId} ${port?.label ?? portId}`;
  };
  const reason = describeGraphEditorConnectionRejection({ ...validity, valid: false }) ?? graphEditorConnectionRejectionFallbackText;
  return `Cannot connect ${describeEndpoint2(
    connection.sourceNodeId,
    connection.sourcePortId,
    "output"
  )} to ${describeEndpoint2(connection.targetNodeId, connection.targetPortId, "input")}: ${reason}.`;
}
function getGraphCanvasConnectionOrigin(gesture) {
  if (gesture.type === "new") {
    return { nodeId: gesture.sourceNodeId, portId: gesture.sourcePortId, direction: "output" };
  }
  const { edge } = gesture;
  return gesture.type === "rewire-target" ? { nodeId: edge.sourceNodeId, portId: edge.sourcePortId, direction: "output" } : { nodeId: edge.targetNodeId, portId: edge.targetPortId, direction: "input" };
}
function getGraphCanvasCandidateDirection(gesture) {
  return gesture.type === "rewire-source" ? "output" : "input";
}
function getGraphCanvasGestureConnection(gesture, nodeId, portId) {
  const origin = getGraphCanvasConnectionOrigin(gesture);
  return origin.direction === "output" ? {
    sourceNodeId: origin.nodeId,
    sourcePortId: origin.portId,
    targetNodeId: nodeId,
    targetPortId: portId
  } : {
    sourceNodeId: nodeId,
    sourcePortId: portId,
    targetNodeId: origin.nodeId,
    targetPortId: origin.portId
  };
}
function getGraphCanvasConnectionTargets({
  nodes,
  edges,
  gesture,
  candidateNodes = nodes,
  isConnectionValid = getGraphCanvasConnectionValidity,
  describeRejection
}) {
  const targets = /* @__PURE__ */ new Map();
  const candidateDirection = getGraphCanvasCandidateDirection(gesture);
  const ignoreEdgeId = gesture.type === "new" ? void 0 : gesture.edge.id;
  const origin = getGraphCanvasConnectionOrigin(gesture);
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const describe = describeRejection ?? ((connection, validity) => describeGraphCanvasConnectionRejection({ nodes: nodeById, connection, validity }));
  for (const node of candidateNodes) {
    const ports = (candidateDirection === "input" ? node.inputs : node.outputs) ?? [];
    const portTargets = {};
    for (const port of ports) {
      const connection = getGraphCanvasGestureConnection(gesture, node.id, port.id);
      const validity = isConnectionValid({ nodes, edges, ...connection, ignoreEdgeId });
      portTargets[port.id] = validity.valid ? { state: "compatible" } : { state: "incompatible", message: describe(connection, validity) };
    }
    const nodeTargets = ports.length > 0 ? { [candidateDirection]: portTargets } : {};
    if (node.id === origin.nodeId) {
      nodeTargets[origin.direction] = {
        ...nodeTargets[origin.direction],
        [origin.portId]: { state: "origin" }
      };
    }
    if (nodeTargets.input || nodeTargets.output) {
      targets.set(node.id, nodeTargets);
    }
  }
  return targets;
}
function haveCompatibleGraphCanvasPortTypes(sourcePort, targetPort) {
  const sourceType = getGraphCanvasPortTypeSource(sourcePort);
  const targetType = getGraphCanvasPortTypeSource(targetPort);
  return !sourceType || !targetType || sourceType === targetType;
}
function getGraphCanvasPortTypeSource(port) {
  if (!port.type) {
    return void 0;
  }
  if (typeof port.type === "string") {
    return port.type.trim();
  }
  if (typeof port.type !== "object") {
    return void 0;
  }
  const candidate = port.type;
  const source = candidate.source ?? candidate.kind;
  return typeof source === "string" ? source.trim() : void 0;
}
function getGraphCanvasConnectionDropOrigin(drag) {
  const endpoint = getGraphCanvasConnectionOrigin(drag);
  return drag.type === "new" ? { operation: "create", endpoint } : { operation: "rewire", endpoint, edge: drag.edge };
}

// src/react/graph-canvas/node-finder.ts
var graphCanvasChromeAttribute = "data-graph-canvas-chrome";
function isGraphCanvasChromeTarget(target) {
  return target instanceof Element && Boolean(target.closest(`[${graphCanvasChromeAttribute}]`));
}
var graphCanvasNodeFinderDefaults = {
  enabled: true,
  limit: graphEditorNodeSearchDefaultLimit,
  focusZoom: 1
};
function resolveGraphCanvasNodeFinder(nodeFinder) {
  if (typeof nodeFinder !== "object") {
    return { ...graphCanvasNodeFinderDefaults, enabled: nodeFinder !== false };
  }
  const limit = nodeFinder.limit;
  const focusZoom = nodeFinder.focusZoom;
  return {
    enabled: nodeFinder.enabled !== false,
    ...nodeFinder.getNodeSearchText ? { getNodeSearchText: nodeFinder.getNodeSearchText } : {},
    limit: limit !== void 0 && Number.isFinite(limit) && limit >= 1 ? Math.floor(limit) : graphCanvasNodeFinderDefaults.limit,
    focusZoom: focusZoom !== void 0 && Number.isFinite(focusZoom) && focusZoom > 0 ? focusZoom : graphCanvasNodeFinderDefaults.focusZoom
  };
}

// src/react/graph-canvas/input-targets.ts
function isGraphCanvasEditableTarget(target) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const editable = target.closest("input, textarea, select, [contenteditable='true']");
  return editable instanceof HTMLElement;
}
function isGraphCanvasInteractiveTarget(target) {
  return (
    // `Element`, not `HTMLElement`: edge hit paths and rewire handles are SVG elements.
    target instanceof Element && Boolean(
      target.closest(
        [
          "[data-slot='workflow-builder-node']",
          "[data-slot='workflow-builder-edge-hit']",
          "[data-slot='workflow-builder-edge-handle']",
          "[data-slot='workflow-builder-group']",
          "[data-slot='workflow-builder-group-toggle']",
          "[data-slot='workflow-builder-group-menu-trigger']",
          "[data-slot='workflow-node-port']",
          "[data-slot='workflow-node-minimize']",
          "[data-slot='workflow-node-menu-trigger']",
          "[data-slot='workflow-builder-wire-tie']",
          "[data-slot='workflow-builder-wire-tie-remove']",
          "[data-slot='workflow-builder-annotation']"
        ].join(", ")
      )
    )
  );
}
function isGraphCanvasOverlayTarget(target, container) {
  if (!(target instanceof Node)) {
    return false;
  }
  if (container && !container.contains(target)) {
    return true;
  }
  const element = target instanceof Element ? target : target.parentElement;
  return Boolean(element?.closest(`[popover], [${graphCanvasOverlayAttribute}]`));
}
var graphCanvasOverlayAttribute = "data-graph-canvas-overlay";
function getWorkflowPointer(event) {
  const nativeEvent = event.nativeEvent;
  const x = [nativeEvent.clientX, nativeEvent.pageX, nativeEvent.x, event.clientX].find(
    (value) => typeof value === "number" && Number.isFinite(value)
  );
  const y = [nativeEvent.clientY, nativeEvent.pageY, nativeEvent.y, event.clientY].find(
    (value) => typeof value === "number" && Number.isFinite(value)
  );
  return {
    x: x ?? 0,
    y: y ?? 0
  };
}
function getGraphCanvasPointerPoint(event, viewport, zoom) {
  const pointer = getWorkflowPointer(event);
  const viewportRect = viewport?.getBoundingClientRect();
  if (!viewportRect || zoom <= 0) {
    return pointer;
  }
  return {
    x: (pointer.x - viewportRect.left) / zoom,
    y: (pointer.y - viewportRect.top) / zoom
  };
}
function getGraphCanvasPortElementFromPoint(clientX, clientY, direction) {
  const elementFromPoint = document.elementFromPoint?.(clientX, clientY);
  const portElement = elementFromPoint?.closest(
    `[data-slot='workflow-node-port'][data-port-direction='${direction}'][data-port-id]`
  );
  return portElement ?? null;
}
function isOverSurfaceScrollbar(surface, clientPoint) {
  if (surface.clientWidth === 0 || surface.clientHeight === 0) {
    return false;
  }
  const rect = surface.getBoundingClientRect();
  return clientPoint.x - rect.left - surface.clientLeft >= surface.clientWidth || clientPoint.y - rect.top - surface.clientTop >= surface.clientHeight;
}
function getGraphCanvasConnectionDropTarget(element, surface, clientPoint) {
  if (!element || !surface?.contains(element)) {
    return null;
  }
  if (element.closest("[data-slot='workflow-builder-minimap']")) {
    return null;
  }
  if (element === surface && isOverSurfaceScrollbar(surface, clientPoint)) {
    return null;
  }
  const nodeId = element.closest("[data-slot='workflow-builder-node']")?.dataset.nodeId;
  if (nodeId) {
    return { target: "node", nodeId };
  }
  const groupId = element.closest("[data-slot='workflow-builder-group']")?.dataset.groupId;
  return groupId ? { target: "canvas", groupId } : { target: "canvas" };
}
function isGraphCanvasSurfaceChromePress(event) {
  if (event.target instanceof Element && event.target.closest("[data-slot='workflow-builder-minimap']") || isGraphCanvasChromeTarget(event.target)) {
    return true;
  }
  const surface = event.currentTarget;
  return event.target === surface && isOverSurfaceScrollbar(surface, { x: event.clientX, y: event.clientY });
}
var isGraphCanvasPointerEvent = (event) => "pointerId" in event && typeof event.pointerId === "number";
var getGraphCanvasPointerType = (event) => isGraphCanvasPointerEvent(event) && event.pointerType || "mouse";

// src/react/graph-canvas/edge-curve.ts
var minimumHandleLength = 48;
function getGraphCanvasEdgeCurveHandle(source, target) {
  return Math.max(minimumHandleLength, Math.abs(target.x - source.x) / 2);
}
function getGraphCanvasEdgeCurvePath(source, target) {
  const handle = getGraphCanvasEdgeCurveHandle(source, target);
  return `M ${source.x} ${source.y} C ${source.x + handle} ${source.y}, ${target.x - handle} ${target.y}, ${target.x} ${target.y}`;
}

// src/react/graph-canvas/render-plan.ts
var graphCanvasVirtualizationDefaultThreshold = 500;
var graphCanvasVirtualizationDefaultOverscan = 400;
function resolveGraphCanvasVirtualization(virtualization) {
  if (virtualization === false) {
    return {
      enabled: false,
      threshold: graphCanvasVirtualizationDefaultThreshold,
      overscan: graphCanvasVirtualizationDefaultOverscan
    };
  }
  const options = typeof virtualization === "object" ? virtualization : {};
  return {
    enabled: true,
    threshold: finiteNonNegative(options.threshold, graphCanvasVirtualizationDefaultThreshold),
    overscan: finiteNonNegative(options.overscan, graphCanvasVirtualizationDefaultOverscan)
  };
}
function getGraphCanvasVisibleGraphBounds(area) {
  const zoom = area.viewport.zoom;
  if (!(area.width > 0) || !(area.height > 0) || !(zoom > 0) || !Number.isFinite(zoom)) {
    return null;
  }
  return {
    x: (area.scrollLeft - area.viewport.x) / zoom,
    y: (area.scrollTop - area.viewport.y) / zoom,
    width: area.width / zoom,
    height: area.height / zoom
  };
}
function shouldGraphCanvasCullNodes(nodeCount, virtualization) {
  return virtualization.enabled && nodeCount > virtualization.threshold;
}
function planGraphCanvasNodeRender({
  nodes,
  hiddenNodeIds,
  index,
  visibleBounds,
  zoom,
  virtualization,
  pinnedNodeIds,
  nodeIds
}) {
  const totalNodes = countVisibleNodes(nodes, hiddenNodeIds);
  if (!shouldGraphCanvasCullNodes(nodes.length, virtualization) || !index || !visibleBounds) {
    return {
      culling: false,
      renderedNodeIds: null,
      queryBounds: null,
      stats: {
        totalNodes,
        nodesConsidered: totalNodes,
        nodesRendered: totalNodes,
        pinnedOutsideViewport: 0
      }
    };
  }
  const overscan = zoom > 0 ? virtualization.overscan / zoom : 0;
  const before = index.getStats().candidateVisits;
  const rendered = /* @__PURE__ */ new Set();
  for (const nodeId of index.query(visibleBounds, { overscan })) {
    if (!hiddenNodeIds.has(nodeId)) {
      rendered.add(nodeId);
    }
  }
  const nodesConsidered = index.getStats().candidateVisits - before;
  let pinnedOutsideViewport = 0;
  const pinned = new Set(pinnedNodeIds);
  if (pinned.size > 0) {
    const pin = (nodeId) => {
      if (!hiddenNodeIds.has(nodeId) && !rendered.has(nodeId)) {
        rendered.add(nodeId);
        pinnedOutsideViewport += 1;
      }
    };
    if (nodeIds) {
      for (const nodeId of pinned) {
        if (nodeIds.has(nodeId)) pin(nodeId);
      }
    } else {
      for (const node of nodes) {
        if (pinned.has(node.id)) pin(node.id);
      }
    }
  }
  return {
    culling: true,
    renderedNodeIds: rendered,
    queryBounds: {
      x: visibleBounds.x - overscan,
      y: visibleBounds.y - overscan,
      width: visibleBounds.width + overscan * 2,
      height: visibleBounds.height + overscan * 2
    },
    stats: {
      totalNodes,
      nodesConsidered,
      nodesRendered: rendered.size,
      pinnedOutsideViewport
    }
  };
}
function createGraphCanvasNodeIndexTracker(getNodeBounds, hiddenNodeIds = []) {
  let index = null;
  let indexedNodes = null;
  return {
    /** Syncs the index with `nodes`; `work` counts builds, updates, reuses, and node scans. */
    sync(nodes, work) {
      const document2 = { nodes, edges: [] };
      if (!index || !indexedNodes) {
        index = createGraphEditorSpatialIndex(document2, { getNodeBounds, hiddenNodeIds });
        if (work) work.nodeIndexBuilds += 1;
      } else if (indexedNodes === nodes) {
        if (work) work.nodeIndexReuses += 1;
      } else {
        const previous = indexedNodes;
        let changed = null;
        if (previous.length === nodes.length) {
          if (work) work.nodeScans += 1;
          changed = nodes.flatMap((node, order) => previous[order] === node ? [] : [node.id]);
        }
        if (changed === null) {
          index.rebuild(document2);
          if (work) work.nodeIndexBuilds += 1;
        } else if (changed.length > 0) {
          const rebuildsBefore = index.getStats().rebuilds;
          index.updateNodes(document2, changed);
          if (work) {
            if (index.getStats().rebuilds > rebuildsBefore) work.nodeIndexBuilds += 1;
            else work.nodeIndexUpdates += 1;
          }
        } else if (work) {
          work.nodeIndexReuses += 1;
        }
      }
      indexedNodes = nodes;
      return index;
    }
  };
}
var graphCanvasEdgeCurveMargin = 8;
function getGraphCanvasEdgeCurveBounds(source, target) {
  const handle = getGraphCanvasEdgeCurveHandle(source, target);
  const minX = Math.min(source.x, target.x - handle) - graphCanvasEdgeCurveMargin;
  const maxX = Math.max(source.x + handle, target.x) + graphCanvasEdgeCurveMargin;
  const minY = Math.min(source.y, target.y) - graphCanvasEdgeCurveMargin;
  const maxY = Math.max(source.y, target.y) + graphCanvasEdgeCurveMargin;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
function planGraphCanvasEdgeRender({
  edges,
  index,
  queryBounds,
  pinnedEdgeIds,
  edgeIds
}) {
  const totalEdges = edges.length;
  if (!index || !queryBounds) {
    return {
      culling: false,
      renderedEdgeIds: null,
      stats: {
        totalEdges,
        edgesConsidered: totalEdges,
        edgesRendered: totalEdges,
        pinnedOutsideViewport: 0
      }
    };
  }
  const before = index.getStats().candidateVisits;
  const rendered = new Set(index.query(queryBounds));
  const edgesConsidered = index.getStats().candidateVisits - before;
  const pinned = new Set(pinnedEdgeIds);
  let pinnedOutsideViewport = 0;
  if (pinned.size > 0) {
    const pin = (edgeId) => {
      if (!rendered.has(edgeId)) {
        rendered.add(edgeId);
        pinnedOutsideViewport += 1;
      }
    };
    if (edgeIds) {
      for (const edgeId of pinned) {
        if (edgeIds.has(edgeId)) pin(edgeId);
      }
    } else {
      for (const edge of edges) {
        if (pinned.has(edge.id)) pin(edge.id);
      }
    }
  }
  return {
    culling: true,
    renderedEdgeIds: rendered,
    stats: {
      totalEdges,
      edgesConsidered,
      edgesRendered: rendered.size,
      pinnedOutsideViewport
    }
  };
}
var noEdgeRoutes = /* @__PURE__ */ new Map();
function getChangedRouteEdgeIds(previous, next) {
  const changed = /* @__PURE__ */ new Set();
  for (const [edgeId, route] of next) {
    const before = previous.get(edgeId);
    if (!before || before.point.x !== route.point.x || before.point.y !== route.point.y) {
      changed.add(edgeId);
    }
  }
  for (const edgeId of previous.keys()) {
    if (!next.has(edgeId)) {
      changed.add(edgeId);
    }
  }
  return changed;
}
function createGraphCanvasEdgeIndexTracker(getEdgeBounds) {
  let index = null;
  let indexedEdges = null;
  let indexedNodes = null;
  let incidentEdgeIds = /* @__PURE__ */ new Map();
  let indexedRoutes = noEdgeRoutes;
  const asDocument = (edges) => ({ nodes: edges, edges: [] });
  const options = {
    getNodeBounds: (edge) => getEdgeBounds(edge)
  };
  function indexIncidence(edges) {
    incidentEdgeIds = /* @__PURE__ */ new Map();
    for (const edge of edges) {
      for (const nodeId of [edge.sourceNodeId, edge.targetNodeId]) {
        const ids = incidentEdgeIds.get(nodeId);
        if (ids) {
          if (ids.at(-1) !== edge.id) ids.push(edge.id);
        } else {
          incidentEdgeIds.set(nodeId, [edge.id]);
        }
      }
    }
  }
  return {
    /**
     * Syncs the index; `work` counts builds, updates, reuses, and node scans. `routes` are the
     * wire-tie routes the bounds read (#83): when they change, only Edges whose route changed are
     * updated.
     */
    sync(edges, nodes, work, routes = noEdgeRoutes) {
      const previousRoutes = indexedRoutes;
      indexedRoutes = routes;
      if (!index) {
        index = createGraphEditorSpatialIndex(asDocument(edges), options);
        indexIncidence(edges);
        if (work) work.edgeIndexBuilds += 1;
      } else if (indexedEdges !== edges) {
        index.rebuild(asDocument(edges));
        indexIncidence(edges);
        if (work) work.edgeIndexBuilds += 1;
      } else if (indexedNodes === nodes && previousRoutes === routes) {
        if (work) work.edgeIndexReuses += 1;
      } else if (indexedNodes === nodes) {
        const changedEdgeIds = getChangedRouteEdgeIds(previousRoutes, routes);
        if (changedEdgeIds.size > 0) {
          index.updateNodes(asDocument(edges), [...changedEdgeIds]);
          if (work) work.edgeIndexUpdates += 1;
        } else if (work) {
          work.edgeIndexReuses += 1;
        }
      } else {
        const previous = indexedNodes;
        let changedEdgeIds = previousRoutes === routes ? /* @__PURE__ */ new Set() : getChangedRouteEdgeIds(previousRoutes, routes);
        if (previous.length !== nodes.length) {
          changedEdgeIds = null;
        } else {
          if (work) work.nodeScans += 1;
          for (let order = 0; order < nodes.length; order += 1) {
            const node = nodes[order];
            if (previous[order] === node) {
              continue;
            }
            if (previous[order].id !== node.id) {
              changedEdgeIds = null;
              break;
            }
            for (const edgeId of incidentEdgeIds.get(node.id) ?? []) {
              changedEdgeIds.add(edgeId);
            }
          }
        }
        if (changedEdgeIds === null) {
          index.rebuild(asDocument(edges));
          if (work) work.edgeIndexBuilds += 1;
        } else if (changedEdgeIds.size > 0) {
          index.updateNodes(asDocument(edges), [...changedEdgeIds]);
          if (work) work.edgeIndexUpdates += 1;
        } else if (work) {
          work.edgeIndexReuses += 1;
        }
      }
      indexedEdges = edges;
      indexedNodes = nodes;
      return index;
    }
  };
}
function countVisibleNodes(nodes, hiddenNodeIds) {
  if (hiddenNodeIds.size === 0) {
    return nodes.length;
  }
  let count = 0;
  for (const node of nodes) {
    if (!hiddenNodeIds.has(node.id)) {
      count += 1;
    }
  }
  return count;
}
function finiteNonNegative(value, fallback) {
  return value !== void 0 && Number.isFinite(value) && value >= 0 ? value : fallback;
}
function boundsIntersect(a, b) {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
}

// src/react/nodes/index-core.ts
var graphNodeDetailLevels = [
  "overview",
  "labels",
  "full"
];
function maxGraphNodeDetailLevel(left, right) {
  return graphNodeDetailLevels.indexOf(left) >= graphNodeDetailLevels.indexOf(right) ? left : right;
}
function describeGraphNodeOverview(node) {
  const portList = (ports) => ports.map((port) => port.label).join(", ");
  const parts = [];
  if (node.inputs?.length) parts.push(`Inputs: ${portList(node.inputs)}`);
  if (node.outputs?.length) parts.push(`Outputs: ${portList(node.outputs)}`);
  if (node.status && node.status !== "idle") parts.push(`Status: ${node.status}`);
  return parts.length > 0 ? parts.join(". ") : "No ports";
}
function getGraphNodeOverviewFontSize(maxSize, screenSize = 12) {
  return `min(calc(${screenSize}px / var(--graph-canvas-zoom, 1)), ${Math.max(screenSize, Math.floor(maxSize))}px)`;
}
function getGraphNodeConnectionTargetState(targets) {
  if (!targets) {
    return void 0;
  }
  const states = new Set(
    [...Object.values(targets.input ?? {}), ...Object.values(targets.output ?? {})].map(
      (target) => target.state
    )
  );
  if (states.has("origin")) {
    return "origin";
  }
  if (states.has("compatible")) {
    return "compatible";
  }
  return states.has("incompatible") ? "incompatible" : void 0;
}
function getGraphNodePortConnectionDotClassName(state) {
  if (state === "compatible") {
    return "scale-125 ring-2 ring-primary ring-offset-1 ring-offset-card";
  }
  if (state === "origin") {
    return "ring-2 ring-foreground ring-offset-1 ring-offset-card";
  }
  return state === "incompatible" ? "opacity-30 grayscale" : void 0;
}
function getGraphNodePortConnectionDescription(target) {
  if (target?.state === "compatible") {
    return "compatible connection target";
  }
  if (target?.state === "incompatible") {
    return target.message ?? "incompatible connection target";
  }
  return void 0;
}
var graphNodeControlButtonClassName = "inline-flex h-6 w-6 items-center justify-center rounded-md border border-border bg-background/80 text-muted-foreground outline-none transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card";
function graphNodeCompactPortSummary(node) {
  const input = node.inputs?.[0];
  const output = node.outputs?.[0];
  if (input && output) {
    return `${graphNodePortSummaryLabel(input)} -> ${graphNodePortSummaryLabel(output)}`;
  }
  if (input || output) {
    return graphNodePortSummaryLabel(input ?? output);
  }
  return "No ports";
}
function graphNodePortSummaryLabel(port) {
  if (!port) {
    return "port";
  }
  return formatGraphNodePortKind(getGraphNodePortTypeLabel(port) ?? port.badge ?? port.label);
}
function getGraphNodePortTypeLabel(port) {
  if (!port.type) {
    return port.kind;
  }
  if (typeof port.type === "string") {
    return port.type.trim();
  }
  const label = port.type.label ?? port.type.source ?? port.type.kind;
  return typeof label === "string" ? label.trim() : port.kind;
}
function getGraphNodePortTypeSource(port) {
  if (!port.type) {
    return void 0;
  }
  const source = typeof port.type === "string" ? port.type : port.type.source ?? port.type.kind;
  return typeof source === "string" ? source.trim() : void 0;
}
function getGraphNodePortLayout(node) {
  const hasInputs = (node.inputs?.length ?? 0) > 0;
  const hasOutputs = (node.outputs?.length ?? 0) > 0;
  if (hasInputs && !hasOutputs) {
    return "input-only";
  }
  if (!hasInputs && hasOutputs) {
    return "output-only";
  }
  return "duplex";
}
function getGraphNodeGeometry(node, options = {}) {
  return getGraphEditorNodeGeometry(node, options);
}
function getGraphNodeSize(node, options = {}) {
  return getGraphEditorNodeSize(node, options);
}
function getGraphNodeBodyHeight(node, options = {}) {
  return getGraphEditorNodeBodyHeight(node, options);
}
function getGraphNodePortCenterOffset(node, portIndex, options = {}, direction) {
  return getGraphEditorNodePortCenterOffset(node, portIndex, options, direction);
}
function getGraphNodeToneFromStatus(status) {
  if (status === "success") {
    return "success";
  }
  if (status === "warning") {
    return "warning";
  }
  if (status === "error") {
    return "error";
  }
  if (status === "running") {
    return "info";
  }
  return "neutral";
}
function resolveGraphNodeTone(tone) {
  if (tone === "success" || tone === "emerald") {
    return "success";
  }
  if (tone === "warning" || tone === "amber") {
    return "warning";
  }
  if (tone === "error" || tone === "rose") {
    return "error";
  }
  if (tone === "info" || tone === "sky") {
    return "info";
  }
  if (tone === "violet" || tone === "cyan" || tone === "indigo" || tone === "fuchsia" || tone === "slate") {
    return tone;
  }
  return "neutral";
}
var graphNodeToneClasses = {
  neutral: "border-border bg-muted/50",
  success: "border-success/25 bg-success/10",
  warning: "border-warning/30 bg-warning/10",
  error: "border-destructive/30 bg-destructive/10",
  info: "border-info/25 bg-info/10",
  violet: "border-violet-500/25 bg-violet-500/10",
  cyan: "border-cyan-500/25 bg-cyan-500/10",
  indigo: "border-indigo-500/25 bg-indigo-500/10",
  fuchsia: "border-fuchsia-500/25 bg-fuchsia-500/10",
  slate: "border-slate-500/25 bg-slate-500/10"
};
var graphNodeToneIndicatorClasses = {
  neutral: "text-muted-foreground",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
  info: "text-info",
  violet: "text-violet-500",
  cyan: "text-cyan-500",
  indigo: "text-indigo-500",
  fuchsia: "text-fuchsia-500",
  slate: "text-slate-500"
};
function getGraphNodeToneClasses(tone) {
  return graphNodeToneClasses[resolveGraphNodeTone(tone)];
}
function getGraphNodeToneIndicatorClass(tone) {
  return graphNodeToneIndicatorClasses[resolveGraphNodeTone(tone)];
}
function getGraphNodeShellBorderClass(tone) {
  const resolved = resolveGraphNodeTone(tone);
  if (resolved === "error") {
    return "border-destructive/70";
  }
  if (resolved === "warning") {
    return "border-warning/80";
  }
  return "border-border";
}
function getGraphNodePackageLabel(node) {
  return node.packageLabel;
}
function graphNodeInlineTitle(node) {
  const input = node.inputs?.[0];
  const output = node.outputs?.[0];
  if (input && output) {
    return `${node.label} - ${input.label} to ${output.label}`;
  }
  return `${node.label} - ${(input ?? output)?.label ?? "port"}`;
}
var graphNodeNeutralPortTypes = /* @__PURE__ */ new Set(["any", "never", "null", "undefined", "unknown", "void"]);
var graphNodePortChartTokenCount = 8;
function getGraphNodePortColor(port) {
  if (port.color) {
    return port.color;
  }
  const key = (port.kind ?? getGraphNodePortTypeLabel(port) ?? port.badge ?? port.label).toLowerCase().trim();
  const slug = key.replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  const fallback = graphNodeNeutralPortTypes.has(key) ? "var(--muted-foreground)" : `var(--chart-${hashGraphNodePortType(key) % graphNodePortChartTokenCount + 1})`;
  return slug ? `var(--graph-editor-port-${slug}, ${fallback})` : fallback;
}
function hashGraphNodePortType(value) {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash, 33) + value.charCodeAt(index) >>> 0;
  }
  return hash;
}
function formatGraphNodePortKind(value) {
  return value.replace(/[_-]/g, " ");
}

// src/react/graph-canvas/semantic-zoom.ts
var graphCanvasSemanticZoomDefaults = {
  enabled: true,
  labelsZoom: 0.6,
  fullZoom: 0.75,
  hysteresis: 0.03
};
function positiveOr(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}
function resolveGraphCanvasSemanticZoom(option) {
  if (option === false) {
    return { ...graphCanvasSemanticZoomDefaults, enabled: false };
  }
  const options = option === true || option === void 0 ? {} : option;
  const fullZoom = positiveOr(options.fullZoom, graphCanvasSemanticZoomDefaults.fullZoom);
  const labelsZoom = Math.min(
    positiveOr(options.labelsZoom, Math.min(graphCanvasSemanticZoomDefaults.labelsZoom, fullZoom)),
    fullZoom
  );
  const hysteresis = typeof options.hysteresis === "number" && Number.isFinite(options.hysteresis) && options.hysteresis >= 0 ? options.hysteresis : graphCanvasSemanticZoomDefaults.hysteresis;
  return { enabled: options.enabled !== false, labelsZoom, fullZoom, hysteresis };
}
function getLevelRange(level, { labelsZoom, fullZoom }) {
  if (level === "full") return [fullZoom, Infinity];
  if (level === "labels") return [labelsZoom, fullZoom];
  return [-Infinity, labelsZoom];
}
function getGraphCanvasDetailLevel(zoom, semanticZoom, previous) {
  if (!semanticZoom.enabled) {
    return "full";
  }
  if (!Number.isFinite(zoom) || zoom <= 0) {
    return previous ?? "full";
  }
  const next = zoom >= semanticZoom.fullZoom ? "full" : zoom >= semanticZoom.labelsZoom ? "labels" : "overview";
  if (!previous || previous === next) {
    return next;
  }
  const [lower, upper] = getLevelRange(previous, semanticZoom);
  return zoom >= lower - semanticZoom.hysteresis && zoom < upper + semanticZoom.hysteresis ? previous : next;
}
function getGraphCanvasNodeDetailLevel(canvasLevel, hostLevel, revealed) {
  const level = hostLevel ?? canvasLevel;
  return revealed ? maxGraphNodeDetailLevel(level, revealed) : level;
}

// src/react/graph-canvas/wire-ties.ts
var graphCanvasWireTieSlotSpacing = 8;
var graphCanvasWireTieHandleWidth = 24;
var graphCanvasWireTieStrokeMinLength = 6;
var graphCanvasWireTieDragThreshold = 3;
var emptyRoutes = /* @__PURE__ */ new Map();
function getGraphCanvasWireTieRoutes(ties, liveEdgeIds) {
  if (ties.length === 0) {
    return emptyRoutes;
  }
  const routes = /* @__PURE__ */ new Map();
  for (const tie of ties) {
    const members = getGraphCanvasWireTieLiveMembers(tie, liveEdgeIds, routes);
    members.forEach((edgeId, slot) => {
      routes.set(edgeId, {
        tieId: tie.id,
        point: { x: tie.x, y: tie.y + getGraphCanvasWireTieSlotOffset(slot, members.length) },
        slot,
        slotCount: members.length
      });
    });
  }
  return routes;
}
function getGraphCanvasWireTieLiveMembers(tie, liveEdgeIds, claimed) {
  return tie.edgeIds.filter((edgeId) => liveEdgeIds.has(edgeId) && !claimed?.has(edgeId));
}
function getGraphCanvasWireTieSlotOffset(slot, count) {
  return (slot - (count - 1) / 2) * graphCanvasWireTieSlotSpacing;
}
function getGraphCanvasWireTieHandleSize(count) {
  return {
    width: graphCanvasWireTieHandleWidth,
    height: Math.max(28, Math.max(count - 1, 0) * graphCanvasWireTieSlotSpacing + 20)
  };
}
function getGraphCanvasWireTieBounds(tie, count) {
  const size = getGraphCanvasWireTieHandleSize(count);
  return {
    x: tie.x - size.width / 2,
    y: tie.y - size.height / 2,
    width: size.width,
    height: size.height
  };
}
function getGraphCanvasEdgeCubics(source, target, waypoint) {
  if (!waypoint) {
    return [getGraphCanvasHorizontalCubic(source, target)];
  }
  return [
    getGraphCanvasHorizontalCubic(source, waypoint),
    getGraphCanvasHorizontalCubic(waypoint, target)
  ];
}
function getGraphCanvasHorizontalCubic(source, target) {
  const handle = getGraphCanvasEdgeCurveHandle(source, target);
  return [
    source,
    { x: source.x + handle, y: source.y },
    { x: target.x - handle, y: target.y },
    target
  ];
}
function getGraphCanvasCubicsPath(cubics) {
  return cubics.map(
    ([start, first, second, end], index) => `${index === 0 ? `M ${start.x} ${start.y} ` : ""}C ${first.x} ${first.y}, ${second.x} ${second.y}, ${end.x} ${end.y}`
  ).join(" ");
}
function getGraphCanvasRoutedEdgeCurveBounds(source, target, waypoint) {
  if (!waypoint) {
    return getGraphCanvasEdgeCurveBounds(source, target);
  }
  const first = getGraphCanvasEdgeCurveBounds(source, waypoint);
  const second = getGraphCanvasEdgeCurveBounds(waypoint, target);
  const minX = Math.min(first.x, second.x);
  const minY = Math.min(first.y, second.y);
  const maxX = Math.max(first.x + first.width, second.x + second.width);
  const maxY = Math.max(first.y + first.height, second.y + second.height);
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
var strokeSamplesPerCubic = 24;
function getGraphCanvasCubicPoint([start, first, second, end], t) {
  const inverse = 1 - t;
  const a = inverse * inverse * inverse;
  const b = 3 * inverse * inverse * t;
  const c = 3 * inverse * t * t;
  const d = t * t * t;
  return {
    x: a * start.x + b * first.x + c * second.x + d * end.x,
    y: a * start.y + b * first.y + c * second.y + d * end.y
  };
}
function getSegmentIntersection(p1, p2, p3, p4) {
  const denominator = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
  if (denominator === 0) {
    return null;
  }
  const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denominator;
  const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denominator;
  if (ua < 0 || ua > 1 || ub < 0 || ub > 1) {
    return null;
  }
  return { x: p1.x + ua * (p2.x - p1.x), y: p1.y + ua * (p2.y - p1.y) };
}
function getGraphCanvasStrokeCrossing(stroke, cubics) {
  const length = Math.hypot(stroke.end.x - stroke.start.x, stroke.end.y - stroke.start.y);
  if (length < graphCanvasWireTieStrokeMinLength) {
    return null;
  }
  const minX = Math.min(stroke.start.x, stroke.end.x);
  const maxX = Math.max(stroke.start.x, stroke.end.x);
  const minY = Math.min(stroke.start.y, stroke.end.y);
  const maxY = Math.max(stroke.start.y, stroke.end.y);
  for (const cubic of cubics) {
    const xs = cubic.map((point) => point.x);
    const ys = cubic.map((point) => point.y);
    if (Math.max(...xs) < minX || Math.min(...xs) > maxX || Math.max(...ys) < minY || Math.min(...ys) > maxY) {
      continue;
    }
    let previous = cubic[0];
    for (let sample = 1; sample <= strokeSamplesPerCubic; sample += 1) {
      const next = getGraphCanvasCubicPoint(cubic, sample / strokeSamplesPerCubic);
      const crossing = getSegmentIntersection(stroke.start, stroke.end, previous, next);
      if (crossing) {
        return crossing;
      }
      previous = next;
    }
  }
  return null;
}
function planGraphCanvasWireTieFromStroke(stroke, edges) {
  const crossings = edges.flatMap((edge, order) => {
    const point = getGraphCanvasStrokeCrossing(stroke, edge.cubics);
    return point ? [{ edgeId: edge.id, point, order }] : [];
  });
  if (crossings.length === 0) {
    return null;
  }
  crossings.sort((left, right) => left.point.y - right.point.y || left.order - right.order);
  return {
    edgeIds: crossings.map((crossing) => crossing.edgeId),
    position: {
      x: Math.round(
        crossings.reduce((sum, crossing) => sum + crossing.point.x, 0) / crossings.length
      ),
      y: Math.round(
        crossings.reduce((sum, crossing) => sum + crossing.point.y, 0) / crossings.length
      )
    }
  };
}
function planGraphCanvasWireTieFromEndpoints(members) {
  if (members.length === 0) {
    return null;
  }
  const midpoints = members.map((member, order) => ({
    edgeId: member.id,
    order,
    point: {
      x: (member.source.x + member.target.x) / 2,
      y: (member.source.y + member.target.y) / 2
    }
  }));
  const position = {
    x: Math.round(midpoints.reduce((sum, entry) => sum + entry.point.x, 0) / midpoints.length),
    y: Math.round(midpoints.reduce((sum, entry) => sum + entry.point.y, 0) / midpoints.length)
  };
  midpoints.sort((left, right) => left.point.y - right.point.y || left.order - right.order);
  return { edgeIds: midpoints.map((entry) => entry.edgeId), position };
}
var graphCanvasWireTieKeys = /* @__PURE__ */ new Set([
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "Delete",
  "Backspace"
]);
function isGraphCanvasWireTieKeyboardEvent(event) {
  return graphCanvasWireTieKeys.has(event.key) && event.target instanceof Element && event.target.closest("[data-slot='workflow-builder-wire-tie-frame']") !== null;
}
function getGraphCanvasEdgeGeometry(sourcePoint, targetPoint, route) {
  const cubics = getGraphCanvasEdgeCubics(sourcePoint, targetPoint, route?.point);
  return {
    line: { path: getGraphCanvasCubicsPath(cubics) },
    sourcePoint,
    targetPoint,
    cubics,
    ...route ? { route } : {}
  };
}

// src/react/graph-canvas/annotations.ts
var graphCanvasAnnotationDragThreshold = 3;
var graphCanvasAnnotationIconSize = 48;
var graphCanvasAnnotationKeyboardStep = 10;
var graphCanvasAnnotationAttachCandidateLimit = 8;
var graphCanvasAnnotationKeys = /* @__PURE__ */ new Set([
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "Delete",
  "Backspace",
  "Enter",
  "F2"
]);
function isGraphCanvasAnnotationKeyboardEvent(event) {
  return graphCanvasAnnotationKeys.has(event.key) && event.target instanceof Element && event.target.closest("[data-slot='workflow-builder-annotation']") !== null;
}
function getGraphCanvasAnnotationBounds(annotation, iconOnly) {
  return iconOnly ? {
    x: annotation.x,
    y: annotation.y,
    width: graphCanvasAnnotationIconSize,
    height: graphCanvasAnnotationIconSize
  } : getGraphEditorAnnotationBounds(annotation);
}
function getGraphCanvasRenderedAnnotations(annotations, options = {}) {
  if (annotations.length === 0) {
    return annotations;
  }
  const pinned = new Set(options.pinnedIds?.filter(Boolean));
  return annotations.filter((annotation) => {
    if (isGraphCanvasAnnotationHidden(annotation, options.hiddenNodeIds)) {
      return false;
    }
    return !options.queryBounds || pinned.has(annotation.id) || graphEditorBoundsIntersect(
      getGraphCanvasAnnotationBounds(annotation, options.iconOnly === true),
      options.queryBounds
    );
  });
}
function isGraphCanvasAnnotationHidden(annotation, hiddenNodeIds) {
  return annotation.attachedTo?.type === "node" && hiddenNodeIds?.has(annotation.attachedTo.id);
}
function getGraphCanvasAnnotationAttachCandidates(annotation, targets, limit = graphCanvasAnnotationAttachCandidateLimit) {
  const center = {
    x: annotation.x + annotation.width / 2,
    y: annotation.y + annotation.height / 2
  };
  const candidates = [];
  for (const { target, label, bounds } of targets) {
    if (annotation.attachedTo?.type === target.type && annotation.attachedTo.id === target.id) {
      continue;
    }
    const dx = Math.max(bounds.x - center.x, 0, center.x - (bounds.x + bounds.width));
    const dy = Math.max(bounds.y - center.y, 0, center.y - (bounds.y + bounds.height));
    candidates.push({ target, label, distance: Math.hypot(dx, dy) });
  }
  candidates.sort(
    (left, right) => left.distance - right.distance || compareText(left.label, right.label) || compareText(left.target.id, right.target.id)
  );
  return candidates.slice(0, Math.max(0, limit));
}
function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

// src/react/graph-canvas/edge-drop.ts
var graphCanvasEdgeDropScreenTolerance = 8;
var edgeDropSamplesPerCubic = 24;
function getGraphCanvasEdgeDropTolerance(zoom) {
  return Math.max(
    graphCanvasEdgeCurveMargin,
    graphCanvasEdgeDropScreenTolerance / (zoom > 0 ? zoom : 1)
  );
}
function getGraphCanvasEdgeDropQueryBounds(point, tolerance) {
  return {
    x: point.x - tolerance,
    y: point.y - tolerance,
    width: tolerance * 2,
    height: tolerance * 2
  };
}
function getPointSegmentDistance(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.min(
    1,
    Math.max(0, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)
  );
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}
function getGraphCanvasCubicsDistance(point, cubics, limit = Number.POSITIVE_INFINITY) {
  let best = Number.POSITIVE_INFINITY;
  for (const cubic of cubics) {
    const xs = cubic.map((controlPoint) => controlPoint.x);
    const ys = cubic.map((controlPoint) => controlPoint.y);
    if (point.x < Math.min(...xs) - limit || point.x > Math.max(...xs) + limit || point.y < Math.min(...ys) - limit || point.y > Math.max(...ys) + limit) {
      continue;
    }
    let previous = cubic[0];
    for (let sample = 1; sample <= edgeDropSamplesPerCubic; sample += 1) {
      const next = getGraphCanvasCubicPoint(cubic, sample / edgeDropSamplesPerCubic);
      best = Math.min(best, getPointSegmentDistance(point, previous, next));
      previous = next;
    }
  }
  return best;
}
function findGraphCanvasEdgeNearPoint(point, tolerance, candidates) {
  let edgeId = null;
  let distance = Number.POSITIVE_INFINITY;
  let tested = 0;
  for (const candidate of candidates) {
    tested += 1;
    const candidateDistance = getGraphCanvasCubicsDistance(point, candidate.cubics, tolerance);
    if (candidateDistance <= tolerance && candidateDistance < distance) {
      edgeId = candidate.id;
      distance = candidateDistance;
    }
  }
  return { edgeId, distance, tested };
}
function getGraphCanvasEdgeAnchorPoint(cubics) {
  if (cubics.length === 0) {
    return { x: 0, y: 0 };
  }
  if (cubics.length > 1) {
    return cubics[0][3];
  }
  return getGraphCanvasCubicPoint(cubics[0], 0.5);
}

// src/react/graph-canvas/surface-gestures.ts
var graphCanvasDefaultSurfaceGestures = {
  wheel: [
    { modifiers: { ctrl: true }, action: "zoom" },
    { modifiers: { meta: true }, action: "zoom" }
  ],
  drag: [
    { modifiers: { alt: true }, action: "wire-tie" },
    { modifiers: { shift: true }, action: "marquee" },
    { modifiers: { ctrl: true }, action: "marquee" },
    { modifiers: { meta: true }, action: "marquee" },
    { action: "pan" },
    { action: "marquee" }
  ],
  wheelZoom: "step"
};
var modifierKeys = ["ctrl", "shift", "alt", "meta"];
function getGraphCanvasModifierState(event) {
  return { ctrl: event.ctrlKey, shift: event.shiftKey, alt: event.altKey, meta: event.metaKey };
}
function matchesGraphCanvasModifiers(match, state) {
  return modifierKeys.every((key) => match?.[key] === void 0 || match[key] === state[key]);
}
function isAvailable(action, available) {
  switch (action) {
    case "none":
      return true;
    case "zoom":
      return available.zoom;
    case "marquee":
      return available.marquee;
    case "wire-tie":
      return available.wireTie;
    default:
      return available.pan;
  }
}
function resolveRule(rules, state, available) {
  for (const rule of rules) {
    if (matchesGraphCanvasModifiers(rule.modifiers, state) && isAvailable(rule.action, available)) {
      return rule.action;
    }
  }
  return "none";
}
function resolveGraphCanvasWheelAction(gestures, state, available) {
  return resolveRule(gestures?.wheel ?? graphCanvasDefaultSurfaceGestures.wheel, state, available);
}
function resolveGraphCanvasSurfaceDragAction(gestures, state, available) {
  return resolveRule(gestures?.drag ?? graphCanvasDefaultSurfaceGestures.drag, state, available);
}
var graphCanvasWheelLineHeight = 16;
var graphCanvasWheelZoomRate = 2e-3;
function getGraphCanvasWheelDelta(event, page) {
  if (event.deltaMode === 1) {
    return {
      x: event.deltaX * graphCanvasWheelLineHeight,
      y: event.deltaY * graphCanvasWheelLineHeight
    };
  }
  if (event.deltaMode === 2) {
    return { x: event.deltaX * page.width, y: event.deltaY * page.height };
  }
  return { x: event.deltaX, y: event.deltaY };
}
function getGraphCanvasWheelPan(action, delta) {
  switch (action) {
    case "pan-x":
      return { x: -(delta.x || delta.y), y: 0 };
    case "pan-y":
      return { x: 0, y: -(delta.y || delta.x) };
    case "pan":
      return { x: -delta.x, y: -delta.y };
    default:
      return { x: 0, y: 0 };
  }
}
function getGraphCanvasWheelZoomFactor(mode, delta) {
  if (mode === "continuous") {
    return Math.exp(-delta.y * graphCanvasWheelZoomRate);
  }
  return delta.y > 0 ? 0.9 : 1.1;
}
function getGraphCanvasSurfaceGesturesFromBindings(bindings, actions) {
  const wheel = [];
  const drag = [];
  const seen = /* @__PURE__ */ new Set();
  for (const binding of bindings) {
    const action = Object.hasOwn(actions, binding.action) ? actions[binding.action] : void 0;
    const stroke = binding.sequence.length === 1 ? binding.sequence[0] : void 0;
    if (!action || !stroke || stroke.modifiers?.altGraph) {
      continue;
    }
    const modifiers = {
      ctrl: Boolean(stroke.modifiers?.ctrl),
      shift: Boolean(stroke.modifiers?.shift),
      alt: Boolean(stroke.modifiers?.alt),
      meta: Boolean(stroke.modifiers?.meta)
    };
    const key = `${stroke.device}:${modifierKeys.map((name) => Number(modifiers[name])).join("")}`;
    if (stroke.device === "wheel" && isWheelAction(action)) {
      if (!seen.has(key)) {
        seen.add(key);
        wheel.push({ modifiers, action });
      }
    } else if (stroke.device === "mouseButton" && stroke.button === 0 && isDragAction(action)) {
      if (!seen.has(key)) {
        seen.add(key);
        drag.push({ modifiers, action });
      }
    }
  }
  return { wheel, drag };
}
function isWheelAction(action) {
  return ["none", "pan-x", "pan-y", "pan", "zoom"].includes(action);
}
function isDragAction(action) {
  return ["none", "pan", "marquee", "wire-tie"].includes(action);
}

// src/react/graph-canvas/work-counters.ts
var graphCanvasWorkCounterNames = [
  "nodePlans",
  "nodeCandidates",
  "nodesRendered",
  "nodeDetailPlans",
  "portsRendered",
  "edgePlans",
  "edgeCandidates",
  "edgeGeometry",
  "nodeIndexBuilds",
  "nodeIndexUpdates",
  "nodeIndexReuses",
  "edgeIndexBuilds",
  "edgeIndexUpdates",
  "edgeIndexReuses",
  "snapQueries",
  "snapCandidates",
  "navigationQueries",
  "navigationCandidates",
  "marqueeQueries",
  "marqueeCandidates",
  "edgeHitQueries",
  "edgeHitCandidates",
  "nodeSearches",
  "nodeSearchCandidates",
  "dependencyTraces",
  "dependencyTraceVisits",
  "portMeasurementPasses",
  "portMeasurements",
  "nodeScans",
  "edgeScans"
];
function createGraphCanvasWorkCounters() {
  const counters = {};
  resetGraphCanvasWorkCounters(counters);
  return counters;
}
function resetGraphCanvasWorkCounters(counters) {
  for (const name of graphCanvasWorkCounterNames) {
    counters[name] = 0;
  }
}
function diffGraphCanvasWorkCounters(after, before) {
  const diff = {};
  for (const name of graphCanvasWorkCounterNames) {
    diff[name] = after[name] - before[name];
  }
  return diff;
}

// src/react/graph-canvas/viewport.ts
function getGraphCanvasBoundsUnion(boxes) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const box of boxes) {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }
  return minX <= maxX && minY <= maxY ? { x: minX, y: minY, width: maxX - minX, height: maxY - minY } : null;
}
var graphCanvasViewportPadding = 48;
function getGraphCanvasViewportForBounds(bounds, area, {
  minZoom,
  maxZoom,
  padding = graphCanvasViewportPadding,
  zoom,
  align = "start"
}) {
  const fitZoom = Math.min(
    Math.max(area.width - padding * 2, 1) / Math.max(bounds.width, 1),
    Math.max(area.height - padding * 2, 1) / Math.max(bounds.height, 1)
  );
  const nextZoom = Math.min(
    maxZoom,
    Math.max(minZoom, zoom === void 0 ? fitZoom : Math.min(zoom, fitZoom))
  );
  const left = area.scrollLeft ?? 0;
  const top = area.scrollTop ?? 0;
  if (align === "center") {
    return {
      x: Math.round(left + area.width / 2 - (bounds.x + bounds.width / 2) * nextZoom),
      y: Math.round(top + area.height / 2 - (bounds.y + bounds.height / 2) * nextZoom),
      zoom: nextZoom
    };
  }
  return {
    x: Math.round(left + padding - bounds.x * nextZoom),
    y: Math.round(top + padding - bounds.y * nextZoom),
    zoom: nextZoom
  };
}
function isGraphCanvasBoundsInView(bounds, viewport, area, padding = 0) {
  const left = viewport.x + bounds.x * viewport.zoom - (area.scrollLeft ?? 0);
  const top = viewport.y + bounds.y * viewport.zoom - (area.scrollTop ?? 0);
  return left >= padding && top >= padding && left + bounds.width * viewport.zoom <= area.width - padding && top + bounds.height * viewport.zoom <= area.height - padding;
}

// src/react/graph-canvas/components/GraphCanvas.tsx
import { cn as cn19 } from "@moritzbrantner/ui";
import * as React32 from "react";

// src/react/graph-canvas/edge-presentation.ts
function getGraphCanvasEdgeStatusColor(status) {
  if (status === "error") {
    return "var(--destructive)";
  }
  if (status === "success") {
    return "var(--success)";
  }
  if (status === "running") {
    return "var(--info)";
  }
  return void 0;
}
function describeGraphCanvasCollapsedEdge(edge, projection) {
  if (!projection) {
    return void 0;
  }
  const label = (nodeId) => {
    const groupId = projection.groupIdByNodeId.get(nodeId);
    return groupId ? projection.groupById.get(groupId)?.label ?? groupId : null;
  };
  const source = label(edge.sourceNodeId);
  const target = label(edge.targetNodeId);
  const parts = [
    source ? `From collapsed group ${source}` : null,
    target ? `${source ? "into" : "Into"} collapsed group ${target}` : null
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : void 0;
}
function describeGraphCanvasEndpoint(nodeById, nodeId, portId, direction) {
  const node = nodeById.get(nodeId);
  const ports = direction === "input" ? node?.inputs : node?.outputs;
  const port = ports?.find((candidate) => candidate.id === portId);
  return `${node?.label || nodeId} \xB7 ${port?.label || portId}`;
}
function describeEdgeEndpoints(edge, nodeById) {
  return `${describeGraphCanvasEndpoint(nodeById, edge.sourceNodeId, edge.sourcePortId, "output")} \u2192 ${describeGraphCanvasEndpoint(nodeById, edge.targetNodeId, edge.targetPortId, "input")}`;
}
function describeTiedEdge(edge, tieId, nodeById) {
  return `${describeEdgeEndpoints(edge, nodeById)}, routed through wire tie ${tieId}`;
}

// src/react/graph-canvas/hooks/useGraphCanvasAnnotations.ts
import * as React3 from "react";

// src/react/graph-canvas/interaction-controller.ts
var graphCanvasInteractionDomains = [
  "viewport",
  "selection",
  "nodeDrag",
  "connection",
  "surfaceGesture",
  "pins",
  "wireTie",
  "edgeDrop",
  "annotation"
];
var emptySelection = { nodeIds: [], edgeIds: [] };
var graphCanvasConnectionDragThreshold = 4;
var graphCanvasClickTolerance = 4;
var isBeyondClickTolerance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y) >= graphCanvasClickTolerance;
var isEmptySelection = (selection) => selection.nodeIds.length === 0 && selection.edgeIds.length === 0 && (selection.groupIds?.length ?? 0) === 0;
function defaultFrameScheduler() {
  if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
    return null;
  }
  return {
    request: (callback) => window.requestAnimationFrame(callback),
    cancel: (handle) => window.cancelAnimationFrame(handle)
  };
}
function createGraphCanvasInteractionController(init = {}, initialOptions = {}) {
  const defaultZoom = init.defaultZoom ?? 1;
  let options = initialOptions;
  let state = {
    viewport: init.defaultViewport ?? { x: 0, y: 0, zoom: defaultZoom },
    selection: init.defaultSelection ?? emptySelection,
    nodeDrag: null,
    connection: { pending: null, drag: null },
    surfaceGesture: { marquee: null, pan: null },
    pins: {
      focusedNodeId: null,
      keyboardTargetNodeId: null,
      hoveredEdgeId: null,
      focusedEdgeId: null
    },
    wireTie: { drag: null, stroke: null },
    edgeDrop: { candidate: null },
    annotation: { drag: null }
  };
  const listeners = new Map(
    graphCanvasInteractionDomains.map((domain) => [domain, /* @__PURE__ */ new Set()])
  );
  const notifications = Object.fromEntries(
    graphCanvasInteractionDomains.map((domain) => [domain, 0])
  );
  let resolvedViewport = null;
  let pendingDragNodes = null;
  let pointerInputSeen = false;
  let nodeDragMoved = false;
  let surfacePress = null;
  let edgeDropDisarmed = false;
  let dragFrame = null;
  const getScheduler = () => options.frameScheduler === void 0 ? defaultFrameScheduler() : options.frameScheduler;
  const update = (patch) => {
    const changed = [];
    for (const domain of graphCanvasInteractionDomains) {
      if (domain in patch && patch[domain] !== state[domain]) {
        changed.push(domain);
      }
    }
    if (changed.length === 0) {
      return;
    }
    state = { ...state, ...patch };
    for (const domain of changed) {
      notifications[domain] += 1;
      for (const listener of listeners.get(domain)) {
        listener();
      }
    }
  };
  const clampZoom = (zoom) => Math.min(Math.max(zoom, options.minZoom ?? 0.5), options.maxZoom ?? 1.75);
  const cancelDragFrame = () => {
    if (dragFrame) {
      dragFrame.scheduler.cancel(dragFrame.handle);
      dragFrame = null;
    }
  };
  const controller = {
    getState: () => state,
    subscribe(domains, listener) {
      const subscribed = typeof domains === "string" ? [domains] : domains;
      for (const domain of subscribed) {
        listeners.get(domain).add(listener);
      }
      return () => {
        for (const domain of subscribed) {
          listeners.get(domain).delete(listener);
        }
      };
    },
    /** Latest props; assigning never notifies, so it is safe during render. */
    setOptions(nextOptions) {
      options = nextOptions;
    },
    getStats: () => ({ notifications: { ...notifications } }),
    // Input ------------------------------------------------------------------------------------
    /**
     * Gates every press, move, and release handler so each physical gesture has one owner.
     * Browsers follow pointer events with compatibility mouse events for the same press; handling
     * both ran every press twice, so a toggle undid itself (#176). The first pointer event marks
     * the canvas pointer-driven and later mouse events are refused. Without pointer events, mouse
     * events stay the input.
     *
     * Only the first finger drives gestures (#179): a further touch (`isPrimary: false`) never
     * starts, moves, or ends the first finger's pan or drag.
     */
    acceptsInput(eventType, pointer) {
      if (eventType.startsWith("pointer")) {
        pointerInputSeen = true;
        return !(pointer?.pointerType === "touch" && pointer.isPrimary === false);
      }
      return !pointerInputSeen;
    },
    // Viewport ---------------------------------------------------------------------------------
    /** Controlled viewport, else the internal one with a controlled zoom applied. Stable identity. */
    getViewport() {
      const internal = state.viewport;
      if (resolvedViewport && resolvedViewport.internal === internal && resolvedViewport.controlled === options.viewport && resolvedViewport.zoom === options.zoom) {
        return resolvedViewport.value;
      }
      const value = options.viewport ?? (options.zoom === void 0 || options.zoom === internal.zoom ? internal : { ...internal, zoom: options.zoom });
      resolvedViewport = { internal, controlled: options.viewport, zoom: options.zoom, value };
      return value;
    },
    /** The one viewport transition: clamps zoom, stores it, and reports it. */
    commitViewport(nextViewport) {
      const safeViewport = { ...nextViewport, zoom: clampZoom(nextViewport.zoom) };
      const current = state.viewport;
      if (current.x !== safeViewport.x || current.y !== safeViewport.y || current.zoom !== safeViewport.zoom) {
        update({ viewport: safeViewport });
      }
      options.onZoomChange?.(safeViewport.zoom);
      options.onViewportChange?.(safeViewport);
      return safeViewport;
    },
    setZoom(zoom) {
      return controller.commitViewport({ ...controller.getViewport(), zoom: clampZoom(zoom) });
    },
    /** Zooms by `factor` keeping `point` (surface pixels) fixed on screen. */
    zoomAt(point, factor) {
      const viewport = controller.getViewport();
      const nextZoom = clampZoom(viewport.zoom * factor);
      const canvasPoint = {
        x: (point.x - viewport.x) / viewport.zoom,
        y: (point.y - viewport.y) / viewport.zoom
      };
      return controller.commitViewport({
        x: Math.round(point.x - canvasPoint.x * nextZoom),
        y: Math.round(point.y - canvasPoint.y * nextZoom),
        zoom: nextZoom
      });
    },
    /** Pans by `delta` (screen pixels); a zero delta commits nothing. */
    panBy(delta) {
      const viewport = controller.getViewport();
      const x = Math.round(viewport.x + delta.x);
      const y = Math.round(viewport.y + delta.y);
      if (x === viewport.x && y === viewport.y) {
        return viewport;
      }
      return controller.commitViewport({ ...viewport, x, y });
    },
    // Surface gestures -------------------------------------------------------------------------
    /**
     * Records a press on the empty surface that starts no pan or marquee (a read-only canvas), so
     * its release can still be a click that clears the selection.
     */
    beginSurfacePress(pointer) {
      surfacePress = { start: pointer, moved: false };
    },
    beginPan(pointer) {
      surfacePress = { start: pointer, moved: false };
      update({
        surfaceGesture: {
          marquee: null,
          pan: { startX: pointer.x, startY: pointer.y, viewport: controller.getViewport() }
        }
      });
    },
    /** Moves an active pan; returns false when no pan is active. */
    updatePan(pointer) {
      const pan = state.surfaceGesture.pan;
      if (!pan) {
        return false;
      }
      if (surfacePress && !surfacePress.moved) {
        surfacePress.moved = isBeyondClickTolerance(surfacePress.start, pointer);
      }
      controller.commitViewport({
        ...pan.viewport,
        x: Math.round(pan.viewport.x + pointer.x - pan.startX),
        y: Math.round(pan.viewport.y + pointer.y - pan.startY)
      });
      return true;
    },
    beginMarquee(marquee) {
      surfacePress = null;
      update({ surfaceGesture: { marquee, pan: null } });
    },
    /** Moves an active marquee; returns false when no marquee is active. */
    updateMarquee(pointerPoint) {
      const { marquee } = state.surfaceGesture;
      if (!marquee) {
        return false;
      }
      if (marquee.pointerPoint.x !== pointerPoint.x || marquee.pointerPoint.y !== pointerPoint.y) {
        update({
          surfaceGesture: { ...state.surfaceGesture, marquee: { ...marquee, pointerPoint } }
        });
      }
      return true;
    },
    /**
     * Ends any surface gesture and returns the marquee that was active, if any. `release` is the
     * pointer (screen pixels) of a release on the surface: a press that never left the click
     * tolerance is an empty-canvas click and clears the selection (#177). A pan that moved, a
     * marquee, and a gesture that ends without a release (leave, cancel) keep it.
     */
    endSurfaceGesture(release) {
      const { marquee, pan } = state.surfaceGesture;
      const press = surfacePress;
      surfacePress = null;
      if (marquee || pan) {
        update({ surfaceGesture: { marquee: null, pan: null } });
      }
      if (release && press && !press.moved && !isBeyondClickTolerance(press.start, release) && !isEmptySelection(controller.getSelection())) {
        controller.commitSelection(emptySelection);
      }
      return marquee;
    },
    // Selection --------------------------------------------------------------------------------
    getSelection: () => options.selection ?? state.selection,
    /**
     * The one selection transition for controlled and uncontrolled canvases: normalizes against
     * the document, stores it, and reports it.
     */
    commitSelection(selection) {
      const normalized = options.normalizeSelection?.(selection) ?? selection;
      update({ selection: normalized });
      options.onSelectionCommit?.(normalized);
      return normalized;
    },
    // Node drag --------------------------------------------------------------------------------
    beginNodeDrag(drag) {
      nodeDragMoved = false;
      edgeDropDisarmed = false;
      update({ nodeDrag: drag });
    },
    /**
     * Records the pointer (screen pixels) of an active node drag and returns whether the drag has
     * left the click tolerance. A drag that never does ends as a click.
     */
    trackNodeDragPointer(pointer) {
      const drag = state.nodeDrag;
      if (drag && !nodeDragMoved) {
        nodeDragMoved = isBeyondClickTolerance({ x: drag.startX, y: drag.startY }, pointer);
      }
      return nodeDragMoved;
    },
    /** Reports dragged positions, coalesced to one `onNodesChange` per frame unless `immediate`. */
    scheduleNodesChange(nextNodes, immediate = false) {
      const scheduler = getScheduler();
      if (immediate || !scheduler) {
        pendingDragNodes = immediate ? null : nextNodes;
        cancelDragFrame();
        options.onNodesChange?.(nextNodes);
        return;
      }
      pendingDragNodes = nextNodes;
      if (dragFrame) {
        return;
      }
      dragFrame = {
        scheduler,
        handle: scheduler.request(() => {
          dragFrame = null;
          const pending = pendingDragNodes;
          pendingDragNodes = null;
          if (pending) {
            options.onNodesChange?.(pending);
          }
        })
      };
    },
    /** The latest dragged nodes, including a frame not yet reported, or `fallbackNodes`. */
    getNodeDragNodes(fallbackNodes) {
      return pendingDragNodes ?? fallbackNodes;
    },
    /**
     * Ends an active drag, reporting the latest dragged nodes (or `fallbackNodes`) unless `report`
     * is false: a host that took the drop commits them itself (#200). A drag that ends in a
     * `released` pointer without leaving the click tolerance was a click and commits the drag's
     * `clickSelection`; a drag ended by leave or cancel never does. Its Edge drop preview ends
     * with it.
     */
    endNodeDrag(fallbackNodes, released = false, report = true) {
      const drag = state.nodeDrag;
      if (!drag) {
        return false;
      }
      const nextNodes = pendingDragNodes ?? fallbackNodes;
      pendingDragNodes = null;
      if (report) {
        options.onNodesChangeEnd?.(nextNodes);
      }
      edgeDropDisarmed = false;
      update({
        nodeDrag: null,
        edgeDrop: state.edgeDrop.candidate ? { candidate: null } : state.edgeDrop
      });
      if (released && drag.clickSelection && !nodeDragMoved) {
        controller.commitSelection(drag.clickSelection);
      }
      nodeDragMoved = false;
      return true;
    },
    // Connections ------------------------------------------------------------------------------
    setPendingConnection(pending) {
      update({ connection: { pending, drag: null } });
    },
    beginConnectionDrag(drag, pending = null) {
      update({ connection: { pending, drag } });
    },
    /**
     * Moves an active connection drag. A new connection that crosses the drag threshold reports
     * `onStarted` exactly once. Returns false when no drag is active.
     */
    updateConnectionDrag(pointerPoint, candidate, onStarted) {
      const drag = state.connection.drag;
      if (!drag) {
        return false;
      }
      if (drag.type === "new" && !drag.started) {
        const distance = Math.hypot(
          pointerPoint.x - drag.startPoint.x,
          pointerPoint.y - drag.startPoint.y
        );
        const started = distance >= graphCanvasConnectionDragThreshold;
        update({
          connection: {
            ...state.connection,
            drag: { ...drag, ...candidate, pointerPoint, started }
          }
        });
        if (started) {
          onStarted?.({ sourceNodeId: drag.sourceNodeId, sourcePortId: drag.sourcePortId });
        }
        return true;
      }
      update({
        connection: { ...state.connection, drag: { ...drag, ...candidate, pointerPoint } }
      });
      return true;
    },
    /**
     * Drops an active connection or rewire drag without completing it (a cancelled pointer, #178)
     * and returns it, so the caller can report a cancelled new connection. A rewired edge stays
     * as it was: only a release on the empty canvas detaches it.
     */
    cancelConnectionDrag() {
      const drag = state.connection.drag;
      if (drag) {
        update({ connection: { pending: null, drag: null } });
      }
      return drag;
    },
    clearConnection() {
      const { pending, drag } = state.connection;
      if (pending || drag) {
        update({ connection: { pending: null, drag: null } });
      }
    },
    // Pins -------------------------------------------------------------------------------------
    setFocusedNode(nodeId) {
      if (state.pins.focusedNodeId !== nodeId) {
        update({ pins: { ...state.pins, focusedNodeId: nodeId } });
      }
    },
    setKeyboardTarget(nodeId) {
      if (state.pins.keyboardTargetNodeId !== nodeId) {
        update({ pins: { ...state.pins, keyboardTargetNodeId: nodeId } });
      }
    },
    setHoveredEdge(edgeId) {
      if (state.pins.hoveredEdgeId !== edgeId) {
        update({ pins: { ...state.pins, hoveredEdgeId: edgeId } });
      }
    },
    /** Clears the hover only when `edgeId` still owns it. */
    clearHoveredEdge(edgeId) {
      if (state.pins.hoveredEdgeId === edgeId) {
        update({ pins: { ...state.pins, hoveredEdgeId: null } });
      }
    },
    setFocusedEdge(edgeId) {
      if (state.pins.focusedEdgeId !== edgeId) {
        update({ pins: { ...state.pins, focusedEdgeId: edgeId } });
      }
    },
    /** Clears the edge focus only when `edgeId` still owns it. */
    clearFocusedEdge(edgeId) {
      if (state.pins.focusedEdgeId === edgeId) {
        update({ pins: { ...state.pins, focusedEdgeId: null } });
      }
    },
    // Wire ties --------------------------------------------------------------------------------
    /** Starts moving a tie from `origin` (graph coordinates) with the pointer at `startPointer`. */
    beginWireTieDrag(tieId, startPointer, origin) {
      update({
        wireTie: {
          stroke: null,
          drag: { tieId, startPointer, origin, position: origin, moved: false }
        }
      });
    },
    /**
     * Moves an active tie drag to follow `pointer` (screen pixels) at `zoom`. The position stays in
     * whole graph units. Returns false when no tie drag is active.
     */
    updateWireTieDrag(pointer, zoom, threshold = 3) {
      const drag = state.wireTie.drag;
      if (!drag) {
        return false;
      }
      const dx = pointer.x - drag.startPointer.x;
      const dy = pointer.y - drag.startPointer.y;
      const moved = drag.moved || Math.hypot(dx, dy) >= threshold;
      const position = moved ? {
        x: Math.round(drag.origin.x + dx / (zoom > 0 ? zoom : 1)),
        y: Math.round(drag.origin.y + dy / (zoom > 0 ? zoom : 1))
      } : drag.origin;
      if (moved !== drag.moved || position.x !== drag.position.x || position.y !== drag.position.y) {
        update({ wireTie: { ...state.wireTie, drag: { ...drag, moved, position } } });
      }
      return true;
    },
    /** Ends an active tie drag and returns it, so the caller commits one move. */
    endWireTieDrag() {
      const drag = state.wireTie.drag;
      if (drag) {
        update({ wireTie: { ...state.wireTie, drag: null } });
      }
      return drag;
    },
    /** Starts a tie stroke; it replaces any surface gesture, so only one gesture owns the press. */
    beginWireTieStroke(point) {
      surfacePress = null;
      update({
        surfaceGesture: state.surfaceGesture.marquee || state.surfaceGesture.pan ? { marquee: null, pan: null } : state.surfaceGesture,
        wireTie: { drag: null, stroke: { start: point, end: point } }
      });
    },
    /** Extends an active tie stroke; returns false when none is active. */
    updateWireTieStroke(point) {
      const stroke = state.wireTie.stroke;
      if (!stroke) {
        return false;
      }
      if (stroke.end.x !== point.x || stroke.end.y !== point.y) {
        update({ wireTie: { ...state.wireTie, stroke: { ...stroke, end: point } } });
      }
      return true;
    },
    /** Ends an active tie stroke and returns it. */
    endWireTieStroke() {
      const stroke = state.wireTie.stroke;
      if (stroke) {
        update({ wireTie: { ...state.wireTie, stroke: null } });
      }
      return stroke;
    },
    // Notes ------------------------------------------------------------------------------------
    /**
     * Starts moving or resizing a note from `origin` (graph coordinates) with the pointer at
     * `startPointer`. It replaces any surface gesture, so only one gesture owns the press.
     */
    beginAnnotationDrag(annotationId, mode, startPointer, origin) {
      surfacePress = null;
      update({
        surfaceGesture: state.surfaceGesture.marquee || state.surfaceGesture.pan ? { marquee: null, pan: null } : state.surfaceGesture,
        annotation: {
          drag: { annotationId, mode, startPointer, origin, rect: origin, moved: false }
        }
      });
    },
    /**
     * Follows `pointer` (screen pixels) at `zoom` in whole graph units: a move shifts the box, a
     * resize grows or shrinks it from its bottom-right corner, never below `minSize`. Returns false
     * when no note drag is active.
     */
    updateAnnotationDrag(pointer, zoom, options2 = {}) {
      const drag = state.annotation.drag;
      if (!drag) {
        return false;
      }
      const dx = pointer.x - drag.startPointer.x;
      const dy = pointer.y - drag.startPointer.y;
      const moved = drag.moved || Math.hypot(dx, dy) >= (options2.threshold ?? 3);
      const scale = zoom > 0 ? zoom : 1;
      const { origin } = drag;
      const rect = !moved ? origin : drag.mode === "move" ? {
        ...origin,
        x: Math.round(origin.x + dx / scale),
        y: Math.round(origin.y + dy / scale)
      } : {
        ...origin,
        width: Math.max(options2.minSize?.width ?? 1, Math.round(origin.width + dx / scale)),
        height: Math.max(
          options2.minSize?.height ?? 1,
          Math.round(origin.height + dy / scale)
        )
      };
      if (moved !== drag.moved || rect.x !== drag.rect.x || rect.y !== drag.rect.y || rect.width !== drag.rect.width || rect.height !== drag.rect.height) {
        update({ annotation: { drag: { ...drag, moved, rect } } });
      }
      return true;
    },
    /** Ends an active note drag and returns it, so the caller commits one move or resize. */
    endAnnotationDrag() {
      const drag = state.annotation.drag;
      if (drag) {
        update({ annotation: { drag: null } });
      }
      return drag;
    },
    // Edge drop preview -------------------------------------------------------------------------
    /**
     * Shows (or with null, clears) the Edge a dragged node or payload would be inserted into.
     * Returns false when the preview is disarmed: Escape keeps the rest of a node drag an
     * ordinary move.
     */
    setEdgeDropCandidate(candidate) {
      if (candidate && edgeDropDisarmed) {
        return false;
      }
      const current = state.edgeDrop.candidate;
      if (current === candidate || current && candidate && current.edgeId === candidate.edgeId && graphCanvasEdgeDropItemsEqual(current.item, candidate.item) && current.verdict === candidate.verdict && current.graphPoint.x === candidate.graphPoint.x && current.graphPoint.y === candidate.graphPoint.y) {
        return true;
      }
      update({ edgeDrop: { candidate } });
      return true;
    },
    isEdgeDropDisarmed: () => edgeDropDisarmed,
    /** Escape: drops every transient gesture and the keyboard target. */
    cancelGestures() {
      surfacePress = null;
      edgeDropDisarmed = state.nodeDrag !== null;
      update({
        edgeDrop: state.edgeDrop.candidate ? { candidate: null } : state.edgeDrop,
        connection: state.connection.pending || state.connection.drag ? { pending: null, drag: null } : state.connection,
        surfaceGesture: state.surfaceGesture.marquee || state.surfaceGesture.pan ? { marquee: null, pan: null } : state.surfaceGesture,
        pins: state.pins.keyboardTargetNodeId === null ? state.pins : { ...state.pins, keyboardTargetNodeId: null },
        // A tie move or stroke in progress is a preview: cancelling restores the committed tie.
        wireTie: state.wireTie.drag || state.wireTie.stroke ? { drag: null, stroke: null } : state.wireTie,
        // So is a note move or resize: cancelling keeps the committed note.
        annotation: state.annotation.drag ? { drag: null } : state.annotation
      });
    },
    /** Drops a scheduled drag frame; call when the owning canvas unmounts. */
    dispose() {
      pendingDragNodes = null;
      cancelDragFrame();
    }
  };
  return controller;
}
function graphCanvasEdgeDropItemsEqual(left, right) {
  if (left.type === "node") {
    return right.type === "node" && left.nodeId === right.nodeId;
  }
  return right.type === "external" && left.dataTransfer === right.dataTransfer;
}
function getGraphCanvasInteractionPinnedNodeIds({
  nodeDrag,
  focusedNodeId,
  keyboardTargetNodeId,
  pending,
  drag
}) {
  const ids = [];
  if (focusedNodeId) ids.push(focusedNodeId);
  if (keyboardTargetNodeId) ids.push(keyboardTargetNodeId);
  if (nodeDrag) ids.push(...nodeDrag.nodeIds);
  if (pending) ids.push(pending.sourceNodeId);
  if (drag) {
    if (drag.type === "new") {
      ids.push(drag.sourceNodeId);
    } else {
      ids.push(drag.edge.sourceNodeId, drag.edge.targetNodeId);
    }
    if (drag.targetNodeId) ids.push(drag.targetNodeId);
  }
  return ids;
}
function getGraphCanvasInteractionPinnedEdgeIds(selectedEdgeIds, hoveredEdgeId, drag, extraEdgeIds = []) {
  const ids = [...selectedEdgeIds];
  if (hoveredEdgeId) ids.push(hoveredEdgeId);
  if (drag && drag.type !== "new") ids.push(drag.edge.id);
  ids.push(...extraEdgeIds);
  return ids;
}
function getGraphCanvasConnectionDragStructure(drag) {
  if (!drag) {
    return null;
  }
  return drag.type === "new" ? {
    type: "new",
    sourceNodeId: drag.sourceNodeId,
    sourcePortId: drag.sourcePortId,
    started: drag.started,
    targetNodeId: drag.targetNodeId
  } : { type: drag.type, edge: drag.edge, targetNodeId: drag.targetNodeId };
}
function graphCanvasConnectionDragStructuresEqual(left, right) {
  if (left === right) return true;
  if (!left || !right || left.type !== right.type || left.targetNodeId !== right.targetNodeId) {
    return false;
  }
  if (left.type === "new" && right.type === "new") {
    return left.sourceNodeId === right.sourceNodeId && left.sourcePortId === right.sourcePortId && left.started === right.started;
  }
  return left.type !== "new" && right.type !== "new" && left.edge === right.edge;
}

// src/react/graph-canvas/gesture-capture.ts
function captureGraphCanvasGesturePointer(captureRef, event, element, handOff = false) {
  if (!element || !isGraphCanvasPointerEvent(event) || typeof element.setPointerCapture !== "function") {
    return false;
  }
  try {
    element.setPointerCapture(event.pointerId);
  } catch {
    return false;
  }
  captureRef.current = {
    element,
    pointerId: event.pointerId,
    handOffFrom: handOff ? getWorkflowPointer(event) : void 0
  };
  return true;
}
function handOffGraphCanvasGestureCapture(captureRef, event, surface) {
  const capture = captureRef.current;
  if (!capture?.handOffFrom || !isGraphCanvasPointerEvent(event) || capture.pointerId !== event.pointerId || !isBeyondClickTolerance(capture.handOffFrom, getWorkflowPointer(event))) {
    return;
  }
  captureGraphCanvasGesturePointer(captureRef, event, surface);
}
function releaseGraphCanvasGestureCapture(captureRef) {
  const capture = captureRef.current;
  captureRef.current = null;
  if (capture?.element.hasPointerCapture?.(capture.pointerId)) {
    capture.element.releasePointerCapture(capture.pointerId);
  }
}

// src/react/graph-canvas/hooks/useGraphCanvasAnnouncement.ts
import * as React from "react";
function useGraphCanvasAnnouncement() {
  const [announcement, setAnnouncement] = React.useState(null);
  const announce = React.useCallback(
    (message) => setAnnouncement((current) => ({ id: (current?.id ?? 0) + 1, message })),
    []
  );
  return [announcement, announce];
}

// src/react/graph-canvas/hooks/useGraphCanvasInteractionSelector.ts
import * as React2 from "react";
function useGraphCanvasInteractionSelector(controller, domains, select, isEqual = Object.is) {
  const domainKey = typeof domains === "string" ? domains : domains.join(",");
  const subscribe = React2.useCallback(
    (listener) => controller.subscribe(domainKey.split(","), listener),
    [controller, domainKey]
  );
  const [cache] = React2.useState(() => ({ current: null }));
  const getSnapshot = () => {
    const next = select(controller);
    if (cache.current && isEqual(cache.current.value, next)) {
      return cache.current.value;
    }
    cache.current = { value: next };
    return next;
  };
  return React2.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// src/react/graph-canvas/hooks/useGraphCanvasAnnotations.ts
function useGraphCanvasAnnotations({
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
  getVisibleGraphBounds
}) {
  const [internalEditingAnnotationId, setInternalEditingAnnotationId] = React3.useState(null);
  const currentEditingAnnotationId = canEditAnnotations ? editingAnnotationId !== void 0 ? editingAnnotationId : internalEditingAnnotationId : null;
  const setEditingAnnotation = (annotationId) => {
    if (editingAnnotationId === void 0) {
      setInternalEditingAnnotationId(annotationId);
    }
    onEditingAnnotationIdChange?.(annotationId);
  };
  const editingAnnotationMissing = currentEditingAnnotationId !== null && !committedAnnotations.some((annotation) => annotation.id === currentEditingAnnotationId);
  const setEditingAnnotationRef = React3.useRef(setEditingAnnotation);
  setEditingAnnotationRef.current = setEditingAnnotation;
  React3.useEffect(() => {
    if (editingAnnotationMissing) {
      setEditingAnnotationRef.current(null);
    }
  }, [editingAnnotationMissing]);
  const [focusedAnnotationId, setFocusedAnnotationId] = React3.useState(null);
  const draggedAnnotationId = useGraphCanvasInteractionSelector(
    interaction,
    "annotation",
    (current) => current.getState().annotation.drag?.annotationId ?? null
  );
  const annotationsIconOnly = canvasDetailLevel === "overview";
  const renderedAnnotations = React3.useMemo(
    () => getGraphCanvasRenderedAnnotations(committedAnnotations, {
      hiddenNodeIds: hiddenNodeIdSet,
      queryBounds: renderPlan.queryBounds,
      pinnedIds: [focusedAnnotationId, currentEditingAnnotationId, draggedAnnotationId],
      iconOnly: annotationsIconOnly
    }),
    [
      annotationsIconOnly,
      committedAnnotations,
      currentEditingAnnotationId,
      draggedAnnotationId,
      focusedAnnotationId,
      hiddenNodeIdSet,
      renderPlan.queryBounds
    ]
  );
  const [annotationStatus, announceAnnotation] = useGraphCanvasAnnouncement();
  const commitAnnotationChange = (change) => {
    if (!onAnnotationsChange || !canEditAnnotations) {
      return false;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    const nextAnnotations = applyGraphEditorAnnotationChange(committedAnnotations, change, {
      nodeIds: nodeById,
      groupIds: new Set(groups.map((group) => group.id))
    });
    if (nextAnnotations === committedAnnotations) {
      return false;
    }
    onAnnotationsChange(nextAnnotations, change);
    return true;
  };
  const describeAnnotationTarget = (target) => target.type === "node" ? nodeById.get(target.id)?.label || void 0 : groups.find((group) => group.id === target.id)?.label || void 0;
  const getAnnotationAttachCandidates = (annotation) => getGraphCanvasAnnotationAttachCandidates(annotation, [
    ...nodes.flatMap((node) => {
      const bounds = hiddenNodeIdSet.has(node.id) ? void 0 : nodeBounds.get(node.id);
      return bounds ? [
        {
          target: { type: "node", id: node.id },
          label: node.label || node.id,
          bounds
        }
      ] : [];
    }),
    ...groupBounds.map((group) => ({
      target: { type: "group", id: group.groupId },
      label: groups.find((candidate) => candidate.id === group.groupId)?.label || group.groupId,
      bounds: group.bounds
    }))
  ]);
  const removeAnnotation = (annotation) => {
    if (commitAnnotationChange({ type: "remove", annotationIds: [annotation.id] })) {
      const title = getGraphEditorAnnotationTitle(annotation, 40);
      announceAnnotation(title ? `Deleted note \u201C${title}\u201D.` : "Deleted note.");
      surfaceRef.current?.focus({ preventScroll: true });
    }
  };
  const changeAnnotation = (change) => {
    const committed = commitAnnotationChange(change);
    if (committed && change.type === "attach") {
      const label = change.target ? describeAnnotationTarget(change.target) : void 0;
      announceAnnotation(
        change.target ? `Note attached to ${label ?? change.target.id}.` : "Note detached."
      );
    }
    return committed;
  };
  const addAnnotation = () => {
    if (!canEditAnnotations) {
      return;
    }
    const primary = currentSelection.primary;
    const target = primary?.type === "node" && nodeBounds.has(primary.id) && !hiddenNodeIdSet.has(primary.id) ? { type: "node", id: primary.id } : primary?.type === "group" && groupBounds.some((group) => group.groupId === primary.id) ? { type: "group", id: primary.id } : void 0;
    const annotation = createGraphEditorAnnotation(committedAnnotations, {
      ...target ? {
        target,
        targetBounds: target.type === "node" ? nodeBounds.get(target.id) : groupBounds.find((group) => group.groupId === target.id)?.bounds
      } : {},
      visibleBounds: getVisibleGraphBounds() ?? void 0
    });
    if (commitAnnotationChange({ type: "create", annotation })) {
      setEditingAnnotation(annotation.id);
    }
  };
  const beginAnnotationDrag = (annotation, mode, event) => {
    interaction.beginAnnotationDrag(annotation.id, mode, getWorkflowPointer(event), {
      x: annotation.x,
      y: annotation.y,
      width: annotation.width,
      height: annotation.height
    });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
  };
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
          y: drag.rect.y
        });
      }
    } else if (drag.rect.width !== drag.origin.width || drag.rect.height !== drag.origin.height) {
      commitAnnotationChange({
        type: "resize",
        annotationId: drag.annotationId,
        width: drag.rect.width,
        height: drag.rect.height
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
    setFocusedAnnotationId
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasConnectionGesture.ts
import * as React4 from "react";

// src/react/connection-drag-hover.ts
var graphConnectionDragHoverAttribute = "data-graph-connection-drag-hover";
var graphConnectionDragEnterEvent = "graphconnectiondragenter";
var graphConnectionDragLeaveEvent = "graphconnectiondragleave";
function getGraphConnectionDragHoverTarget(clientX, clientY) {
  return document.elementFromPoint?.(clientX, clientY)?.closest(`[${graphConnectionDragHoverAttribute}]`) ?? null;
}
function moveGraphConnectionDragHover(current, next) {
  if (current === next) {
    return current;
  }
  current?.dispatchEvent(new Event(graphConnectionDragLeaveEvent));
  next?.dispatchEvent(new Event(graphConnectionDragEnterEvent));
  return next;
}

// src/react/graph-canvas/hooks/useGraphCanvasConnectionGesture.ts
function useGraphCanvasConnectionGesture({
  runtime: { interaction, viewportRef, surfaceRef, gestureCaptureRef },
  readOnly,
  onConnectionStart,
  onConnectionCancel,
  onConnectionDrop,
  pendingConnection,
  connectionDrag,
  canvasDetailLevel,
  currentZoom,
  selectEdge,
  connections: {
    addConnection,
    clearConnectionRejection,
    getConnectionValidity,
    removeEdge,
    rewireConnection
  }
}) {
  const suppressNextPortClickRef = React4.useRef(false);
  const connectionDragHoverRef = React4.useRef(null);
  const canvasDetailLevelRef = React4.useRef(canvasDetailLevel);
  canvasDetailLevelRef.current = canvasDetailLevel;
  const [connectionHoverNodeId, setConnectionHoverNodeId] = React4.useState(null);
  const connectionDragActive = connectionDrag !== null;
  React4.useEffect(() => {
    if (!connectionDragActive) {
      connectionDragHoverRef.current = moveGraphConnectionDragHover(
        connectionDragHoverRef.current,
        null
      );
      setConnectionHoverNodeId(null);
    }
  }, [connectionDragActive]);
  const getConnectionDragCandidate = (event, drag) => {
    const direction = getGraphCanvasCandidateDirection(drag);
    const portElement = getGraphCanvasPortElementFromPoint(event.clientX, event.clientY, direction);
    const nodeElement = portElement?.closest("[data-slot='workflow-builder-node']");
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement?.dataset.portId;
    if (!nodeId || !portId) {
      return { targetValid: void 0, targetValidity: void 0 };
    }
    const validity = getConnectionValidity(
      getGraphCanvasGestureConnection(drag, nodeId, portId),
      drag.type === "new" ? void 0 : drag.edge.id
    );
    return {
      targetNodeId: nodeId,
      targetPortId: portId,
      targetValid: validity.valid,
      targetValidity: validity
    };
  };
  const moveConnectionDrag = (event, drag, eventZoom) => {
    connectionDragHoverRef.current = moveGraphConnectionDragHover(
      connectionDragHoverRef.current,
      getGraphConnectionDragHoverTarget(event.clientX, event.clientY)
    );
    if (canvasDetailLevelRef.current !== "full") {
      const hoverNodeId = document.elementFromPoint?.(event.clientX, event.clientY)?.closest("[data-slot='workflow-builder-node']")?.dataset.nodeId ?? null;
      setConnectionHoverNodeId((current) => current === hoverNodeId ? current : hoverNodeId);
    }
    const pointerPoint = getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom);
    interaction.updateConnectionDrag(
      pointerPoint,
      getConnectionDragCandidate(event, drag),
      onConnectionStart
    );
  };
  const completeConnection = React4.useCallback(
    (targetNodeId, targetPortId) => {
      const pending = interaction.getState().connection.pending;
      if (!pending || readOnly) {
        return;
      }
      const connected = addConnection(
        {
          sourceNodeId: pending.sourceNodeId,
          sourcePortId: pending.sourcePortId,
          targetNodeId,
          targetPortId
        },
        "keyboard"
      );
      if (connected) {
        interaction.setPendingConnection(null);
      }
    },
    [addConnection, interaction, readOnly]
  );
  const completeConnectionDragOnPort = React4.useCallback(
    (direction, nodeId, portId) => {
      const connectionDrag2 = interaction.getState().connection.drag;
      if (!connectionDrag2 || readOnly) {
        return false;
      }
      if (direction !== getGraphCanvasCandidateDirection(connectionDrag2)) {
        return false;
      }
      const connection = getGraphCanvasGestureConnection(connectionDrag2, nodeId, portId);
      if (connectionDrag2.type !== "new") {
        const completed2 = rewireConnection(connectionDrag2.edge, connection, "pointer");
        interaction.clearConnection();
        return completed2;
      }
      const completed = addConnection(connection, "pointer");
      interaction.clearConnection();
      suppressNextPortClickRef.current = true;
      window.setTimeout(() => {
        suppressNextPortClickRef.current = false;
      }, 0);
      return completed;
    },
    [addConnection, interaction, readOnly, rewireConnection]
  );
  const cancelOrDetachConnectionDrag = () => {
    const connectionDrag2 = interaction.getState().connection.drag;
    if (!connectionDrag2 || readOnly) {
      interaction.clearConnection();
      return;
    }
    if (connectionDrag2.type === "new") {
      if (connectionDrag2.started) {
        onConnectionCancel?.();
      }
      interaction.clearConnection();
      return;
    }
    removeEdge(connectionDrag2.edge, "endpoint-detach");
    interaction.clearConnection();
  };
  const completeConnectionDragFromPointer = (event) => {
    const connectionDrag2 = interaction.getState().connection.drag;
    if (!connectionDrag2 || readOnly) {
      return;
    }
    const direction = getGraphCanvasCandidateDirection(connectionDrag2);
    const portElement = getGraphCanvasPortElementFromPoint(event.clientX, event.clientY, direction);
    const nodeElement = portElement?.closest("[data-slot='workflow-builder-node']");
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement?.dataset.portId;
    if (nodeId && portId && completeConnectionDragOnPort(direction, nodeId, portId)) {
      return;
    }
    if (!portElement && reportConnectionDrop(event, connectionDrag2)) {
      interaction.clearConnection();
      return;
    }
    cancelOrDetachConnectionDrag();
  };
  const reportConnectionDrop = (event, connectionDrag2) => {
    if (!onConnectionDrop) {
      return false;
    }
    const { zoom } = interaction.getViewport();
    const graphPoint = getGraphCanvasPointerPoint(event, viewportRef.current, zoom);
    if (!isBeyondClickTolerance(
      { x: connectionDrag2.startPoint.x * zoom, y: connectionDrag2.startPoint.y * zoom },
      { x: graphPoint.x * zoom, y: graphPoint.y * zoom }
    )) {
      return false;
    }
    const clientPoint = getWorkflowPointer(event);
    const target = getGraphCanvasConnectionDropTarget(
      document.elementFromPoint?.(clientPoint.x, clientPoint.y),
      surfaceRef.current,
      clientPoint
    );
    if (!target) {
      return false;
    }
    const drop = {
      ...getGraphCanvasConnectionDropOrigin(connectionDrag2),
      ...target,
      clientPoint,
      graphPoint,
      pointerType: isGraphCanvasPointerEvent(event) && event.pointerType || "mouse"
    };
    return onConnectionDrop(drop) === true;
  };
  const cancelConnectionDrag = () => {
    const connectionDrag2 = interaction.cancelConnectionDrag();
    if (connectionDrag2?.type === "new" && connectionDrag2.started) {
      onConnectionCancel?.();
    }
  };
  const handleStartConnection = React4.useCallback(
    (sourceNodeId, sourcePortId) => {
      if (suppressNextPortClickRef.current) {
        suppressNextPortClickRef.current = false;
        return;
      }
      const nextConnection = { sourceNodeId, sourcePortId };
      if (pendingConnection?.sourceNodeId === sourceNodeId && pendingConnection.sourcePortId === sourcePortId) {
        return;
      }
      clearConnectionRejection();
      interaction.setPendingConnection(nextConnection);
      onConnectionStart?.(nextConnection);
    },
    [clearConnectionRejection, interaction, onConnectionStart, pendingConnection]
  );
  const handleInputPointerUp = React4.useCallback(
    (_event, nodeId, portId) => {
      completeConnectionDragOnPort("input", nodeId, portId);
    },
    [completeConnectionDragOnPort]
  );
  const handleOutputPointerDown = React4.useCallback(
    (event, nodeId, portId) => {
      if (readOnly || event.button !== 0 && event.button !== void 0) {
        return;
      }
      captureGraphCanvasGesturePointer(
        gestureCaptureRef,
        event,
        event.target instanceof Element ? event.target : event.currentTarget,
        true
      );
      const pointerPoint = getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom
      );
      const nextConnection = { sourceNodeId: nodeId, sourcePortId: portId };
      onConnectionStart?.(nextConnection);
      clearConnectionRejection();
      interaction.beginConnectionDrag(
        {
          type: "new",
          sourceNodeId: nodeId,
          sourcePortId: portId,
          startPoint: pointerPoint,
          pointerPoint,
          started: true
        },
        nextConnection
      );
    },
    [clearConnectionRejection, interaction, onConnectionStart, readOnly]
  );
  const handleOutputPointerUp = React4.useCallback(
    (_event, nodeId, portId) => {
      completeConnectionDragOnPort("output", nodeId, portId);
    },
    [completeConnectionDragOnPort]
  );
  const beginRewire = (event, edge, type) => {
    event.stopPropagation();
    selectEdge(edge);
    const pointerPoint = getGraphCanvasPointerPoint(event, viewportRef.current, currentZoom);
    clearConnectionRejection();
    interaction.beginConnectionDrag({ type, edge, startPoint: pointerPoint, pointerPoint });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
  };
  return {
    beginRewire,
    cancelConnectionDrag,
    completeConnection,
    completeConnectionDragFromPointer,
    connectionHoverNodeId,
    handleInputPointerUp,
    handleOutputPointerDown,
    handleOutputPointerUp,
    handleStartConnection,
    moveConnectionDrag
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasConnections.ts
import * as React5 from "react";
var graphCanvasNoConnectionTargets = /* @__PURE__ */ new Map();
function useGraphCanvasConnections({
  nodes,
  edges,
  readOnly,
  isConnectionValid,
  getConnectionRejectionMessage,
  onConnectionCreate,
  onConnectionComplete,
  onConnectionRewire,
  onConnectionDelete,
  onConnectionDisconnect,
  onConnectionReject,
  onEdgesChange,
  nodeScene: { nodeById, renderedNodes },
  selection: { commitSelectionState, currentSelectedEdgeId },
  pendingConnection,
  connectionDrag
}) {
  const [connectionRejection, setConnectionRejection] = React5.useState(null);
  const connectionRejectionIdRef = React5.useRef(0);
  const clearConnectionRejection = React5.useCallback(() => setConnectionRejection(null), []);
  const removeEdge = (edge, reason) => {
    if (onConnectionDelete) {
      onConnectionDelete(edge, reason);
    } else {
      onEdgesChange?.(edges.filter((currentEdge) => currentEdge.id !== edge.id));
    }
    onConnectionDisconnect?.(edge, reason);
    if (currentSelectedEdgeId === edge.id) {
      commitSelectionState(clearGraphEditorSelection());
    }
  };
  const getConnectionValidity = React5.useCallback(
    (connection, ignoreEdgeId) => isConnectionValid({
      nodes,
      edges,
      ...connection,
      ignoreEdgeId
    }),
    [edges, isConnectionValid, nodes]
  );
  const formatConnectionRejection = React5.useCallback(
    (rejection) => getConnectionRejectionMessage?.(rejection) ?? describeGraphCanvasConnectionRejection({
      nodes: nodeById,
      connection: rejection.connection,
      validity: rejection.validity
    }),
    [getConnectionRejectionMessage, nodeById]
  );
  const reportConnectionRejection = React5.useCallback(
    (rejection) => {
      const nextRejection = { ...rejection, message: formatConnectionRejection(rejection) };
      connectionRejectionIdRef.current += 1;
      setConnectionRejection({ id: connectionRejectionIdRef.current, rejection: nextRejection });
      onConnectionReject?.(nextRejection);
    },
    [formatConnectionRejection, onConnectionReject]
  );
  const describeConnectionDragRejection = React5.useCallback(
    (drag) => {
      const validity = drag.targetValidity;
      if (!drag.targetNodeId || !drag.targetPortId || !validity || validity.valid) {
        return null;
      }
      return formatConnectionRejection({
        operation: drag.type === "new" ? "create" : "rewire",
        input: "pointer",
        connection: getGraphCanvasGestureConnection(drag, drag.targetNodeId, drag.targetPortId),
        ...drag.type === "new" ? {} : { edgeId: drag.edge.id },
        validity
      });
    },
    [formatConnectionRejection]
  );
  const gestureType = connectionDrag?.type ?? (pendingConnection ? "new" : void 0);
  const gestureSourceNodeId = connectionDrag?.type === "new" ? connectionDrag.sourceNodeId : pendingConnection?.sourceNodeId;
  const gestureSourcePortId = connectionDrag?.type === "new" ? connectionDrag.sourcePortId : pendingConnection?.sourcePortId;
  const gestureEdge = connectionDrag && connectionDrag.type !== "new" ? connectionDrag.edge : null;
  const gestureInput = connectionDrag ? "pointer" : "keyboard";
  const connectionTargets = React5.useMemo(() => {
    const gesture = readOnly || !gestureType ? null : gestureType === "new" ? gestureSourceNodeId !== void 0 && gestureSourcePortId !== void 0 ? { type: "new", sourceNodeId: gestureSourceNodeId, sourcePortId: gestureSourcePortId } : null : gestureEdge ? { type: gestureType, edge: gestureEdge } : null;
    if (!gesture) {
      return graphCanvasNoConnectionTargets;
    }
    return getGraphCanvasConnectionTargets({
      nodes,
      edges,
      gesture,
      candidateNodes: renderedNodes,
      isConnectionValid,
      describeRejection: (connection, validity) => formatConnectionRejection({
        operation: gesture.type === "new" ? "create" : "rewire",
        input: gestureInput,
        connection,
        ...gesture.type === "new" ? {} : { edgeId: gesture.edge.id },
        validity
      })
    });
  }, [
    edges,
    formatConnectionRejection,
    gestureEdge,
    gestureInput,
    gestureSourceNodeId,
    gestureSourcePortId,
    gestureType,
    isConnectionValid,
    nodes,
    readOnly,
    renderedNodes
  ]);
  const addConnection = React5.useCallback(
    (connection, input) => {
      const validity = getConnectionValidity(connection);
      if (!validity.valid) {
        reportConnectionRejection({ operation: "create", input, connection, validity });
        return false;
      }
      clearConnectionRejection();
      const handled = onConnectionCreate?.(connection) === true || onConnectionComplete?.(connection) === true;
      if (!handled) {
        onEdgesChange?.([
          ...edges,
          {
            id: `edge-${connection.sourceNodeId}-${connection.sourcePortId}-${connection.targetNodeId}-${connection.targetPortId}`,
            ...connection
          }
        ]);
      }
      return true;
    },
    [
      clearConnectionRejection,
      edges,
      getConnectionValidity,
      onConnectionComplete,
      onConnectionCreate,
      onEdgesChange,
      reportConnectionRejection
    ]
  );
  const rewireConnection = React5.useCallback(
    (edge, connection, input) => {
      const validity = getConnectionValidity(connection, edge.id);
      if (!validity.valid) {
        reportConnectionRejection({
          operation: "rewire",
          input,
          connection,
          edgeId: edge.id,
          validity
        });
        return false;
      }
      clearConnectionRejection();
      const nextEdge = { ...edge, ...connection };
      const handled = onConnectionRewire?.(edge, connection) === true;
      if (!handled) {
        onEdgesChange?.(
          edges.map((currentEdge) => currentEdge.id === edge.id ? nextEdge : currentEdge)
        );
      }
      onConnectionDisconnect?.(edge, "rewire");
      commitSelectionState({
        nodeIds: [],
        edgeIds: [edge.id],
        primary: { type: "edge", id: edge.id }
      });
      return true;
    },
    [
      clearConnectionRejection,
      commitSelectionState,
      edges,
      getConnectionValidity,
      onConnectionDisconnect,
      onConnectionRewire,
      onEdgesChange,
      reportConnectionRejection
    ]
  );
  return {
    addConnection,
    clearConnectionRejection,
    connectionRejection,
    connectionTargets,
    describeConnectionDragRejection,
    getConnectionValidity,
    removeEdge,
    rewireConnection
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasContextMenus.ts
import * as React11 from "react";

// src/react/nodes/components/GraphNode.tsx
import { cn as cn6 } from "@moritzbrantner/ui";
import {
  CircleAlert,
  CircleCheck,
  CircleDot,
  Info,
  LoaderCircle,
  TriangleAlert
} from "lucide-react";
import * as React8 from "react";

// src/react/nodes/components/GraphNodeActions.tsx
import { cn } from "@moritzbrantner/ui";
import { jsx } from "react/jsx-runtime";
function GraphNodeActions({ className, children, ...props }) {
  return /* @__PURE__ */ jsx(
    "div",
    {
      "data-slot": "graph-node-actions",
      className: cn(
        "flex shrink-0 items-center gap-1 opacity-0 transition-opacity",
        "group-hover/graph-node:opacity-100 group-focus-within/graph-node:opacity-100",
        "group-data-[selected=true]/graph-node:opacity-100 has-[[data-state=open]]:opacity-100",
        // Touch screens have no hover, so the actions stay visible there.
        "pointer-coarse:opacity-100",
        className
      ),
      ...props,
      children
    }
  );
}

// src/react/nodes/components/GraphNodeBody.tsx
import { cn as cn2 } from "@moritzbrantner/ui";

// src/react/nodes/drag-ownership.ts
var graphNodeDragAttribute = "data-graph-node-drag";
var graphNodeInteractiveRoles = [
  "button",
  "checkbox",
  "combobox",
  "link",
  "listbox",
  "menu",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "scrollbar",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "treeitem"
];
var graphNodeInteractiveSelector = [
  "input",
  "textarea",
  "select",
  "option",
  "button",
  "a[href]",
  "label",
  "summary",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  ...graphNodeInteractiveRoles.map((role) => `[role='${role}']`)
].join(", ");
var graphNodeOwnershipSelector = `[${graphNodeDragAttribute}], ${graphNodeInteractiveSelector}`;
function getGraphNodeDragOwnership(target) {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return "none";
  }
  const owner = target.closest(graphNodeOwnershipSelector);
  return owner?.getAttribute(graphNodeDragAttribute) === "handle" ? "handle" : "none";
}
function isGraphNodeDragTarget(target) {
  return getGraphNodeDragOwnership(target) === "handle";
}
function isGraphNodeContentTarget(target) {
  return typeof Element !== "undefined" && target instanceof Element && target.closest(`[${graphNodeDragAttribute}='none']`) !== null;
}

// src/react/nodes/components/GraphNodeBody.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
function GraphNodeBody({
  height,
  className,
  style,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      ...{ [graphNodeDragAttribute]: "none" },
      "data-slot": "graph-node-body",
      className: cn2("shrink-0 overflow-hidden border-b px-3 py-2 text-xs", className),
      style: { height, ...style },
      ...props,
      children
    }
  );
}

// src/react/nodes/components/GraphNodeInline.tsx
import { cn as cn3 } from "@moritzbrantner/ui";
import { jsx as jsx3, jsxs } from "react/jsx-runtime";
function GraphNodeInline({
  node,
  overview = false,
  overviewMaxFontSize = 28,
  onNodeSelect
}) {
  return /* @__PURE__ */ jsx3(
    "div",
    {
      "data-slot": "workflow-node-inline",
      "data-graph-node-drag": "handle",
      className: cn3(
        "relative flex h-full items-center gap-2 rounded-lg px-3",
        getGraphNodeToneClasses(node.tone ?? getGraphNodeToneFromStatus(node.status))
      ),
      title: graphNodeInlineTitle(node),
      children: /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsx3(
          "button",
          {
            type: "button",
            "data-slot": "workflow-node-select",
            "data-graph-node-drag": "handle",
            "aria-label": node.label,
            "aria-description": overview ? describeGraphNodeOverview(node) : void 0,
            className: "block w-full min-w-0 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
            onClick: (event) => {
              event.stopPropagation();
              onNodeSelect?.(node, event);
            },
            children: /* @__PURE__ */ jsx3(
              "div",
              {
                className: "truncate text-xs font-semibold text-card-foreground",
                style: overview ? { fontSize: getGraphNodeOverviewFontSize(overviewMaxFontSize), lineHeight: 1.2 } : void 0,
                children: node.label
              }
            )
          }
        ),
        overview ? null : /* @__PURE__ */ jsx3("div", { className: "truncate text-[10px] font-medium text-muted-foreground", children: graphNodeCompactPortSummary(node) })
      ] })
    }
  );
}

// src/react/nodes/components/GraphNodeMenu.tsx
import { MoreHorizontalIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from "@moritzbrantner/ui";
import { jsx as jsx4, jsxs as jsxs2 } from "react/jsx-runtime";
function GraphNodeMenu({
  node,
  items,
  label,
  onItemSelect
}) {
  const menuLabel = typeof label === "string" ? label : "Actions";
  if (items.length === 0 && !onItemSelect) {
    return null;
  }
  return /* @__PURE__ */ jsxs2(DropdownMenu, { children: [
    /* @__PURE__ */ jsx4(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsx4(
      "button",
      {
        type: "button",
        "data-slot": "workflow-node-menu-trigger",
        "aria-label": `Open ${node.label} menu`,
        className: graphNodeControlButtonClassName,
        children: /* @__PURE__ */ jsx4(MoreHorizontalIcon, { className: "size-3.5", "aria-hidden": "true" })
      }
    ) }),
    /* @__PURE__ */ jsxs2(
      DropdownMenuContent,
      {
        "data-slot": "workflow-node-menu",
        align: "end",
        sideOffset: 6,
        className: "min-w-40",
        "aria-label": menuLabel,
        children: [
          label ? /* @__PURE__ */ jsx4(DropdownMenuLabel, { children: label }) : null,
          items.length > 0 ? items.map((item) => /* @__PURE__ */ jsx4(
            DropdownMenuItem,
            {
              disabled: item.disabled,
              variant: item.destructive ? "destructive" : "default",
              onSelect: () => {
                item.onSelect?.(node);
                onItemSelect?.(item, node);
              },
              children: item.label
            },
            item.id
          )) : /* @__PURE__ */ jsx4(DropdownMenuItem, { disabled: true, children: "No actions" })
        ]
      }
    )
  ] });
}

// src/react/nodes/components/GraphNodeMinimizeButton.tsx
import { ChevronRightIcon, ChevronDownIcon } from "lucide-react";
import { jsx as jsx5 } from "react/jsx-runtime";
function GraphNodeMinimizeButton({
  node,
  minimized,
  onMinimizedChange
}) {
  return /* @__PURE__ */ jsx5(
    "button",
    {
      type: "button",
      "data-slot": "workflow-node-minimize",
      "aria-label": minimized ? `Expand ${node.label}` : `Minimize ${node.label}`,
      "aria-pressed": minimized,
      title: minimized ? "Expand node" : "Collapse node",
      className: `${graphNodeControlButtonClassName} order-first shrink-0 border-transparent bg-transparent text-current`,
      onPointerDown: (event) => event.stopPropagation(),
      onMouseDown: (event) => event.stopPropagation(),
      onClick: (event) => {
        event.stopPropagation();
        onMinimizedChange(!minimized);
      },
      children: minimized ? /* @__PURE__ */ jsx5(ChevronRightIcon, { className: "size-3.5", "aria-hidden": "true" }) : /* @__PURE__ */ jsx5(ChevronDownIcon, { className: "size-3.5", "aria-hidden": "true" })
    }
  );
}

// src/react/nodes/components/GraphNodeMinimizedPortStack.tsx
import { cn as cn4 } from "@moritzbrantner/ui";

// src/react/nodes/components/GraphPortBundle.tsx
import * as React6 from "react";
import { jsx as jsx6, jsxs as jsxs3 } from "react/jsx-runtime";
function GraphPortBundle({
  label,
  count,
  input,
  top,
  children
}) {
  const root = React6.useRef(null);
  const panel = React6.useRef(null);
  const trigger = React6.useRef(null);
  const id = React6.useId();
  const [open, setOpen] = React6.useState(false);
  const dismiss = React6.useRef(void 0);
  const cancelDismiss = () => window.clearTimeout(dismiss.current);
  React6.useEffect(() => cancelDismiss, []);
  React6.useEffect(() => {
    if (!open) return;
    const list = panel.current;
    const dismissPicker = (event) => {
      if (event.key !== "Escape" || !list.matches(":popover-open")) return;
      event.stopPropagation();
      event.preventDefault();
      const restore = list.contains(document.activeElement);
      list.hidePopover();
      if (restore) trigger.current?.focus();
    };
    document.addEventListener("keydown", dismissPicker, true);
    return () => document.removeEventListener("keydown", dismissPicker, true);
  }, [open]);
  React6.useEffect(() => {
    const element = root.current;
    const enter = () => show();
    const leave = () => scheduleDismiss(element);
    element.addEventListener(graphConnectionDragEnterEvent, enter);
    element.addEventListener(graphConnectionDragLeaveEvent, leave);
    return () => {
      element.removeEventListener(graphConnectionDragEnterEvent, enter);
      element.removeEventListener(graphConnectionDragLeaveEvent, leave);
    };
  });
  function scheduleDismiss(element) {
    if (!element.contains(document.activeElement))
      dismiss.current = window.setTimeout(() => panel.current?.hidePopover(), 250);
  }
  function show() {
    cancelDismiss();
    const list = panel.current;
    if (list.matches(":popover-open")) return;
    const rect = trigger.current.getBoundingClientRect();
    list.showPopover();
    const x = input ? rect.left : rect.right - list.offsetWidth;
    const y = rect.bottom + list.offsetHeight <= window.innerHeight ? rect.bottom : rect.top - list.offsetHeight;
    list.style.left = Math.max(0, Math.min(x, window.innerWidth - list.offsetWidth)) + "px";
    list.style.top = Math.max(0, y) + "px";
    setOpen(true);
  }
  return /* @__PURE__ */ jsxs3(
    "div",
    {
      ref: root,
      "data-graph-node-drag": "none",
      ...{ [graphConnectionDragHoverAttribute]: "" },
      onPointerEnter: cancelDismiss,
      onPointerLeave: (event) => {
        if (event.pointerType === "mouse") scheduleDismiss(event.currentTarget);
      },
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) panel.current?.hidePopover();
      },
      children: [
        /* @__PURE__ */ jsx6(
          "button",
          {
            type: "button",
            ref: trigger,
            "data-slot": "graph-port-bundle",
            "data-port-direction": input ? "input" : "output",
            "aria-label": label,
            title: label,
            "aria-controls": id,
            "aria-expanded": open,
            className: "pointer-events-auto absolute z-10 flex h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded-full border border-card bg-foreground px-1 text-xs font-medium text-background",
            style: {
              top,
              [input ? "left" : "right"]: -1,
              transform: input ? "translateX(-50%)" : "translateX(50%)"
            },
            onPointerEnter: (event) => {
              if (event.pointerType === "mouse") show();
            },
            onPointerDown: (event) => event.stopPropagation(),
            onClick: (event) => {
              event.stopPropagation();
              show();
              if (event.detail === 0)
                panel.current?.querySelector("button:enabled")?.focus();
            },
            children: count
          }
        ),
        /* @__PURE__ */ jsx6(
          "div",
          {
            id,
            ref: panel,
            popover: "auto",
            role: "group",
            "aria-label": label,
            onToggle: (event) => setOpen(event.newState === "open"),
            className: "pointer-events-auto fixed inset-auto m-0 w-max max-h-[45vh] max-w-[90vw] overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg",
            onWheel: (event) => event.stopPropagation(),
            onClick: (event) => event.stopPropagation(),
            children
          }
        )
      ]
    }
  );
}

// src/react/nodes/components/GraphNodeMinimizedPortStack.tsx
import { Fragment, jsx as jsx7, jsxs as jsxs4 } from "react/jsx-runtime";
var graphNodeBorderWidth = 1;
function GraphNodeMinimizedPortStack({
  direction,
  node,
  ports,
  anchors,
  disabled,
  onClick,
  onPointerUp,
  onPointerDown,
  getAriaLabel,
  connectionTargets
}) {
  const isInput = direction === "input";
  const bundled = node.minimized && node.variant !== "compact" && ports.length > 1;
  const buttons = ports.map((port, index) => {
    const connectionTarget = connectionTargets?.[port.id];
    const connectionDescription = getGraphNodePortConnectionDescription(connectionTarget);
    return /* @__PURE__ */ jsx7(
      "button",
      {
        type: "button",
        "data-slot": "workflow-node-port",
        "data-port-direction": direction,
        "data-port-id": port.id,
        "data-connection-target": connectionTarget?.state,
        disabled: disabled || !(onClick || onPointerUp || onPointerDown),
        "aria-label": getAriaLabel?.(port, node) ?? `${node.label} ${port.label}`,
        className: bundled ? "flex w-full items-center gap-2 whitespace-nowrap rounded px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent disabled:opacity-60 data-[connection-target=incompatible]:opacity-60" : cn4(
          "pointer-events-auto absolute z-10 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-card shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_18%,transparent)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card disabled:pointer-events-none disabled:opacity-60",
          isInput ? "-left-1.5" : "-right-1.5",
          getGraphNodePortConnectionDotClassName(connectionTarget?.state)
        ),
        style: bundled ? void 0 : {
          backgroundColor: getGraphNodePortColor(port),
          top: (anchors[index]?.y ?? 0) - graphNodeBorderWidth
        },
        title: [`${port.label} ${graphNodePortSummaryLabel(port)}`, connectionDescription].filter(Boolean).join(": "),
        onClick: (event) => {
          event.stopPropagation();
          onClick?.(port, node);
          if (bundled) event.currentTarget.closest("[popover]")?.hidePopover();
        },
        onPointerDown: (event) => {
          event.stopPropagation();
          onPointerDown?.(port, node, event);
        },
        onPointerUp: (event) => {
          event.stopPropagation();
          onPointerUp?.(port, node, event);
        },
        children: bundled ? /* @__PURE__ */ jsxs4(Fragment, { children: [
          /* @__PURE__ */ jsx7(
            "span",
            {
              className: cn4(
                "size-3 shrink-0 rounded-full",
                getGraphNodePortConnectionDotClassName(connectionTarget?.state)
              ),
              style: { backgroundColor: getGraphNodePortColor(port) }
            }
          ),
          port.label ?? port.id,
          /* @__PURE__ */ jsx7("small", { className: "ml-auto text-muted-foreground", children: port.badge ?? graphNodePortSummaryLabel(port) })
        ] }) : /* @__PURE__ */ jsx7("span", { "data-slot": "workflow-node-port-dot", className: "block h-full w-full rounded-full" })
      },
      `${direction}-${port.id}`
    );
  });
  if (!bundled) return /* @__PURE__ */ jsx7(Fragment, { children: buttons });
  return /* @__PURE__ */ jsx7(
    GraphPortBundle,
    {
      label: `${node.label} \xB7 ${ports.length} ${direction}s`,
      input: isInput,
      count: ports.length,
      top: anchors[0].y - graphNodeBorderWidth,
      children: buttons
    }
  );
}

// src/react/nodes/components/GraphNodeMinimizedPorts.tsx
import { jsx as jsx8, jsxs as jsxs5 } from "react/jsx-runtime";
function GraphNodeMinimizedPorts({
  node,
  geometry,
  slot = "workflow-node-minimized-ports",
  inputDisabled,
  outputDisabled,
  onInputClick,
  onOutputClick,
  onInputPointerUp,
  onOutputPointerDown,
  onOutputPointerUp,
  getInputAriaLabel,
  getOutputAriaLabel,
  connectionTargets
}) {
  return /* @__PURE__ */ jsxs5(
    "div",
    {
      "data-slot": slot,
      "data-presentation": geometry.presentation,
      className: "pointer-events-none absolute inset-0 z-30",
      children: [
        /* @__PURE__ */ jsx8(
          GraphNodeMinimizedPortStack,
          {
            direction: "input",
            node,
            ports: node.inputs ?? [],
            anchors: geometry.inputs,
            disabled: inputDisabled,
            onClick: onInputClick,
            onPointerUp: onInputPointerUp,
            getAriaLabel: getInputAriaLabel,
            connectionTargets: connectionTargets?.input
          }
        ),
        /* @__PURE__ */ jsx8(
          GraphNodeMinimizedPortStack,
          {
            direction: "output",
            node,
            ports: node.outputs ?? [],
            anchors: geometry.outputs,
            disabled: outputDisabled,
            onClick: onOutputClick,
            onPointerDown: onOutputPointerDown,
            onPointerUp: onOutputPointerUp,
            getAriaLabel: getOutputAriaLabel,
            connectionTargets: connectionTargets?.output
          }
        )
      ]
    }
  );
}

// src/react/nodes/components/GraphNodePortAnchor.tsx
import { cn as cn5 } from "@moritzbrantner/ui";
import * as React7 from "react";
import { jsx as jsx9, jsxs as jsxs6 } from "react/jsx-runtime";
function GraphNodePortAnchor({
  rowHeight = graphEditorNodePortRowHeight,
  direction,
  node,
  port,
  disabled,
  onClick,
  onPointerUp,
  onPointerDown,
  getAriaLabel,
  connectionTarget
}) {
  const isInput = direction === "input";
  const descriptionId = React7.useId();
  if (!port) {
    return /* @__PURE__ */ jsx9(
      "div",
      {
        "data-slot": "workflow-node-port",
        "data-port-direction": direction,
        className: cn5(
          "flex min-h-0 shrink-0 items-center text-xs text-muted-foreground",
          isInput ? "pl-3" : "justify-end pr-3"
        ),
        style: { height: rowHeight },
        children: "none"
      }
    );
  }
  const color = getGraphNodePortColor(port);
  const typeLabel = getGraphNodePortTypeLabel(port);
  const typeText = typeLabel ? formatGraphNodePortKind(typeLabel) : void 0;
  const metadata = [typeText, port.badge].filter((text) => text && text.toLowerCase() !== port.label?.toLowerCase()).join(" \xB7 ");
  const description = [
    typeText,
    port.badge,
    port.required ? "required" : void 0,
    port.description,
    getGraphNodePortConnectionDescription(connectionTarget)
  ].filter(Boolean).join(", ");
  const connectionState = connectionTarget?.state;
  return /* @__PURE__ */ jsxs6(
    "div",
    {
      "data-slot": "workflow-node-port-frame",
      "data-port-direction": direction,
      "data-required": port.required ? "true" : void 0,
      "data-connection-target": connectionState,
      className: cn5(
        "relative flex min-w-0 shrink-0 items-center gap-1.5 rounded-sm",
        "has-[button:enabled]:hover:bg-muted",
        connectionState === "compatible" && "bg-primary/10",
        isInput ? "flex-row" : "flex-row-reverse"
      ),
      style: { height: rowHeight },
      children: [
        /* @__PURE__ */ jsxs6(
          "button",
          {
            type: "button",
            "data-slot": "workflow-node-port",
            "data-port-direction": direction,
            "data-port-id": port.id,
            disabled: disabled || !(onClick || onPointerUp || onPointerDown),
            "aria-label": getAriaLabel?.(port, node) ?? `${node.label} ${port.label}`,
            "aria-describedby": description ? descriptionId : void 0,
            title: description ? `${port.label} (${description})` : port.label,
            className: cn5(
              // `static`, so the anchor dot and the `::before`/`::after` hit boxes are positioned
              // against the row frame rather than against the label.
              "static flex h-full min-w-0 flex-initial items-center text-left outline-none",
              "after:absolute after:-inset-y-px after:inset-x-0 after:rounded-sm after:content-['']",
              "focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring",
              "before:absolute before:inset-y-0 before:w-3 before:content-['']",
              "disabled:pointer-events-none disabled:opacity-60",
              isInput ? "pl-3 pr-1 before:right-full" : "flex-row-reverse pl-1 pr-3 text-right before:left-full"
            ),
            onClick: (event) => {
              event.stopPropagation();
              onClick?.(port, node);
            },
            onPointerDown: (event) => {
              event.stopPropagation();
              onPointerDown?.(port, node, event);
            },
            onPointerUp: (event) => {
              event.stopPropagation();
              onPointerUp?.(port, node, event);
            },
            children: [
              /* @__PURE__ */ jsx9(
                "span",
                {
                  "data-slot": "workflow-node-port-dot",
                  className: cn5(
                    "absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-card shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_18%,transparent)]",
                    isInput ? "-left-1.5" : "-right-1.5",
                    getGraphNodePortConnectionDotClassName(connectionState)
                  ),
                  style: { backgroundColor: color },
                  "aria-hidden": "true"
                }
              ),
              /* @__PURE__ */ jsx9(
                "span",
                {
                  "data-slot": "workflow-node-port-label",
                  className: cn5(
                    "min-w-0 truncate text-xs font-medium leading-4",
                    connectionState === "incompatible" ? "text-muted-foreground" : "text-card-foreground"
                  ),
                  children: port.label
                }
              )
            ]
          }
        ),
        metadata || port.required ? /* @__PURE__ */ jsxs6(
          "span",
          {
            "data-slot": "workflow-node-port-meta",
            "aria-hidden": "true",
            className: cn5(
              "pointer-events-none flex min-w-0 max-w-[55%] shrink-0 items-center gap-1 text-[10px] leading-4 text-muted-foreground",
              isInput ? "pr-1" : "flex-row-reverse pl-1"
            ),
            children: [
              metadata ? /* @__PURE__ */ jsx9("span", { "data-slot": "workflow-node-port-type", className: "min-w-0 truncate", children: metadata }) : null,
              port.required ? /* @__PURE__ */ jsx9(
                "span",
                {
                  "data-slot": "workflow-node-port-required",
                  className: "shrink-0 font-semibold text-card-foreground",
                  children: "*"
                }
              ) : null
            ]
          }
        ) : null,
        description ? /* @__PURE__ */ jsx9("span", { id: descriptionId, className: "sr-only", children: description }) : null
      ]
    }
  );
}

// src/react/nodes/components/GraphNodePortColumn.tsx
import { jsx as jsx10, jsxs as jsxs7 } from "react/jsx-runtime";
function GraphNodePortColumn({
  title,
  direction,
  node,
  ports,
  disabled,
  showHeader,
  renderPortContent,
  onClick,
  onPointerUp,
  onPointerDown,
  getAriaLabel,
  connectionTargets
}) {
  const rowHeight = getGraphEditorNodePortRowHeight({ showPortColumnHeaders: showHeader });
  const isInput = direction === "input";
  return /* @__PURE__ */ jsxs7("div", { className: "flex min-h-0 min-w-0 flex-col", children: [
    showHeader ? /* @__PURE__ */ jsx10(
      "div",
      {
        "data-slot": "graph-node-port-column-header",
        className: isInput ? "shrink-0 pb-2 pl-3 text-[11px] font-semibold uppercase leading-[13px] text-muted-foreground" : "shrink-0 pb-2 pr-3 text-right text-[11px] font-semibold uppercase leading-[13px] text-muted-foreground",
        style: { height: graphEditorNodePortColumnLabelHeight },
        children: title
      }
    ) : /* @__PURE__ */ jsx10("div", { style: { display: "none" }, children: title }),
    ports.length === 0 ? /* @__PURE__ */ jsx10(
      GraphNodePortAnchor,
      {
        rowHeight,
        direction,
        node,
        disabled
      }
    ) : /* @__PURE__ */ jsx10(
      "div",
      {
        "data-slot": "graph-node-port-rows",
        className: "flex min-h-0 flex-col",
        style: { gap: graphEditorNodePortRowGap },
        children: ports.map((port) => {
          const content = renderPortContent?.(port, direction);
          const anchor = /* @__PURE__ */ jsx10(
            GraphNodePortAnchor,
            {
              rowHeight,
              direction,
              node,
              port,
              disabled,
              onClick,
              onPointerUp,
              onPointerDown,
              getAriaLabel,
              connectionTarget: connectionTargets?.[port.id]
            },
            `${direction}-${port.id}`
          );
          return content ? /* @__PURE__ */ jsxs7(
            "div",
            {
              "data-slot": "graph-node-port-row",
              className: "relative shrink-0 [&_[data-slot=workflow-node-port-label]]:opacity-0 [&_[data-slot=workflow-node-port-meta]]:opacity-0",
              children: [
                anchor,
                /* @__PURE__ */ jsx10(
                  "div",
                  {
                    "data-slot": "graph-node-port-content",
                    "data-graph-node-drag": "none",
                    className: isInput ? "absolute inset-y-0 left-3 right-1 z-10 flex min-w-0 items-center bg-card select-text [&>*]:min-w-0 [&>*]:flex-1" : "absolute inset-y-0 left-1 right-3 z-10 flex min-w-0 items-center bg-card select-text [&>*]:min-w-0 [&>*]:flex-1",
                    children: content
                  }
                )
              ]
            },
            `${direction}-${port.id}`
          ) : anchor;
        })
      }
    )
  ] });
}

// src/react/nodes/components/GraphNode.tsx
import { jsx as jsx11, jsxs as jsxs8 } from "react/jsx-runtime";
function nodeTypeTint(type) {
  if (!type) return void 0;
  let hash = 0;
  for (const character of type) hash = Math.imul(hash, 31) + character.charCodeAt(0) >>> 0;
  return `hsl(${hash % 360} 70% 50% / 22%)`;
}
var graphNodeBorderWidth2 = 1;
var graphNodeShellStateClassName = (
  // The focus outline keeps at least 2 screen pixels when a canvas zooms out (#160): the canvas
  // sets `--graph-canvas-zoom` on its viewport; elsewhere the outline is 2px.
  "group/graph-node has-[:focus-visible]:outline-solid has-[:focus-visible]:[outline-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground"
);
var graphNodeSelectedClassName = "border-primary ring-2 ring-primary/25";
var graphNodeOverviewSelectedClassName = "border-primary [box-shadow:0_0_0_max(2px,calc(3px/var(--graph-canvas-zoom,1)))_var(--color-primary)]";
function getGraphNodeStatusIcon(tone, status) {
  const resolved = resolveGraphNodeTone(tone);
  if (resolved === "success") {
    return CircleCheck;
  }
  if (resolved === "warning") {
    return TriangleAlert;
  }
  if (resolved === "error") {
    return CircleAlert;
  }
  if (resolved === "info") {
    return status === "running" ? LoaderCircle : Info;
  }
  return CircleDot;
}
function GraphNode({
  node,
  selected,
  readOnly = false,
  inputDisabled = false,
  outputDisabled = false,
  showPortColumnHeaders = true,
  showCategory = true,
  detailLevel = "full",
  body,
  minimizedContent,
  renderPortContent,
  titleContent,
  nodeBodyHeight,
  nodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedLayout: _minimizedLayout,
  menuItems = [],
  menuLabel = "Actions",
  actions,
  connectionTargets,
  onNodeSelect,
  onMinimizedChange,
  onMenuItemSelect,
  onInputClick,
  onOutputClick,
  onInputPointerUp,
  onOutputPointerDown,
  onOutputPointerUp,
  getInputAriaLabel,
  getOutputAriaLabel,
  className,
  style,
  ...props
}) {
  const [uncontrolledMinimized, setUncontrolledMinimized] = React8.useState(node.minimized ?? false);
  React8.useEffect(() => {
    setUncontrolledMinimized(node.minimized ?? false);
  }, [node.id, node.minimized]);
  const minimized = node.minimized ?? uncontrolledMinimized;
  const resolvedNode = React8.useMemo(
    () => node.minimized === minimized ? node : { ...node, minimized },
    [minimized, node]
  );
  const layoutOptions = React8.useMemo(
    () => ({
      showPortColumnHeaders,
      ...nodeBodyHeight ? { nodeBodyHeight } : {},
      ...nodeWidth ? { nodeWidth } : {}
    }),
    [nodeBodyHeight, nodeWidth, showPortColumnHeaders]
  );
  const geometry = getGraphNodeGeometry(resolvedNode, layoutOptions);
  const presentation = geometry.presentation;
  const compact = presentation === "compact";
  const collapsed = presentation === "minimized";
  const overview = detailLevel === "overview";
  const inlineSettings = detailLevel === "full";
  const bodyHeight = body ? geometry.bodyHeight : 0;
  const selectedClassName = overview ? graphNodeOverviewSelectedClassName : graphNodeSelectedClassName;
  const overviewMaxFontSize = geometry.height * (presentation === "default" ? 0.4 : 0.65);
  const minimizable = node.minimized === void 0 || onMinimizedChange !== void 0;
  const statusTone = resolvedNode.tone ?? getGraphNodeToneFromStatus(resolvedNode.status);
  const tint = statusTone === "neutral" && !resolvedNode.tone ? nodeTypeTint(resolvedNode.kind ?? resolvedNode.category) : void 0;
  const StatusIcon = getGraphNodeStatusIcon(statusTone, resolvedNode.status);
  const chip = showCategory ? resolvedNode.eyebrow ?? resolvedNode.category ?? resolvedNode.kind : resolvedNode.eyebrow;
  const portLayout = getGraphNodePortLayout(resolvedNode);
  const connectionTargetState = getGraphNodeConnectionTargetState(connectionTargets);
  const hasActions = actions !== void 0 && actions !== null && actions !== false || menuItems.length > 0 || onMenuItemSelect !== void 0;
  const changeMinimized = (nextMinimized) => {
    if (node.minimized === void 0) {
      setUncontrolledMinimized(nextMinimized);
    }
    onMinimizedChange?.(resolvedNode, nextMinimized);
  };
  if (compact) {
    return /* @__PURE__ */ jsxs8(
      "div",
      {
        "data-slot": "workflow-node",
        "data-graph-node-drag": "handle",
        "data-compact": "true",
        "data-presentation": "compact",
        "data-detail-level": detailLevel,
        "data-selected": selected ? "true" : void 0,
        "data-connection-target": connectionTargetState,
        "data-status": resolvedNode.status,
        className: cn6(
          "relative overflow-visible rounded-lg border bg-card text-left text-card-foreground shadow-sm transition-colors",
          // Drag surfaces take touch drags and never start text selection (#46).
          !readOnly && "touch-none select-none",
          graphNodeShellStateClassName,
          selected ? selectedClassName : getGraphNodeShellBorderClass(statusTone),
          className
        ),
        style: { width: geometry.width, height: geometry.height, ...style },
        ...props,
        children: [
          /* @__PURE__ */ jsx11(
            GraphNodeInline,
            {
              node: resolvedNode,
              overview,
              overviewMaxFontSize,
              onNodeSelect
            }
          ),
          overview ? null : /* @__PURE__ */ jsx11(
            GraphNodeMinimizedPorts,
            {
              node: resolvedNode,
              geometry,
              slot: "workflow-node-compact-ports",
              inputDisabled,
              outputDisabled: outputDisabled || readOnly,
              onInputClick,
              onOutputClick,
              onInputPointerUp,
              onOutputPointerDown,
              onOutputPointerUp,
              getInputAriaLabel,
              getOutputAriaLabel,
              connectionTargets
            }
          )
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxs8(
    "div",
    {
      "data-slot": "workflow-node",
      "data-graph-node-drag": "handle",
      "data-minimized": collapsed ? "true" : void 0,
      "data-presentation": presentation,
      "data-detail-level": detailLevel,
      "data-selected": selected ? "true" : void 0,
      "data-connection-target": connectionTargetState,
      "data-status": resolvedNode.status,
      "data-minimized-layout": collapsed ? "inline" : void 0,
      className: cn6(
        "relative flex overflow-visible rounded-lg border bg-card text-left text-card-foreground shadow-sm transition-colors",
        collapsed ? "flex-row items-stretch" : "flex-col",
        graphNodeShellStateClassName,
        selected ? selectedClassName : getGraphNodeShellBorderClass(statusTone),
        className
      ),
      style: { width: geometry.width, height: geometry.height, ...style },
      ...props,
      children: [
        /* @__PURE__ */ jsxs8(
          "div",
          {
            "data-slot": "workflow-node-header",
            "data-graph-node-drag": "handle",
            className: cn6(
              "shrink-0 overflow-hidden",
              // Drag surfaces take touch drags and never start text selection (#46).
              !readOnly && "touch-none select-none",
              collapsed ? "relative z-10 flex min-w-0 flex-1 items-center rounded-lg px-2 py-1" : overview ? (
                // The header fills the overview node, so its tone reads at any zoom.
                "flex min-h-0 flex-1 items-center rounded-lg px-2 py-1"
              ) : "rounded-t-lg border-b px-2 py-1",
              getGraphNodeToneClasses(statusTone)
            ),
            style: {
              backgroundColor: tint,
              // Include the shell border in the modelled header height.
              height: collapsed || overview ? void 0 : geometry.headerHeight - graphNodeBorderWidth2
            },
            children: [
              /* @__PURE__ */ jsxs8(
                "div",
                {
                  className: cn6(
                    "flex justify-between gap-1",
                    collapsed || overview ? "w-full min-w-0 items-center" : "items-center"
                  ),
                  children: [
                    titleContent !== void 0 && !overview ? /* @__PURE__ */ jsx11(
                      "div",
                      {
                        "data-slot": "graph-node-title",
                        "data-graph-node-drag": "none",
                        className: "min-w-0 flex-1 select-text",
                        children: titleContent
                      }
                    ) : /* @__PURE__ */ jsxs8("div", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsx11(
                        "button",
                        {
                          type: "button",
                          "data-slot": "workflow-node-select",
                          "data-graph-node-drag": "handle",
                          "aria-label": resolvedNode.label,
                          "aria-description": overview ? describeGraphNodeOverview(resolvedNode) : void 0,
                          className: "block w-full min-w-0 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                          onClick: (event) => {
                            event.stopPropagation();
                            onNodeSelect?.(resolvedNode, event);
                          },
                          children: /* @__PURE__ */ jsx11(
                            "div",
                            {
                              className: "truncate text-sm font-semibold text-card-foreground",
                              style: overview ? {
                                fontSize: getGraphNodeOverviewFontSize(overviewMaxFontSize),
                                lineHeight: 1.2
                              } : void 0,
                              children: resolvedNode.label
                            }
                          )
                        }
                      ),
                      getGraphNodePackageLabel(resolvedNode) && !collapsed && !overview ? /* @__PURE__ */ jsx11("div", { className: "mt-0.5 truncate text-[11px] font-medium text-muted-foreground", children: getGraphNodePackageLabel(resolvedNode) }) : null
                    ] }),
                    minimizable && !overview ? /* @__PURE__ */ jsx11(
                      GraphNodeMinimizeButton,
                      {
                        node: resolvedNode,
                        minimized: collapsed,
                        onMinimizedChange: changeMinimized
                      }
                    ) : null,
                    collapsed && minimizedContent && inlineSettings ? /* @__PURE__ */ jsx11(
                      "div",
                      {
                        "data-slot": "graph-node-minimized-content",
                        "data-graph-node-drag": "none",
                        className: "min-w-0 shrink-0 select-text",
                        children: minimizedContent
                      }
                    ) : null,
                    /* @__PURE__ */ jsxs8("div", { className: "mt-0.5 flex shrink-0 items-center gap-1.5", children: [
                      hasActions && !overview ? /* @__PURE__ */ jsxs8(GraphNodeActions, { children: [
                        actions,
                        /* @__PURE__ */ jsx11(
                          GraphNodeMenu,
                          {
                            node: resolvedNode,
                            items: menuItems,
                            label: menuLabel,
                            onItemSelect: onMenuItemSelect
                          }
                        )
                      ] }) : null,
                      chip && !collapsed && !overview ? /* @__PURE__ */ jsx11(
                        "span",
                        {
                          "data-slot": "graph-node-category",
                          className: "rounded bg-background/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground",
                          children: chip
                        }
                      ) : null,
                      statusTone !== "neutral" ? /* @__PURE__ */ jsx11(
                        StatusIcon,
                        {
                          "aria-hidden": "true",
                          "data-slot": "graph-node-status-dot",
                          "data-tone": statusTone,
                          strokeWidth: 2.5,
                          className: cn6(
                            "block size-3.5 shrink-0",
                            getGraphNodeToneIndicatorClass(statusTone)
                          ),
                          style: overview ? {
                            width: getGraphNodeOverviewFontSize(overviewMaxFontSize, 14),
                            height: getGraphNodeOverviewFontSize(overviewMaxFontSize, 14)
                          } : void 0
                        }
                      ) : null
                    ] })
                  ]
                }
              ),
              resolvedNode.description && !collapsed && !overview ? /* @__PURE__ */ jsx11("p", { className: "mt-2 line-clamp-4 text-xs leading-5 text-muted-foreground", children: resolvedNode.description }) : null
            ]
          }
        ),
        collapsed || overview ? null : inlineSettings ? body && bodyHeight > 0 ? /* @__PURE__ */ jsx11(GraphNodeBody, { height: bodyHeight, children: body }) : null : geometry.bodyHeight > 0 ? (
          // Inline settings are left out at `labels`; their reserved space keeps the ports in place.
          /* @__PURE__ */ jsx11(
            GraphNodeBody,
            {
              height: geometry.bodyHeight,
              "aria-hidden": "true",
              "data-detail-placeholder": "true",
              className: "bg-muted/30"
            }
          )
        ) : null,
        overview ? null : collapsed ? /* @__PURE__ */ jsx11(
          GraphNodeMinimizedPorts,
          {
            node: resolvedNode,
            geometry,
            inputDisabled,
            outputDisabled: outputDisabled || readOnly,
            onInputClick,
            onOutputClick,
            onInputPointerUp,
            onOutputPointerDown,
            onOutputPointerUp,
            getInputAriaLabel,
            getOutputAriaLabel,
            connectionTargets
          }
        ) : /* @__PURE__ */ jsxs8(
          "div",
          {
            "data-slot": "workflow-node-ports",
            "data-graph-node-drag": "handle",
            "data-port-layout": portLayout,
            style: { paddingBlock: getGraphEditorNodePortPadding(layoutOptions) / 2 },
            className: cn6(
              "grid min-h-0 flex-1 gap-2 px-0 text-xs",
              !readOnly && "touch-none select-none",
              portLayout === "duplex" ? "grid-cols-2" : "grid-cols-1",
              // Give composed controls room while keeping the sockets at the outer edges.
              portLayout === "duplex" && !showPortColumnHeaders && "has-[>div:first-child_[data-slot=graph-node-port-content]]:grid-cols-[3fr_2fr] has-[>div:last-child_[data-slot=graph-node-port-content]]:grid-cols-[2fr_3fr] has-[>div:first-child:has([data-slot=graph-node-port-content])+div:has([data-slot=graph-node-port-content])]:grid-cols-2"
            ),
            children: [
              portLayout !== "output-only" ? /* @__PURE__ */ jsx11(
                GraphNodePortColumn,
                {
                  title: "Inputs",
                  direction: "input",
                  node: resolvedNode,
                  ports: resolvedNode.inputs ?? [],
                  disabled: inputDisabled,
                  showHeader: showPortColumnHeaders,
                  renderPortContent: inlineSettings ? renderPortContent : void 0,
                  onClick: onInputClick,
                  onPointerUp: onInputPointerUp,
                  getAriaLabel: getInputAriaLabel,
                  connectionTargets: connectionTargets?.input
                }
              ) : null,
              portLayout !== "input-only" ? /* @__PURE__ */ jsx11(
                GraphNodePortColumn,
                {
                  title: "Outputs",
                  direction: "output",
                  node: resolvedNode,
                  ports: resolvedNode.outputs ?? [],
                  disabled: outputDisabled || readOnly,
                  showHeader: showPortColumnHeaders,
                  renderPortContent: inlineSettings ? renderPortContent : void 0,
                  onClick: onOutputClick,
                  onPointerDown: onOutputPointerDown,
                  onPointerUp: onOutputPointerUp,
                  getAriaLabel: getOutputAriaLabel,
                  connectionTargets: connectionTargets?.output
                }
              ) : null
            ]
          }
        )
      ]
    }
  );
}

// src/react/nodes/components/GraphInputOnlyNode.tsx
import * as React9 from "react";
import { jsx as jsx12 } from "react/jsx-runtime";
function GraphInputOnlyNode({ node, ...props }) {
  const resolvedNode = React9.useMemo(
    () => ({ ...node, outputs: [] }),
    [node]
  );
  return /* @__PURE__ */ jsx12(GraphNode, { ...props, node: resolvedNode, outputDisabled: true });
}

// src/react/nodes/components/GraphOutputOnlyNode.tsx
import * as React10 from "react";
import { jsx as jsx13 } from "react/jsx-runtime";
function GraphOutputOnlyNode({ node, ...props }) {
  const resolvedNode = React10.useMemo(
    () => ({ ...node, inputs: [] }),
    [node]
  );
  return /* @__PURE__ */ jsx13(GraphNode, { ...props, node: resolvedNode, inputDisabled: true });
}

// src/react/nodes/components/GraphNodeDragHandle.tsx
import { cn as cn7 } from "@moritzbrantner/ui";
import { jsx as jsx14 } from "react/jsx-runtime";
function GraphNodeDragHandle({ className, ...props }) {
  return /* @__PURE__ */ jsx14(
    "div",
    {
      ...{ [graphNodeDragAttribute]: "handle" },
      "data-slot": "graph-node-drag-handle",
      className: cn7("cursor-grab touch-none select-none active:cursor-grabbing", className),
      ...props
    }
  );
}

// src/react/graph-canvas/port-geometry.ts
function getGraphCanvasConnectionPreviewLine(source, target) {
  return {
    path: getGraphCanvasEdgeCurvePath(source, target)
  };
}
function getWorkflowConnectionDragLine(nodeById, drag, portPoints = {}, layoutOptions = {}) {
  if (drag.type === "rewire-source") {
    const targetNode = nodeById.get(drag.edge.targetNodeId);
    const target = targetNode ? getGraphNodePortPoint(
      targetNode,
      "input",
      drag.edge.targetPortId,
      portPoints,
      layoutOptions
    ) : drag.pointerPoint;
    return getGraphCanvasConnectionPreviewLine(drag.pointerPoint, target);
  }
  const sourceNode = nodeById.get(drag.type === "new" ? drag.sourceNodeId : drag.edge.sourceNodeId);
  const sourcePortId = drag.type === "new" ? drag.sourcePortId : drag.edge.sourcePortId;
  const source = sourceNode ? getGraphNodePortPoint(sourceNode, "output", sourcePortId, portPoints, layoutOptions) : drag.pointerPoint;
  return getGraphCanvasConnectionPreviewLine(source, drag.pointerPoint);
}
function getWorkflowEdgeEndpointPoint(nodeById, edge, endpoint, portPoints = {}, layoutOptions = {}) {
  const node = nodeById.get(endpoint === "source" ? edge.sourceNodeId : edge.targetNodeId);
  if (!node) {
    return { x: 0, y: 0 };
  }
  return getGraphNodePortPoint(
    node,
    endpoint === "source" ? "output" : "input",
    endpoint === "source" ? edge.sourcePortId : edge.targetPortId,
    portPoints,
    layoutOptions
  );
}
function getGraphNodePortPoint(node, direction, portId, portPoints = {}, layoutOptions = {}) {
  const measuredPoint = portPoints[getGraphCanvasPortPointKey(node.id, direction, portId)];
  if (measuredPoint) {
    return measuredPoint;
  }
  const size = getGraphNodeSize(node, layoutOptions);
  const x = node.x + (direction === "input" ? 0 : size.width);
  const ports = direction === "input" ? node.inputs ?? [] : node.outputs ?? [];
  const portIndex = ports.findIndex((port) => port.id === portId);
  if (portIndex === -1) {
    return {
      x,
      y: node.y + size.height / 2
    };
  }
  return {
    x,
    y: node.y + getGraphNodePortCenterOffset(node, portIndex, layoutOptions, direction)
  };
}
function getWorkflowBounds(nodes, layoutOptions = {}, extraBounds = []) {
  const xs = nodes.map((node) => node.x);
  const ys = nodes.map((node) => node.y);
  const minX = Math.min(...xs, ...extraBounds.map((bounds) => bounds.x), 0);
  const minY = Math.min(...ys, ...extraBounds.map((bounds) => bounds.y), 0);
  const sizes = nodes.map((node) => getGraphNodeSize(node, layoutOptions));
  const maxX = Math.max(
    ...xs.map((x, index) => x + sizes[index].width),
    ...extraBounds.map((bounds) => bounds.x + bounds.width),
    graphNodeSizeFallback().width
  );
  const maxY = Math.max(
    ...ys.map((y, index) => y + sizes[index].height),
    ...extraBounds.map((bounds) => bounds.y + bounds.height),
    graphNodeSizeFallback().height
  );
  return {
    x: minX,
    y: minY,
    width: Math.max(maxX - minX, 1),
    height: Math.max(maxY - minY, 1)
  };
}
function measureGraphCanvasPortPoints(viewport, zoom, work) {
  if (work) work.portMeasurementPasses += 1;
  const viewportRect = viewport.getBoundingClientRect();
  if (viewportRect.width === 0 || viewportRect.height === 0 || zoom <= 0) {
    return {};
  }
  const portPoints = {};
  const portElements = viewport.querySelectorAll(
    "[data-slot='workflow-node-port'][data-port-id]"
  );
  if (work) work.portMeasurements += portElements.length;
  portElements.forEach((portElement) => {
    const nodeElement = portElement.closest("[data-slot='workflow-builder-node']");
    const dotElement = portElement.querySelector(
      "[data-slot='workflow-node-port-dot']"
    );
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement.dataset.portId;
    const direction = portElement.dataset.portDirection;
    if (!nodeId || !portId || !dotElement || !isGraphCanvasPortDirection(direction)) {
      return;
    }
    const dotRect = dotElement.getBoundingClientRect();
    if (dotRect.width === 0 || dotRect.height === 0) {
      return;
    }
    portPoints[getGraphCanvasPortPointKey(nodeId, direction, portId)] = {
      x: (dotRect.left + dotRect.width / 2 - viewportRect.left) / zoom,
      y: (dotRect.top + dotRect.height / 2 - viewportRect.top) / zoom
    };
  });
  return portPoints;
}
function graphCanvasPortPointMapsAreEqual(first, second) {
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);
  return firstKeys.length === secondKeys.length && firstKeys.every((key) => first[key]?.x === second[key]?.x && first[key]?.y === second[key]?.y);
}
function getGraphCanvasPortPointKey(nodeId, direction, portId) {
  return getGraphCanvasPortKey(nodeId, direction, portId);
}
function getGraphCanvasPortKey(nodeId, direction, portId) {
  return `${nodeId}:${direction}:${portId}`;
}
function isGraphCanvasPortDirection(direction) {
  return direction === "input" || direction === "output";
}
function graphNodeSizeFallback() {
  return {
    width: 248,
    height: 124
  };
}

// src/react/graph-canvas/selection.ts
function getGraphCanvasPrimarySelection(selection, nodeById, edges) {
  const primary = selection.primary ?? (selection.nodeIds.at(-1) ? { type: "node", id: selection.nodeIds.at(-1) } : selection.edgeIds.at(-1) ? { type: "edge", id: selection.edgeIds.at(-1) } : selection.groupIds?.at(-1) ? { type: "group", id: selection.groupIds.at(-1) } : null);
  if (!primary) {
    return null;
  }
  if (primary.type === "node") {
    const node = nodeById.get(primary.id);
    return node ? { type: "node", id: primary.id, node } : null;
  }
  if (primary.type === "edge") {
    const edge = edges.find((candidate) => candidate.id === primary.id);
    return edge ? { type: "edge", id: primary.id, edge } : null;
  }
  return { type: "group", id: primary.id };
}
function getGraphCanvasSelectionMode(event, selectionMode) {
  return selectionMode === "multi" && (event.ctrlKey || event.metaKey) ? "toggle" : selectionMode === "multi" && event.shiftKey ? "extend" : "replace";
}
function isGraphCanvasSelectionItemSelected(selection, item) {
  const ids = item.type === "node" ? selection.nodeIds : item.type === "edge" ? selection.edgeIds : selection.groupIds ?? [];
  return ids.includes(item.id);
}
function countGraphCanvasSelectionItems(selection) {
  return selection.nodeIds.length + selection.edgeIds.length + (selection.groupIds?.length ?? 0);
}
function getGraphCanvasMarqueeEdgeAndGroupItems(visibleEdges, groupBounds, getPoints) {
  const edgeItems = visibleEdges.map((edge) => {
    const points = getPoints(edge);
    const minX = Math.min(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxX = Math.max(...points.map((point) => point.x));
    const maxY = Math.max(...points.map((point) => point.y));
    return {
      type: "edge",
      id: edge.id,
      bounds: { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
    };
  });
  return [
    ...edgeItems,
    ...groupBounds.map((group) => ({
      type: "group",
      id: group.groupId,
      bounds: group.bounds
    }))
  ];
}

// src/react/graph-canvas/hooks/useGraphCanvasContextMenus.ts
var graphCanvasMenuLongPressDelay = 500;
function useGraphCanvasContextMenus({
  runtime: { interaction, viewportRef, surfaceRef },
  getEdgeMenuItems,
  getGroupMenuItems,
  selection: { selectEdge, selectItem },
  nodeScene: { layoutOptions, nodeById },
  edgeScene: { edgePortPoints, getEdgeGeometry },
  abortGestures
}) {
  const [contextMenu, setContextMenu] = React11.useState(null);
  const contextMenuOpenRef = React11.useRef(null);
  const menuLongPressRef = React11.useRef(null);
  const openEdgeMenu = (edge, context) => {
    const items = getEdgeMenuItems?.(edge) ?? [];
    if (items.length === 0) {
      return false;
    }
    if (!isGraphCanvasSelectionItemSelected(interaction.getSelection(), { type: "edge", id: edge.id })) {
      selectEdge(edge);
    }
    cancelMenuLongPress();
    contextMenuOpenRef.current = `edge:${edge.id}`;
    setContextMenu((current) => ({
      kind: "edge",
      target: edge,
      items,
      context,
      open: true,
      openId: (current?.openId ?? 0) + 1
    }));
    return true;
  };
  const openGroupMenu = (group, context, returnFocus) => {
    const items = getGroupMenuItems?.(group) ?? [];
    if (items.length === 0) {
      return false;
    }
    cancelMenuLongPress();
    if (interaction.getState().nodeDrag) {
      abortGestures();
    }
    if (!isGraphCanvasSelectionItemSelected(interaction.getSelection(), {
      type: "group",
      id: group.id
    })) {
      selectItem({ type: "group", id: group.id });
    }
    contextMenuOpenRef.current = `group:${group.id}`;
    setContextMenu((current) => ({
      kind: "group",
      target: group,
      items,
      context,
      open: true,
      returnFocus,
      openId: (current?.openId ?? 0) + 1
    }));
    return true;
  };
  const closeContextMenu = React11.useCallback(() => {
    contextMenuOpenRef.current = null;
    setContextMenu((current) => current?.open ? { ...current, open: false } : current);
  }, []);
  const restoreContextMenuFocus = React11.useCallback((menu) => {
    const surface = surfaceRef.current;
    const slot = menu.kind === "edge" ? "workflow-builder-edge-hit" : menu.returnFocus === "trigger" ? "workflow-builder-group-menu-trigger" : "workflow-builder-group";
    const element = [
      ...surface?.querySelectorAll(`[data-slot='${slot}']`) ?? []
    ].find(
      (candidate) => menu.kind === "edge" ? candidate.dataset.edgeId === menu.target.id : candidate.dataset.groupId === menu.target.id
    );
    (element ?? surface)?.focus({ preventScroll: true });
  }, []);
  const cancelMenuLongPress = () => {
    const press = menuLongPressRef.current;
    if (press) {
      clearTimeout(press.timer);
      menuLongPressRef.current = null;
    }
  };
  React11.useEffect(
    () => () => {
      const press = menuLongPressRef.current;
      if (press) clearTimeout(press.timer);
    },
    []
  );
  const startMenuLongPress = (event, open) => {
    if (event.pointerType !== "touch" || !event.isPrimary) {
      return;
    }
    cancelMenuLongPress();
    const start = getWorkflowPointer(event);
    const graphPoint = getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom
    );
    menuLongPressRef.current = {
      pointerId: event.pointerId,
      start,
      timer: setTimeout(() => {
        menuLongPressRef.current = null;
        open({ input: "pointer", clientPoint: start, graphPoint });
      }, graphCanvasMenuLongPressDelay)
    };
  };
  const trackMenuLongPress = (event) => {
    const press = menuLongPressRef.current;
    if (press && press.pointerId === event.pointerId && isBeyondClickTolerance(press.start, getWorkflowPointer(event))) {
      cancelMenuLongPress();
    }
  };
  const getContextMenuPressContext = (event) => ({
    input: "pointer",
    clientPoint: getWorkflowPointer(event),
    graphPoint: getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom
    )
  });
  const getGraphCanvasClientPoint = (point) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const { zoom } = interaction.getViewport();
    return rect ? { x: rect.left + point.x * zoom, y: rect.top + point.y * zoom } : point;
  };
  const getGraphCanvasGraphPoint = (point) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const { zoom } = interaction.getViewport();
    return rect && zoom > 0 ? { x: (point.x - rect.left) / zoom, y: (point.y - rect.top) / zoom } : point;
  };
  const getGroupMenuAnchor = (groupId, input) => {
    const surface = surfaceRef.current;
    const find = (slot) => [...surface?.querySelectorAll(`[data-slot='${slot}']`) ?? []].find(
      (element) => element.dataset.groupId === groupId
    );
    const visible = surface?.getBoundingClientRect();
    const trigger = find("workflow-builder-group-menu-trigger")?.getBoundingClientRect();
    const inView = (rect) => !visible || rect.left >= visible.left && rect.right <= visible.right && rect.top >= visible.top && rect.bottom <= visible.bottom;
    let clientPoint;
    if (trigger && (trigger.width > 0 || trigger.height > 0) && inView(trigger)) {
      clientPoint = { x: trigger.left, y: trigger.bottom };
    } else {
      const frameRect = find("workflow-builder-group")?.getBoundingClientRect();
      const inset = 8;
      const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
      clientPoint = frameRect && visible ? {
        x: clamp(frameRect.left + inset, visible.left + inset, visible.right - inset),
        y: clamp(frameRect.top, visible.top + inset, visible.bottom - inset)
      } : frameRect ? { x: frameRect.left, y: frameRect.top } : { x: 0, y: 0 };
    }
    return { input, clientPoint, graphPoint: getGraphCanvasGraphPoint(clientPoint) };
  };
  const getGroupFrameMenuHandlers = (group) => getGroupMenuItems ? {
    "aria-haspopup": "menu",
    onContextMenu: (event) => {
      event.preventDefault();
      event.stopPropagation();
      cancelMenuLongPress();
      if (contextMenuOpenRef.current === `group:${group.id}`) {
        return;
      }
      openGroupMenu(group, getContextMenuPressContext(event), "frame");
    },
    onPointerMove: trackMenuLongPress,
    onPointerUp: cancelMenuLongPress,
    onPointerCancel: cancelMenuLongPress
  } : null;
  const handleGroupMenuKey = (event, group) => {
    if (!getGroupMenuItems || !isContextMenuKey(event)) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    openGroupMenu(group, getGroupMenuAnchor(group.id, "keyboard"), "frame");
    return true;
  };
  const getEdgeMenuHandlers = (edge) => getEdgeMenuItems ? {
    "aria-haspopup": "menu",
    onContextMenu: (event) => {
      event.preventDefault();
      cancelMenuLongPress();
      if (contextMenuOpenRef.current === `edge:${edge.id}`) {
        return;
      }
      openEdgeMenu(edge, getContextMenuPressContext(event));
    },
    onPointerDown: (event) => startMenuLongPress(event, (context) => openEdgeMenu(edge, context)),
    onPointerMove: trackMenuLongPress,
    onPointerUp: cancelMenuLongPress,
    onPointerCancel: cancelMenuLongPress
  } : null;
  const handleEdgeMenuKey = (event, edge) => {
    if (!getEdgeMenuItems || !isContextMenuKey(event)) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    const geometry = getEdgeGeometry(edge.id);
    const graphPoint = geometry ? getGraphCanvasEdgeAnchorPoint(geometry.cubics) : getWorkflowEdgeEndpointPoint(nodeById, edge, "source", edgePortPoints, layoutOptions);
    openEdgeMenu(edge, {
      input: "keyboard",
      graphPoint,
      clientPoint: getGraphCanvasClientPoint(graphPoint)
    });
    return true;
  };
  return {
    closeContextMenu,
    contextMenu,
    getEdgeMenuHandlers,
    getGroupFrameMenuHandlers,
    getGroupMenuAnchor,
    handleEdgeMenuKey,
    handleGroupMenuKey,
    openGroupMenu,
    restoreContextMenuFocus,
    startMenuLongPress
  };
}
var isContextMenuKey = (event) => event.key === "ContextMenu" || event.key === "F10" && event.shiftKey;

// src/react/graph-canvas/hooks/useGraphCanvasDeleteSelection.ts
function useGraphCanvasDeleteSelection({
  nodes,
  edges,
  readOnly,
  onNodesChange,
  onEdgesChange,
  onConnectionDisconnect,
  collapseMembership,
  selection: {
    commitSelectionState,
    currentSelectedEdgeIds,
    currentSelectedNodeIds,
    currentSelection
  },
  selectedNode,
  selectedEdge,
  removeEdge
}) {
  const removeItems = (nodeIds, edgeIds) => {
    onNodesChange?.(nodes.filter((node) => !nodeIds.has(node.id)));
    onEdgesChange?.(
      edges.filter(
        (edge) => !edgeIds.has(edge.id) && !nodeIds.has(edge.sourceNodeId) && !nodeIds.has(edge.targetNodeId)
      )
    );
    commitSelectionState(clearGraphEditorSelection());
  };
  const deleteSelection = () => {
    if (readOnly) {
      return;
    }
    if (collapseMembership && (currentSelectedNodeIds.some((nodeId) => collapseMembership.hiddenNodeIds.has(nodeId)) || currentSelectedEdgeIds.some((edgeId) => collapseMembership.hiddenEdgeIds.has(edgeId)))) {
      const actionable = foldGraphEditorSelectionIntoCollapsedGroups(
        currentSelection,
        collapseMembership
      );
      const nodeIds = new Set(actionable.nodeIds);
      const edgeIds = new Set(actionable.edgeIds);
      if (nodeIds.size === 0 && edgeIds.size === 0) {
        return;
      }
      removeItems(nodeIds, edgeIds);
      return;
    }
    if (selectedNode) {
      const incidentEdges = edges.filter(
        (edge) => edge.sourceNodeId === selectedNode.id || edge.targetNodeId === selectedNode.id
      );
      onNodesChange?.(nodes.filter((node) => node.id !== selectedNode.id));
      onEdgesChange?.(
        edges.filter(
          (edge) => edge.sourceNodeId !== selectedNode.id && edge.targetNodeId !== selectedNode.id
        )
      );
      incidentEdges.forEach((edge) => onConnectionDisconnect?.(edge, "node-delete"));
      commitSelectionState(clearGraphEditorSelection());
      return;
    }
    if (selectedEdge) {
      removeEdge(selectedEdge, "edge-delete");
      return;
    }
    if (currentSelectedNodeIds.length > 0 || currentSelectedEdgeIds.length > 0) {
      removeItems(new Set(currentSelectedNodeIds), new Set(currentSelectedEdgeIds));
    }
  };
  return deleteSelection;
}

// src/react/graph-canvas/hooks/useGraphCanvasDependencyTrace.ts
import * as React12 from "react";
function useGraphCanvasDependencyTrace({
  dependencyTrace,
  defaultDependencyTrace,
  onDependencyTraceChange,
  nodes,
  edges,
  nodeById,
  workRef
}) {
  const [internalDependencyTrace, setInternalDependencyTrace] = React12.useState(
    defaultDependencyTrace ?? null
  );
  const requestedTrace = dependencyTrace === void 0 ? internalDependencyTrace : dependencyTrace;
  const changeDependencyTrace = (next) => {
    if (dependencyTrace === void 0) {
      setInternalDependencyTrace(next);
    }
    onDependencyTraceChange?.(next);
  };
  const traceRootKey = requestedTrace ? requestedTrace.nodeIds.filter((nodeId) => nodeById.has(nodeId)).join("\0") : "";
  const traceDirection = requestedTrace?.direction ?? "upstream";
  const traceActive = traceRootKey !== "";
  const traceAdjacency = React12.useMemo(
    () => {
      if (!traceActive) {
        return null;
      }
      const work = workRef.current;
      if (work) {
        work.nodeScans += 1;
        work.edgeScans += 1;
      }
      return createGraphEditorDocumentContext({ nodes, edges });
    },
    // Topology lives in `edges`; moving nodes never changes it. The node list only scopes which
    // edges count, so its length (an added or removed node) is enough to rebuild on.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [traceActive, edges, nodes.length]
  );
  const traceResult = React12.useMemo(() => {
    if (!traceAdjacency || !traceRootKey) {
      return null;
    }
    const trace = traceGraphEditorDependencies(
      traceAdjacency,
      traceRootKey.split("\0"),
      traceDirection
    );
    const work = workRef.current;
    if (work) {
      work.dependencyTraces += 1;
      work.dependencyTraceVisits += trace.visits;
    }
    return trace;
  }, [traceAdjacency, traceDirection, traceRootKey]);
  const traceDescription = traceResult ? describeGraphEditorDependencyTrace(
    traceResult,
    traceResult.rootNodeIds.length === 1 ? nodeById.get(traceResult.rootNodeIds[0])?.label ?? traceResult.rootNodeIds[0] : `${traceResult.rootNodeIds.length} nodes`
  ) : "";
  return { changeDependencyTrace, traceActive, traceDirection, traceResult, traceDescription };
}

// src/react/graph-canvas/hooks/useGraphCanvasDetailLevel.ts
import * as React13 from "react";
function useGraphCanvasDetailLevel(interaction, semanticZoom, onDetailLevelChange) {
  const requestedSemanticZoom = resolveGraphCanvasSemanticZoom(semanticZoom);
  const resolvedSemanticZoom = React13.useMemo(
    () => requestedSemanticZoom,
    // Only the resolved values matter, not the identity of an inline options object.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      requestedSemanticZoom.enabled,
      requestedSemanticZoom.labelsZoom,
      requestedSemanticZoom.fullZoom,
      requestedSemanticZoom.hysteresis
    ]
  );
  const [detailLevelBox] = React13.useState(() => ({
    current: null
  }));
  const canvasDetailLevel = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    React13.useCallback(
      (current) => {
        const level = getGraphCanvasDetailLevel(
          current.getViewport().zoom,
          resolvedSemanticZoom,
          detailLevelBox.current
        );
        detailLevelBox.current = level;
        return level;
      },
      [detailLevelBox, resolvedSemanticZoom]
    )
  );
  const onDetailLevelChangeRef = React13.useRef(onDetailLevelChange);
  onDetailLevelChangeRef.current = onDetailLevelChange;
  const reportedDetailLevelRef = React13.useRef(canvasDetailLevel);
  React13.useEffect(() => {
    if (reportedDetailLevelRef.current !== canvasDetailLevel) {
      reportedDetailLevelRef.current = canvasDetailLevel;
      onDetailLevelChangeRef.current?.(canvasDetailLevel);
    }
  }, [canvasDetailLevel]);
  return { resolvedSemanticZoom, canvasDetailLevel };
}
function useGraphCanvasNodeDetailLevels({
  canvasDetailLevel,
  getNodeDetailLevel,
  renderedNodes,
  focusedNodeId,
  pendingConnection,
  connectionDrag,
  connectionHoverNodeId,
  workRef
}) {
  const revealedNodeLevels = React13.useMemo(() => {
    const levels = /* @__PURE__ */ new Map();
    for (const nodeId of getGraphCanvasInteractionPinnedNodeIds({
      nodeDrag: null,
      focusedNodeId: null,
      keyboardTargetNodeId: null,
      pending: pendingConnection,
      drag: connectionDrag
    })) {
      levels.set(nodeId, "labels");
    }
    if (connectionHoverNodeId) levels.set(connectionHoverNodeId, "labels");
    if (focusedNodeId) levels.set(focusedNodeId, "full");
    return levels;
  }, [connectionDrag, connectionHoverNodeId, focusedNodeId, pendingConnection]);
  return React13.useMemo(() => {
    const levels = /* @__PURE__ */ new Map();
    let ports = 0;
    for (const node of renderedNodes) {
      const level = getGraphCanvasNodeDetailLevel(
        canvasDetailLevel,
        getNodeDetailLevel?.(node, canvasDetailLevel),
        revealedNodeLevels.get(node.id)
      );
      levels.set(node.id, level);
      if (level !== "overview") {
        ports += (node.inputs?.length ?? 0) + (node.outputs?.length ?? 0);
      }
    }
    if (workRef.current) {
      workRef.current.nodeDetailPlans += 1;
      workRef.current.portsRendered += ports;
    }
    return levels;
  }, [canvasDetailLevel, getNodeDetailLevel, renderedNodes, revealedNodeLevels]);
}

// src/react/graph-canvas/hooks/useGraphCanvasEdgeDrop.ts
import * as React14 from "react";
var graphCanvasValidEdgeDropVerdict = { valid: true };
function useGraphCanvasEdgeDrop({
  runtime: { interaction, viewportRef, workRef },
  nodes,
  readOnly,
  getNodeDropOnEdge,
  onNodeDropOnEdge,
  edgeScene: { edgeIndex, getEdgeGeometry, renderedEdges, visibleEdges }
}) {
  const edgeDropEnabled = !readOnly && Boolean(getNodeDropOnEdge || onNodeDropOnEdge);
  const edgeDropVerdictRef = React14.useRef(null);
  const edgeDropEdgeById = React14.useMemo(() => {
    if (!edgeDropEnabled) {
      return null;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    return new Map(visibleEdges.map((edge) => [edge.id, edge]));
  }, [edgeDropEnabled, visibleEdges]);
  const hitTestDropEdge = (point, zoom, excludeNodeId) => {
    const tolerance = getGraphCanvasEdgeDropTolerance(zoom);
    const work = workRef.current;
    const visitsBefore = work && edgeIndex ? edgeIndex.getStats().candidateVisits : 0;
    const candidateEdges = edgeIndex && edgeDropEdgeById ? edgeIndex.query(getGraphCanvasEdgeDropQueryBounds(point, tolerance)).flatMap((edgeId) => {
      const edge = edgeDropEdgeById.get(edgeId);
      return edge ? [edge] : [];
    }) : renderedEdges;
    const byId = /* @__PURE__ */ new Map();
    const candidates = [];
    for (const edge of candidateEdges) {
      if (edge.sourceNodeId === excludeNodeId || edge.targetNodeId === excludeNodeId) {
        continue;
      }
      const geometry = getEdgeGeometry(edge.id);
      if (geometry) {
        byId.set(edge.id, edge);
        candidates.push({ id: edge.id, cubics: geometry.cubics });
      }
    }
    const hit = findGraphCanvasEdgeNearPoint(point, tolerance, candidates);
    if (work) {
      work.edgeHitQueries += 1;
      work.edgeHitCandidates += edgeIndex ? edgeIndex.getStats().candidateVisits - visitsBefore : hit.tested;
    }
    return hit.edgeId ? byId.get(hit.edgeId) ?? null : null;
  };
  const clearEdgeDrop = () => {
    edgeDropVerdictRef.current = null;
    interaction.setEdgeDropCandidate(null);
  };
  const updateEdgeDropCandidate = (item, graphPoint, clientPoint, pointerType) => {
    if (interaction.isEdgeDropDisarmed()) {
      return null;
    }
    const edge = hitTestDropEdge(
      graphPoint,
      interaction.getViewport().zoom,
      item.type === "node" ? item.nodeId : void 0
    );
    if (!edge) {
      interaction.setEdgeDropCandidate(null);
      return null;
    }
    const cached = edgeDropVerdictRef.current;
    let verdict;
    if (cached && cached.edgeId === edge.id && cached.item.type === item.type && (item.type === "external" || cached.item.type === "node" && cached.item.nodeId === item.nodeId)) {
      verdict = cached.verdict;
    } else {
      verdict = getNodeDropOnEdge ? getNodeDropOnEdge({ edge, item, graphPoint, clientPoint, pointerType }) ?? null : item.type === "node" ? graphCanvasValidEdgeDropVerdict : null;
      edgeDropVerdictRef.current = { edgeId: edge.id, item, verdict };
    }
    if (!verdict) {
      interaction.setEdgeDropCandidate(null);
      return null;
    }
    const candidate = { edgeId: edge.id, item, verdict, graphPoint };
    interaction.setEdgeDropCandidate(candidate);
    return candidate;
  };
  const forgetEdgeDropVerdict = () => {
    edgeDropVerdictRef.current = null;
  };
  const completeNodeEdgeDrop = (event) => {
    const {
      nodeDrag,
      edgeDrop: { candidate }
    } = interaction.getState();
    if (readOnly || !onNodeDropOnEdge || !nodeDrag || !candidate || candidate.item.type !== "node" || !candidate.verdict.valid) {
      return false;
    }
    const edge = edgeDropEdgeById?.get(candidate.edgeId);
    if (!edge) {
      return false;
    }
    const drop = {
      edge,
      item: candidate.item,
      verdict: candidate.verdict,
      graphPoint: getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom
      ),
      clientPoint: getWorkflowPointer(event),
      pointerType: getGraphCanvasPointerType(event),
      nodes: interaction.getNodeDragNodes(nodes)
    };
    return onNodeDropOnEdge(drop) === true;
  };
  const handleSurfaceDragOver = (event) => {
    if (!edgeDropEnabled || !getNodeDropOnEdge || interaction.getState().nodeDrag) {
      return;
    }
    const candidate = updateEdgeDropCandidate(
      { type: "external", dataTransfer: event.dataTransfer ?? null },
      getGraphCanvasPointerPoint(event, viewportRef.current, interaction.getViewport().zoom),
      getWorkflowPointer(event),
      "mouse"
    );
    if (candidate?.verdict.valid) {
      event.preventDefault();
    }
  };
  const handleSurfaceDragLeave = (event) => {
    if (!edgeDropEnabled || event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
      return;
    }
    clearEdgeDrop();
  };
  const handleSurfaceDrop = (event) => {
    if (!edgeDropEnabled || !getNodeDropOnEdge || interaction.getState().nodeDrag) {
      return;
    }
    const item = {
      type: "external",
      dataTransfer: event.dataTransfer ?? null
    };
    const graphPoint = getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom
    );
    const clientPoint = getWorkflowPointer(event);
    const candidate = updateEdgeDropCandidate(item, graphPoint, clientPoint, "mouse");
    clearEdgeDrop();
    const edge = candidate && edgeDropEdgeById?.get(candidate.edgeId);
    if (!candidate?.verdict.valid || !edge || !onNodeDropOnEdge) {
      return;
    }
    const taken = onNodeDropOnEdge({
      edge,
      item,
      verdict: candidate.verdict,
      graphPoint,
      clientPoint,
      pointerType: "mouse"
    }) === true;
    if (taken) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return {
    completeNodeEdgeDrop,
    edgeDropEnabled,
    forgetEdgeDropVerdict,
    handleSurfaceDragLeave,
    handleSurfaceDragOver,
    handleSurfaceDrop,
    updateEdgeDropCandidate
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasEdgeScene.ts
import * as React15 from "react";
var noEdgeIds = [];
function useGraphCanvasEdgeScene({
  runtime: { interaction, viewportRef, workRef },
  currentZoom,
  nodes,
  edges,
  committedWireTies,
  measurePorts,
  nodeScene: {
    collapsedPortPoints,
    cullingEligible,
    hiddenEdgeIdSet,
    layoutOptions,
    nodeById,
    renderPlan
  },
  selection: { currentSelectedEdgeId, currentSelectedEdgeIds },
  pins: { hoveredEdgeId, focusedEdgeId },
  pendingConnection,
  connectionDrag
}) {
  const [portPoints, setPortPoints] = React15.useState({});
  const wireTieDrag = useGraphCanvasInteractionSelector(
    interaction,
    "wireTie",
    (current) => current.getState().wireTie.drag
  );
  const { visibleEdges, visibleEdgeIds } = React15.useMemo(() => {
    if (workRef.current) workRef.current.edgeScans += 1;
    const visible = [];
    const ids = /* @__PURE__ */ new Set();
    for (const edge of edges) {
      if (!hiddenEdgeIdSet.has(edge.id)) {
        visible.push(edge);
        ids.add(edge.id);
      }
    }
    return { visibleEdges: visible, visibleEdgeIds: ids };
  }, [edges, hiddenEdgeIdSet]);
  const tieRoutes = React15.useMemo(
    () => getGraphCanvasWireTieRoutes(committedWireTies, visibleEdgeIds),
    [committedWireTies, visibleEdgeIds]
  );
  const draggedTieId = wireTieDrag?.tieId ?? null;
  const draggedTieMemberIds = React15.useMemo(
    () => draggedTieId ? committedWireTies.find((tie) => tie.id === draggedTieId)?.edgeIds ?? noEdgeIds : noEdgeIds,
    [committedWireTies, draggedTieId]
  );
  const draggedTiePosition = wireTieDrag?.moved ? wireTieDrag.position : null;
  const draggedTieRoutes = React15.useMemo(() => {
    if (!draggedTieId || !draggedTiePosition) {
      return null;
    }
    const tie = committedWireTies.find((candidate) => candidate.id === draggedTieId);
    return tie ? getGraphCanvasWireTieRoutes(
      [{ ...tie, x: draggedTiePosition.x, y: draggedTiePosition.y }],
      visibleEdgeIds
    ) : null;
  }, [
    committedWireTies,
    draggedTieId,
    draggedTiePosition?.x,
    draggedTiePosition?.y,
    visibleEdgeIds
  ]);
  const edgePortPoints = React15.useMemo(
    () => collapsedPortPoints ? { ...portPoints, ...collapsedPortPoints } : portPoints,
    [collapsedPortPoints, portPoints]
  );
  const nodeByIdRef = React15.useRef(nodeById);
  nodeByIdRef.current = nodeById;
  const tieRoutesRef = React15.useRef(tieRoutes);
  tieRoutesRef.current = tieRoutes;
  const collapsedPortPointsRef = React15.useRef(collapsedPortPoints);
  collapsedPortPointsRef.current = collapsedPortPoints;
  const edgeIndexTracker = React15.useMemo(
    () => cullingEligible ? createGraphCanvasEdgeIndexTracker(
      (edge) => getGraphCanvasRoutedEdgeCurveBounds(
        getWorkflowEdgeEndpointPoint(
          nodeByIdRef.current,
          edge,
          "source",
          collapsedPortPointsRef.current ?? void 0,
          layoutOptions
        ),
        getWorkflowEdgeEndpointPoint(
          nodeByIdRef.current,
          edge,
          "target",
          collapsedPortPointsRef.current ?? void 0,
          layoutOptions
        ),
        tieRoutesRef.current.get(edge.id)?.point
      )
    ) : null,
    // Moved collapsed-group anchors re-index every Edge; they move only with collapsed members.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [collapsedPortPoints, cullingEligible, layoutOptions]
  );
  const edgeIndex = React15.useMemo(
    () => edgeIndexTracker?.sync(visibleEdges, nodes, workRef.current, tieRoutes) ?? null,
    [edgeIndexTracker, nodes, tieRoutes, visibleEdges]
  );
  const pinnedEdgeIds = React15.useMemo(
    () => getGraphCanvasInteractionPinnedEdgeIds(
      currentSelectedEdgeIds,
      hoveredEdgeId,
      connectionDrag,
      focusedEdgeId ? [focusedEdgeId, ...draggedTieMemberIds] : draggedTieMemberIds
    ),
    [connectionDrag, currentSelectedEdgeIds, draggedTieMemberIds, focusedEdgeId, hoveredEdgeId]
  );
  const edgeRenderPlan = React15.useMemo(() => {
    const plan = planGraphCanvasEdgeRender({
      edges: visibleEdges,
      index: edgeIndex,
      queryBounds: renderPlan.queryBounds,
      pinnedEdgeIds,
      edgeIds: visibleEdgeIds
    });
    const work = workRef.current;
    if (work) {
      work.edgePlans += 1;
      work.edgeCandidates += plan.stats.edgesConsidered;
    }
    return plan;
  }, [edgeIndex, pinnedEdgeIds, renderPlan.queryBounds, visibleEdgeIds, visibleEdges]);
  const renderedEdgeIds = edgeRenderPlan.renderedEdgeIds;
  const renderedEdges = React15.useMemo(() => {
    if (!renderedEdgeIds) {
      return visibleEdges;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    return visibleEdges.filter((edge) => renderedEdgeIds.has(edge.id));
  }, [renderedEdgeIds, visibleEdges]);
  const edgeGeometry = React15.useMemo(() => {
    if (workRef.current) workRef.current.edgeGeometry += renderedEdges.length;
    return new Map(
      renderedEdges.map((edge) => [
        edge.id,
        getGraphCanvasEdgeGeometry(
          getWorkflowEdgeEndpointPoint(nodeById, edge, "source", edgePortPoints, layoutOptions),
          getWorkflowEdgeEndpointPoint(nodeById, edge, "target", edgePortPoints, layoutOptions),
          tieRoutes.get(edge.id)
        )
      ])
    );
  }, [edgePortPoints, layoutOptions, nodeById, renderedEdges, tieRoutes]);
  const draggedEdgeGeometry = React15.useMemo(() => {
    if (!draggedTieRoutes) {
      return null;
    }
    const geometry = /* @__PURE__ */ new Map();
    for (const [edgeId, route] of draggedTieRoutes) {
      const base = edgeGeometry.get(edgeId);
      if (base) {
        geometry.set(edgeId, getGraphCanvasEdgeGeometry(base.sourcePoint, base.targetPoint, route));
      }
    }
    if (workRef.current) workRef.current.edgeGeometry += geometry.size;
    return geometry;
  }, [draggedTieRoutes, edgeGeometry]);
  const getEdgeGeometry = (edgeId) => draggedEdgeGeometry?.get(edgeId) ?? edgeGeometry.get(edgeId);
  const getEdgeRoute = (edgeId) => draggedTieRoutes?.get(edgeId) ?? tieRoutes.get(edgeId);
  const tiedEdgeById = React15.useMemo(() => {
    const byId = /* @__PURE__ */ new Map();
    if (tieRoutes.size === 0) {
      return byId;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    for (const edge of visibleEdges) {
      if (tieRoutes.has(edge.id)) {
        byId.set(edge.id, edge);
      }
    }
    return byId;
  }, [tieRoutes, visibleEdges]);
  const renderedWireTies = React15.useMemo(() => {
    if (committedWireTies.length === 0) {
      return [];
    }
    const queryBounds = renderPlan.queryBounds;
    return committedWireTies.flatMap((tie) => {
      const memberIds = tie.edgeIds.filter((edgeId) => tieRoutes.get(edgeId)?.tieId === tie.id);
      if (memberIds.length === 0) {
        return [];
      }
      if (queryBounds && tie.id !== draggedTieId && !boundsIntersect(getGraphCanvasWireTieBounds(tie, memberIds.length), queryBounds)) {
        return [];
      }
      return [{ tie, memberIds }];
    });
  }, [committedWireTies, draggedTieId, renderPlan.queryBounds, tieRoutes]);
  const revealedEdgeId = [hoveredEdgeId, focusedEdgeId, currentSelectedEdgeId].find(
    (edgeId) => Boolean(edgeId && tieRoutes.has(edgeId))
  );
  const revealedEdge = revealedEdgeId ? tiedEdgeById.get(revealedEdgeId) : void 0;
  const renderedNodeIds = renderPlan.renderedNodeIds;
  React15.useEffect(() => {
    if (measurePorts !== "dom") {
      setPortPoints(
        (currentPortPoints) => Object.keys(currentPortPoints).length === 0 ? currentPortPoints : {}
      );
      return;
    }
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }
    const measuredPortPoints = measureGraphCanvasPortPoints(viewport, currentZoom, workRef.current);
    if (Object.keys(measuredPortPoints).length === 0) {
      setPortPoints(
        (currentPortPoints) => Object.keys(currentPortPoints).length === 0 ? currentPortPoints : {}
      );
      return;
    }
    setPortPoints(
      (currentPortPoints) => graphCanvasPortPointMapsAreEqual(currentPortPoints, measuredPortPoints) ? currentPortPoints : measuredPortPoints
    );
  }, [connectionDrag, currentZoom, edges, measurePorts, nodes, pendingConnection, renderedNodeIds]);
  return {
    draggedTieId,
    draggedTiePosition,
    edgeGeometry,
    edgeIndex,
    edgePortPoints,
    edgeRenderPlan,
    getEdgeGeometry,
    getEdgeRoute,
    renderedEdges,
    renderedWireTies,
    revealedEdge,
    revealedEdgeId,
    tiedEdgeById,
    tieRoutes,
    visibleEdges
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasGestures.ts
import * as React16 from "react";

// src/react/graph-canvas/node-drag.ts
var graphCanvasSnapDistance = 28;
function getGraphCanvasSnapQueryBounds(node, position, layoutOptions = {}) {
  const size = getGraphNodeSize(node, layoutOptions);
  return { x: position.x, y: position.y, width: size.width, height: size.height };
}
function getGraphCanvasSnappedNodePosition(node, nodes, position, layoutOptions = {}) {
  let closestSnap = null;
  const nodeSize = getGraphNodeSize(node, layoutOptions);
  for (const otherNode of nodes) {
    if (otherNode.id === node.id) {
      continue;
    }
    const otherSize = getGraphNodeSize(otherNode, layoutOptions);
    for (const inputMatch of getGraphCanvasPortMatches(node.inputs, otherNode.outputs)) {
      const snap = {
        x: otherNode.x + otherSize.width,
        y: otherNode.y + getGraphNodePortCenterOffset(otherNode, inputMatch.otherIndex, layoutOptions, "output") - getGraphNodePortCenterOffset(node, inputMatch.nodeIndex, layoutOptions, "input")
      };
      const distance = getWorkflowPointDistance(position, snap);
      if (distance <= graphCanvasSnapDistance && (!closestSnap || distance < closestSnap.distance)) {
        closestSnap = { ...snap, distance };
      }
    }
    for (const outputMatch of getGraphCanvasPortMatches(node.outputs, otherNode.inputs)) {
      const snap = {
        x: otherNode.x - nodeSize.width,
        y: otherNode.y + getGraphNodePortCenterOffset(otherNode, outputMatch.otherIndex, layoutOptions, "input") - getGraphNodePortCenterOffset(node, outputMatch.nodeIndex, layoutOptions, "output")
      };
      const distance = getWorkflowPointDistance(position, snap);
      if (distance <= graphCanvasSnapDistance && (!closestSnap || distance < closestSnap.distance)) {
        closestSnap = { ...snap, distance };
      }
    }
  }
  return closestSnap ? { x: closestSnap.x, y: closestSnap.y } : position;
}
function orderedGraphCanvasNodeIds(nodes, nodeIds) {
  const requestedIds = new Set(nodeIds);
  return nodes.flatMap((node) => requestedIds.has(node.id) ? [node.id] : []);
}
function getGraphCanvasPortMatches(nodePorts, otherPorts) {
  const matches = [];
  nodePorts?.forEach((nodePort, nodeIndex) => {
    otherPorts?.forEach((otherPort, otherIndex) => {
      if (graphCanvasPortsMatch(nodePort, otherPort)) {
        matches.push({ nodeIndex, otherIndex });
      }
    });
  });
  return matches;
}
function graphCanvasPortsMatch(firstPort, secondPort) {
  return getGraphCanvasPortMatchKey(firstPort) === getGraphCanvasPortMatchKey(secondPort);
}
function getGraphCanvasPortMatchKey(port) {
  const typeSource = getGraphCanvasPortTypeSource(port);
  if (typeSource) {
    return `type:${typeSource}`;
  }
  return (port.kind ?? port.id ?? port.label).trim().toLowerCase();
}
function getWorkflowPointDistance(firstPoint, secondPoint) {
  return Math.hypot(firstPoint.x - secondPoint.x, firstPoint.y - secondPoint.y);
}
function getGraphCanvasSelectionDragNodeIds(selection, nodeId, groups, getNodeDragGroupIds) {
  const covered = /* @__PURE__ */ new Set();
  for (const selectedNodeId of selection.nodeIds) {
    for (const id of getNodeDragGroupIds?.(selectedNodeId) ?? [selectedNodeId]) covered.add(id);
  }
  for (const groupId of selection.groupIds ?? []) {
    for (const id of groups.find((group) => group.id === groupId)?.nodeIds ?? []) covered.add(id);
  }
  return covered.has(nodeId) ? [...covered] : [...getNodeDragGroupIds?.(nodeId) ?? [nodeId]];
}
function getGraphCanvasNodePositions(nodeById, nodeIds) {
  return Object.fromEntries(
    nodeIds.flatMap((nodeId) => {
      const node = nodeById.get(nodeId);
      return node ? [[nodeId, { x: node.x, y: node.y }]] : [];
    })
  );
}

// src/react/graph-canvas/hooks/useGraphCanvasGestures.ts
function useGraphCanvasGestures({
  runtime: { interaction, viewportRef, surfaceRef, gestureCaptureRef, workRef },
  nodes,
  groups,
  readOnly,
  enablePan,
  enableMarqueeSelection,
  surfaceGestures,
  getNodeDragGroupIds,
  selectionDocument,
  selection: { commitSelectionState, getNodePointerSelectionItem, getSelectionModeFromEvent },
  selectionMode,
  nodeScene: {
    collapseMembership,
    groupBounds,
    hiddenNodeIdSet,
    layoutOptions,
    nodeById,
    nodeIndex
  },
  edgeScene: { edgeGeometry, edgePortPoints, tieRoutes, visibleEdges },
  edgeDrop: {
    completeNodeEdgeDrop,
    edgeDropEnabled,
    forgetEdgeDropVerdict,
    updateEdgeDropCandidate
  },
  connectionGesture: {
    cancelConnectionDrag,
    completeConnectionDragFromPointer,
    moveConnectionDrag
  },
  wireTieToolActive,
  canEditWireTies,
  finishWireTieDrag,
  finishWireTieStroke,
  finishAnnotationDrag
}) {
  const finishNodeDrag = (released = false, report = true) => {
    forgetEdgeDropVerdict();
    interaction.endNodeDrag(nodes, released, report);
  };
  const acceptsInput = (event) => interaction.acceptsInput(event.type, isGraphCanvasPointerEvent(event) ? event : void 0);
  const acceptsPress = (event) => !isGraphCanvasOverlayTarget(event.target, surfaceRef.current) && acceptsInput(event);
  const handlePointerMove = (event) => {
    if (readOnly || !acceptsInput(event)) {
      return;
    }
    handOffGraphCanvasGestureCapture(gestureCaptureRef, event, surfaceRef.current);
    const {
      surfaceGesture,
      connection,
      nodeDrag: dragState,
      wireTie,
      annotation
    } = interaction.getState();
    const eventZoom = interaction.getViewport().zoom;
    if (annotation.drag) {
      interaction.updateAnnotationDrag(getWorkflowPointer(event), eventZoom, {
        threshold: graphCanvasAnnotationDragThreshold,
        minSize: graphEditorAnnotationMinSize
      });
      return;
    }
    if (wireTie.stroke) {
      interaction.updateWireTieStroke(
        getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom)
      );
      return;
    }
    if (wireTie.drag) {
      interaction.updateWireTieDrag(
        getWorkflowPointer(event),
        eventZoom,
        graphCanvasWireTieDragThreshold
      );
      return;
    }
    if (surfaceGesture.marquee) {
      interaction.updateMarquee(getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom));
      return;
    }
    if (surfaceGesture.pan) {
      interaction.updatePan(getWorkflowPointer(event));
      return;
    }
    if (connection.drag) {
      moveConnectionDrag(event, connection.drag, eventZoom);
      return;
    }
    if (!dragState) {
      return;
    }
    const pointer = getWorkflowPointer(event);
    const draggedNode = nodeById.get(dragState.nodeId);
    if (!draggedNode) {
      return;
    }
    const nodeDragMoved = interaction.trackNodeDragPointer(pointer);
    const rawPosition = {
      x: Math.round(dragState.originalX + (pointer.x - dragState.startX) / eventZoom),
      y: Math.round(dragState.originalY + (pointer.y - dragState.startY) / eventZoom)
    };
    const work = workRef.current;
    const snapVisitsBefore = work ? nodeIndex.getStats().candidateVisits : 0;
    const draggingCollapsed = collapseMembership?.hiddenNodeIds.has(dragState.nodeId) ?? false;
    const snapCandidateIds = draggingCollapsed ? [] : queryGraphEditorNodesNearBounds(
      nodeIndex,
      getGraphCanvasSnapQueryBounds(draggedNode, rawPosition, layoutOptions),
      { distance: graphCanvasSnapDistance, excludeNodeIds: dragState.nodeIds }
    ).filter((nodeId) => !collapseMembership?.hiddenNodeIds.has(nodeId));
    if (work) {
      work.snapQueries += 1;
      work.snapCandidates += nodeIndex.getStats().candidateVisits - snapVisitsBefore;
      work.nodeScans += 1;
    }
    const snapCandidates = snapCandidateIds.flatMap((nodeId) => {
      const candidate = nodeById.get(nodeId);
      return candidate ? [candidate] : [];
    });
    const nextPosition = getGraphCanvasSnappedNodePosition(
      draggedNode,
      snapCandidates,
      rawPosition,
      layoutOptions
    );
    const delta = {
      x: nextPosition.x - dragState.originalX,
      y: nextPosition.y - dragState.originalY
    };
    const shouldCommitImmediately = nextPosition.x !== rawPosition.x || nextPosition.y !== rawPosition.y;
    const nextNodes = nodes.map((node) => {
      const originalPosition = dragState.originalPositions[node.id];
      return originalPosition ? { ...node, x: originalPosition.x + delta.x, y: originalPosition.y + delta.y } : node;
    });
    interaction.scheduleNodesChange(nextNodes, shouldCommitImmediately);
    if (edgeDropEnabled && nodeDragMoved && dragState.nodeIds.length === 1 && !draggingCollapsed) {
      updateEdgeDropCandidate(
        { type: "node", nodeId: dragState.nodeId },
        getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom),
        pointer,
        getGraphCanvasPointerType(event)
      );
    }
  };
  const handleNodePointerDown = React16.useCallback(
    (event, node) => {
      if (isGraphCanvasOverlayTarget(event.target, surfaceRef.current) || !interaction.acceptsInput(event.type, isGraphCanvasPointerEvent(event) ? event : void 0)) {
        return;
      }
      interaction.setKeyboardTarget(null);
      const mode = getSelectionModeFromEvent(event);
      const selectionBefore = interaction.getSelection();
      const item = getNodePointerSelectionItem(node);
      const itemSelected = item !== null && isGraphCanvasSelectionItemSelected(selectionBefore, item);
      const startsDrag = !readOnly && (event.button === 0 || event.button === void 0) && isGraphNodeDragTarget(event.target) && // A modifier press that removes the node from the selection drags nothing.
      !(mode === "toggle" && itemSelected);
      const keepsSelection = startsDrag && mode === "replace" && itemSelected && countGraphCanvasSelectionItems(selectionBefore) > 1;
      const selection = keepsSelection ? selectionBefore : commitSelectionState(
        item ? updateGraphEditorSelection(selectionDocument, selectionBefore, item, mode) : clearGraphEditorSelection()
      );
      if (!startsDrag) {
        return;
      }
      const pointer = getWorkflowPointer(event);
      if (workRef.current) workRef.current.nodeScans += 1;
      const dragNodeIds = orderedGraphCanvasNodeIds(
        nodes,
        getGraphCanvasSelectionDragNodeIds(selection, node.id, groups, getNodeDragGroupIds)
      );
      interaction.beginNodeDrag({
        nodeId: node.id,
        nodeIds: dragNodeIds,
        startX: pointer.x,
        startY: pointer.y,
        originalX: node.x,
        originalY: node.y,
        originalPositions: getGraphCanvasNodePositions(nodeById, dragNodeIds),
        ...keepsSelection && item ? { clickSelection: replaceGraphEditorSelection(selectionDocument, item) } : {}
      });
      captureGraphCanvasGesturePointer(
        gestureCaptureRef,
        event,
        event.target instanceof Element ? event.target : event.currentTarget,
        true
      );
    },
    // `getSelectionModeFromEvent` only reads `selectionMode`.
    [
      commitSelectionState,
      getNodeDragGroupIds,
      getNodePointerSelectionItem,
      groups,
      interaction,
      nodeById,
      nodes,
      readOnly,
      selectionDocument,
      selectionMode
    ]
  );
  const beginGroupDrag = (event, nodeIds) => {
    if (readOnly || event.button !== 0 && event.button !== void 0) {
      return;
    }
    const firstNode = nodeIds.flatMap((nodeId) => {
      const node = nodeById.get(nodeId);
      return node ? [node] : [];
    })[0];
    if (!firstNode) {
      return;
    }
    const pointer = getWorkflowPointer(event);
    interaction.beginNodeDrag({
      nodeId: firstNode.id,
      nodeIds: orderedGraphCanvasNodeIds(nodes, nodeIds),
      startX: pointer.x,
      startY: pointer.y,
      originalX: firstNode.x,
      originalY: firstNode.y,
      originalPositions: getGraphCanvasNodePositions(nodeById, nodeIds)
    });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget, true);
  };
  const commitMarqueeSelection = (marqueeState) => {
    const bounds = normalizeGraphEditorBounds({
      x: marqueeState.startPoint.x,
      y: marqueeState.startPoint.y,
      width: marqueeState.pointerPoint.x - marqueeState.startPoint.x,
      height: marqueeState.pointerPoint.y - marqueeState.startPoint.y
    });
    const work = workRef.current;
    const marqueeVisitsBefore = work ? nodeIndex.getStats().candidateVisits : 0;
    const nextSelection = getGraphEditorSelectionFromSpatialIndex(
      selectionDocument,
      bounds,
      nodeIndex,
      {
        mode: marqueeState.mode,
        selection: marqueeState.selectionBefore,
        excludeNodeIds: hiddenNodeIdSet,
        items: getGraphCanvasMarqueeEdgeAndGroupItems(visibleEdges, groupBounds, (edge) => {
          const geometry = edgeGeometry.get(edge.id);
          const waypoint = tieRoutes.get(edge.id)?.point;
          const endpoints = geometry ? [geometry.sourcePoint, geometry.targetPoint] : [
            getWorkflowEdgeEndpointPoint(
              nodeById,
              edge,
              "source",
              edgePortPoints,
              layoutOptions
            ),
            getWorkflowEdgeEndpointPoint(
              nodeById,
              edge,
              "target",
              edgePortPoints,
              layoutOptions
            )
          ];
          return waypoint ? [...endpoints, waypoint] : endpoints;
        })
      }
    );
    if (work) {
      work.marqueeQueries += 1;
      work.marqueeCandidates += nodeIndex.getStats().candidateVisits - marqueeVisitsBefore;
      work.edgeScans += 1;
    }
    commitSelectionState(nextSelection);
  };
  const handleSurfacePointerDown = (event) => {
    if (!acceptsPress(event) || event.button !== 0 && event.button !== void 0 || isGraphCanvasInteractiveTarget(event.target) || isGraphCanvasSurfaceChromePress(event)) {
      return;
    }
    if (readOnly) {
      interaction.beginSurfacePress(getWorkflowPointer(event));
      return;
    }
    const dragAction = resolveGraphCanvasSurfaceDragAction(
      getGraphCanvasPointerType(event) === "touch" ? graphCanvasDefaultSurfaceGestures : surfaceGestures,
      getGraphCanvasModifierState(event),
      {
        pan: enablePan,
        marquee: enableMarqueeSelection,
        zoom: false,
        wireTie: canEditWireTies
      }
    );
    if (wireTieToolActive || dragAction === "wire-tie") {
      event.preventDefault();
      surfaceRef.current?.focus({ preventScroll: true });
      interaction.beginWireTieStroke(
        getGraphCanvasPointerPoint(event, viewportRef.current, interaction.getViewport().zoom)
      );
      captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget);
      return;
    }
    if (dragAction === "marquee") {
      const canvasPoint = getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom
      );
      interaction.beginMarquee({
        startPoint: canvasPoint,
        pointerPoint: canvasPoint,
        selectionBefore: interaction.getSelection(),
        mode: getSelectionModeFromEvent(event)
      });
      captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget);
      return;
    }
    if (dragAction === "pan") {
      interaction.beginPan(getWorkflowPointer(event));
      captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget);
    } else {
      interaction.beginSurfacePress(getWorkflowPointer(event));
    }
  };
  const finishSurfaceGesture = (release) => {
    finishWireTieStroke(release !== void 0);
    const marquee = interaction.endSurfaceGesture(release && getWorkflowPointer(release));
    if (marquee) {
      commitMarqueeSelection(marquee);
    }
  };
  const handleSurfaceRelease = (event) => {
    if (!acceptsInput(event)) {
      return;
    }
    gestureCaptureRef.current = null;
    completeConnectionDragFromPointer(event);
    finishNodeDrag(true, !completeNodeEdgeDrop(event));
    finishWireTieDrag();
    finishAnnotationDrag();
    finishSurfaceGesture(event);
  };
  const abortGestures = () => {
    releaseGraphCanvasGestureCapture(gestureCaptureRef);
    cancelConnectionDrag();
    finishNodeDrag();
    finishWireTieDrag();
    finishAnnotationDrag();
    finishSurfaceGesture();
  };
  const handleSurfaceGestureAbort = (event) => {
    if (acceptsInput(event)) {
      abortGestures();
    }
  };
  const handleLostPointerCapture = (event) => {
    const capture = gestureCaptureRef.current;
    if (capture && capture.element === event.target && capture.pointerId === event.pointerId) {
      abortGestures();
    }
  };
  return {
    abortGestures,
    acceptsPress,
    beginGroupDrag,
    handleLostPointerCapture,
    handleNodePointerDown,
    handlePointerMove,
    handleSurfaceGestureAbort,
    handleSurfacePointerDown,
    handleSurfaceRelease
  };
}

// src/react/graph-canvas/keyboard.ts
function getGraphCanvasKeyboardDirection(key) {
  if (key === "ArrowUp") {
    return "up";
  }
  if (key === "ArrowRight") {
    return "right";
  }
  if (key === "ArrowDown") {
    return "down";
  }
  if (key === "ArrowLeft") {
    return "left";
  }
  return null;
}
function getGraphCanvasKeyboardNudgeDelta(direction, distance) {
  if (direction === "up") {
    return { x: 0, y: -distance };
  }
  if (direction === "right") {
    return { x: distance, y: 0 };
  }
  if (direction === "down") {
    return { x: 0, y: distance };
  }
  return { x: -distance, y: 0 };
}
function getGraphCanvasNodeCenter(node, layoutOptions = {}) {
  const size = getGraphNodeSize(node, layoutOptions);
  return {
    x: node.x + size.width / 2,
    y: node.y + size.height / 2
  };
}
function getNextGraphCanvasNodeSelection(nodes, currentNodeId, direction, layoutOptions, hiddenNodeIdSet, index, nodeById, work) {
  if (work) work.navigationQueries += 1;
  if (!index) {
    if (work) work.nodeScans += 1;
    return getNextGraphCanvasNodeSelectionByScan(
      nodes,
      currentNodeId,
      direction,
      layoutOptions,
      hiddenNodeIdSet
    );
  }
  const lookup = nodeById ?? new Map(nodes.map((node) => [node.id, node]));
  const currentNode = currentNodeId && !hiddenNodeIdSet.has(currentNodeId) ? lookup.get(currentNodeId) : void 0;
  if (!currentNode) {
    if (work) work.nodeScans += 1;
    return getFirstGraphCanvasNode(nodes, hiddenNodeIdSet);
  }
  const visitsBefore = work ? index.getStats().candidateVisits : 0;
  const nextNodeId = findGraphEditorNodeInDirection(index, currentNode.id, direction, {
    excludeNodeIds: hiddenNodeIdSet
  });
  if (work) work.navigationCandidates += index.getStats().candidateVisits - visitsBefore;
  return nextNodeId ? lookup.get(nextNodeId) ?? null : null;
}
function getFirstGraphCanvasNode(nodes, hiddenNodeIdSet) {
  let first = null;
  for (const node of nodes) {
    if (hiddenNodeIdSet.has(node.id)) {
      continue;
    }
    if (!first || (node.y - first.y || node.x - first.x || node.id.localeCompare(first.id)) < 0) {
      first = node;
    }
  }
  return first;
}
function getNextGraphCanvasNodeSelectionByScan(nodes, currentNodeId, direction, layoutOptions, hiddenNodeIdSet) {
  const visibleNodes = nodes.filter((node) => !hiddenNodeIdSet.has(node.id)).sort(
    (first, second) => first.y - second.y || first.x - second.x || first.id.localeCompare(second.id)
  );
  if (visibleNodes.length === 0) {
    return null;
  }
  const currentNode = (currentNodeId ? visibleNodes.find((node) => node.id === currentNodeId) : null) ?? null;
  if (!currentNode) {
    return visibleNodes[0];
  }
  const currentCenter = getGraphCanvasNodeCenter(currentNode, layoutOptions);
  const candidates = visibleNodes.flatMap((node) => {
    if (node.id === currentNode.id) {
      return [];
    }
    const center = getGraphCanvasNodeCenter(node, layoutOptions);
    const primaryDistance = direction === "right" ? center.x - currentCenter.x : direction === "left" ? currentCenter.x - center.x : direction === "down" ? center.y - currentCenter.y : currentCenter.y - center.y;
    if (primaryDistance <= 0) {
      return [];
    }
    const perpendicularDistance = direction === "right" || direction === "left" ? Math.abs(center.y - currentCenter.y) : Math.abs(center.x - currentCenter.x);
    return [{ node, perpendicularDistance, primaryDistance }];
  });
  return candidates.sort(
    (first, second) => first.perpendicularDistance - second.perpendicularDistance || first.primaryDistance - second.primaryDistance || first.node.id.localeCompare(second.node.id)
  )[0]?.node ?? null;
}
function nudgeGraphCanvasNodes(nodes, selectedNodeIds, delta, hiddenNodeIdSet) {
  const selectedNodeIdSet = new Set(selectedNodeIds);
  if (selectedNodeIdSet.size === 0) {
    return nodes;
  }
  let moved = false;
  const nextNodes = nodes.map((node) => {
    if (!selectedNodeIdSet.has(node.id) || hiddenNodeIdSet.has(node.id)) {
      return node;
    }
    moved = true;
    return {
      ...node,
      x: node.x + delta.x,
      y: node.y + delta.y
    };
  });
  return moved ? nextNodes : nodes;
}
function getGraphCanvasNudgeNodeIds(selection, groups, membership) {
  const actionable = membership ? foldGraphEditorSelectionIntoCollapsedGroups(selection, membership) : selection;
  const groupIds = new Set(actionable.groupIds ?? []);
  if (groupIds.size === 0) {
    return actionable.nodeIds;
  }
  const nodeIds = new Set(actionable.nodeIds);
  for (const group of groups) {
    if (groupIds.has(group.id)) {
      group.nodeIds.forEach((nodeId) => nodeIds.add(nodeId));
    }
  }
  return [...nodeIds];
}

// src/react/graph-canvas/hooks/useGraphCanvasKeyboard.ts
function useGraphCanvasKeyboard({
  runtime: { interaction, gestureCaptureRef, workRef },
  nodes,
  groups,
  hiddenNodeIds,
  readOnly,
  wireTieMode,
  onWireTieModeChange,
  onNodesChange,
  onNodesChangeEnd,
  onConnectionCancel,
  isCancelKeyboardEvent,
  getKeyboardNavigationDirection,
  nodeScene: { collapseMembership, hiddenNodeIdSet, layoutOptions, nodeById, nodeIndex },
  selection: { commitSelectionState, currentSelectedNodeId, currentSelection },
  dependencyTrace: { changeDependencyTrace, traceActive },
  clearConnectionRejection,
  finderEnabled,
  openFinder,
  deleteSelection
}) {
  const navigateKeyboardSelection = (direction) => {
    const nextNode = getNextGraphCanvasNodeSelection(
      nodes,
      currentSelectedNodeId,
      direction,
      layoutOptions,
      hiddenNodeIdSet,
      nodeIndex,
      nodeById,
      workRef.current
    );
    if (!nextNode) {
      return false;
    }
    interaction.setKeyboardTarget(nextNode.id);
    commitSelectionState({
      nodeIds: [nextNode.id],
      edgeIds: [],
      primary: { type: "node", id: nextNode.id }
    });
    return true;
  };
  const handleKeyDown = (event) => {
    if (isGraphCanvasEditableTarget(event.target) || isGraphNodeContentTarget(event.target) || isGraphCanvasOverlayTarget(event.target, event.currentTarget)) {
      return;
    }
    const shouldCancel = isCancelKeyboardEvent ? isCancelKeyboardEvent(event) : event.key === "Escape";
    if (shouldCancel) {
      event.preventDefault();
      const { pending, drag } = interaction.getState().connection;
      if (pending || drag?.type === "new") {
        onConnectionCancel?.();
      }
      interaction.cancelGestures();
      if (!interaction.getState().nodeDrag) {
        releaseGraphCanvasGestureCapture(gestureCaptureRef);
      }
      if (wireTieMode) {
        onWireTieModeChange?.(false);
      }
      clearConnectionRejection();
      if (traceActive) {
        changeDependencyTrace(null);
        return;
      }
      commitSelectionState(clearGraphEditorSelection());
      return;
    }
    if (isGraphCanvasChromeTarget(event.target)) {
      return;
    }
    if (finderEnabled && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "f") {
      event.preventDefault();
      openFinder();
      return;
    }
    const configuredNavigationDirection = getKeyboardNavigationDirection?.(event) ?? null;
    if (configuredNavigationDirection) {
      event.preventDefault();
      navigateKeyboardSelection(configuredNavigationDirection);
      return;
    }
    const keyboardDirection = getGraphCanvasKeyboardDirection(event.key);
    if (keyboardDirection) {
      if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (readOnly) {
          return;
        }
        const distance = event.altKey ? 1 : 10;
        const delta = getGraphCanvasKeyboardNudgeDelta(keyboardDirection, distance);
        const nextNodes = nudgeGraphCanvasNodes(
          nodes,
          getGraphCanvasNudgeNodeIds(currentSelection, groups, collapseMembership),
          delta,
          collapseMembership ? new Set(hiddenNodeIds ?? []) : hiddenNodeIdSet
        );
        if (nextNodes !== nodes) {
          onNodesChange?.(nextNodes);
          onNodesChangeEnd?.(nextNodes);
        }
        return;
      }
      if (!getKeyboardNavigationDirection && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        if (navigateKeyboardSelection(keyboardDirection)) {
          event.preventDefault();
        }
        return;
      }
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelection();
    }
  };
  return handleKeyDown;
}

// src/react/graph-canvas/hooks/useGraphCanvasNodeFinder.ts
import * as React17 from "react";
var noNodeSearchResults = { results: [], total: 0, candidates: 0 };
function useGraphCanvasNodeFinder({
  runtime: { interaction, viewportRef, surfaceRef, workRef },
  nodes,
  groups,
  readOnly,
  nodeFinder,
  nodeFinderOpen,
  onNodeFinderOpenChange,
  onGroupCollapsedChange,
  committedAnnotations,
  nodeScene: {
    collapseMembership,
    collapseProjection,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    nodeBounds
  },
  commitSelectionState,
  bringBoundsIntoView,
  setFocusedAnnotationId
}) {
  const finderOptions = resolveGraphCanvasNodeFinder(nodeFinder);
  const [internalFinderOpen, setInternalFinderOpen] = React17.useState(false);
  const finderOpen = finderOptions.enabled && (nodeFinderOpen ?? internalFinderOpen);
  const setFinderOpen = (open) => {
    if (nodeFinderOpen === void 0) {
      setInternalFinderOpen(open);
    }
    onNodeFinderOpenChange?.(open);
  };
  const getNodeSearchText = finderOptions.getNodeSearchText;
  const nodeSearch = React17.useMemo(() => {
    if (!finderOpen) {
      return null;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    return createGraphEditorNodeSearch(nodes, {
      groups,
      getNodeSearchText,
      excludeNodeIds: collapseMembership ? hostHiddenNodeIdSet : hiddenNodeIdSet,
      // Notes are found by their text (#218); a note on a node the host hides is not.
      annotations: committedAnnotations.length > 0 ? committedAnnotations.filter(
        (annotation) => !isGraphCanvasAnnotationHidden(annotation, hostHiddenNodeIdSet)
      ) : void 0
    });
  }, [
    committedAnnotations,
    collapseMembership,
    finderOpen,
    getNodeSearchText,
    groups,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    nodes
  ]);
  const finderLimit = finderOptions.limit;
  const searchNodes = React17.useCallback(
    (query) => {
      const results = nodeSearch?.search(query, { limit: finderLimit }) ?? noNodeSearchResults;
      const work = workRef.current;
      if (work && results.candidates > 0) {
        work.nodeSearches += 1;
        work.nodeSearchCandidates += results.candidates;
      }
      return results;
    },
    [finderLimit, nodeSearch]
  );
  const [pendingNodeFocus, setPendingNodeFocus] = React17.useState(null);
  const [pendingNodeReveal, setPendingNodeReveal] = React17.useState(null);
  const focusFoundNode = (nodeId, reveal = true) => {
    const hidingGroupId = collapseMembership?.groupIdByNodeId.get(nodeId);
    if (hidingGroupId && nodeBounds.has(nodeId) && !hostHiddenNodeIdSet.has(nodeId)) {
      if (reveal && !readOnly && onGroupCollapsedChange) {
        onGroupCollapsedChange(hidingGroupId, false);
        setPendingNodeReveal({ nodeId, membership: collapseMembership });
        return;
      }
      commitSelectionState({
        nodeIds: [],
        edgeIds: [],
        groupIds: [hidingGroupId],
        primary: { type: "group", id: hidingGroupId }
      });
      bringFoundNodeIntoView(nodeId);
      setPendingNodeFocus(nodeId);
      return;
    }
    if (!nodeBounds.has(nodeId) || hiddenNodeIdSet.has(nodeId)) {
      return;
    }
    interaction.setKeyboardTarget(nodeId);
    commitSelectionState({
      nodeIds: [nodeId],
      edgeIds: [],
      primary: { type: "node", id: nodeId }
    });
    bringFoundNodeIntoView(nodeId);
    setPendingNodeFocus(nodeId);
  };
  const getFoundNodeCard = (nodeId) => {
    const hidingGroupId = collapseMembership?.groupIdByNodeId.get(nodeId);
    return hidingGroupId ? collapseProjection?.groupById.get(hidingGroupId) : void 0;
  };
  const bringFoundNodeIntoView = (nodeId) => {
    const bounds = getFoundNodeCard(nodeId)?.bounds ?? nodeBounds.get(nodeId);
    if (bounds) {
      bringFoundBoundsIntoView(bounds);
    }
  };
  const focusFoundAnnotation = (annotationId) => {
    const annotation = committedAnnotations.find((candidate) => candidate.id === annotationId);
    if (!annotation) {
      return;
    }
    const target = annotation.attachedTo;
    if (target?.type === "node" && hiddenNodeIdSet.has(target.id)) {
      focusFoundNode(target.id);
      return;
    }
    bringFoundBoundsIntoView(getGraphEditorAnnotationBounds(annotation));
    setFocusedAnnotationId(annotation.id);
    setPendingAnnotationFocus(annotation.id);
  };
  const bringFoundBoundsIntoView = (bounds) => bringBoundsIntoView(bounds, finderOptions.focusZoom);
  const focusFoundNodeElement = (nodeId) => {
    const card = getFoundNodeCard(nodeId);
    if (card) {
      [
        ...viewportRef.current?.querySelectorAll(
          "[data-slot='workflow-builder-group']"
        ) ?? []
      ].find((element) => element.dataset.groupId === card.groupId)?.focus({ preventScroll: true });
      return;
    }
    const nodeElement = [
      ...viewportRef.current?.querySelectorAll(
        "[data-slot='workflow-builder-node']"
      ) ?? []
    ].find((element) => element.dataset.nodeId === nodeId);
    (nodeElement?.querySelector("[data-slot='workflow-node-select']") ?? nodeElement)?.focus({ preventScroll: true });
  };
  const focusFoundNodeElementRef = React17.useRef(focusFoundNodeElement);
  focusFoundNodeElementRef.current = focusFoundNodeElement;
  const openFinder = () => {
    if (finderOpen) {
      surfaceRef.current?.querySelector("[data-slot='workflow-builder-node-finder-input']")?.focus({ preventScroll: true });
      return;
    }
    setFinderOpen(true);
  };
  const chooseFoundNode = (result) => {
    setFinderOpen(false);
    if (result.kind === "annotation") {
      focusFoundAnnotation(result.nodeId);
      return;
    }
    focusFoundNode(result.nodeId);
  };
  const [pendingAnnotationFocus, setPendingAnnotationFocus] = React17.useState(null);
  React17.useEffect(() => {
    if (!pendingAnnotationFocus) {
      return;
    }
    setPendingAnnotationFocus(null);
    [
      ...viewportRef.current?.querySelectorAll(
        "[data-slot='workflow-builder-annotation']"
      ) ?? []
    ].find((element) => element.dataset.annotationId === pendingAnnotationFocus)?.querySelector("[data-slot='workflow-builder-annotation-body']")?.focus({ preventScroll: true });
  }, [pendingAnnotationFocus]);
  const closeFinder = (returnFocusTo) => {
    setFinderOpen(false);
    const target = returnFocusTo instanceof HTMLElement && returnFocusTo.isConnected && returnFocusTo !== returnFocusTo.ownerDocument.body ? returnFocusTo : surfaceRef.current;
    target?.focus({ preventScroll: true });
  };
  const focusFoundNodeRef = React17.useRef(focusFoundNode);
  focusFoundNodeRef.current = focusFoundNode;
  React17.useEffect(() => {
    if (!pendingNodeReveal || pendingNodeReveal.membership === collapseMembership) {
      return;
    }
    setPendingNodeReveal(null);
    focusFoundNodeRef.current(pendingNodeReveal.nodeId, false);
  }, [collapseMembership, pendingNodeReveal]);
  React17.useEffect(() => {
    if (!pendingNodeFocus) {
      return;
    }
    setPendingNodeFocus(null);
    focusFoundNodeElementRef.current(pendingNodeFocus);
  }, [pendingNodeFocus]);
  return {
    chooseFoundNode,
    closeFinder,
    finderEnabled: finderOptions.enabled,
    finderOpen,
    openFinder,
    searchNodes
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasNodeScene.ts
import * as React20 from "react";

// src/react/graph-canvas/group-collapse.ts
import * as React18 from "react";
function useGraphCanvasCollapseMembership(nodes, edges, groups, hiddenNodeIds, work) {
  const previousRef = React18.useRef(null);
  const membership = React18.useMemo(() => {
    if (!hasGraphEditorCollapsedGroups(groups)) {
      return null;
    }
    if (work) {
      work.nodeScans += 1;
      work.edgeScans += 1;
    }
    const next = getGraphEditorCollapsedGroupMembership({ nodes, edges, groups }, hiddenNodeIds);
    const previous = previousRef.current;
    return previous && graphCanvasCollapseMembershipsEqual(previous, next) ? previous : next;
  }, [edges, groups, hiddenNodeIds, nodes]);
  previousRef.current = membership;
  return membership;
}
function useGraphCanvasCollapseProjection(membership, nodes, edges, groups, hiddenNodeIds, nodeBounds, fallbackSize) {
  const projection = React18.useMemo(
    () => membership ? getGraphEditorGroupCollapseProjection(
      { nodes, edges, groups },
      {
        getNodeBounds: (node) => nodeBounds.get(node.id) ?? {
          x: node.x,
          y: node.y,
          ...fallbackSize()
        },
        hiddenNodeIds
      }
    ) : null,
    // `fallbackSize` is a constant function.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [edges, groups, hiddenNodeIds, membership, nodeBounds, nodes]
  );
  const signature = projection ? projection.ports.map(
    (port) => `${getGraphCanvasPortPointKey(port.nodeId, port.direction, port.portId)}@${port.point.x},${port.point.y}`
  ).join("|") : null;
  const portPoints = React18.useMemo(() => {
    if (!projection) {
      return null;
    }
    const points = {};
    for (const port of projection.ports) {
      points[getGraphCanvasPortPointKey(port.nodeId, port.direction, port.portId)] = port.point;
    }
    return points;
  }, [signature]);
  return { projection, portPoints };
}
function graphCanvasCollapseMembershipsEqual(left, right) {
  if (left.groupIdByNodeId.size !== right.groupIdByNodeId.size || left.hiddenEdgeIds.size !== right.hiddenEdgeIds.size) {
    return false;
  }
  for (const [nodeId, groupId] of left.groupIdByNodeId) {
    if (right.groupIdByNodeId.get(nodeId) !== groupId) return false;
  }
  for (const edgeId of left.hiddenEdgeIds) {
    if (!right.hiddenEdgeIds.has(edgeId)) return false;
  }
  return true;
}

// src/react/graph-canvas/hooks/useIsomorphicLayoutEffect.ts
import * as React19 from "react";
var useIsomorphicLayoutEffect = typeof window === "undefined" ? React19.useEffect : React19.useLayoutEffect;

// src/react/graph-canvas/hooks/useGraphCanvasNodeScene.ts
var noGroupBounds = [];
function useGraphCanvasNodeScene({
  runtime: { interaction, surfaceRef, workRef },
  currentZoom,
  nodes,
  edges,
  groups,
  hiddenNodeIds,
  hiddenEdgeIds,
  virtualization,
  showPortColumnHeaders,
  getNodeWidth,
  renderNodeBody,
  getNodeBodyHeight,
  pins: { focusedNodeId, keyboardTargetNodeId },
  pendingConnection,
  connectionDrag
}) {
  const [surfaceArea, setSurfaceArea] = React20.useState(() => ({
    scrollLeft: 0,
    scrollTop: 0,
    width: typeof window === "undefined" ? 0 : window.innerWidth,
    height: typeof window === "undefined" ? 0 : window.innerHeight
  }));
  const dragState = useGraphCanvasInteractionSelector(
    interaction,
    "nodeDrag",
    (current) => current.getState().nodeDrag
  );
  const collapseMembership = useGraphCanvasCollapseMembership(
    nodes,
    edges,
    groups,
    hiddenNodeIds,
    workRef.current
  );
  const hostHiddenNodeIdSet = React20.useMemo(() => new Set(hiddenNodeIds ?? []), [hiddenNodeIds]);
  const hiddenNodeIdSet = React20.useMemo(() => {
    const ids = new Set(hiddenNodeIds ?? []);
    collapseMembership?.hiddenNodeIds.forEach((nodeId) => ids.add(nodeId));
    return ids;
  }, [collapseMembership, hiddenNodeIds]);
  const hiddenEdgeIdSet = React20.useMemo(() => {
    const ids = new Set(hiddenEdgeIds ?? []);
    collapseMembership?.hiddenEdgeIds.forEach((edgeId) => ids.add(edgeId));
    return ids;
  }, [collapseMembership, hiddenEdgeIds]);
  const nodeById = React20.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(nodes.map((node) => [node.id, node]));
  }, [nodes]);
  const layoutOptions = React20.useMemo(
    () => ({
      showPortColumnHeaders,
      ...renderNodeBody && getNodeBodyHeight ? { nodeBodyHeight: getNodeBodyHeight } : {},
      ...getNodeWidth ? { nodeWidth: getNodeWidth } : {}
    }),
    [getNodeBodyHeight, getNodeWidth, renderNodeBody, showPortColumnHeaders]
  );
  const nodeBounds = React20.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(
      nodes.map((node) => {
        const size = getGraphNodeSize(node, layoutOptions);
        return [node.id, { x: node.x, y: node.y, width: size.width, height: size.height }];
      })
    );
  }, [layoutOptions, nodes]);
  const { projection: collapseProjection, portPoints: collapsedPortPoints } = useGraphCanvasCollapseProjection(
    collapseMembership,
    nodes,
    edges,
    groups,
    hiddenNodeIds,
    nodeBounds,
    graphNodeSizeFallback
  );
  const groupBounds = React20.useMemo(() => {
    if (groups.length === 0) {
      return noGroupBounds;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    const bounds = getGraphEditorGroupBounds(
      { nodes, edges, groups },
      (node) => {
        const bounds2 = nodeBounds.get(node.id);
        return bounds2 ?? { x: node.x, y: node.y, ...graphNodeSizeFallback() };
      },
      { hiddenNodeIds }
    );
    return collapseProjection ? bounds.map((group) => {
      const card = collapseProjection.groupById.get(group.groupId);
      return card ? { ...group, bounds: card.bounds } : group;
    }) : bounds;
  }, [collapseProjection, edges, groups, hiddenNodeIds, nodeBounds, nodes]);
  const requestedVirtualization = resolveGraphCanvasVirtualization(virtualization);
  const resolvedVirtualization = React20.useMemo(
    () => requestedVirtualization,
    // Only the resolved values matter, not the identity of an inline options object.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      requestedVirtualization.enabled,
      requestedVirtualization.threshold,
      requestedVirtualization.overscan
    ]
  );
  const cullingEligible = shouldGraphCanvasCullNodes(nodes.length, resolvedVirtualization);
  const nodeBoundsRef = React20.useRef(nodeBounds);
  nodeBoundsRef.current = nodeBounds;
  const nodeIndexTracker = React20.useMemo(
    () => createGraphCanvasNodeIndexTracker(
      (node) => nodeBoundsRef.current.get(node.id) ?? {
        x: node.x,
        y: node.y,
        ...getGraphNodeSize(node, layoutOptions)
      }
    ),
    [layoutOptions]
  );
  const nodeIndex = React20.useMemo(
    () => nodeIndexTracker.sync(nodes, workRef.current),
    [nodeIndexTracker, nodes]
  );
  const cullingViewport = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    (current) => cullingEligible ? current.getViewport() : null
  );
  const visibleGraphBounds = React20.useMemo(
    () => cullingViewport ? getGraphCanvasVisibleGraphBounds({ viewport: cullingViewport, ...surfaceArea }) : null,
    [cullingViewport, surfaceArea]
  );
  const pinnedNodeIds = React20.useMemo(
    () => getGraphCanvasInteractionPinnedNodeIds({
      nodeDrag: dragState,
      focusedNodeId,
      keyboardTargetNodeId,
      pending: pendingConnection,
      drag: connectionDrag
    }),
    [connectionDrag, dragState, focusedNodeId, keyboardTargetNodeId, pendingConnection]
  );
  const renderPlan = React20.useMemo(() => {
    const plan = planGraphCanvasNodeRender({
      nodes,
      hiddenNodeIds: hiddenNodeIdSet,
      index: nodeIndex,
      visibleBounds: visibleGraphBounds,
      zoom: currentZoom,
      virtualization: resolvedVirtualization,
      pinnedNodeIds,
      nodeIds: nodeById
    });
    const work = workRef.current;
    if (work) {
      work.nodePlans += 1;
      work.nodeCandidates += plan.stats.nodesConsidered;
      work.nodesRendered += plan.stats.nodesRendered;
    }
    return plan;
  }, [
    currentZoom,
    hiddenNodeIdSet,
    nodeById,
    nodeIndex,
    nodes,
    pinnedNodeIds,
    resolvedVirtualization,
    visibleGraphBounds
  ]);
  const renderedNodeIds = renderPlan.renderedNodeIds;
  const nodeLayerIndex = React20.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(nodes.map((node, index) => [node.id, index + 1]));
  }, [nodes]);
  const renderedNodes = React20.useMemo(() => {
    if (!renderedNodeIds) {
      if (!collapseMembership) {
        return nodes;
      }
      if (workRef.current) workRef.current.nodeScans += 1;
      return nodes.filter((node) => !collapseMembership.hiddenNodeIds.has(node.id));
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    return nodes.filter((node) => renderedNodeIds.has(node.id));
  }, [collapseMembership, nodes, renderedNodeIds]);
  const renderedGroupBounds = React20.useMemo(() => {
    const queryBounds = renderPlan.queryBounds;
    return queryBounds ? groupBounds.filter((group) => boundsIntersect(group.bounds, queryBounds)) : groupBounds;
  }, [groupBounds, renderPlan.queryBounds]);
  useIsomorphicLayoutEffect(() => {
    if (!cullingEligible) {
      return;
    }
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const measure = () => {
      setSurfaceArea(
        (current) => current.width === surface.clientWidth && current.height === surface.clientHeight && current.scrollLeft === surface.scrollLeft && current.scrollTop === surface.scrollTop ? current : {
          scrollLeft: surface.scrollLeft,
          scrollTop: surface.scrollTop,
          width: surface.clientWidth,
          height: surface.clientHeight
        }
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [cullingEligible]);
  const onSurfaceScroll = (event) => {
    const surface = event.currentTarget;
    setSurfaceArea(
      (current) => current.scrollLeft === surface.scrollLeft && current.scrollTop === surface.scrollTop ? current : { ...current, scrollLeft: surface.scrollLeft, scrollTop: surface.scrollTop }
    );
  };
  const miniMapNodes = React20.useMemo(
    () => collapseMembership ? nodes.filter((node) => !collapseMembership.hiddenNodeIds.has(node.id)) : nodes,
    [collapseMembership, nodes]
  );
  return {
    collapseMembership,
    collapseProjection,
    collapsedPortPoints,
    cullingEligible,
    groupBounds,
    hiddenEdgeIdSet,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    layoutOptions,
    miniMapNodes,
    nodeBounds,
    nodeById,
    nodeIndex,
    nodeLayerIndex,
    onSurfaceScroll: cullingEligible ? onSurfaceScroll : void 0,
    renderPlan,
    renderedGroupBounds,
    renderedNodes
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasRuntime.ts
import * as React21 from "react";
function useGraphCanvasRuntime({
  defaultViewport,
  defaultZoom,
  workCounters
}) {
  const [interaction] = React21.useState(
    () => createGraphCanvasInteractionController({
      defaultViewport,
      defaultZoom,
      defaultSelection: clearGraphEditorSelection()
    })
  );
  const viewportRef = React21.useRef(null);
  const surfaceRef = React21.useRef(null);
  const gestureCaptureRef = React21.useRef(null);
  const workRef = React21.useRef(workCounters);
  workRef.current = workCounters;
  React21.useEffect(() => () => interaction.dispose(), [interaction]);
  const [runtime] = React21.useState(() => ({
    interaction,
    viewportRef,
    surfaceRef,
    gestureCaptureRef,
    workRef
  }));
  return runtime;
}

// src/react/graph-canvas/hooks/useGraphCanvasSelection.ts
import * as React22 from "react";
function useGraphCanvasControlledSelection({
  selectedNodeId,
  selectedEdgeId,
  selectedGroupId,
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds
}) {
  const externalSelectionProvided = selectedNodeIds !== void 0 || selectedEdgeIds !== void 0 || selectedGroupIds !== void 0 || selectedNodeId !== void 0 || selectedEdgeId !== void 0 || selectedGroupId !== void 0;
  return React22.useMemo(
    () => externalSelectionProvided ? {
      nodeIds: selectedNodeIds ? [...selectedNodeIds] : selectedNodeId ? [selectedNodeId] : [],
      edgeIds: selectedEdgeIds ? [...selectedEdgeIds] : selectedEdgeId ? [selectedEdgeId] : [],
      groupIds: selectedGroupIds ? [...selectedGroupIds] : selectedGroupId ? [selectedGroupId] : [],
      primary: selectedNodeIds?.at(-1) || selectedNodeId ? {
        type: "node",
        id: selectedNodeIds?.at(-1) ?? selectedNodeId
      } : selectedEdgeIds?.at(-1) || selectedEdgeId ? {
        type: "edge",
        id: selectedEdgeIds?.at(-1) ?? selectedEdgeId
      } : selectedGroupIds?.at(-1) || selectedGroupId ? {
        type: "group",
        id: selectedGroupIds?.at(-1) ?? selectedGroupId
      } : void 0
    } : void 0,
    [
      externalSelectionProvided,
      selectedEdgeId,
      selectedEdgeIds,
      selectedGroupId,
      selectedGroupIds,
      selectedNodeId,
      selectedNodeIds
    ]
  );
}
function useGraphCanvasSelection({
  interaction,
  selectionDocument,
  selectionMode,
  onNodePointerSelect
}) {
  const currentSelection = useGraphCanvasInteractionSelector(
    interaction,
    "selection",
    (current) => current.getSelection()
  );
  const currentSelectedNodeIds = currentSelection.nodeIds;
  const currentSelectedEdgeIds = currentSelection.edgeIds;
  const currentSelectedGroupIds = currentSelection.groupIds ?? [];
  const currentSelectedNodeId = currentSelection.primary?.type === "node" ? currentSelection.primary.id : currentSelectedNodeIds.at(-1) ?? null;
  const currentSelectedEdgeId = currentSelection.primary?.type === "edge" ? currentSelection.primary.id : currentSelectedEdgeIds.at(-1) ?? null;
  const currentSelectedGroupId = currentSelection.primary?.type === "group" ? currentSelection.primary.id : currentSelectedGroupIds.at(-1) ?? null;
  const commitSelectionState = interaction.commitSelection;
  const getSelectionModeFromEvent = (event) => getGraphCanvasSelectionMode(event, selectionMode);
  const selectItem = React22.useCallback(
    (item, mode = "replace", selection = currentSelection) => {
      commitSelectionState(updateGraphEditorSelection(selectionDocument, selection, item, mode));
    },
    [commitSelectionState, currentSelection, selectionDocument]
  );
  const selectEdge = React22.useCallback(
    (edge, mode = "replace") => {
      selectItem({ type: "edge", id: edge.id }, mode);
    },
    [selectItem]
  );
  const getNodePointerSelectionItem = React22.useCallback(
    (node) => {
      const pointerSelection = onNodePointerSelect?.(node.id);
      if (pointerSelection === void 0) {
        return { type: "node", id: node.id };
      }
      return pointerSelection?.type === "node" || pointerSelection?.type === "edge" || pointerSelection?.type === "group" ? { type: pointerSelection.type, id: pointerSelection.id } : null;
    },
    [onNodePointerSelect]
  );
  const selectNodeFromKeyboard = React22.useCallback(
    (node) => {
      commitSelectionState(
        replaceGraphEditorSelection(selectionDocument, getNodePointerSelectionItem(node))
      );
    },
    [commitSelectionState, getNodePointerSelectionItem, selectionDocument]
  );
  return {
    commitSelectionState,
    currentSelectedEdgeId,
    currentSelectedEdgeIds,
    currentSelectedGroupId,
    currentSelectedGroupIds,
    currentSelectedNodeId,
    currentSelectedNodeIds,
    currentSelection,
    getNodePointerSelectionItem,
    getSelectionModeFromEvent,
    selectEdge,
    selectItem,
    selectNodeFromKeyboard
  };
}

// src/react/graph-canvas/hooks/useGraphCanvasViewportCommands.ts
import * as React23 from "react";
var graphCanvasFocusPadding = 32;
function useGraphCanvasViewportCommands({
  runtime: { interaction, surfaceRef },
  viewportControlRef,
  canvasSize,
  minZoom,
  maxZoom,
  enablePan,
  enableWheelZoom,
  surfaceGestures,
  nodes,
  committedWireTies,
  committedAnnotations,
  nodeScene: { groupBounds, hiddenNodeIdSet, nodeBounds },
  tieRoutes
}) {
  const commitZoom = (nextZoom) => {
    const surface = surfaceRef.current;
    const { zoom } = interaction.getViewport();
    if (!surface || !(surface.clientWidth > 0) || !(zoom > 0)) {
      interaction.setZoom(nextZoom);
      return;
    }
    interaction.zoomAt(
      {
        x: surface.scrollLeft + surface.clientWidth / 2,
        y: surface.scrollTop + surface.clientHeight / 2
      },
      nextZoom / zoom
    );
  };
  const getVisibleSurfaceArea = () => {
    const surface = surfaceRef.current;
    return surface && surface.clientWidth > 0 && surface.clientHeight > 0 ? {
      width: surface.clientWidth,
      height: surface.clientHeight,
      scrollLeft: surface.scrollLeft,
      scrollTop: surface.scrollTop
    } : canvasSize;
  };
  const fitView = () => {
    const area = getVisibleSurfaceArea();
    const bounds = area ? getGraphCanvasBoundsUnion([
      ...nodes.flatMap((node) => {
        const box = hiddenNodeIdSet.has(node.id) ? void 0 : nodeBounds.get(node.id);
        return box ? [box] : [];
      }),
      ...groupBounds.map((group) => group.bounds),
      ...committedWireTies.flatMap((tie) => {
        const memberCount = tie.edgeIds.filter(
          (edgeId) => tieRoutes.get(edgeId)?.tieId === tie.id
        ).length;
        return memberCount > 0 ? [getGraphCanvasWireTieBounds(tie, memberCount)] : [];
      }),
      // Notes (#218) by their full box, so fitting never crops one at the next detail level.
      ...committedAnnotations.flatMap(
        (annotation) => isGraphCanvasAnnotationHidden(annotation, hiddenNodeIdSet) ? [] : [getGraphEditorAnnotationBounds(annotation)]
      )
    ]) : null;
    if (!area || !bounds) {
      interaction.commitViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }
    interaction.commitViewport(
      getGraphCanvasViewportForBounds(bounds, area, { minZoom, maxZoom, align: "center" })
    );
  };
  const getVisibleGraphBounds = () => {
    const area = getVisibleSurfaceArea();
    return area ? getGraphCanvasVisibleGraphBounds({
      width: area.width,
      height: area.height,
      scrollLeft: area.scrollLeft ?? 0,
      scrollTop: area.scrollTop ?? 0,
      viewport: interaction.getViewport()
    }) : null;
  };
  const bringBoundsIntoView = (bounds, focusZoom) => {
    const area = getVisibleSurfaceArea();
    if (area) {
      const viewport = interaction.getViewport();
      const next = getGraphCanvasViewportForBounds(bounds, area, {
        minZoom,
        maxZoom,
        padding: graphCanvasFocusPadding,
        zoom: Math.max(viewport.zoom, focusZoom),
        align: "center"
      });
      if (next.zoom !== viewport.zoom || !isGraphCanvasBoundsInView(bounds, viewport, area, graphCanvasFocusPadding)) {
        interaction.commitViewport(next);
      }
    }
  };
  const viewportControl = React23.useRef({ zoomTo: commitZoom, fitView, getVisibleGraphBounds });
  viewportControl.current.zoomTo = commitZoom;
  viewportControl.current.fitView = fitView;
  viewportControl.current.getVisibleGraphBounds = getVisibleGraphBounds;
  React23.useImperativeHandle(
    viewportControlRef,
    () => ({
      zoomTo: (nextZoom) => viewportControl.current.zoomTo(nextZoom),
      fitView: () => viewportControl.current.fitView(),
      getVisibleBounds: () => viewportControl.current.getVisibleGraphBounds()
    }),
    []
  );
  const handleWheel = (event) => {
    const surface = event.currentTarget;
    if (!(surface instanceof HTMLElement) || isGraphCanvasOverlayTarget(event.target, surface) || isGraphCanvasChromeTarget(event.target)) {
      return;
    }
    const action = resolveGraphCanvasWheelAction(
      surfaceGestures,
      getGraphCanvasModifierState(event),
      { pan: enablePan, marquee: false, zoom: enableWheelZoom, wireTie: false }
    );
    if (action === "none") {
      return;
    }
    event.preventDefault();
    const delta = getGraphCanvasWheelDelta(event, {
      width: surface.clientWidth,
      height: surface.clientHeight
    });
    if (action === "zoom") {
      const surfaceRect = surface.getBoundingClientRect();
      interaction.zoomAt(
        {
          x: event.clientX - surfaceRect.left - surface.clientLeft + surface.scrollLeft,
          y: event.clientY - surfaceRect.top - surface.clientTop + surface.scrollTop
        },
        getGraphCanvasWheelZoomFactor(
          surfaceGestures?.wheelZoom ?? graphCanvasDefaultSurfaceGestures.wheelZoom,
          delta
        )
      );
      return;
    }
    interaction.panBy(getGraphCanvasWheelPan(action, delta));
  };
  const handleWheelRef = React23.useRef(handleWheel);
  handleWheelRef.current = handleWheel;
  React23.useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const listener = (event) => handleWheelRef.current(event);
    surface.addEventListener("wheel", listener, { passive: false });
    return () => surface.removeEventListener("wheel", listener);
  }, []);
  return { bringBoundsIntoView, commitZoom, fitView, getVisibleGraphBounds };
}

// src/react/graph-canvas/hooks/useGraphCanvasWireTies.ts
function useGraphCanvasWireTies({
  runtime: { interaction, surfaceRef, gestureCaptureRef, workRef },
  edges,
  committedWireTies,
  readOnly,
  wireTieMode,
  onWireTiesChange,
  onWireTieModeChange,
  edgeScene: { getEdgeGeometry, renderedEdges }
}) {
  const canEditWireTies = !readOnly && Boolean(onWireTiesChange);
  const [wireTieStatus, announceWireTie] = useGraphCanvasAnnouncement();
  const commitWireTieChange = (change) => {
    if (!onWireTiesChange || readOnly) {
      return false;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    const nextWireTies = applyGraphEditorWireTieChange(
      committedWireTies,
      change,
      new Set(edges.map((edge) => edge.id))
    );
    if (nextWireTies === committedWireTies) {
      return false;
    }
    onWireTiesChange(nextWireTies, change);
    return true;
  };
  const beginWireTieDrag = (event, tie) => {
    interaction.beginWireTieDrag(tie.id, getWorkflowPointer(event), { x: tie.x, y: tie.y });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
  };
  const finishWireTieDrag = () => {
    const drag = interaction.endWireTieDrag();
    if (!drag || !drag.moved || drag.position.x === drag.origin.x && drag.position.y === drag.origin.y) {
      return;
    }
    commitWireTieChange({
      type: "move",
      tieId: drag.tieId,
      x: drag.position.x,
      y: drag.position.y
    });
  };
  const getWireTieStrokeCandidates = () => renderedEdges.flatMap((edge) => {
    const geometry = getEdgeGeometry(edge.id);
    return geometry ? [{ id: edge.id, cubics: geometry.cubics }] : [];
  });
  const finishWireTieStroke = (commit) => {
    const stroke = interaction.endWireTieStroke();
    if (!stroke) {
      return;
    }
    if (wireTieMode) {
      onWireTieModeChange?.(false);
    }
    if (!commit) {
      return;
    }
    const plan = planGraphCanvasWireTieFromStroke(stroke, getWireTieStrokeCandidates());
    if (!plan) {
      announceWireTie("Draw across connections to tie them.");
      return;
    }
    if (commitWireTieChange({
      type: "create",
      tie: {
        id: createGraphEditorWireTieId(committedWireTies),
        edgeIds: plan.edgeIds,
        x: plan.position.x,
        y: plan.position.y
      }
    })) {
      announceWireTie(
        `Tied ${plan.edgeIds.length} ${plan.edgeIds.length === 1 ? "connection" : "connections"}.`
      );
    }
  };
  const removeWireTie = (tieId) => {
    if (commitWireTieChange({ type: "remove", tieIds: [tieId] })) {
      announceWireTie("Removed wire tie; its connections are unchanged.");
      surfaceRef.current?.focus({ preventScroll: true });
    }
  };
  return {
    beginWireTieDrag,
    canEditWireTies,
    commitWireTieChange,
    finishWireTieDrag,
    finishWireTieStroke,
    getWireTieStrokeCandidates,
    removeWireTie,
    wireTieStatus
  };
}

// src/react/graph-canvas/components/GraphCanvasAnnotations.tsx
import {
  cn as cn8,
  DropdownMenu as DropdownMenu2,
  DropdownMenuContent as DropdownMenuContent2,
  DropdownMenuItem as DropdownMenuItem2,
  DropdownMenuLabel as DropdownMenuLabel2,
  DropdownMenuSeparator,
  DropdownMenuTrigger as DropdownMenuTrigger2
} from "@moritzbrantner/ui";
import { LinkIcon, PencilIcon, StickyNoteIcon, UnlinkIcon, XIcon } from "lucide-react";
import * as React24 from "react";
import { Fragment as Fragment2, jsx as jsx15, jsxs as jsxs9 } from "react/jsx-runtime";
var selectAnnotationDrag = (controller) => controller.getState().annotation.drag;
function GraphCanvasAnnotationLayer({
  controller,
  annotations,
  ...props
}) {
  const drag = useGraphCanvasInteractionSelector(controller, "annotation", selectAnnotationDrag);
  return /* @__PURE__ */ jsx15(Fragment2, { children: annotations.map((annotation) => {
    const dragged = drag?.annotationId === annotation.id && drag.moved ? drag : null;
    return /* @__PURE__ */ jsx15(
      GraphCanvasAnnotation,
      {
        annotation,
        rect: dragged ? dragged.rect : annotation,
        dragging: dragged?.mode ?? null,
        ...props
      },
      annotation.id
    );
  }) });
}
function GraphCanvasAnnotation({
  annotation,
  rect,
  dragging,
  editable,
  iconOnly,
  editingId,
  zIndex,
  isDimmed,
  describeTarget,
  getAttachCandidates,
  onEditingChange,
  onFocusChange,
  onPointerDown,
  onChange,
  onRemove
}) {
  const editing = editable && editingId === annotation.id;
  const compact = iconOnly && !editing;
  const title = getGraphEditorAnnotationTitle(annotation);
  const targetLabel = annotation.attachedTo ? describeTarget(annotation.attachedTo) : void 0;
  const bodyRef = React24.useRef(null);
  const iconLabel = `Note: ${title || "empty"}${targetLabel ? `, on ${targetLabel}` : ""}`;
  const description = editable ? "Enter edits the text. Arrow keys move the note, Shift with arrow keys resizes it, and Delete removes it." : void 0;
  const focusBody = () => bodyRef.current?.focus({ preventScroll: true });
  const handleBodyKeyDown = (event) => {
    if (!editable || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      event.stopPropagation();
      onEditingChange(annotation.id);
      return;
    }
    const direction = getGraphCanvasKeyboardDirection(event.key);
    if (direction) {
      event.preventDefault();
      event.stopPropagation();
      const delta = getGraphCanvasKeyboardNudgeDelta(
        direction,
        event.altKey ? 1 : graphCanvasAnnotationKeyboardStep
      );
      onChange(
        event.shiftKey ? {
          type: "resize",
          annotationId: annotation.id,
          width: Math.max(graphEditorAnnotationMinSize.width, annotation.width + delta.x),
          height: Math.max(graphEditorAnnotationMinSize.height, annotation.height + delta.y)
        } : {
          type: "move",
          annotationId: annotation.id,
          x: annotation.x + delta.x,
          y: annotation.y + delta.y
        }
      );
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      event.stopPropagation();
      onRemove(annotation);
    }
  };
  const width = compact ? graphCanvasAnnotationIconSize : rect.width;
  const height = compact ? graphCanvasAnnotationIconSize : rect.height;
  return /* @__PURE__ */ jsxs9(
    "div",
    {
      "data-slot": "workflow-builder-annotation",
      "data-annotation-id": annotation.id,
      "data-x": rect.x,
      "data-y": rect.y,
      "data-width": rect.width,
      "data-height": rect.height,
      "data-attached-to": annotation.attachedTo ? `${annotation.attachedTo.type}:${annotation.attachedTo.id}` : void 0,
      "data-detail": compact ? "icon" : "full",
      "data-editing": editing ? "true" : void 0,
      "data-dragging": dragging ?? void 0,
      "data-dependency-trace": isDimmed?.(annotation) ? "dimmed" : void 0,
      className: cn8("group absolute", isDimmed?.(annotation) && "opacity-30"),
      style: { left: rect.x, top: rect.y, width, height, zIndex },
      onFocus: () => onFocusChange(annotation.id),
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onFocusChange(null);
        }
      },
      children: [
        editing ? /* @__PURE__ */ jsx15(
          GraphCanvasAnnotationEditor,
          {
            annotation,
            onCommit: (text, refocus) => {
              onChange({ type: "edit", annotationId: annotation.id, text });
              onEditingChange(null);
              if (refocus) {
                requestAnimationFrame(focusBody);
              }
            },
            onCancel: () => {
              onEditingChange(null);
              requestAnimationFrame(focusBody);
            }
          }
        ) : /* @__PURE__ */ jsx15(
          "div",
          {
            ref: bodyRef,
            "data-slot": "workflow-builder-annotation-body",
            role: "button",
            tabIndex: 0,
            "aria-roledescription": "note",
            "aria-label": compact ? iconLabel : void 0,
            "aria-description": description,
            className: cn8(
              "size-full overflow-hidden rounded-md border border-border bg-card text-card-foreground shadow-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
              editable ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default",
              dragging && "ring-2 ring-primary",
              compact ? "flex items-center justify-center" : "flex flex-col gap-1 p-2"
            ),
            onPointerDown: (event) => {
              event.stopPropagation();
              event.currentTarget.focus({ preventScroll: true });
              if (!editable || event.button !== 0 && event.button !== void 0) {
                return;
              }
              onPointerDown(annotation, "move", event);
            },
            onDoubleClick: (event) => {
              if (editable) {
                event.stopPropagation();
                onEditingChange(annotation.id);
              }
            },
            onKeyDown: handleBodyKeyDown,
            children: compact ? /* @__PURE__ */ jsx15(StickyNoteIcon, { "aria-hidden": "true", className: "size-6 text-muted-foreground" }) : /* @__PURE__ */ jsxs9(Fragment2, { children: [
              /* @__PURE__ */ jsx15(
                "p",
                {
                  "data-slot": "workflow-builder-annotation-text",
                  className: cn8(
                    "min-h-0 flex-1 overflow-hidden text-sm leading-5 break-words whitespace-pre-wrap",
                    !annotation.text.trim() && "text-muted-foreground italic"
                  ),
                  children: annotation.text.trim() ? annotation.text : "Empty note"
                }
              ),
              targetLabel ? /* @__PURE__ */ jsxs9(
                "span",
                {
                  "data-slot": "workflow-builder-annotation-target",
                  className: "flex shrink-0 items-center gap-1 truncate text-xs text-muted-foreground",
                  children: [
                    /* @__PURE__ */ jsx15(LinkIcon, { "aria-hidden": "true", className: "size-3 shrink-0" }),
                    /* @__PURE__ */ jsxs9("span", { className: "truncate", children: [
                      "on ",
                      targetLabel
                    ] })
                  ]
                }
              ) : null
            ] })
          }
        ),
        editable && !compact && !editing ? /* @__PURE__ */ jsxs9(Fragment2, { children: [
          /* @__PURE__ */ jsxs9(
            "div",
            {
              "data-slot": "workflow-builder-annotation-controls",
              className: "pointer-events-none absolute right-0 bottom-full mb-1 flex gap-1 opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 motion-safe:transition-opacity",
              children: [
                /* @__PURE__ */ jsx15(
                  GraphCanvasAnnotationControl,
                  {
                    slot: "workflow-builder-annotation-edit",
                    label: "Edit note",
                    onClick: () => onEditingChange(annotation.id),
                    children: /* @__PURE__ */ jsx15(PencilIcon, { className: "size-3.5", "aria-hidden": "true" })
                  }
                ),
                /* @__PURE__ */ jsx15(
                  GraphCanvasAnnotationAttachMenu,
                  {
                    annotation,
                    targetLabel,
                    getAttachCandidates,
                    onChange,
                    restoreFocus: focusBody
                  }
                ),
                /* @__PURE__ */ jsx15(
                  GraphCanvasAnnotationControl,
                  {
                    slot: "workflow-builder-annotation-remove",
                    label: "Delete note",
                    destructive: true,
                    onClick: () => onRemove(annotation),
                    children: /* @__PURE__ */ jsx15(XIcon, { className: "size-3.5", "aria-hidden": "true" })
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsx15(
            "span",
            {
              "data-slot": "workflow-builder-annotation-resize",
              "aria-hidden": "true",
              className: "absolute -right-2 -bottom-2 size-6 cursor-nwse-resize touch-none rounded-full",
              onPointerDown: (event) => {
                event.stopPropagation();
                if (event.button !== 0 && event.button !== void 0) {
                  return;
                }
                focusBody();
                onPointerDown(annotation, "resize", event);
              },
              children: /* @__PURE__ */ jsx15("span", { className: "absolute right-2 bottom-2 size-2.5 rounded-sm border-r-2 border-b-2 border-muted-foreground" })
            }
          )
        ] }) : null
      ]
    }
  );
}
var GraphCanvasAnnotationControl = React24.forwardRef(function GraphCanvasAnnotationControl2({ slot, label, destructive, children, onClick, ...props }, ref) {
  return /* @__PURE__ */ jsx15(
    "button",
    {
      ...props,
      ref,
      type: "button",
      "data-slot": slot,
      "aria-label": label,
      title: label,
      className: cn8(
        "flex size-7 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        destructive && "hover:text-destructive",
        props.className
      ),
      onPointerDown: (event) => {
        event.stopPropagation();
        props.onPointerDown?.(event);
      },
      onClick: (event) => {
        event.stopPropagation();
        onClick?.(event);
      },
      children
    }
  );
});
function GraphCanvasAnnotationAttachMenu({
  annotation,
  targetLabel,
  getAttachCandidates,
  onChange,
  restoreFocus
}) {
  const [open, setOpen] = React24.useState(false);
  return /* @__PURE__ */ jsxs9(DropdownMenu2, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx15(DropdownMenuTrigger2, { asChild: true, children: /* @__PURE__ */ jsx15(
      GraphCanvasAnnotationControl,
      {
        slot: "workflow-builder-annotation-attach",
        label: annotation.attachedTo ? "Change note attachment" : "Attach note",
        children: /* @__PURE__ */ jsx15(LinkIcon, { className: "size-3.5", "aria-hidden": "true" })
      }
    ) }),
    open ? /* @__PURE__ */ jsxs9(
      DropdownMenuContent2,
      {
        "data-slot": "workflow-builder-annotation-attach-menu",
        "data-annotation-id": annotation.id,
        align: "end",
        sideOffset: 4,
        className: "max-w-72 min-w-52",
        "aria-label": "Attach note",
        onKeyDown: (event) => event.stopPropagation(),
        onCloseAutoFocus: (event) => {
          event.preventDefault();
          restoreFocus();
        },
        children: [
          annotation.attachedTo ? /* @__PURE__ */ jsxs9(Fragment2, { children: [
            /* @__PURE__ */ jsxs9(
              DropdownMenuItem2,
              {
                "data-slot": "workflow-builder-annotation-detach",
                onSelect: () => onChange({ type: "attach", annotationId: annotation.id, target: null }),
                children: [
                  /* @__PURE__ */ jsx15(UnlinkIcon, { "aria-hidden": "true" }),
                  /* @__PURE__ */ jsxs9("span", { className: "truncate", children: [
                    "Detach",
                    targetLabel ? ` from ${targetLabel}` : ""
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsx15(DropdownMenuSeparator, {})
          ] }) : null,
          /* @__PURE__ */ jsx15(DropdownMenuLabel2, { children: "Attach to" }),
          /* @__PURE__ */ jsx15(
            GraphCanvasAnnotationAttachItems,
            {
              annotation,
              getAttachCandidates,
              onChange
            }
          )
        ]
      }
    ) : null
  ] });
}
function GraphCanvasAnnotationAttachItems({
  annotation,
  getAttachCandidates,
  onChange
}) {
  const candidates = getAttachCandidates(annotation);
  if (candidates.length === 0) {
    return /* @__PURE__ */ jsx15(DropdownMenuItem2, { disabled: true, children: "No nodes or groups" });
  }
  return /* @__PURE__ */ jsx15(Fragment2, { children: candidates.map((candidate) => /* @__PURE__ */ jsxs9(
    DropdownMenuItem2,
    {
      "data-slot": "workflow-builder-annotation-attach-target",
      "data-target": `${candidate.target.type}:${candidate.target.id}`,
      onSelect: () => onChange({ type: "attach", annotationId: annotation.id, target: candidate.target }),
      children: [
        /* @__PURE__ */ jsx15("span", { className: "truncate", children: candidate.label }),
        /* @__PURE__ */ jsx15("span", { className: "ml-auto pl-2 text-xs text-muted-foreground", children: candidate.target.type === "group" ? "Group" : "Node" })
      ]
    },
    `${candidate.target.type}:${candidate.target.id}`
  )) });
}
function GraphCanvasAnnotationEditor({
  annotation,
  onCommit,
  onCancel
}) {
  const [draft, setDraft] = React24.useState(annotation.text);
  const doneRef = React24.useRef(false);
  const textareaRef = React24.useRef(null);
  React24.useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }
  }, []);
  const finish = (save, refocus) => {
    if (doneRef.current) {
      return;
    }
    doneRef.current = true;
    if (save) {
      onCommit(draft, refocus);
    } else {
      onCancel();
    }
  };
  return /* @__PURE__ */ jsx15(
    "textarea",
    {
      ref: textareaRef,
      "data-slot": "workflow-builder-annotation-editor",
      ...{ [graphCanvasOverlayAttribute]: "" },
      "aria-label": "Note text",
      "aria-description": "Ctrl or Cmd with Enter saves, Escape discards.",
      value: draft,
      placeholder: "Write a note",
      spellCheck: true,
      className: "size-full resize-none rounded-md border border-ring bg-card p-2 text-sm leading-5 text-card-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
      onChange: (event) => setDraft(event.currentTarget.value),
      onPointerDown: (event) => event.stopPropagation(),
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish(false, true);
          return;
        }
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          event.stopPropagation();
          finish(true, true);
        }
      },
      onBlur: () => finish(true, false)
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasContextMenu.tsx
import {
  DropdownMenu as DropdownMenu3,
  DropdownMenuContent as DropdownMenuContent3,
  DropdownMenuItem as DropdownMenuItem3,
  DropdownMenuLabel as DropdownMenuLabel3,
  DropdownMenuTrigger as DropdownMenuTrigger3
} from "@moritzbrantner/ui";
import * as React25 from "react";
import { jsx as jsx16, jsxs as jsxs10 } from "react/jsx-runtime";
var fallbackMenuLabels = {
  edge: "Connection actions",
  group: "Group actions"
};
function GraphCanvasContextMenu({
  menu,
  label,
  onClose,
  restoreFocus
}) {
  const contentRef = React25.useRef(null);
  const openAutoFocus = {
    onOpenAutoFocus: (event) => {
      const first = menu.context.input === "keyboard" ? contentRef.current?.querySelector("[role='menuitem']:not([data-disabled])") : null;
      if (first) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    }
  };
  const menuLabel = typeof label === "string" ? label : fallbackMenuLabels[menu.kind];
  const items = menu.kind === "edge" ? menu.items.map((item) => ({
    item,
    select: () => item.onSelect?.(menu.target, menu.context)
  })) : menu.items.map((item) => ({
    item,
    select: () => item.onSelect?.(menu.target, menu.context)
  }));
  return /* @__PURE__ */ jsxs10(
    DropdownMenu3,
    {
      open: menu.open,
      onOpenChange: (open) => {
        if (!open) {
          onClose();
        }
      },
      children: [
        /* @__PURE__ */ jsx16(DropdownMenuTrigger3, { asChild: true, children: /* @__PURE__ */ jsx16(
          "span",
          {
            "data-slot": `workflow-builder-${menu.kind}-menu-anchor`,
            "aria-hidden": "true",
            tabIndex: -1,
            className: "pointer-events-none fixed size-0",
            style: { left: menu.context.clientPoint.x, top: menu.context.clientPoint.y }
          }
        ) }),
        /* @__PURE__ */ jsxs10(
          DropdownMenuContent3,
          {
            ...openAutoFocus,
            ref: contentRef,
            "data-slot": `workflow-builder-${menu.kind}-menu`,
            ...{ [`data-${menu.kind}-id`]: menu.target.id },
            align: "start",
            sideOffset: 4,
            collisionPadding: 8,
            className: "min-w-48",
            "aria-label": menuLabel,
            onKeyDown: (event) => event.stopPropagation(),
            onContextMenu: (event) => {
              event.preventDefault();
              event.stopPropagation();
            },
            onCloseAutoFocus: (event) => {
              event.preventDefault();
              const active = document.activeElement;
              if (active && active !== document.body && !contentRef.current?.contains(active) && active.isConnected) {
                return;
              }
              restoreFocus(menu);
            },
            children: [
              label ? /* @__PURE__ */ jsx16(DropdownMenuLabel3, { children: label }) : null,
              items.map(({ item, select }) => /* @__PURE__ */ jsx16(
                DropdownMenuItem3,
                {
                  "data-item-id": item.id,
                  disabled: item.disabled,
                  variant: item.destructive ? "destructive" : "default",
                  onSelect: select,
                  children: item.label
                },
                item.id
              ))
            ]
          }
        )
      ]
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasDependencyTraceBar.tsx
import { Button, cn as cn9 } from "@moritzbrantner/ui";
import { ArrowLeftFromLineIcon, ArrowRightFromLineIcon, WaypointsIcon, XIcon as XIcon2 } from "lucide-react";
import { jsx as jsx17, jsxs as jsxs11 } from "react/jsx-runtime";
var graphCanvasTraceDirections = [
  { direction: "upstream", label: "Upstream", icon: ArrowLeftFromLineIcon },
  { direction: "downstream", label: "Downstream", icon: ArrowRightFromLineIcon },
  { direction: "both", label: "Both", icon: WaypointsIcon }
];
function GraphCanvasDependencyTraceBar({
  description,
  direction,
  onDirectionChange,
  onClear,
  className
}) {
  return /* @__PURE__ */ jsxs11(
    "div",
    {
      "data-slot": "workflow-builder-dependency-trace",
      "data-direction": direction,
      ...{ [graphCanvasChromeAttribute]: "" },
      className: cn9(
        "flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 rounded-md border bg-popover p-1 pl-2 text-xs text-popover-foreground shadow-sm",
        className
      ),
      children: [
        /* @__PURE__ */ jsx17(
          "span",
          {
            role: "status",
            "aria-live": "polite",
            "aria-atomic": "true",
            "data-slot": "workflow-builder-dependency-trace-status",
            className: "min-w-0 font-medium",
            children: description
          }
        ),
        /* @__PURE__ */ jsx17("div", { role: "group", "aria-label": "Trace direction", className: "flex items-center gap-0.5", children: graphCanvasTraceDirections.map(({ direction: option, label, icon: Icon }) => /* @__PURE__ */ jsxs11(
          Button,
          {
            type: "button",
            size: "xs",
            variant: option === direction ? "secondary" : "ghost",
            "aria-pressed": option === direction,
            onClick: () => onDirectionChange(option),
            children: [
              /* @__PURE__ */ jsx17(Icon, { "aria-hidden": "true" }),
              label
            ]
          },
          option
        )) }),
        /* @__PURE__ */ jsx17(
          Button,
          {
            type: "button",
            size: "icon-xs",
            variant: "ghost",
            "aria-label": "Clear dependency trace",
            onClick: onClear,
            children: /* @__PURE__ */ jsx17(XIcon2, { "aria-hidden": "true" })
          }
        )
      ]
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasEdgeDrop.tsx
import { cn as cn10 } from "@moritzbrantner/ui";
import { jsx as jsx18, jsxs as jsxs12 } from "react/jsx-runtime";
var selectEdgeDropCandidate = (controller) => controller.getState().edgeDrop.candidate;
function describeGraphCanvasEdgeDropVerdict(verdict) {
  return verdict.label ?? (verdict.valid ? "Insert into this connection" : "Can't insert into this connection");
}
function GraphCanvasEdgeDropPreview({
  controller,
  getEdgeGeometry,
  nodeById,
  portPoints,
  layoutOptions
}) {
  const candidate = useGraphCanvasInteractionSelector(
    controller,
    "edgeDrop",
    selectEdgeDropCandidate
  );
  const geometry = candidate ? getEdgeGeometry(candidate.edgeId) : void 0;
  if (!candidate || !geometry) {
    return null;
  }
  const { verdict } = candidate;
  if (!verdict.valid) {
    return /* @__PURE__ */ jsx18(
      "g",
      {
        "data-slot": "workflow-builder-edge-drop-preview",
        "data-edge-id": candidate.edgeId,
        "data-valid": "false",
        className: "pointer-events-none",
        children: /* @__PURE__ */ jsx18(
          "path",
          {
            "data-slot": "workflow-builder-edge-drop-target",
            d: geometry.line.path,
            className: "fill-none stroke-destructive",
            strokeWidth: 3,
            strokeDasharray: "2 5",
            strokeLinecap: "round"
          }
        )
      }
    );
  }
  const { input, output } = getGraphCanvasEdgeDropLegEnds(
    candidate,
    nodeById,
    portPoints,
    layoutOptions
  );
  return /* @__PURE__ */ jsxs12(
    "g",
    {
      "data-slot": "workflow-builder-edge-drop-preview",
      "data-edge-id": candidate.edgeId,
      "data-valid": "true",
      className: "pointer-events-none",
      children: [
        /* @__PURE__ */ jsx18(
          "path",
          {
            "data-slot": "workflow-builder-edge-drop-target",
            d: geometry.line.path,
            className: "fill-none stroke-primary/25",
            strokeWidth: 12,
            strokeLinecap: "round"
          }
        ),
        /* @__PURE__ */ jsx18(
          "path",
          {
            "data-slot": "workflow-builder-edge-drop-leg",
            "data-leg": "upstream",
            d: getGraphCanvasConnectionPreviewLine(geometry.sourcePoint, input).path,
            className: "fill-none stroke-primary",
            strokeWidth: 2.5,
            strokeDasharray: "8 5"
          }
        ),
        /* @__PURE__ */ jsx18(
          "path",
          {
            "data-slot": "workflow-builder-edge-drop-leg",
            "data-leg": "downstream",
            d: getGraphCanvasConnectionPreviewLine(output, geometry.targetPoint).path,
            className: "fill-none stroke-primary",
            strokeWidth: 2.5,
            strokeDasharray: "8 5"
          }
        )
      ]
    }
  );
}
function getGraphCanvasEdgeDropLegEnds(candidate, nodeById, portPoints, layoutOptions) {
  const node = candidate.item.type === "node" ? nodeById.get(candidate.item.nodeId) : void 0;
  if (!node) {
    return { input: candidate.graphPoint, output: candidate.graphPoint };
  }
  const ports = candidate.verdict.preview;
  return {
    input: getGraphNodePortPoint(
      node,
      "input",
      ports?.inputPortId ?? "",
      portPoints,
      layoutOptions
    ),
    output: getGraphNodePortPoint(
      node,
      "output",
      ports?.outputPortId ?? "",
      portPoints,
      layoutOptions
    )
  };
}
function GraphCanvasEdgeDropHint({
  controller,
  zIndex
}) {
  const candidate = useGraphCanvasInteractionSelector(
    controller,
    "edgeDrop",
    selectEdgeDropCandidate
  );
  if (!candidate) {
    return null;
  }
  const { verdict, graphPoint } = candidate;
  return /* @__PURE__ */ jsxs12(
    "div",
    {
      "data-slot": "workflow-builder-edge-drop-hint",
      "data-valid": verdict.valid ? "true" : "false",
      "aria-hidden": "true",
      className: cn10(
        "pointer-events-none absolute flex w-max max-w-80 items-center gap-1.5 rounded-md border border-l-4 bg-background px-2 py-1 text-xs text-foreground shadow-sm",
        verdict.valid ? "border-primary" : "border-destructive"
      ),
      style: { left: graphPoint.x + 16, top: graphPoint.y + 20, zIndex },
      children: [
        /* @__PURE__ */ jsx18("span", { "aria-hidden": "true", className: "font-semibold", children: verdict.valid ? "+" : "\xD7" }),
        describeGraphCanvasEdgeDropVerdict(verdict)
      ]
    }
  );
}
var selectEdgeDropAnnouncement = (controller) => {
  const candidate = controller.getState().edgeDrop.candidate;
  return candidate ? `${candidate.edgeId}
${describeGraphCanvasEdgeDropVerdict(candidate.verdict)}` : null;
};
function GraphCanvasEdgeDropStatus({
  controller
}) {
  const announcement = useGraphCanvasInteractionSelector(
    controller,
    "edgeDrop",
    selectEdgeDropAnnouncement
  );
  return /* @__PURE__ */ jsx18(
    "div",
    {
      "data-slot": "workflow-builder-edge-drop-status",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
      className: "sr-only",
      children: announcement ? announcement.slice(announcement.indexOf("\n") + 1) : null
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasEdgeLayer.tsx
import { cn as cn11 } from "@moritzbrantner/ui";

// src/react/graph-canvas/components/GraphCanvasEdgeHandle.tsx
import { jsx as jsx19, jsxs as jsxs13 } from "react/jsx-runtime";
function GraphCanvasEdgeHandle({
  label,
  point,
  onPointerDown
}) {
  return /* @__PURE__ */ jsxs13(
    "g",
    {
      "data-slot": "workflow-builder-edge-handle",
      role: "button",
      tabIndex: 0,
      "aria-label": label,
      className: "pointer-events-auto cursor-grab outline-none",
      transform: `translate(${point.x} ${point.y})`,
      onPointerDown,
      children: [
        /* @__PURE__ */ jsx19("circle", { r: 12, className: "fill-transparent" }),
        /* @__PURE__ */ jsx19("circle", { r: 5, className: "fill-background stroke-primary", strokeWidth: 2 })
      ]
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasEdgeLayer.tsx
import { Fragment as Fragment3, jsx as jsx20, jsxs as jsxs14 } from "react/jsx-runtime";
function GraphCanvasEdgeLayer({
  runtime: { interaction },
  readOnly,
  canvasDetailLevel,
  nodeScene: { collapseMembership, collapseProjection, nodeById },
  edgeScene: { getEdgeGeometry, getEdgeRoute, renderedEdges, revealedEdgeId },
  selection: { currentSelectedEdgeId, getSelectionModeFromEvent, selectEdge },
  hoveredEdgeId,
  traceResult,
  contextMenus: { getEdgeMenuHandlers, handleEdgeMenuKey },
  removeEdge,
  beginRewire
}) {
  const edgeOverview = canvasDetailLevel === "overview";
  return renderedEdges.map((edge) => {
    const geometry = getEdgeGeometry(edge.id);
    if (!geometry) {
      return null;
    }
    const { line, route, sourcePoint, targetPoint } = geometry;
    const dimmed = route !== void 0 && revealedEdgeId !== void 0 && revealedEdgeId !== edge.id && getEdgeRoute(revealedEdgeId)?.tieId === route.tieId;
    const selected = edge.id === currentSelectedEdgeId;
    const edgeTrace = traceResult ? traceResult.edges.get(edge.id) ?? "dimmed" : void 0;
    const traced = edgeTrace !== void 0 && edgeTrace !== "dimmed";
    const showEndpointHandles = !readOnly && (selected || edge.id === hoveredEdgeId);
    const edgeStroke = getGraphCanvasEdgeStatusColor(edge.status) ?? edge.color;
    return /* @__PURE__ */ jsxs14(
      "g",
      {
        onPointerEnter: () => interaction.setHoveredEdge(edge.id),
        onPointerLeave: () => interaction.clearHoveredEdge(edge.id),
        children: [
          /* @__PURE__ */ jsx20(
            "path",
            {
              "data-slot": "workflow-builder-edge-hit",
              "data-edge-id": edge.id,
              "data-wire-tie-id": route?.tieId,
              role: "button",
              tabIndex: 0,
              "aria-label": `Connection ${edge.id}`,
              "aria-description": [
                route ? describeTiedEdge(edge, route.tieId, nodeById) : void 0,
                describeGraphCanvasCollapsedEdge(edge, collapseProjection)
              ].filter(Boolean).join(". ") || void 0,
              d: line.path,
              className: "pointer-events-auto cursor-pointer fill-none stroke-transparent",
              strokeWidth: 16,
              onClick: (event) => selectEdge(edge, getSelectionModeFromEvent(event)),
              onDoubleClick: (event) => {
                event.stopPropagation();
                if (!readOnly) {
                  removeEdge(edge, "edge-double-click");
                }
              },
              onFocus: () => interaction.setFocusedEdge(edge.id),
              onBlur: () => interaction.clearFocusedEdge(edge.id),
              ...getEdgeMenuHandlers(edge),
              onKeyDown: (event) => {
                if (handleEdgeMenuKey(event, edge)) {
                  return;
                }
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  selectEdge(edge, getSelectionModeFromEvent(event));
                }
              }
            }
          ),
          /* @__PURE__ */ jsx20(
            "path",
            {
              "data-slot": "workflow-builder-edge",
              "data-status": edge.status,
              "data-selected": selected ? "true" : void 0,
              "data-wire-tie-id": route?.tieId,
              "data-dimmed": dimmed ? "true" : void 0,
              "data-dependency-trace": edgeTrace,
              d: line.path,
              className: cn11(
                "fill-none stroke-muted-foreground/80",
                traced && "stroke-foreground",
                // At overview an edge keeps a readable on-screen stroke (#160).
                edgeOverview && (traced ? "[stroke-width:max(4px,calc(4px/var(--graph-canvas-zoom,1)))]" : selected ? "[stroke-width:max(3px,calc(3px/var(--graph-canvas-zoom,1)))]" : "[stroke-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))]"),
                selected && "stroke-primary",
                edge.status === "error" && "stroke-destructive",
                edge.status === "success" && "stroke-success",
                edge.status === "running" && "stroke-info",
                dimmed && "opacity-40",
                edgeTrace === "dimmed" && "opacity-20"
              ),
              strokeWidth: traced ? 4 : selected ? 3 : 2,
              stroke: edgeStroke,
              style: edgeStroke ? { stroke: edgeStroke } : void 0
            }
          ),
          showEndpointHandles ? /* @__PURE__ */ jsxs14(Fragment3, { children: [
            collapseMembership?.hiddenNodeIds.has(edge.sourceNodeId) ? null : /* @__PURE__ */ jsx20(
              GraphCanvasEdgeHandle,
              {
                label: `Rewire source for connection ${edge.id}`,
                point: sourcePoint,
                onPointerDown: (event) => beginRewire(event, edge, "rewire-source")
              }
            ),
            collapseMembership?.hiddenNodeIds.has(edge.targetNodeId) ? null : /* @__PURE__ */ jsx20(
              GraphCanvasEdgeHandle,
              {
                label: `Rewire target for connection ${edge.id}`,
                point: targetPoint,
                onPointerDown: (event) => beginRewire(event, edge, "rewire-target")
              }
            )
          ] }) : null
        ]
      },
      edge.id
    );
  });
}

// src/react/graph-canvas/components/GraphCanvasGroupFrame.tsx
import { cn as cn12 } from "@moritzbrantner/ui";
import { ChevronDownIcon as ChevronDownIcon2, ChevronRightIcon as ChevronRightIcon2, MoreHorizontalIcon as MoreHorizontalIcon2 } from "lucide-react";
import { Fragment as Fragment4, jsx as jsx21, jsxs as jsxs15 } from "react/jsx-runtime";
var expandedControlSize = 20;
var collapsedControlSize = 28;
var controlInset = 8;
var expandedTitleLeft = { toggle: 32, plain: 8 };
var collapsedTitleLeft = { toggle: 40, plain: 12 };
var collapsedCountReserve = 80;
function GraphCanvasGroupFrame({
  groupId,
  label,
  bounds,
  collapsed,
  selected,
  dependencyTrace,
  detailLevel,
  canToggle,
  onToggle,
  onFramePointerDown,
  onFrameKeyDown,
  menu,
  frameMenuHandlers,
  titleContent
}) {
  const overview = detailLevel === "overview";
  const summary = collapsed ? `Collapsed group: ${describeGraphEditorCollapsedGroup(collapsed)}` : void 0;
  const memberCount = collapsed?.nodeIds.length ?? 0;
  const controlSize = collapsed ? collapsedControlSize : expandedControlSize;
  const menuReserve = menu ? controlSize + controlInset * 2 : 0;
  const titleLeft = collapsed ? canToggle ? collapsedTitleLeft.toggle : collapsedTitleLeft.plain : canToggle ? expandedTitleLeft.toggle : expandedTitleLeft.plain;
  const collapsedTitleRight = (overview ? controlInset : collapsedCountReserve) + menuReserve;
  const hostTitle = titleContent !== void 0;
  return /* @__PURE__ */ jsxs15(Fragment4, { children: [
    /* @__PURE__ */ jsx21(
      "div",
      {
        ...frameMenuHandlers,
        "data-slot": "workflow-builder-group",
        "data-group-id": groupId,
        "data-selected": selected ? "true" : void 0,
        "data-collapsed": collapsed ? "true" : void 0,
        "data-dependency-trace": dependencyTrace,
        role: "button",
        tabIndex: 0,
        "aria-label": label,
        "aria-description": summary,
        title: summary,
        className: cn12(
          "absolute rounded-md text-xs text-muted-foreground outline-none",
          "focus-visible:outline-solid focus-visible:[outline-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))] focus-visible:outline-offset-2 focus-visible:outline-foreground",
          collapsed ? "border bg-card text-card-foreground shadow-sm" : "border border-dashed bg-background/30",
          dependencyTrace === "dimmed" && "opacity-40",
          selected && (collapsed ? "border-primary [box-shadow:0_0_0_max(2px,calc(3px/var(--graph-canvas-zoom,1)))_var(--color-primary)]" : "border-primary bg-primary/5 text-primary")
        ),
        style: { left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height },
        onPointerDown: onFramePointerDown,
        onKeyDown: onFrameKeyDown,
        children: collapsed ? /* @__PURE__ */ jsx21(
          "div",
          {
            "data-slot": "workflow-builder-group-header",
            className: cn12("flex items-center border-b", selected && "border-primary/40"),
            style: {
              height: graphEditorCollapsedGroupHeaderHeight,
              paddingLeft: titleLeft,
              paddingRight: collapsedTitleRight
            },
            children: hostTitle ? null : /* @__PURE__ */ jsx21(
              "span",
              {
                className: cn12(
                  "min-w-0 flex-1 truncate font-medium text-foreground",
                  overview ? "[font-size:max(12px,calc(12px/var(--graph-canvas-zoom,1)))]" : "text-sm"
                ),
                children: label
              }
            )
          }
        ) : hostTitle ? null : /* @__PURE__ */ jsx21(
          "span",
          {
            "data-slot": "workflow-builder-group-header",
            className: "absolute -top-5 truncate rounded bg-background px-1.5 py-0.5",
            style: {
              left: titleLeft,
              maxWidth: menu ? `calc(100% - ${titleLeft + menuReserve}px)` : "100%"
            },
            children: label
          }
        )
      }
    ),
    hostTitle ? (
      // A host title, such as a rename field, is drawn in place over the header as an overlay:
      // presses and keys there are its own, never a group selection, drag or canvas shortcut.
      /* @__PURE__ */ jsx21(
        "div",
        {
          "data-slot": "workflow-builder-group-title",
          "data-group-id": groupId,
          ...{ [graphCanvasOverlayAttribute]: "" },
          className: cn12(
            "absolute flex min-w-0 items-center",
            collapsed ? "text-sm font-medium text-foreground" : "text-xs"
          ),
          style: collapsed ? {
            left: bounds.x + titleLeft,
            top: bounds.y,
            width: Math.max(0, bounds.width - titleLeft - collapsedTitleRight),
            height: graphEditorCollapsedGroupHeaderHeight
          } : {
            left: bounds.x + titleLeft,
            top: bounds.y - expandedControlSize,
            maxWidth: Math.max(0, bounds.width - titleLeft - (menuReserve || controlInset)),
            height: expandedControlSize
          },
          children: titleContent
        }
      )
    ) : null,
    collapsed ? (
      // The count and boundary port rows are drawn beside the frame, not inside it: the frame's
      // accessible name stays its visible title, and the card's description speaks the summary.
      // Presses pass through to the frame.
      /* @__PURE__ */ jsxs15(
        "div",
        {
          "data-slot": "workflow-builder-group-summary",
          "data-group-id": groupId,
          "aria-hidden": "true",
          className: cn12(
            "pointer-events-none absolute text-xs text-muted-foreground",
            dependencyTrace === "dimmed" && "opacity-40"
          ),
          style: { left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height },
          children: [
            overview ? null : /* @__PURE__ */ jsx21(
              "span",
              {
                "data-slot": "workflow-builder-group-count",
                className: "absolute rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums",
                style: {
                  top: (graphEditorCollapsedGroupHeaderHeight - 20) / 2,
                  right: menu ? menuReserve : controlInset
                },
                children: memberCount === 1 ? "1 node" : `${memberCount} nodes`
              }
            ),
            collapsed.ports.map((port, row) => /* @__PURE__ */ jsxs15(
              "div",
              {
                "data-slot": "workflow-builder-group-port",
                "data-port-direction": port.direction,
                "data-node-id": port.nodeId,
                "data-port-id": port.portId,
                "data-edge-count": port.edgeIds.length,
                className: cn12(
                  "absolute inset-x-0 flex items-center gap-1 px-3",
                  port.direction === "output" && "justify-end text-right"
                ),
                style: {
                  top: graphEditorCollapsedGroupHeaderHeight + row * graphEditorCollapsedGroupPortRowHeight,
                  height: graphEditorCollapsedGroupPortRowHeight
                },
                children: [
                  /* @__PURE__ */ jsx21(
                    "span",
                    {
                      "data-slot": "workflow-builder-group-port-anchor",
                      className: cn12(
                        "absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full border-2 border-muted-foreground bg-card",
                        port.direction === "input" ? "left-0 -translate-x-1/2" : "right-0 translate-x-1/2"
                      )
                    }
                  ),
                  overview ? null : /* @__PURE__ */ jsxs15("span", { className: "min-w-0 truncate", children: [
                    /* @__PURE__ */ jsx21("span", { className: "text-muted-foreground", children: port.nodeLabel }),
                    /* @__PURE__ */ jsx21("span", { className: "px-1 text-muted-foreground/70", children: "\xB7" }),
                    /* @__PURE__ */ jsx21("span", { className: "text-foreground", children: port.portLabel }),
                    port.edgeIds.length > 1 ? /* @__PURE__ */ jsxs15("span", { className: "pl-1 text-muted-foreground tabular-nums", children: [
                      "\xD7",
                      port.edgeIds.length
                    ] }) : null
                  ] })
                ]
              },
              port.id
            ))
          ]
        }
      )
    ) : null,
    canToggle ? /* @__PURE__ */ jsx21(
      "button",
      {
        type: "button",
        "data-slot": "workflow-builder-group-toggle",
        "data-group-id": groupId,
        "aria-expanded": !collapsed,
        "aria-label": collapsed ? `Expand ${label}` : `Collapse ${label}`,
        title: collapsed ? `Expand ${label}` : `Collapse ${label}`,
        className: cn12(
          // A coarse pointer gets a larger hit area than the drawn control.
          "absolute flex items-center justify-center rounded border bg-background text-muted-foreground shadow-sm outline-none after:absolute after:-inset-2 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          collapsed ? "size-7" : "size-5"
        ),
        style: collapsed ? {
          left: bounds.x + 8,
          top: bounds.y + (graphEditorCollapsedGroupHeaderHeight - 28) / 2
        } : { left: bounds.x + 8, top: bounds.y - 20 },
        onPointerDown: (event) => event.stopPropagation(),
        onClick: (event) => {
          event.stopPropagation();
          onToggle(groupId, !collapsed);
        },
        children: collapsed ? /* @__PURE__ */ jsx21(ChevronRightIcon2, { className: "size-4", "aria-hidden": "true" }) : /* @__PURE__ */ jsx21(ChevronDownIcon2, { className: "size-3.5", "aria-hidden": "true" })
      }
    ) : null,
    menu ? /* @__PURE__ */ jsx21(
      "button",
      {
        type: "button",
        "data-slot": "workflow-builder-group-menu-trigger",
        "data-group-id": groupId,
        "aria-haspopup": "menu",
        "aria-expanded": menu.open,
        "aria-label": `Open ${label} group menu`,
        title: `${label} actions`,
        className: cn12(
          // The collapse toggle's look, and the same larger hit area for a coarse pointer.
          "absolute flex items-center justify-center rounded border bg-background text-muted-foreground shadow-sm outline-none after:absolute after:-inset-2 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          collapsed ? "size-7" : "size-5",
          menu.open && "text-foreground"
        ),
        style: {
          left: bounds.x + bounds.width - controlInset - controlSize,
          top: collapsed ? bounds.y + (graphEditorCollapsedGroupHeaderHeight - controlSize) / 2 : bounds.y - expandedControlSize
        },
        onPointerDown: (event) => event.stopPropagation(),
        onContextMenu: (event) => {
          event.preventDefault();
          event.stopPropagation();
        },
        onClick: (event) => {
          event.stopPropagation();
          menu.onOpen(event.currentTarget, event.detail === 0 ? "keyboard" : "pointer");
        },
        children: /* @__PURE__ */ jsx21(MoreHorizontalIcon2, { className: collapsed ? "size-4" : "size-3.5", "aria-hidden": "true" })
      }
    ) : null
  ] });
}

// src/react/graph-canvas/components/GraphCanvasInteractionLayers.tsx
import { cn as cn13 } from "@moritzbrantner/ui";
import * as React26 from "react";
import { jsx as jsx22 } from "react/jsx-runtime";
var selectViewport = (controller) => controller.getViewport();
function GraphCanvasViewportLayer({
  controller,
  canvasSize,
  ...props
}) {
  const viewport = useGraphCanvasInteractionSelector(controller, "viewport", selectViewport);
  return /* @__PURE__ */ jsx22(
    "div",
    {
      ...props,
      style: {
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        minWidth: canvasSize?.width,
        minHeight: canvasSize?.height,
        width: `${100 / viewport.zoom}%`,
        // Content that keeps a screen size at any zoom (overview labels, strokes and focus
        // outlines, #160) reads the zoom here, so zooming restyles it without rerendering.
        "--graph-canvas-zoom": String(viewport.zoom)
      }
    }
  );
}
var graphCanvasGridSpacing = 20;
var graphCanvasGridMinScreenSpacing = 10;
var graphCanvasGridClassName = "[background-attachment:local] [background-image:radial-gradient(circle,var(--editor-canvas-grid)_1px,transparent_1.5px)] [background-position:var(--graph-canvas-grid-x,0px)_var(--graph-canvas-grid-y,0px)] [background-size:var(--graph-canvas-grid-size,20px)_var(--graph-canvas-grid-size,20px)]";
function GraphCanvasGridSync({
  controller,
  surfaceRef
}) {
  const viewport = useGraphCanvasInteractionSelector(controller, "viewport", selectViewport);
  React26.useLayoutEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    let spacing = graphCanvasGridSpacing * viewport.zoom;
    while (spacing > 0 && spacing < graphCanvasGridMinScreenSpacing) {
      spacing *= 2;
    }
    surface.style.setProperty("--graph-canvas-grid-size", `${spacing}px`);
    surface.style.setProperty("--graph-canvas-grid-x", `${viewport.x}px`);
    surface.style.setProperty("--graph-canvas-grid-y", `${viewport.y}px`);
  }, [surfaceRef, viewport.x, viewport.y, viewport.zoom]);
  return null;
}
var selectMarquee = (controller) => controller.getState().surfaceGesture.marquee;
function GraphCanvasMarqueeOverlay({
  controller,
  zIndex
}) {
  const marquee = useGraphCanvasInteractionSelector(controller, "surfaceGesture", selectMarquee);
  if (!marquee) {
    return null;
  }
  const bounds = normalizeGraphEditorBounds({
    x: marquee.startPoint.x,
    y: marquee.startPoint.y,
    width: marquee.pointerPoint.x - marquee.startPoint.x,
    height: marquee.pointerPoint.y - marquee.startPoint.y
  });
  return /* @__PURE__ */ jsx22(
    "div",
    {
      "data-slot": "workflow-builder-marquee",
      className: "pointer-events-none absolute rounded-sm border border-primary bg-primary/10",
      style: {
        left: bounds.x,
        top: bounds.y,
        width: bounds.width,
        height: bounds.height,
        zIndex
      }
    }
  );
}
var selectConnectionDrag = (controller) => controller.getState().connection.drag;
function GraphCanvasConnectionPreview({
  controller,
  nodeById,
  portPoints,
  layoutOptions
}) {
  const drag = useGraphCanvasInteractionSelector(controller, "connection", selectConnectionDrag);
  if (!drag) {
    return null;
  }
  return /* @__PURE__ */ jsx22(
    "path",
    {
      "data-slot": "workflow-builder-connection-preview",
      d: getWorkflowConnectionDragLine(nodeById, drag, portPoints, layoutOptions).path,
      className: cn13(
        "fill-none stroke-muted-foreground",
        drag.targetValid === true && "stroke-primary",
        drag.targetValid === false && "stroke-destructive"
      ),
      strokeDasharray: drag.targetValid ? void 0 : "6 5",
      strokeWidth: 3
    }
  );
}
function GraphCanvasConnectionRejectionHint({
  controller,
  describe,
  zIndex
}) {
  const drag = useGraphCanvasInteractionSelector(controller, "connection", selectConnectionDrag);
  if (!drag || drag.targetValid !== false || !drag.targetValidity) {
    return null;
  }
  const message = describe(drag);
  if (!message) {
    return null;
  }
  return /* @__PURE__ */ jsx22(
    "div",
    {
      "data-slot": "workflow-builder-connection-hint",
      "data-reason": drag.targetValidity.reason ?? "rejected",
      "aria-hidden": "true",
      className: "pointer-events-none absolute w-max max-w-80 rounded-md border border-l-4 border-destructive bg-background px-2 py-1 text-xs text-foreground shadow-sm",
      style: { left: drag.pointerPoint.x + 14, top: drag.pointerPoint.y + 18, zIndex },
      children: message
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasMiniMap.tsx
import * as React27 from "react";
import { cn as cn14 } from "@moritzbrantner/ui";
import { jsx as jsx23, jsxs as jsxs16 } from "react/jsx-runtime";
function GraphCanvasMiniMap({
  nodes,
  edges: _edges,
  selectedNodeId,
  showPortColumnHeaders = true,
  getNodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedNodeLayout: _minimizedNodeLayout,
  layoutOptions: canvasLayoutOptions,
  collapsedGroups,
  selectedGroupIds,
  className,
  ...props
}) {
  void _edges;
  const layoutOptions = React27.useMemo(
    () => canvasLayoutOptions ?? {
      showPortColumnHeaders,
      ...getNodeWidth ? { nodeWidth: getNodeWidth } : {}
    },
    [canvasLayoutOptions, getNodeWidth, showPortColumnHeaders]
  );
  const bounds = React27.useMemo(
    () => getWorkflowBounds(
      nodes,
      layoutOptions,
      collapsedGroups?.map((group) => group.bounds)
    ),
    [collapsedGroups, layoutOptions, nodes]
  );
  const minimapGroups = React27.useMemo(
    () => (collapsedGroups ?? []).map((group) => ({
      id: group.groupId,
      left: (group.bounds.x - bounds.x) / bounds.width * 100,
      top: (group.bounds.y - bounds.y) / bounds.height * 100,
      width: group.bounds.width / bounds.width * 100
    })),
    [bounds, collapsedGroups]
  );
  const minimapNodes = React27.useMemo(
    () => nodes.map((node) => ({
      id: node.id,
      left: (node.x - bounds.x) / bounds.width * 100,
      top: (node.y - bounds.y) / bounds.height * 100
    })),
    [bounds, nodes]
  );
  return /* @__PURE__ */ jsx23(
    "div",
    {
      "data-slot": "workflow-builder-minimap",
      role: "img",
      "aria-label": "Workflow minimap",
      className: cn14(
        "h-24 w-36 rounded-md border bg-popover/90 p-2 text-popover-foreground shadow-sm",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxs16("div", { className: "relative size-full", children: [
        minimapNodes.map((node) => /* @__PURE__ */ jsx23(
          "span",
          {
            "data-slot": "workflow-builder-minimap-node",
            "data-selected": node.id === selectedNodeId ? "true" : void 0,
            className: "absolute size-2 rounded-sm bg-muted-foreground data-[selected=true]:bg-primary",
            style: { left: `${node.left}%`, top: `${node.top}%` }
          },
          node.id
        )),
        minimapGroups.map((group) => /* @__PURE__ */ jsx23(
          "span",
          {
            "data-slot": "workflow-builder-minimap-group",
            "data-group-id": group.id,
            "data-selected": selectedGroupIds?.includes(group.id) ? "true" : void 0,
            className: "absolute h-2 min-w-2 rounded-sm bg-muted-foreground/70 data-[selected=true]:bg-primary",
            style: { left: `${group.left}%`, top: `${group.top}%`, width: `${group.width}%` }
          },
          group.id
        ))
      ] })
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasNode.tsx
import { cn as cn15 } from "@moritzbrantner/ui";
import * as React28 from "react";
import { jsx as jsx24 } from "react/jsx-runtime";
var GraphCanvasNode = React28.memo(function GraphCanvasNode2({
  node,
  selected,
  hidden,
  layer,
  readOnly,
  pendingConnection,
  inputsConnectable,
  showPortColumnHeaders = true,
  showNodeCategory = true,
  getNodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedNodeLayout: _minimizedNodeLayout,
  renderNodeBody,
  getNodeBodyHeight,
  renderMinimizedNodeContent,
  renderPortContent,
  getNodeMenuItems,
  nodeMenuLabel,
  renderNodeTitle,
  renderNodeActions,
  connectionTargets,
  detailLevel = "full",
  dependencyTrace,
  onNodeSelect,
  onNodeMinimizedChange,
  onStartConnection,
  onCompleteConnection,
  onInputPointerUp,
  onOutputPointerDown,
  onOutputPointerUp,
  onNodePointerDown,
  className,
  ...props
}) {
  const nodeBodyHeight = renderNodeBody && getNodeBodyHeight ? getNodeBodyHeight : void 0;
  const nodeWidth = getNodeWidth;
  const layoutOptions = React28.useMemo(
    () => ({
      showPortColumnHeaders,
      ...nodeBodyHeight ? { nodeBodyHeight } : {},
      ...nodeWidth ? { nodeWidth } : {}
    }),
    [nodeBodyHeight, nodeWidth, showPortColumnHeaders]
  );
  const nodeSize = getGraphNodeSize(node, layoutOptions);
  const bodyHeight = getGraphNodeBodyHeight(node, layoutOptions);
  const renderedNode = React28.useMemo(
    () => node.minimized === void 0 ? { ...node, minimized: false } : node,
    [node]
  );
  const inlineSettings = detailLevel === "full";
  const headerContent = detailLevel !== "overview";
  return /* @__PURE__ */ jsx24(
    "div",
    {
      "data-slot": "workflow-builder-node",
      "data-graph-node-drag": "handle",
      "data-node-id": node.id,
      "data-detail-level": detailLevel,
      "data-selected": selected ? "true" : void 0,
      "data-hidden": hidden ? "true" : void 0,
      "data-status": node.status,
      "data-dependency-trace": dependencyTrace,
      "aria-hidden": hidden ? true : void 0,
      className: cn15(
        "absolute",
        !readOnly && onOutputPointerDown && "[&_[data-slot=workflow-node-port][data-port-direction=output]]:touch-none",
        // Dependency trace (#161): off-path nodes fade; on-path nodes get an outline whose shape
        // (dashed, or double for a root) tells them from the solid selection border, and which
        // keeps at least 2 screen pixels at any zoom.
        dependencyTrace === "dimmed" && "opacity-30",
        dependencyTrace && dependencyTrace !== "dimmed" && "rounded-xl outline-info [outline-offset:max(4px,calc(4px/var(--graph-canvas-zoom,1)))]",
        dependencyTrace === "root" ? "outline-double [outline-width:max(5px,calc(5px/var(--graph-canvas-zoom,1)))]" : dependencyTrace && dependencyTrace !== "dimmed" && "outline-dashed [outline-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))]",
        className
      ),
      style: {
        left: node.x,
        pointerEvents: hidden ? "none" : void 0,
        top: node.y,
        visibility: hidden ? "hidden" : void 0,
        width: nodeSize.width,
        height: nodeSize.height,
        zIndex: layer
      },
      onPointerDown: (event) => onNodePointerDown?.(event, node),
      onMouseDown: (event) => onNodePointerDown?.(event, node),
      ...props,
      children: /* @__PURE__ */ jsx24(
        GraphNode,
        {
          node: renderedNode,
          selected,
          readOnly,
          inputDisabled: readOnly || !(pendingConnection || inputsConnectable),
          outputDisabled: readOnly,
          showPortColumnHeaders,
          showCategory: showNodeCategory,
          detailLevel,
          nodeBodyHeight,
          nodeWidth,
          body: inlineSettings && renderNodeBody && bodyHeight > 0 ? renderNodeBody({
            node,
            selected: !!selected,
            readOnly: !!readOnly,
            height: bodyHeight
          }) : void 0,
          minimizedContent: inlineSettings && renderMinimizedNodeContent && node.minimized ? renderMinimizedNodeContent({
            node,
            selected: !!selected,
            readOnly: !!readOnly,
            height: 0
          }) : void 0,
          menuItems: headerContent ? getNodeMenuItems?.(node) : void 0,
          actions: headerContent ? renderNodeActions?.({
            node,
            selected: !!selected,
            readOnly: !!readOnly,
            height: 0
          }) : void 0,
          connectionTargets,
          ...nodeMenuLabel === void 0 ? {} : { menuLabel: nodeMenuLabel },
          titleContent: headerContent ? renderNodeTitle?.({
            node,
            selected: !!selected,
            readOnly: !!readOnly,
            height: 0
          }) : void 0,
          renderPortContent: inlineSettings && renderPortContent ? (port, direction) => renderPortContent({
            node,
            selected: !!selected,
            readOnly: !!readOnly,
            height: 0,
            port,
            direction,
            connectionTarget: connectionTargets?.[direction]?.[port.id]
          }) : void 0,
          onNodeSelect: (_, event) => {
            if (onNodePointerDown && event.detail > 0) {
              return;
            }
            onNodeSelect?.(node);
          },
          onMinimizedChange: onNodeMinimizedChange ? (_, minimized) => onNodeMinimizedChange(node.id, minimized) : void 0,
          onInputClick: (port) => onCompleteConnection?.(node.id, port.id),
          onOutputClick: (port) => onStartConnection?.(node.id, port.id),
          onInputPointerUp: (port, _, event) => onInputPointerUp?.(event, node.id, port.id),
          onOutputPointerDown: (port, _, event) => onOutputPointerDown?.(event, node.id, port.id),
          onOutputPointerUp: (port, _, event) => onOutputPointerUp?.(event, node.id, port.id),
          getInputAriaLabel: (port) => `Connect to ${node.label} ${port.label}`,
          getOutputAriaLabel: (port) => `Start ${node.label} ${port.label}`
        }
      )
    }
  );
});

// src/react/graph-canvas/components/GraphCanvasNodeFinder.tsx
import { Input, cn as cn16 } from "@moritzbrantner/ui";
import { SearchIcon } from "lucide-react";
import * as React29 from "react";
import { jsx as jsx25, jsxs as jsxs17 } from "react/jsx-runtime";
function GraphCanvasNodeFinder({
  search,
  onChoose,
  onClose,
  className
}) {
  const id = React29.useId();
  const listId = `${id}-results`;
  const inputRef = React29.useRef(null);
  const returnFocusRef = React29.useRef(null);
  React29.useLayoutEffect(() => {
    returnFocusRef.current = inputRef.current?.ownerDocument.activeElement ?? null;
    inputRef.current?.focus({ preventScroll: true });
  }, []);
  const [query, setQuery] = React29.useState("");
  const [activeIndex, setActiveIndex] = React29.useState(0);
  const { results, total } = React29.useMemo(() => search(query), [query, search]);
  const activePosition = Math.min(activeIndex, results.length - 1);
  const active = results[activePosition];
  const activeOptionId = active ? `${id}-option-${activePosition}` : void 0;
  const listRef = React29.useRef(null);
  React29.useEffect(() => {
    const list = listRef.current;
    const option = activeOptionId ? globalThis.document?.getElementById(activeOptionId) : null;
    if (!list || !option) {
      return;
    }
    if (option.offsetTop < list.scrollTop) {
      list.scrollTop = option.offsetTop;
    } else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }, [activeOptionId]);
  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose(returnFocusRef.current);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex(
          (Math.min(activeIndex, results.length - 1) + step + results.length) % results.length
        );
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (active) {
        onChoose(active);
      }
    }
  };
  const status = !query.trim() ? "Type a name, type or id." : total === 0 ? "No matching nodes." : total > results.length ? `Showing ${results.length} of ${total} matching nodes.` : `${total} matching ${total === 1 ? "node" : "nodes"}.`;
  return /* @__PURE__ */ jsxs17(
    "div",
    {
      role: "search",
      "aria-label": "Find node",
      "data-slot": "workflow-builder-node-finder",
      ...{ [graphCanvasChromeAttribute]: "" },
      className: cn16(
        "flex w-[min(22rem,calc(100%-1.5rem))] flex-col gap-1.5 rounded-md border bg-popover p-2 text-popover-foreground shadow-md",
        className
      ),
      children: [
        /* @__PURE__ */ jsxs17("div", { className: "relative", children: [
          /* @__PURE__ */ jsx25(
            SearchIcon,
            {
              "aria-hidden": "true",
              className: "pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            }
          ),
          /* @__PURE__ */ jsx25(
            Input,
            {
              "data-slot": "workflow-builder-node-finder-input",
              role: "combobox",
              "aria-label": "Find node",
              "aria-autocomplete": "list",
              "aria-expanded": results.length > 0,
              "aria-controls": listId,
              "aria-activedescendant": activeOptionId,
              autoComplete: "off",
              spellCheck: false,
              ref: inputRef,
              placeholder: "Find node",
              className: "pl-8",
              value: query,
              onChange: (event) => {
                setQuery(event.currentTarget.value);
                setActiveIndex(0);
              },
              onKeyDown: handleKeyDown
            }
          )
        ] }),
        /* @__PURE__ */ jsx25(
          "ul",
          {
            ref: listRef,
            id: listId,
            role: "listbox",
            "aria-label": "Matching nodes",
            "data-slot": "workflow-builder-node-finder-results",
            className: cn16("relative max-h-64 overflow-y-auto", results.length === 0 && "hidden"),
            children: results.map((result, index) => {
              const selected = result === active;
              return /* @__PURE__ */ jsxs17(
                "li",
                {
                  id: `${id}-option-${index}`,
                  role: "option",
                  "aria-selected": selected,
                  "data-slot": "workflow-builder-node-finder-result",
                  "data-node-id": result.kind === "node" ? result.nodeId : void 0,
                  "data-annotation-id": result.kind === "annotation" ? result.nodeId : void 0,
                  "data-result-kind": result.kind,
                  className: cn16(
                    "flex cursor-pointer flex-col rounded-sm px-2 py-1.5 text-sm",
                    selected ? "bg-muted text-foreground" : "hover:bg-muted/60"
                  ),
                  onPointerDown: (event) => event.preventDefault(),
                  onMouseDown: (event) => event.preventDefault(),
                  onClick: () => onChoose(result),
                  children: [
                    /* @__PURE__ */ jsx25("span", { className: "truncate font-medium", children: result.label }),
                    /* @__PURE__ */ jsx25("span", { className: "truncate text-xs text-muted-foreground", children: describeGraphCanvasNodeFinderResult(result) })
                  ]
                },
                `${result.kind}:${result.nodeId}`
              );
            })
          }
        ),
        /* @__PURE__ */ jsx25(
          "p",
          {
            role: "status",
            "aria-live": "polite",
            "data-slot": "workflow-builder-node-finder-status",
            className: "px-1 text-xs text-muted-foreground",
            children: status
          }
        )
      ]
    }
  );
}
function describeGraphCanvasNodeFinderResult(result) {
  return [result.detail, result.groupLabel ? `in ${result.groupLabel}` : void 0, result.nodeId].filter(Boolean).join(" \xB7 ");
}

// src/react/graph-canvas/components/GraphCanvasStatus.tsx
import { jsx as jsx26 } from "react/jsx-runtime";
function GraphCanvasConnectionStatus({
  connectionRejection
}) {
  return /* @__PURE__ */ jsx26(
    "div",
    {
      "data-slot": "workflow-builder-connection-status",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
      className: "pointer-events-none sticky top-3 left-3 z-20 h-0 w-0 overflow-visible",
      children: connectionRejection ? /* @__PURE__ */ jsx26(
        "p",
        {
          "data-slot": "workflow-builder-connection-rejection",
          "data-reason": connectionRejection.rejection.validity.reason ?? "rejected",
          "data-operation": connectionRejection.rejection.operation,
          "data-input": connectionRejection.rejection.input,
          className: "absolute top-0 left-0 m-0 w-max max-w-[min(36rem,80vw)] rounded-md border border-l-4 border-destructive bg-background px-3 py-1.5 text-xs text-foreground shadow-sm",
          children: connectionRejection.rejection.message
        },
        connectionRejection.id
      ) : null
    }
  );
}
function GraphCanvasAnnouncementStatus({
  announcement,
  ...props
}) {
  return /* @__PURE__ */ jsx26("div", { ...props, role: "status", "aria-live": "polite", "aria-atomic": "true", className: "sr-only", children: announcement ? /* @__PURE__ */ jsx26("span", { children: announcement.message }, announcement.id) : null });
}

// src/react/graph-canvas/components/GraphCanvasToolbar.tsx
import { formatEditorShortcutLabel } from "@moenarch/editor-core/hotkeys";
import {
  Badge,
  Button as Button2,
  DropdownMenu as DropdownMenu4,
  DropdownMenuCheckboxItem,
  DropdownMenuContent as DropdownMenuContent4,
  DropdownMenuItem as DropdownMenuItem4,
  DropdownMenuSeparator as DropdownMenuSeparator2,
  DropdownMenuShortcut,
  DropdownMenuTrigger as DropdownMenuTrigger4,
  Separator,
  cn as cn17
} from "@moritzbrantner/ui";
import {
  ArrowLeftFromLineIcon as ArrowLeftFromLineIcon2,
  ArrowRightFromLineIcon as ArrowRightFromLineIcon2,
  EllipsisIcon,
  Maximize2Icon,
  MinusIcon,
  PlusIcon,
  SearchIcon as SearchIcon2,
  StickyNoteIcon as StickyNoteIcon2,
  Trash2Icon,
  WorkflowIcon
} from "lucide-react";
import * as React31 from "react";

// src/react/aria-key-shortcuts.ts
function toAriaKeyShortcuts(bindings) {
  const shortcuts = bindings.flatMap((binding) => {
    const named = binding.replace(/\bCtrl\b/iu, "Control");
    return /\bMod\b/iu.test(named) ? ["Control", "Meta"].map((modifier) => named.replace(/\bMod\b/iu, modifier)) : [named];
  });
  return shortcuts.join(" ") || void 0;
}

// src/react/toolbar-overflow.ts
import * as React30 from "react";
var toolbarOverflowTriggerId = "toolbar-overflow-trigger";
function planToolbarOverflow({
  available,
  reserved,
  gap,
  items,
  triggerWidth
}) {
  if (!(available > 0)) {
    return { inline: items.length, overflow: false, fits: true };
  }
  for (let inline = items.length; inline >= 0; inline -= 1) {
    const overflow = items.slice(inline).some((item) => item.menu);
    let width = reserved + (overflow ? gap + triggerWidth : 0);
    for (let index = 0; index < inline; index += 1) {
      width += gap + items[index].width;
    }
    if (width <= available + 0.5) {
      return { inline, overflow, fits: true };
    }
  }
  return { inline: 0, overflow: items.some((item) => item.menu), fits: false };
}
var samePlan = (a, b) => a === b || a !== null && b !== null && a.inline === b.inline && a.overflow === b.overflow && a.fits === b.fits;
function useToolbarOverflow({
  items,
  rootRef,
  measureRef,
  getReservedWidth
}) {
  const [plan, setPlan] = React30.useState(null);
  const itemsKey = items.map((item) => `${item.id}:${item.menu ? 1 : 0}`).join("|");
  const itemsRef = React30.useRef(items);
  itemsRef.current = items;
  const getReservedWidthRef = React30.useRef(getReservedWidth);
  getReservedWidthRef.current = getReservedWidth;
  React30.useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!root || !measure) {
      return;
    }
    const update = () => {
      const widthOf = (id) => measure.querySelector(`[data-toolbar-overflow-measure="${id}"]`)?.getBoundingClientRect().width ?? 0;
      const style = getComputedStyle(root);
      const available = root.clientWidth - (Number.parseFloat(style.paddingLeft) || 0) - (Number.parseFloat(style.paddingRight) || 0);
      const next = planToolbarOverflow({
        available,
        reserved: getReservedWidthRef.current(root),
        gap: Number.parseFloat(style.columnGap) || 0,
        items: itemsRef.current.map(({ id, menu }) => ({ id, menu, width: widthOf(id) })),
        triggerWidth: widthOf(toolbarOverflowTriggerId)
      });
      setPlan((current) => samePlan(current, next) ? current : next);
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(update);
    for (const element of [root, ...Array.from(root.children), ...Array.from(measure.children)]) {
      if (element !== measure) {
        observer.observe(element);
      }
    }
    return () => observer.disconnect();
  }, [itemsKey, rootRef, measureRef]);
  return plan;
}

// src/react/graph-canvas/components/GraphCanvasToolbar.tsx
import { Fragment as Fragment6, jsx as jsx27, jsxs as jsxs18 } from "react/jsx-runtime";
var graphCanvasDetailLevelLabels = {
  overview: "Overview",
  labels: "Labels and ports",
  full: "Full detail"
};
var detailLevelItemId = "detail-level";
var findNodeHotkey = "Mod+F";
function GraphCanvasToolbar({
  zoom,
  minZoom = 0.5,
  maxZoom = 1.75,
  detailLevel,
  readOnly,
  selectedLabel,
  toolbarLabel = "Workflow",
  onZoomChange,
  onFitView,
  onDeleteSelection,
  onFindNode,
  dependencyTraceDirection,
  onTraceDependencies,
  canTraceDependencies = false,
  onAddAnnotation,
  className,
  ...props
}) {
  const rootRef = React31.useRef(null);
  const measureRef = React31.useRef(null);
  const triggerRef = React31.useRef(null);
  const actions = [];
  if (onFindNode) {
    actions.push({
      id: "find-node",
      group: "navigate",
      label: "Find node",
      icon: /* @__PURE__ */ jsx27(SearchIcon2, {}),
      onSelect: onFindNode,
      keyShortcuts: toAriaKeyShortcuts([findNodeHotkey]),
      shortcutHint: formatEditorShortcutLabel(findNodeHotkey)
    });
  }
  if (onTraceDependencies) {
    for (const [direction, label, icon] of [
      ["upstream", "Trace upstream", /* @__PURE__ */ jsx27(ArrowLeftFromLineIcon2, {}, "icon")],
      ["downstream", "Trace downstream", /* @__PURE__ */ jsx27(ArrowRightFromLineIcon2, {}, "icon")]
    ]) {
      const pressed = dependencyTraceDirection === direction;
      actions.push({
        id: `trace-${direction}`,
        group: "navigate",
        label,
        icon,
        pressed,
        disabled: !pressed && !canTraceDependencies,
        onSelect: () => onTraceDependencies(pressed ? null : direction)
      });
    }
  }
  if (onAddAnnotation) {
    actions.push({
      id: "add-note",
      group: "edit",
      label: "Add note",
      icon: /* @__PURE__ */ jsx27(StickyNoteIcon2, {}),
      disabled: readOnly,
      onSelect: onAddAnnotation
    });
  }
  actions.push({
    id: "delete-selection",
    group: "edit",
    label: "Delete selected",
    icon: /* @__PURE__ */ jsx27(Trash2Icon, {}),
    disabled: readOnly || !selectedLabel,
    destructive: true,
    onSelect: () => onDeleteSelection?.()
  });
  const overflowItems = [
    ...actions.map((action) => ({ id: action.id, menu: true })),
    ...detailLevel ? [{ id: detailLevelItemId, menu: false }] : []
  ];
  const plan = useToolbarOverflow({
    items: overflowItems,
    rootRef,
    measureRef,
    getReservedWidth: getGraphCanvasToolbarReservedWidth
  });
  const inlineCount = plan?.inline ?? overflowItems.length;
  const inlineIds = new Set(overflowItems.slice(0, inlineCount).map((item) => item.id));
  const inlineActions = actions.filter((action) => inlineIds.has(action.id));
  const menuActions = actions.filter((action) => !inlineIds.has(action.id));
  const showDetailLevel = inlineIds.has(detailLevelItemId);
  const runFromMenu = (action) => {
    window.setTimeout(() => {
      triggerRef.current?.focus({ preventScroll: true });
      action.onSelect();
    }, 0);
  };
  const detailLevelText = detailLevel ? graphCanvasDetailLevelLabels[detailLevel] : null;
  return /* @__PURE__ */ jsxs18(
    "div",
    {
      ref: rootRef,
      "data-slot": "workflow-builder-toolbar",
      "data-overflow": plan?.overflow ? "menu" : void 0,
      role: "toolbar",
      "aria-label": "Workflow builder controls",
      className: cn17(
        "relative flex flex-nowrap items-center gap-2",
        plan && !plan.fits && "overflow-x-auto overscroll-x-contain",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsxs18(
          "div",
          {
            "data-toolbar-overflow-reserve": "",
            className: "flex shrink-0 items-center gap-2 text-sm font-medium",
            children: [
              /* @__PURE__ */ jsx27(WorkflowIcon, { className: "size-4 shrink-0 text-muted-foreground", "aria-hidden": "true" }),
              /* @__PURE__ */ jsx27("span", { className: "max-w-48 truncate", children: toolbarLabel })
            ]
          }
        ),
        /* @__PURE__ */ jsx27("div", { className: "flex min-w-0 flex-1 items-center", children: selectedLabel ? /* @__PURE__ */ jsx27(
          Badge,
          {
            variant: "secondary",
            title: selectedLabel,
            className: "max-w-full min-w-0 shrink justify-start",
            children: /* @__PURE__ */ jsx27("span", { className: "truncate", children: selectedLabel })
          }
        ) : null }),
        detailLevel ? (
          // Announced politely: the level changes only when the zoom crosses a threshold.
          /* @__PURE__ */ jsx27(
            "span",
            {
              "data-slot": "workflow-builder-detail-level",
              "data-detail-level": detailLevel,
              role: "status",
              "aria-live": "polite",
              className: cn17(
                "shrink-0 text-xs whitespace-nowrap text-muted-foreground",
                !showDetailLevel && "sr-only"
              ),
              children: detailLevelText
            }
          )
        ) : null,
        /* @__PURE__ */ jsxs18(
          "div",
          {
            "data-slot": "workflow-builder-zoom-controls",
            "data-toolbar-overflow-reserve": "",
            className: "flex shrink-0 items-center gap-2",
            children: [
              /* @__PURE__ */ jsx27(
                Button2,
                {
                  type: "button",
                  variant: "outline",
                  size: "icon-sm",
                  "aria-label": "Zoom out",
                  disabled: zoom <= minZoom,
                  onClick: () => onZoomChange?.(zoom - 0.1),
                  children: /* @__PURE__ */ jsx27(MinusIcon, {})
                }
              ),
              /* @__PURE__ */ jsxs18("span", { className: "min-w-12 text-center text-xs text-muted-foreground", children: [
                Math.round(zoom * 100),
                "%"
              ] }),
              /* @__PURE__ */ jsx27(
                Button2,
                {
                  type: "button",
                  variant: "outline",
                  size: "icon-sm",
                  "aria-label": "Zoom in",
                  disabled: zoom >= maxZoom,
                  onClick: () => onZoomChange?.(zoom + 0.1),
                  children: /* @__PURE__ */ jsx27(PlusIcon, {})
                }
              ),
              /* @__PURE__ */ jsx27(
                Button2,
                {
                  type: "button",
                  variant: "outline",
                  size: "icon-sm",
                  "aria-label": "Fit view",
                  onClick: onFitView,
                  children: /* @__PURE__ */ jsx27(Maximize2Icon, {})
                }
              )
            ]
          }
        ),
        inlineActions.map((action, index) => /* @__PURE__ */ jsx27(
          GraphCanvasToolbarInlineAction,
          {
            action,
            separated: action.group !== (actions[index - 1]?.group ?? null)
          },
          action.id
        )),
        plan?.overflow ? /* @__PURE__ */ jsxs18(DropdownMenu4, { children: [
          /* @__PURE__ */ jsx27(DropdownMenuTrigger4, { asChild: true, children: /* @__PURE__ */ jsx27(
            Button2,
            {
              ref: triggerRef,
              type: "button",
              variant: "outline",
              size: "icon-sm",
              "aria-label": "More actions",
              "data-slot": "workflow-builder-toolbar-overflow",
              className: "shrink-0",
              children: /* @__PURE__ */ jsx27(EllipsisIcon, {})
            }
          ) }),
          /* @__PURE__ */ jsx27(
            DropdownMenuContent4,
            {
              "data-slot": "workflow-builder-toolbar-menu",
              align: "end",
              sideOffset: 4,
              className: "min-w-48",
              onKeyDown: (event) => event.stopPropagation(),
              onCloseAutoFocus: (event) => {
                const active = document.activeElement;
                if (active && active !== document.body && active !== triggerRef.current) {
                  event.preventDefault();
                }
              },
              children: menuActions.map((action, index) => {
                const separated = index > 0 && action.group !== menuActions[index - 1].group;
                const content = /* @__PURE__ */ jsxs18(Fragment6, { children: [
                  action.icon,
                  action.label,
                  action.shortcutHint ? /* @__PURE__ */ jsx27(DropdownMenuShortcut, { "aria-hidden": "true", children: action.shortcutHint }) : null
                ] });
                return /* @__PURE__ */ jsxs18(React31.Fragment, { children: [
                  separated ? /* @__PURE__ */ jsx27(DropdownMenuSeparator2, {}) : null,
                  action.pressed === void 0 ? /* @__PURE__ */ jsx27(
                    DropdownMenuItem4,
                    {
                      "data-item-id": action.id,
                      "aria-keyshortcuts": action.keyShortcuts,
                      disabled: action.disabled,
                      variant: action.destructive ? "destructive" : "default",
                      onSelect: () => runFromMenu(action),
                      children: content
                    }
                  ) : (
                    // A toggle shows its state as a check mark, not only a color (#190).
                    /* @__PURE__ */ jsx27(
                      DropdownMenuCheckboxItem,
                      {
                        "data-item-id": action.id,
                        disabled: action.disabled,
                        checked: action.pressed,
                        onSelect: () => runFromMenu(action),
                        children: content
                      }
                    )
                  )
                ] }, action.id);
              })
            }
          )
        ] }) : null,
        /* @__PURE__ */ jsxs18(
          "div",
          {
            ref: measureRef,
            "aria-hidden": "true",
            inert: true,
            className: "pointer-events-none invisible absolute top-0 left-0 flex h-0 w-0 items-center gap-2 overflow-hidden",
            children: [
              actions.map((action, index) => /* @__PURE__ */ jsx27(
                GraphCanvasToolbarInlineAction,
                {
                  action,
                  separated: action.group !== (actions[index - 1]?.group ?? null),
                  measure: true
                },
                action.id
              )),
              detailLevelText ? /* @__PURE__ */ jsx27(
                "span",
                {
                  "data-toolbar-overflow-measure": detailLevelItemId,
                  className: "shrink-0 text-xs whitespace-nowrap",
                  children: detailLevelText
                }
              ) : null,
              /* @__PURE__ */ jsx27(
                Button2,
                {
                  type: "button",
                  variant: "outline",
                  size: "icon-sm",
                  tabIndex: -1,
                  "data-toolbar-overflow-measure": toolbarOverflowTriggerId,
                  className: "shrink-0",
                  children: /* @__PURE__ */ jsx27(EllipsisIcon, {})
                }
              )
            ]
          }
        )
      ]
    }
  );
}
function getGraphCanvasToolbarReservedWidth(root) {
  const gap = Number.parseFloat(getComputedStyle(root).columnGap) || 0;
  const reserved = Array.from(
    root.querySelectorAll(":scope > [data-toolbar-overflow-reserve]")
  );
  return reserved.reduce((width, element) => width + element.getBoundingClientRect().width, 0) + // One gap after the title, one after the selection slot.
  gap * reserved.length;
}
function GraphCanvasToolbarInlineAction({
  action,
  separated,
  measure = false
}) {
  return /* @__PURE__ */ jsxs18(
    "span",
    {
      "data-toolbar-overflow-measure": measure ? action.id : void 0,
      className: "flex shrink-0 items-center gap-2",
      children: [
        separated ? /* @__PURE__ */ jsx27(Separator, { orientation: "vertical", className: "h-6" }) : null,
        /* @__PURE__ */ jsx27(
          Button2,
          {
            type: "button",
            variant: action.pressed ? "secondary" : "outline",
            size: "icon-sm",
            "aria-label": measure ? void 0 : action.label,
            "aria-pressed": measure ? void 0 : action.pressed,
            "aria-keyshortcuts": measure ? void 0 : action.keyShortcuts,
            tabIndex: measure ? -1 : void 0,
            disabled: action.disabled,
            className: cn17(
              "relative",
              action.pressed && "after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:rounded-full after:bg-current"
            ),
            onClick: measure ? void 0 : action.onSelect,
            children: action.icon
          }
        )
      ]
    }
  );
}

// src/react/graph-canvas/components/GraphCanvasWireTies.tsx
import { cn as cn18 } from "@moritzbrantner/ui";
import { XIcon as XIcon3 } from "lucide-react";
import { Fragment as Fragment7, jsx as jsx28, jsxs as jsxs19 } from "react/jsx-runtime";
function GraphCanvasWireTieHandle({
  tieId,
  x,
  y,
  memberCount,
  memberLabels,
  dragging,
  editable,
  dimmed = false,
  zIndex,
  onPointerDown,
  onMove,
  onRemove
}) {
  const size = getGraphCanvasWireTieHandleSize(memberCount);
  const slotOffsets = Array.from(
    { length: memberCount },
    (_, slot) => getGraphCanvasWireTieSlotOffset(slot, memberCount)
  );
  return /* @__PURE__ */ jsxs19(
    "div",
    {
      "data-slot": "workflow-builder-wire-tie-frame",
      "data-dependency-trace": dimmed ? "dimmed" : void 0,
      className: cn18("group pointer-events-none absolute", dimmed && "opacity-30"),
      style: {
        left: x - size.width / 2,
        top: y - size.height / 2,
        width: size.width,
        height: size.height,
        zIndex
      },
      onKeyDown: (event) => {
        if (!editable || event.ctrlKey || event.metaKey) {
          return;
        }
        const direction = getGraphCanvasKeyboardDirection(event.key);
        if (direction) {
          event.preventDefault();
          event.stopPropagation();
          const delta = getGraphCanvasKeyboardNudgeDelta(direction, event.altKey ? 1 : 10);
          onMove(delta.x, delta.y);
          return;
        }
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          event.stopPropagation();
          onRemove();
        }
      },
      children: [
        /* @__PURE__ */ jsxs19(
          "div",
          {
            "data-slot": "workflow-builder-wire-tie",
            "data-wire-tie-id": tieId,
            "data-edge-count": memberCount,
            "data-x": x,
            "data-y": y,
            "data-dragging": dragging ? "true" : void 0,
            role: "button",
            tabIndex: 0,
            "aria-roledescription": "wire tie",
            "aria-label": `Wire tie ${tieId} with ${memberCount} ${memberCount === 1 ? "connection" : "connections"}`,
            "aria-description": `${memberLabels.join("; ")}.${editable ? " Drag or use the arrow keys to move it. Delete removes the tie and keeps every connection." : ""}`,
            className: cn18(
              "pointer-events-auto absolute inset-0 flex items-center justify-center rounded-md outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
              editable ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default"
            ),
            onPointerDown,
            children: [
              /* @__PURE__ */ jsx28(
                "span",
                {
                  "aria-hidden": "true",
                  className: cn18(
                    "relative h-full w-3 rounded-full border-2 border-foreground/70 bg-background shadow-sm group-focus-within:border-primary",
                    dragging && "border-primary"
                  ),
                  children: slotOffsets.map((offset) => /* @__PURE__ */ jsx28(
                    "span",
                    {
                      className: "absolute left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/70",
                      style: { top: `calc(50% + ${offset}px)` }
                    },
                    offset
                  ))
                }
              ),
              /* @__PURE__ */ jsx28(
                "span",
                {
                  "aria-hidden": "true",
                  className: "absolute -top-5 left-1/2 -translate-x-1/2 rounded border bg-background px-1 text-[10px] leading-4 font-medium text-foreground tabular-nums shadow-sm",
                  children: memberCount
                }
              )
            ]
          }
        ),
        editable ? /* @__PURE__ */ jsx28(
          "button",
          {
            type: "button",
            "data-slot": "workflow-builder-wire-tie-remove",
            "aria-label": `Remove wire tie ${tieId}`,
            className: "pointer-events-auto absolute top-1/2 left-full ml-1 flex size-6 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-muted-foreground opacity-0 shadow-sm outline-none group-focus-within:opacity-100 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-opacity",
            onPointerDown: (event) => event.stopPropagation(),
            onClick: (event) => {
              event.stopPropagation();
              onRemove();
            },
            children: /* @__PURE__ */ jsx28(XIcon3, { className: "size-3.5", "aria-hidden": "true" })
          }
        ) : null
      ]
    }
  );
}
function describeEndpoint(nodeById, nodeId, portId, direction) {
  const node = nodeById.get(nodeId);
  const port = (direction === "input" ? node?.inputs : node?.outputs)?.find(
    (candidate) => candidate.id === portId
  );
  return { node: node?.label || nodeId, port: port?.label || portId };
}
function GraphCanvasWireTieReveal({
  edge,
  geometry,
  nodeById,
  zIndex
}) {
  if (!geometry) {
    return null;
  }
  const source = describeEndpoint(nodeById, edge.sourceNodeId, edge.sourcePortId, "output");
  const target = describeEndpoint(nodeById, edge.targetNodeId, edge.targetPortId, "input");
  return /* @__PURE__ */ jsxs19(Fragment7, { children: [
    /* @__PURE__ */ jsxs19(
      "svg",
      {
        "data-slot": "workflow-builder-wire-tie-reveal",
        "data-edge-id": edge.id,
        "aria-hidden": "true",
        className: "pointer-events-none absolute inset-0 size-full overflow-visible",
        style: { zIndex },
        children: [
          /* @__PURE__ */ jsx28(
            "path",
            {
              d: geometry.line.path,
              className: "fill-none stroke-background",
              strokeWidth: 7,
              strokeLinecap: "round"
            }
          ),
          /* @__PURE__ */ jsx28(
            "path",
            {
              d: geometry.line.path,
              className: "fill-none stroke-primary",
              strokeWidth: 3,
              strokeDasharray: "10 4",
              strokeLinecap: "round"
            }
          ),
          [geometry.sourcePoint, geometry.targetPoint].map((point, index) => /* @__PURE__ */ jsx28(
            "circle",
            {
              cx: point.x,
              cy: point.y,
              r: 7,
              className: "fill-background stroke-primary",
              strokeWidth: 2.5
            },
            index
          ))
        ]
      }
    ),
    /* @__PURE__ */ jsxs19(
      "div",
      {
        "data-slot": "workflow-builder-wire-tie-endpoint",
        "data-endpoint": "source",
        "aria-hidden": "true",
        className: "pointer-events-none absolute w-max max-w-64 truncate rounded border border-primary bg-background px-1.5 py-0.5 text-[11px] leading-4 text-foreground shadow-sm",
        style: { left: geometry.sourcePoint.x + 12, top: geometry.sourcePoint.y - 26, zIndex },
        children: [
          /* @__PURE__ */ jsx28("span", { className: "font-semibold", children: "From" }),
          " ",
          source.node,
          " \xB7 ",
          source.port
        ]
      }
    ),
    /* @__PURE__ */ jsxs19(
      "div",
      {
        "data-slot": "workflow-builder-wire-tie-endpoint",
        "data-endpoint": "target",
        "aria-hidden": "true",
        className: "pointer-events-none absolute w-max max-w-64 -translate-x-full truncate rounded border border-primary bg-background px-1.5 py-0.5 text-[11px] leading-4 text-foreground shadow-sm",
        style: { left: geometry.targetPoint.x - 12, top: geometry.targetPoint.y - 26, zIndex },
        children: [
          /* @__PURE__ */ jsx28("span", { className: "font-semibold", children: "To" }),
          " ",
          target.node,
          " \xB7 ",
          target.port
        ]
      }
    )
  ] });
}
var selectWireTieStroke = (controller) => controller.getState().wireTie.stroke;
function GraphCanvasWireTieStrokePreview({
  controller,
  getCrossingCount
}) {
  const stroke = useGraphCanvasInteractionSelector(controller, "wireTie", selectWireTieStroke);
  if (!stroke) {
    return null;
  }
  const count = getCrossingCount(stroke);
  return /* @__PURE__ */ jsxs19("g", { "data-slot": "workflow-builder-wire-tie-stroke", "data-crossings": count, children: [
    /* @__PURE__ */ jsx28(
      "line",
      {
        x1: stroke.start.x,
        y1: stroke.start.y,
        x2: stroke.end.x,
        y2: stroke.end.y,
        className: "stroke-primary",
        strokeWidth: 2,
        strokeDasharray: "6 4",
        strokeLinecap: "round"
      }
    ),
    /* @__PURE__ */ jsx28("circle", { cx: stroke.end.x, cy: stroke.end.y, r: 4, className: "fill-primary" }),
    /* @__PURE__ */ jsx28(
      "text",
      {
        x: stroke.end.x + 10,
        y: stroke.end.y - 10,
        className: "fill-foreground stroke-background text-xs font-semibold select-none",
        strokeWidth: 4,
        paintOrder: "stroke",
        children: count === 0 ? "Cross connections to tie" : `Tie ${count}`
      }
    )
  ] });
}

// src/react/graph-canvas/components/GraphCanvas.tsx
import { jsx as jsx29, jsxs as jsxs20 } from "react/jsx-runtime";
var noWireTies = [];
var noAnnotations = [];
function GraphCanvas({
  nodes,
  edges,
  groups = [],
  onGroupCollapsedChange,
  wireTies,
  onWireTiesChange,
  wireTieMode = false,
  onWireTieModeChange,
  annotations,
  onAnnotationsChange,
  enableAnnotations = true,
  editingAnnotationId,
  onEditingAnnotationIdChange,
  onNodesChange,
  onNodesChangeEnd,
  onEdgesChange,
  selectedNodeId,
  selectedEdgeId,
  selectedGroupId,
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds,
  hiddenNodeIds,
  hiddenEdgeIds,
  getNodeDragGroupIds,
  onNodePointerSelect,
  onSelectionChange,
  onSelectionStateChange,
  selectionMode = "multi",
  readOnly = false,
  defaultZoom = 1,
  zoom,
  onZoomChange,
  viewport,
  defaultViewport,
  onViewportChange,
  viewportControlRef,
  isConnectionValid = getGraphCanvasConnectionValidity,
  onConnectionStart,
  onConnectionCancel,
  onConnectionDrop,
  getNodeDropOnEdge,
  onNodeDropOnEdge,
  getEdgeMenuItems,
  edgeMenuLabel,
  getGroupMenuItems,
  groupMenuLabel,
  renderGroupTitle,
  onConnectionComplete,
  onConnectionDisconnect,
  onConnectionCreate,
  onConnectionRewire,
  onConnectionDelete,
  onConnectionReject,
  getConnectionRejectionMessage,
  showConnectionRejectionStatus = true,
  isCancelKeyboardEvent,
  getKeyboardNavigationDirection,
  minZoom = 0.5,
  maxZoom = 1.75,
  surfaceHeight = "32rem",
  canvasSize,
  showMiniMap = true,
  showGrid = true,
  showToolbar = true,
  showPortColumnHeaders = true,
  showNodeCategory = true,
  getNodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedNodeLayout: _minimizedNodeLayout,
  enableMarqueeSelection = true,
  enablePan = true,
  enableWheelZoom = true,
  surfaceGestures,
  toolbarLabel = "Workflow",
  measurePorts = "auto",
  virtualization,
  semanticZoom,
  getNodeDetailLevel,
  onDetailLevelChange,
  nodeFinder,
  nodeFinderOpen,
  onNodeFinderOpenChange,
  dependencyTrace,
  defaultDependencyTrace,
  onDependencyTraceChange,
  workCounters,
  renderNodeBody,
  getNodeBodyHeight,
  renderMinimizedNodeContent,
  renderPortContent,
  getNodeMenuItems,
  nodeMenuLabel,
  renderNodeTitle,
  renderNodeActions,
  className,
  ...props
}) {
  const runtime = useGraphCanvasRuntime({ defaultViewport, defaultZoom, workCounters });
  const { interaction, surfaceRef, viewportRef, workRef } = runtime;
  const selectionDocument = React32.useMemo(() => ({ nodes, edges, groups }), [edges, groups, nodes]);
  const controlledSelection = useGraphCanvasControlledSelection({
    selectedNodeId,
    selectedEdgeId,
    selectedGroupId,
    selectedNodeIds,
    selectedEdgeIds,
    selectedGroupIds
  });
  interaction.setOptions({
    viewport,
    zoom,
    minZoom,
    maxZoom,
    onViewportChange,
    onZoomChange,
    selection: controlledSelection,
    normalizeSelection: (selection2) => normalizeGraphEditorSelection(selectionDocument, selection2),
    onSelectionCommit: (selection2) => {
      onSelectionStateChange?.(selection2);
      onSelectionChange?.(getGraphCanvasPrimarySelection(selection2, nodeById, edges));
    },
    onNodesChange,
    onNodesChangeEnd
  });
  const selection = useGraphCanvasSelection({
    interaction,
    selectionDocument,
    selectionMode,
    onNodePointerSelect
  });
  const {
    commitSelectionState,
    currentSelectedEdgeId,
    currentSelectedGroupId,
    currentSelectedGroupIds,
    currentSelectedNodeId,
    currentSelectedNodeIds,
    getSelectionModeFromEvent,
    selectItem
  } = selection;
  const currentZoom = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    (current) => current.getViewport().zoom
  );
  const { canvasDetailLevel, resolvedSemanticZoom } = useGraphCanvasDetailLevel(
    interaction,
    semanticZoom,
    onDetailLevelChange
  );
  const pins = useGraphCanvasInteractionSelector(
    interaction,
    "pins",
    (current) => current.getState().pins
  );
  const pendingConnection = useGraphCanvasInteractionSelector(
    interaction,
    "connection",
    (current) => current.getState().connection.pending
  );
  const connectionDrag = useGraphCanvasInteractionSelector(
    interaction,
    "connection",
    (current) => getGraphCanvasConnectionDragStructure(current.getState().connection.drag),
    graphCanvasConnectionDragStructuresEqual
  );
  const committedWireTies = wireTies ?? noWireTies;
  const committedAnnotations = enableAnnotations ? annotations ?? noAnnotations : noAnnotations;
  const canEditAnnotations = enableAnnotations && !readOnly && Boolean(onAnnotationsChange);
  const nodeScene = useGraphCanvasNodeScene({
    runtime,
    currentZoom,
    nodes,
    edges,
    groups,
    hiddenNodeIds,
    hiddenEdgeIds,
    virtualization,
    showPortColumnHeaders,
    getNodeWidth,
    renderNodeBody,
    getNodeBodyHeight,
    pins,
    pendingConnection,
    connectionDrag
  });
  const {
    collapseMembership,
    collapseProjection,
    hiddenNodeIdSet,
    layoutOptions,
    miniMapNodes,
    nodeById,
    nodeLayerIndex,
    renderPlan,
    renderedGroupBounds,
    renderedNodes
  } = nodeScene;
  const edgeScene = useGraphCanvasEdgeScene({
    runtime,
    currentZoom,
    nodes,
    edges,
    committedWireTies,
    measurePorts,
    nodeScene,
    selection,
    pins,
    pendingConnection,
    connectionDrag
  });
  const {
    draggedTieId,
    draggedTiePosition,
    edgePortPoints,
    edgeRenderPlan,
    getEdgeGeometry,
    renderedWireTies,
    revealedEdge,
    tiedEdgeById,
    visibleEdges
  } = edgeScene;
  const selectedNode = currentSelectedNodeId ? nodeById.get(currentSelectedNodeId) : void 0;
  const selectedEdge = React32.useMemo(
    () => edges.find((edge) => edge.id === currentSelectedEdgeId),
    [currentSelectedEdgeId, edges]
  );
  const dependencyTraceModel = useGraphCanvasDependencyTrace({
    dependencyTrace,
    defaultDependencyTrace,
    onDependencyTraceChange,
    nodes,
    edges,
    nodeById,
    workRef
  });
  const { changeDependencyTrace, traceActive, traceDescription, traceDirection, traceResult } = dependencyTraceModel;
  const traceSelectedNodes = (direction) => {
    changeDependencyTrace(
      direction && currentSelectedNodeIds.length > 0 ? { nodeIds: [...currentSelectedNodeIds], direction } : null
    );
  };
  const viewportCommands = useGraphCanvasViewportCommands({
    runtime,
    viewportControlRef,
    canvasSize,
    minZoom,
    maxZoom,
    enablePan,
    enableWheelZoom,
    surfaceGestures,
    nodes,
    committedWireTies,
    committedAnnotations,
    nodeScene,
    tieRoutes: edgeScene.tieRoutes
  });
  const ties = useGraphCanvasWireTies({
    runtime,
    edges,
    committedWireTies,
    readOnly,
    wireTieMode,
    onWireTiesChange,
    onWireTieModeChange,
    edgeScene
  });
  const { canEditWireTies } = ties;
  const wireTieToolActive = canEditWireTies && wireTieMode;
  const surfaceOwnsTouch = !readOnly && (enablePan || enableMarqueeSelection || wireTieToolActive);
  const notes = useGraphCanvasAnnotations({
    runtime,
    nodes,
    groups,
    committedAnnotations,
    canEditAnnotations,
    onAnnotationsChange,
    editingAnnotationId,
    onEditingAnnotationIdChange,
    currentSelection: selection.currentSelection,
    canvasDetailLevel,
    nodeScene,
    getVisibleGraphBounds: viewportCommands.getVisibleGraphBounds
  });
  const connections = useGraphCanvasConnections({
    nodes,
    edges,
    readOnly,
    isConnectionValid,
    getConnectionRejectionMessage,
    onConnectionCreate,
    onConnectionComplete,
    onConnectionRewire,
    onConnectionDelete,
    onConnectionDisconnect,
    onConnectionReject,
    onEdgesChange,
    nodeScene,
    selection,
    pendingConnection,
    connectionDrag
  });
  const connectionGesture = useGraphCanvasConnectionGesture({
    runtime,
    readOnly,
    onConnectionStart,
    onConnectionCancel,
    onConnectionDrop,
    pendingConnection,
    connectionDrag,
    canvasDetailLevel,
    currentZoom,
    selectEdge: selection.selectEdge,
    connections
  });
  const nodeDetailLevels = useGraphCanvasNodeDetailLevels({
    canvasDetailLevel,
    getNodeDetailLevel,
    renderedNodes,
    focusedNodeId: pins.focusedNodeId,
    pendingConnection,
    connectionDrag,
    connectionHoverNodeId: connectionGesture.connectionHoverNodeId,
    workRef
  });
  const edgeDrop = useGraphCanvasEdgeDrop({
    runtime,
    nodes,
    readOnly,
    getNodeDropOnEdge,
    onNodeDropOnEdge,
    edgeScene
  });
  const { edgeDropEnabled } = edgeDrop;
  const gestures = useGraphCanvasGestures({
    runtime,
    nodes,
    groups,
    readOnly,
    enablePan,
    enableMarqueeSelection,
    surfaceGestures,
    getNodeDragGroupIds,
    selectionDocument,
    selection,
    selectionMode,
    nodeScene,
    edgeScene,
    edgeDrop,
    connectionGesture,
    wireTieToolActive,
    canEditWireTies,
    finishWireTieDrag: ties.finishWireTieDrag,
    finishWireTieStroke: ties.finishWireTieStroke,
    finishAnnotationDrag: notes.finishAnnotationDrag
  });
  const menus = useGraphCanvasContextMenus({
    runtime,
    getEdgeMenuItems,
    getGroupMenuItems,
    selection,
    nodeScene,
    edgeScene,
    abortGestures: gestures.abortGestures
  });
  const { contextMenu } = menus;
  const { focusedNodeId } = pins;
  const toggleGroupCollapsed = React32.useCallback(
    (groupId, collapsed) => onGroupCollapsedChange?.(groupId, collapsed),
    [onGroupCollapsedChange]
  );
  useIsomorphicLayoutEffect(() => {
    const groupId = focusedNodeId ? collapseMembership?.groupIdByNodeId.get(focusedNodeId) : null;
    if (!groupId) {
      return;
    }
    interaction.setFocusedNode(null);
    const frames = viewportRef.current?.querySelectorAll(
      "[data-slot='workflow-builder-group']"
    );
    Array.from(frames ?? []).find((frame) => frame.dataset.groupId === groupId)?.focus();
  }, [collapseMembership, focusedNodeId, interaction]);
  const changeNodeMinimized = React32.useCallback(
    (nodeId, minimized) => {
      onNodesChange?.(nodes.map((node) => node.id === nodeId ? { ...node, minimized } : node));
    },
    [nodes, onNodesChange]
  );
  const finder = useGraphCanvasNodeFinder({
    runtime,
    nodes,
    groups,
    readOnly,
    nodeFinder,
    nodeFinderOpen,
    onNodeFinderOpenChange,
    onGroupCollapsedChange,
    committedAnnotations,
    nodeScene,
    commitSelectionState,
    bringBoundsIntoView: viewportCommands.bringBoundsIntoView,
    setFocusedAnnotationId: notes.setFocusedAnnotationId
  });
  const deleteSelection = useGraphCanvasDeleteSelection({
    nodes,
    edges,
    readOnly,
    onNodesChange,
    onEdgesChange,
    onConnectionDisconnect,
    collapseMembership,
    selection,
    selectedNode,
    selectedEdge,
    removeEdge: connections.removeEdge
  });
  const handleKeyDown = useGraphCanvasKeyboard({
    runtime,
    nodes,
    groups,
    hiddenNodeIds,
    readOnly,
    wireTieMode,
    onWireTieModeChange,
    onNodesChange,
    onNodesChangeEnd,
    onConnectionCancel,
    isCancelKeyboardEvent,
    getKeyboardNavigationDirection,
    nodeScene,
    selection,
    dependencyTrace: dependencyTraceModel,
    clearConnectionRejection: connections.clearConnectionRejection,
    finderEnabled: finder.finderEnabled,
    openFinder: finder.openFinder,
    deleteSelection
  });
  return /* @__PURE__ */ jsxs20(
    "div",
    {
      "data-slot": "workflow-builder",
      "data-read-only": readOnly ? "true" : void 0,
      className: cn19("space-y-3", className),
      tabIndex: 0,
      onKeyDown: handleKeyDown,
      ...props,
      children: [
        contextMenu && (contextMenu.kind === "edge" ? getEdgeMenuItems : getGroupMenuItems) !== void 0 ? /* @__PURE__ */ jsx29(
          GraphCanvasContextMenu,
          {
            menu: contextMenu,
            label: contextMenu.kind === "edge" ? edgeMenuLabel ?? describeEdgeEndpoints(contextMenu.target, nodeById) : groupMenuLabel ?? contextMenu.target.label,
            onClose: menus.closeContextMenu,
            restoreFocus: menus.restoreContextMenuFocus
          },
          contextMenu.openId
        ) : null,
        showToolbar ? /* @__PURE__ */ jsx29(
          GraphCanvasToolbar,
          {
            zoom: currentZoom,
            minZoom,
            maxZoom,
            detailLevel: resolvedSemanticZoom.enabled ? canvasDetailLevel : void 0,
            readOnly,
            selectedLabel: currentSelectedGroupId ?? selectedNode?.label ?? selectedEdge?.id,
            toolbarLabel,
            onZoomChange: viewportCommands.commitZoom,
            onFitView: viewportCommands.fitView,
            onDeleteSelection: deleteSelection,
            onFindNode: finder.finderEnabled ? finder.openFinder : void 0,
            dependencyTraceDirection: traceActive ? traceDirection : null,
            onTraceDependencies: traceSelectedNodes,
            canTraceDependencies: currentSelectedNodeIds.length > 0,
            onAddAnnotation: canEditAnnotations ? notes.addAnnotation : void 0
          }
        ) : null,
        /* @__PURE__ */ jsxs20(
          "div",
          {
            ref: surfaceRef,
            "data-slot": "workflow-builder-surface",
            "data-virtualized": renderPlan.culling ? "true" : void 0,
            "data-detail-level": canvasDetailLevel,
            "data-nodes-rendered": renderPlan.culling ? renderPlan.stats.nodesRendered : void 0,
            "data-nodes-considered": renderPlan.culling ? renderPlan.stats.nodesConsidered : void 0,
            "data-edges-rendered": edgeRenderPlan.culling ? edgeRenderPlan.stats.edgesRendered : void 0,
            "data-edges-considered": edgeRenderPlan.culling ? edgeRenderPlan.stats.edgesConsidered : void 0,
            tabIndex: 0,
            "data-wire-tie-mode": wireTieToolActive ? "true" : void 0,
            className: cn19(
              "relative overflow-auto rounded-md border bg-editor-canvas",
              showGrid && graphCanvasGridClassName,
              // Touch action (#179): where a one-finger drag on the empty canvas is a canvas gesture
              // (pan, marquee or tie stroke), the browser must not take it for native scrolling. A
              // read-only canvas, or one with neither pan nor marquee, leaves touch to the browser,
              // like the node drag surfaces do (#171).
              surfaceOwnsTouch && "touch-none",
              wireTieToolActive && "cursor-crosshair select-none"
            ),
            style: { height: typeof surfaceHeight === "number" ? `${surfaceHeight}px` : surfaceHeight },
            onPointerDown: gestures.handleSurfacePointerDown,
            onPointerMove: gestures.handlePointerMove,
            onPointerUp: gestures.handleSurfaceRelease,
            onPointerCancel: gestures.handleSurfaceGestureAbort,
            onLostPointerCapture: gestures.handleLostPointerCapture,
            onScroll: nodeScene.onSurfaceScroll,
            onMouseDown: gestures.handleSurfacePointerDown,
            onMouseMove: gestures.handlePointerMove,
            onMouseUp: gestures.handleSurfaceRelease,
            onMouseLeave: gestures.handleSurfaceGestureAbort,
            onDragOver: edgeDropEnabled ? edgeDrop.handleSurfaceDragOver : void 0,
            onDragLeave: edgeDropEnabled ? edgeDrop.handleSurfaceDragLeave : void 0,
            onDrop: edgeDropEnabled ? edgeDrop.handleSurfaceDrop : void 0,
            children: [
              showConnectionRejectionStatus ? /* @__PURE__ */ jsx29(GraphCanvasConnectionStatus, { connectionRejection: connections.connectionRejection }) : null,
              onWireTiesChange ? /* @__PURE__ */ jsx29(
                GraphCanvasAnnouncementStatus,
                {
                  "data-slot": "workflow-builder-wire-tie-status",
                  announcement: ties.wireTieStatus
                }
              ) : null,
              canEditAnnotations ? /* @__PURE__ */ jsx29(
                GraphCanvasAnnouncementStatus,
                {
                  "data-slot": "workflow-builder-annotation-status",
                  announcement: notes.annotationStatus
                }
              ) : null,
              edgeDropEnabled ? /* @__PURE__ */ jsx29(GraphCanvasEdgeDropStatus, { controller: interaction }) : null,
              traceResult ? /* @__PURE__ */ jsx29(
                GraphCanvasDependencyTraceBar,
                {
                  className: "absolute top-3 left-3 z-30",
                  description: traceDescription,
                  direction: traceDirection,
                  onDirectionChange: (direction) => changeDependencyTrace({ nodeIds: traceResult.rootNodeIds, direction }),
                  onClear: () => {
                    changeDependencyTrace(null);
                    surfaceRef.current?.focus({ preventScroll: true });
                  }
                }
              ) : null,
              finder.finderOpen ? /* @__PURE__ */ jsx29(
                GraphCanvasNodeFinder,
                {
                  className: "absolute top-3 right-3 z-30",
                  search: finder.searchNodes,
                  onChoose: finder.chooseFoundNode,
                  onClose: finder.closeFinder
                }
              ) : null,
              showGrid ? /* @__PURE__ */ jsx29(GraphCanvasGridSync, { controller: interaction, surfaceRef }) : null,
              /* @__PURE__ */ jsxs20(
                GraphCanvasViewportLayer,
                {
                  ref: viewportRef,
                  controller: interaction,
                  canvasSize,
                  "data-slot": "workflow-builder-viewport",
                  onFocus: (event) => {
                    const nodeId = event.target.closest(
                      "[data-slot='workflow-builder-node']"
                    )?.dataset.nodeId;
                    interaction.setFocusedNode(nodeId ?? null);
                  },
                  onBlur: (event) => {
                    const next = event.relatedTarget;
                    if (!next || !event.currentTarget.contains(next)) {
                      interaction.setFocusedNode(null);
                    }
                  },
                  className: "relative min-h-[52rem] min-w-[72rem] origin-top-left",
                  children: [
                    renderedGroupBounds.map((group) => {
                      const sourceGroup = groups.find((candidate) => candidate.id === group.groupId);
                      const selected = currentSelectedGroupIds.includes(group.groupId);
                      const card = collapseProjection?.groupById.get(group.groupId) ?? null;
                      const hasMenu = sourceGroup !== void 0 && (getGroupMenuItems?.(sourceGroup).length ?? 0) > 0;
                      return /* @__PURE__ */ jsx29(
                        GraphCanvasGroupFrame,
                        {
                          groupId: group.groupId,
                          label: sourceGroup?.label ?? group.groupId,
                          bounds: group.bounds,
                          collapsed: card,
                          menu: hasMenu ? {
                            open: contextMenu?.kind === "group" && contextMenu.open && contextMenu.target.id === group.groupId,
                            onOpen: (_trigger, input) => menus.openGroupMenu(
                              sourceGroup,
                              menus.getGroupMenuAnchor(group.groupId, input),
                              "trigger"
                            )
                          } : null,
                          frameMenuHandlers: hasMenu ? menus.getGroupFrameMenuHandlers(sourceGroup) : null,
                          titleContent: sourceGroup ? renderGroupTitle?.({
                            group: sourceGroup,
                            collapsed: card !== null,
                            selected,
                            readOnly
                          }) : void 0,
                          dependencyTrace: card && traceResult ? card.nodeIds.some((nodeId) => traceResult.nodes.has(nodeId)) ? "path" : "dimmed" : void 0,
                          selected,
                          detailLevel: canvasDetailLevel,
                          canToggle: !readOnly && onGroupCollapsedChange !== void 0,
                          onToggle: toggleGroupCollapsed,
                          onFramePointerDown: (event) => {
                            event.stopPropagation();
                            if (!gestures.acceptsPress(event)) {
                              return;
                            }
                            selectItem(
                              { type: "group", id: group.groupId },
                              getSelectionModeFromEvent(event)
                            );
                            if (hasMenu) {
                              menus.startMenuLongPress(
                                event,
                                (context) => menus.openGroupMenu(sourceGroup, context, "frame")
                              );
                            }
                            gestures.beginGroupDrag(event, group.nodeIds);
                          },
                          onFrameKeyDown: (event) => {
                            if (hasMenu && menus.handleGroupMenuKey(event, sourceGroup)) {
                              return;
                            }
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              selectItem({ type: "group", id: group.groupId });
                            }
                          }
                        },
                        group.groupId
                      );
                    }),
                    /* @__PURE__ */ jsxs20(
                      "svg",
                      {
                        "data-slot": "workflow-builder-edges",
                        "aria-label": "Workflow connections",
                        className: "pointer-events-none absolute inset-0 size-full overflow-visible",
                        children: [
                          /* @__PURE__ */ jsx29(
                            GraphCanvasEdgeLayer,
                            {
                              runtime,
                              readOnly,
                              canvasDetailLevel,
                              nodeScene,
                              edgeScene,
                              selection,
                              hoveredEdgeId: pins.hoveredEdgeId,
                              traceResult,
                              contextMenus: menus,
                              removeEdge: connections.removeEdge,
                              beginRewire: connectionGesture.beginRewire
                            }
                          ),
                          /* @__PURE__ */ jsx29(
                            GraphCanvasConnectionPreview,
                            {
                              controller: interaction,
                              nodeById,
                              portPoints: edgePortPoints,
                              layoutOptions
                            }
                          ),
                          edgeDropEnabled ? /* @__PURE__ */ jsx29(
                            GraphCanvasEdgeDropPreview,
                            {
                              controller: interaction,
                              getEdgeGeometry,
                              nodeById,
                              portPoints: edgePortPoints,
                              layoutOptions
                            }
                          ) : null,
                          canEditWireTies ? /* @__PURE__ */ jsx29(
                            GraphCanvasWireTieStrokePreview,
                            {
                              controller: interaction,
                              getCrossingCount: (stroke) => planGraphCanvasWireTieFromStroke(stroke, ties.getWireTieStrokeCandidates())?.edgeIds.length ?? 0
                            }
                          ) : null
                        ]
                      }
                    ),
                    renderedNodes.map((node) => /* @__PURE__ */ jsx29(
                      GraphCanvasNode,
                      {
                        node,
                        selected: currentSelectedNodeIds.includes(node.id),
                        hidden: hiddenNodeIdSet.has(node.id),
                        layer: node.id === currentSelectedNodeId ? nodeLayerIndex.size + 1 : nodeLayerIndex.get(node.id) ?? 0,
                        readOnly,
                        pendingConnection,
                        inputsConnectable: connectionDrag?.type === "new" || connectionDrag?.type === "rewire-target",
                        showPortColumnHeaders,
                        showNodeCategory,
                        getNodeWidth,
                        renderNodeBody,
                        getNodeBodyHeight,
                        renderMinimizedNodeContent,
                        renderPortContent,
                        getNodeMenuItems,
                        nodeMenuLabel,
                        renderNodeTitle,
                        renderNodeActions,
                        connectionTargets: connections.connectionTargets.get(node.id),
                        detailLevel: nodeDetailLevels.get(node.id) ?? canvasDetailLevel,
                        dependencyTrace: traceResult ? traceResult.nodes.get(node.id) ?? "dimmed" : void 0,
                        onNodeSelect: selection.selectNodeFromKeyboard,
                        onNodeMinimizedChange: onNodesChange ? changeNodeMinimized : void 0,
                        onStartConnection: connectionGesture.handleStartConnection,
                        onCompleteConnection: connectionGesture.completeConnection,
                        onInputPointerUp: connectionGesture.handleInputPointerUp,
                        onOutputPointerDown: connectionGesture.handleOutputPointerDown,
                        onOutputPointerUp: connectionGesture.handleOutputPointerUp,
                        onNodePointerDown: gestures.handleNodePointerDown
                      },
                      node.id
                    )),
                    renderedWireTies.map(({ tie, memberIds }) => {
                      const position = tie.id === draggedTieId && draggedTiePosition ? draggedTiePosition : tie;
                      return /* @__PURE__ */ jsx29(
                        GraphCanvasWireTieHandle,
                        {
                          tieId: tie.id,
                          x: position.x,
                          y: position.y,
                          memberCount: memberIds.length,
                          memberLabels: memberIds.map((edgeId) => {
                            const edge = tiedEdgeById.get(edgeId);
                            return edge ? describeEdgeEndpoints(edge, nodeById) : edgeId;
                          }),
                          dragging: tie.id === draggedTieId && draggedTiePosition !== null,
                          dimmed: traceResult !== null && !memberIds.some((edgeId) => traceResult.edges.has(edgeId)),
                          editable: canEditWireTies,
                          zIndex: nodeLayerIndex.size + 2,
                          onPointerDown: (event) => {
                            event.stopPropagation();
                            event.currentTarget.focus({ preventScroll: true });
                            if (!canEditWireTies || event.button !== 0 && event.button !== void 0) {
                              return;
                            }
                            ties.beginWireTieDrag(event, tie);
                          },
                          onMove: (dx, dy) => ties.commitWireTieChange({
                            type: "move",
                            tieId: tie.id,
                            x: tie.x + dx,
                            y: tie.y + dy
                          }),
                          onRemove: () => ties.removeWireTie(tie.id)
                        },
                        tie.id
                      );
                    }),
                    notes.renderedAnnotations.length > 0 ? /* @__PURE__ */ jsx29(
                      GraphCanvasAnnotationLayer,
                      {
                        controller: interaction,
                        annotations: notes.renderedAnnotations,
                        editable: canEditAnnotations,
                        iconOnly: notes.annotationsIconOnly,
                        editingId: notes.currentEditingAnnotationId,
                        zIndex: nodeLayerIndex.size + 1,
                        isDimmed: traceResult ? (annotation) => annotation.attachedTo?.type !== "node" || !traceResult.nodes.has(annotation.attachedTo.id) : void 0,
                        describeTarget: notes.describeAnnotationTarget,
                        getAttachCandidates: notes.getAnnotationAttachCandidates,
                        onEditingChange: notes.setEditingAnnotation,
                        onFocusChange: notes.setFocusedAnnotationId,
                        onPointerDown: notes.beginAnnotationDrag,
                        onChange: notes.changeAnnotation,
                        onRemove: notes.removeAnnotation
                      }
                    ) : null,
                    revealedEdge ? /* @__PURE__ */ jsx29(
                      GraphCanvasWireTieReveal,
                      {
                        edge: revealedEdge,
                        geometry: getEdgeGeometry(revealedEdge.id),
                        nodeById,
                        zIndex: nodeLayerIndex.size + 3
                      }
                    ) : null,
                    /* @__PURE__ */ jsx29(GraphCanvasMarqueeOverlay, { controller: interaction, zIndex: nodeLayerIndex.size + 2 }),
                    /* @__PURE__ */ jsx29(
                      GraphCanvasConnectionRejectionHint,
                      {
                        controller: interaction,
                        describe: connections.describeConnectionDragRejection,
                        zIndex: nodeLayerIndex.size + 3
                      }
                    ),
                    edgeDropEnabled ? /* @__PURE__ */ jsx29(GraphCanvasEdgeDropHint, { controller: interaction, zIndex: nodeLayerIndex.size + 3 }) : null
                  ]
                }
              ),
              renderPlan.culling ? /* @__PURE__ */ jsx29(
                "div",
                {
                  role: "status",
                  "aria-live": "polite",
                  "data-slot": "workflow-builder-render-status",
                  className: "pointer-events-none absolute bottom-3 left-3 rounded bg-background/80 px-2 py-0.5 text-xs text-muted-foreground",
                  children: `Showing ${renderPlan.stats.nodesRendered.toLocaleString("en-US")} of ${renderPlan.stats.totalNodes.toLocaleString("en-US")} nodes`
                }
              ) : null,
              showMiniMap ? /* @__PURE__ */ jsx29(
                GraphCanvasMiniMap,
                {
                  nodes: miniMapNodes,
                  edges: visibleEdges,
                  collapsedGroups: collapseProjection?.groups,
                  selectedGroupIds: currentSelectedGroupIds,
                  selectedNodeId: currentSelectedNodeId,
                  showPortColumnHeaders,
                  getNodeWidth,
                  layoutOptions,
                  className: "absolute right-3 bottom-3"
                }
              ) : null
            ]
          }
        )
      ]
    }
  );
}

// src/react/palette-model.ts
function createGraphWorkbenchPaletteCategoryGroups(templates) {
  const groups = [];
  for (const template of templates) {
    const categoryPath = getGraphWorkbenchPaletteCategoryPath(template);
    let level = groups;
    categoryPath.forEach((label, index) => {
      const id = categoryPath.slice(0, index + 1).join("");
      let group = level.find((candidate) => candidate.id === id);
      if (!group) {
        group = { id, label, templates: [], children: [] };
        level.push(group);
      }
      if (index === categoryPath.length - 1) {
        group.templates.push(template);
      } else {
        level = group.children;
      }
    });
  }
  return groups;
}
function getGraphWorkbenchPaletteCategoryPath(template) {
  const categoryPath = Array.isArray(template.categoryPath) ? template.categoryPath.flatMap((part) => {
    if (typeof part !== "string") {
      return [];
    }
    const segment = part.trim();
    return segment ? [segment] : [];
  }) : void 0;
  if (categoryPath && categoryPath.length > 0) {
    return categoryPath;
  }
  const category = template.category?.trim();
  if (!category) {
    return ["Uncategorized"];
  }
  const categorySegments = category.split(/[/>]/).map((part) => part.trim()).filter(Boolean);
  return categorySegments.length > 0 ? categorySegments : [category];
}
function getGraphWorkbenchPaletteTemplateSearchText(template) {
  const searchableValues = [
    template.id,
    template.label,
    template.description,
    template.kind,
    template.category,
    ...getGraphWorkbenchPaletteCategoryPath(template)
  ];
  return searchableValues.flatMap((value) => typeof value === "string" ? [value] : []).join("\n").toLowerCase();
}
function filterGraphWorkbenchPaletteTemplates(templates, searchValue) {
  const query = searchValue.trim().toLowerCase();
  if (!query) {
    return templates;
  }
  return templates.filter(
    (template) => getGraphWorkbenchPaletteTemplateSearchText(template).includes(query)
  );
}

// src/react/overlay-position.ts
var graphWorkbenchOverlayMargin = 12;
function clampGraphOverlayPosition(position, container, overlay, size) {
  const containerRect = container?.getBoundingClientRect();
  const overlayRect = overlay?.getBoundingClientRect();
  const width = size?.width ?? overlayRect?.width ?? 0;
  const height = size?.height ?? overlayRect?.height ?? 0;
  if (!containerRect || width <= 0 || height <= 0) {
    return position;
  }
  const minX = graphWorkbenchOverlayMargin;
  const minY = graphWorkbenchOverlayMargin;
  const maxX = Math.max(minX, containerRect.width - width - graphWorkbenchOverlayMargin);
  const maxY = Math.max(minY, containerRect.height - height - graphWorkbenchOverlayMargin);
  return {
    x: Math.min(Math.max(position.x, minX), maxX),
    y: Math.min(Math.max(position.y, minY), maxY)
  };
}
function getGraphOverlayMaxHeight(top) {
  return `calc(100% - ${Math.max(top, 0) + graphWorkbenchOverlayMargin}px)`;
}
function getGraphPalettePinnedStyle(placement) {
  const offset = "0.75rem";
  switch (placement) {
    case "top-right":
      return { right: offset, top: offset };
    case "bottom-left":
      return { bottom: offset, left: offset };
    case "bottom-right":
      return { bottom: offset, right: offset };
    case "top-left":
    default:
      return { left: offset, top: offset };
  }
}

// src/react/inspector-panel.tsx
import * as React33 from "react";
import { CheckIcon, ChevronDownIcon as ChevronDownIcon3, RotateCcwIcon } from "lucide-react";
import {
  Badge as Badge2,
  Button as Button3,
  Checkbox,
  EditorInspector,
  EditorInspectorContent,
  EditorInspectorFooter,
  EditorInspectorHeader,
  Input as Input2,
  SelectDropdown,
  Separator as Separator2,
  Slider,
  Textarea,
  cn as cn20
} from "@moritzbrantner/ui";

// src/react/exact-number-input.tsx
import { NumericInput } from "@moritzbrantner/ui";
import { jsx as jsx30 } from "react/jsx-runtime";
function ExactNumberInput({
  value,
  onValueChange,
  integer = false,
  clearable = false,
  step,
  smallStep,
  disabled,
  readOnly,
  onInput,
  ...props
}) {
  const currentValue = typeof value === "number" && Number.isFinite(value) ? value : null;
  return /* @__PURE__ */ jsx30(
    NumericInput,
    {
      ...props,
      value: currentValue,
      step,
      smallStep: smallStep ?? (integer ? step ?? 1 : void 0),
      disabled,
      readOnly,
      onValueChange: (nextValue) => {
        if (integer && !Number.isInteger(nextValue)) return;
        onValueChange(nextValue);
      },
      onInput: (event) => {
        onInput?.(event);
        if (clearable && !disabled && !readOnly && currentValue !== null && event.currentTarget.value.trim() === "") {
          onValueChange(null);
        }
      }
    }
  );
}

// src/react/inspector-panel.tsx
import { Fragment as Fragment8, jsx as jsx31, jsxs as jsxs21 } from "react/jsx-runtime";
function InspectorPanel({
  title = "Inspector",
  description,
  sections,
  fields,
  values,
  defaultValues,
  readOnly = false,
  validationMessages,
  onValuesChange,
  onApply,
  onReset,
  className,
  ...props
}) {
  const normalizedSections = React33.useMemo(
    () => sections?.length ? sections : [
      {
        id: "properties",
        title: "Properties",
        defaultOpen: true,
        fields: fields ?? []
      }
    ],
    [fields, sections]
  );
  const initialValues = React33.useMemo(
    () => ({
      ...collectInspectorFieldValues(normalizedSections),
      ...defaultValues
    }),
    [defaultValues, normalizedSections]
  );
  const [edited, setEdited] = React33.useState(() => ({
    base: initialValues,
    values: initialValues
  }));
  let internalValues = edited.values;
  if (!areInspectorValuesEqual(edited.base, initialValues)) {
    internalValues = rebaseInspectorValues(edited.values, edited.base, initialValues);
    setEdited({ base: initialValues, values: internalValues });
  }
  const currentValues = values ?? internalValues;
  const dirty = !areInspectorValuesEqual(currentValues, initialValues);
  const commitValue = (fieldId, value) => {
    const nextValues = { ...currentValues, [fieldId]: value };
    setEdited({ base: initialValues, values: nextValues });
    onValuesChange?.(nextValues, !areInspectorValuesEqual(nextValues, initialValues));
  };
  const resetValues = () => {
    setEdited({ base: initialValues, values: initialValues });
    onValuesChange?.(initialValues, false);
    onReset?.();
  };
  return /* @__PURE__ */ jsxs21(
    EditorInspector,
    {
      "data-slot": "inspector-panel",
      "data-read-only": readOnly ? "true" : void 0,
      className: cn20("min-h-[32rem] rounded-md border bg-card", className),
      ...props,
      children: [
        /* @__PURE__ */ jsx31(
          EditorInspectorHeader,
          {
            title,
            description,
            actions: dirty ? /* @__PURE__ */ jsx31(Badge2, { variant: "secondary", children: "Unsaved" }) : null
          }
        ),
        /* @__PURE__ */ jsx31(EditorInspectorContent, { className: "gap-3 py-3", children: normalizedSections.map((section) => /* @__PURE__ */ jsx31(
          InspectorPanelSection,
          {
            title: section.title,
            description: section.description,
            defaultOpen: section.defaultOpen ?? true,
            children: /* @__PURE__ */ jsx31(InspectorFieldGroup, { children: section.fields.map((field) => /* @__PURE__ */ jsx31(
              InspectorField,
              {
                field,
                value: currentValues[field.id],
                readOnly,
                validationMessage: validationMessages?.[field.id],
                onValueChange: (value) => commitValue(field.id, value)
              },
              field.id
            )) })
          },
          section.id
        )) }),
        /* @__PURE__ */ jsx31(EditorInspectorFooter, { className: "p-0", children: /* @__PURE__ */ jsx31(
          InspectorActions,
          {
            className: "border-t-0 px-[var(--ui-surface-padding-sm)] py-2",
            dirty,
            readOnly,
            onApply: () => onApply?.(currentValues),
            onReset: resetValues
          }
        ) })
      ]
    }
  );
}
function InspectorPanelSection({
  title,
  description,
  defaultOpen = true,
  children,
  className,
  ...props
}) {
  const [open, setOpen] = React33.useState(defaultOpen);
  return /* @__PURE__ */ jsxs21(
    "section",
    {
      "data-slot": "inspector-panel-section",
      "data-open": open ? "true" : void 0,
      className: cn20("rounded-md border bg-background", className),
      ...props,
      children: [
        /* @__PURE__ */ jsxs21(
          "button",
          {
            type: "button",
            className: "flex w-full items-center justify-between gap-2 p-3 text-left outline-none hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "aria-expanded": open,
            onClick: () => setOpen((value) => !value),
            children: [
              /* @__PURE__ */ jsxs21("span", { children: [
                /* @__PURE__ */ jsx31("span", { className: "block text-sm font-medium", children: title }),
                description ? /* @__PURE__ */ jsx31("span", { className: "block text-xs text-muted-foreground", children: description }) : null
              ] }),
              /* @__PURE__ */ jsx31(ChevronDownIcon3, { className: cn20("size-4 transition-transform", open && "rotate-180") })
            ]
          }
        ),
        open ? /* @__PURE__ */ jsxs21(Fragment8, { children: [
          /* @__PURE__ */ jsx31(Separator2, {}),
          /* @__PURE__ */ jsx31("div", { className: "p-3", children })
        ] }) : null
      ]
    }
  );
}
function InspectorFieldGroup({ className, ...props }) {
  return /* @__PURE__ */ jsx31("div", { "data-slot": "inspector-field-group", className: cn20("space-y-3", className), ...props });
}
function InspectorField({
  field,
  value,
  readOnly,
  validationMessage,
  onValueChange,
  className,
  ...props
}) {
  const disabled = readOnly || field.readOnly;
  return /* @__PURE__ */ jsxs21("div", { "data-slot": "inspector-field", className: cn20("space-y-1.5", className), ...props, children: [
    /* @__PURE__ */ jsx31(
      "label",
      {
        className: "block text-xs font-medium text-muted-foreground",
        htmlFor: `inspector-${field.id}`,
        children: field.label
      }
    ),
    /* @__PURE__ */ jsx31(
      InspectorFieldEditor,
      {
        field,
        value,
        disabled,
        onValueChange
      }
    ),
    field.description ? /* @__PURE__ */ jsx31("div", { className: "text-xs text-muted-foreground", children: field.description }) : null,
    validationMessage ? /* @__PURE__ */ jsx31("div", { className: "text-xs text-destructive", children: validationMessage }) : null
  ] });
}
function InspectorFieldEditor({
  field,
  value,
  disabled,
  onValueChange
}) {
  const id = `inspector-${field.id}`;
  if (field.type === "custom") {
    return /* @__PURE__ */ jsx31(Fragment8, { children: field.render?.(value, (nextValue) => !disabled && onValueChange?.(nextValue)) });
  }
  if (field.type === "boolean") {
    return /* @__PURE__ */ jsxs21("label", { className: "flex h-8 items-center gap-2 rounded-md border px-2 text-sm", children: [
      /* @__PURE__ */ jsx31(
        Checkbox,
        {
          id,
          checked: Boolean(value),
          disabled,
          onCheckedChange: (checked) => onValueChange?.(checked === true)
        }
      ),
      "Enabled"
    ] });
  }
  if (field.type === "select") {
    return /* @__PURE__ */ jsx31(
      SelectDropdown,
      {
        id,
        "aria-label": field.label,
        value: String(value ?? ""),
        disabled,
        onValueChange: (nextValue) => onValueChange?.(nextValue),
        options: (field.options ?? []).map((option) => ({
          label: option.label,
          value: String(option.value)
        }))
      }
    );
  }
  if (field.type === "slider") {
    const numericValue = readInspectorNumber(value);
    const min = field.min ?? 0;
    const max = field.max ?? 100;
    return /* @__PURE__ */ jsxs21("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsx31(
        Slider,
        {
          id: `${id}-slider`,
          "aria-label": field.label,
          value: [numericValue ?? min],
          min,
          max,
          step: field.step ?? 1,
          disabled,
          onValueChange: (values) => {
            const nextValue = values[0];
            if (nextValue !== void 0 && Number.isFinite(nextValue)) {
              onValueChange?.(nextValue);
            }
          }
        }
      ),
      /* @__PURE__ */ jsx31(
        ExactNumberInput,
        {
          id,
          "aria-label": `${field.label} value`,
          value: numericValue,
          min,
          max,
          step: field.step,
          integer: field.integer,
          disabled,
          className: "w-24 shrink-0",
          onValueChange: (nextValue) => onValueChange?.(nextValue ?? "")
        }
      )
    ] });
  }
  if (field.type === "number") {
    return /* @__PURE__ */ jsx31(
      ExactNumberInput,
      {
        id,
        "aria-label": field.label,
        value: readInspectorNumber(value),
        min: field.min,
        max: field.max,
        step: field.step,
        integer: field.integer,
        clearable: field.clearable,
        disabled,
        placeholder: field.placeholder,
        onValueChange: (nextValue) => onValueChange?.(nextValue ?? "")
      }
    );
  }
  if (field.type === "color") {
    return /* @__PURE__ */ jsxs21("div", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsx31(
        Input2,
        {
          id,
          "aria-label": field.label,
          type: "color",
          value: String(value || "#000000"),
          disabled,
          className: "h-8 w-12 shrink-0 p-1",
          onChange: (event) => onValueChange?.(event.currentTarget.value)
        }
      ),
      /* @__PURE__ */ jsx31(
        Input2,
        {
          "aria-label": `${field.label} color value`,
          value: String(value ?? ""),
          disabled,
          placeholder: field.placeholder ?? "#000000",
          className: "font-mono text-xs",
          onChange: (event) => onValueChange?.(event.currentTarget.value)
        }
      )
    ] });
  }
  if (field.type === "textarea" || field.type === "code") {
    return /* @__PURE__ */ jsx31(
      Textarea,
      {
        id,
        "aria-label": field.label,
        value: String(value ?? ""),
        disabled,
        placeholder: field.placeholder,
        className: cn20(field.type === "code" && "font-mono text-xs"),
        onChange: (event) => onValueChange?.(event.currentTarget.value)
      }
    );
  }
  if (field.type === "className") {
    return /* @__PURE__ */ jsx31(
      Textarea,
      {
        id,
        "aria-label": field.label,
        value: String(value ?? ""),
        disabled,
        placeholder: field.placeholder ?? "rounded-md border-border/60",
        className: "min-h-20 font-mono text-xs",
        onChange: (event) => onValueChange?.(event.currentTarget.value)
      }
    );
  }
  return /* @__PURE__ */ jsx31(
    Input2,
    {
      id,
      "aria-label": field.label,
      value: String(value ?? ""),
      disabled,
      placeholder: field.placeholder,
      onChange: (event) => onValueChange?.(event.currentTarget.value)
    }
  );
}
function InspectorActions({
  dirty,
  readOnly,
  onApply,
  onReset,
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxs21(
    "div",
    {
      "data-slot": "inspector-actions",
      className: cn20("flex items-center justify-end gap-2 border-t p-3", className),
      ...props,
      children: [
        /* @__PURE__ */ jsxs21(
          Button3,
          {
            type: "button",
            variant: "outline",
            size: "sm",
            disabled: readOnly || !dirty,
            onClick: onReset,
            children: [
              /* @__PURE__ */ jsx31(RotateCcwIcon, {}),
              "Reset"
            ]
          }
        ),
        /* @__PURE__ */ jsxs21(Button3, { type: "button", size: "sm", disabled: readOnly || !dirty, onClick: onApply, children: [
          /* @__PURE__ */ jsx31(CheckIcon, {}),
          "Apply"
        ] })
      ]
    }
  );
}
function readInspectorNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function collectInspectorFieldValues(sections) {
  return sections.reduce((values, section) => {
    for (const field of section.fields) {
      values[field.id] = field.value;
    }
    return values;
  }, {});
}
function areInspectorValuesEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}
function rebaseInspectorValues(values, previousBase, nextBase) {
  const rebased = { ...values };
  for (const fieldId of /* @__PURE__ */ new Set([...Object.keys(previousBase), ...Object.keys(nextBase)])) {
    if (!(fieldId in nextBase)) {
      delete rebased[fieldId];
    } else if (!(fieldId in previousBase) || JSON.stringify(previousBase[fieldId]) !== JSON.stringify(nextBase[fieldId])) {
      rebased[fieldId] = nextBase[fieldId];
    }
  }
  return rebased;
}

// src/react/workbench/commands.ts
import { createEditorDocumentIoCommands } from "@moenarch/editor-core/runtime";
function createGraphWorkbenchActions({
  actions,
  canPaste,
  canRedo,
  canUndo,
  hasSelection,
  layoutSelectionCount = 0,
  nodeSelectionCount,
  readOnly,
  runtime,
  selectedGroupCount,
  selectedEdgeCount = 0,
  selectedTiedEdgeCount = 0,
  collapsibleGroupCount = 0,
  expandableGroupCount = 0,
  alignItemCount = 0,
  annotationsEnabled = true
}) {
  const documentIoActions = createEditorDocumentIoCommands({
    runtime,
    export: {
      disabled: false,
      run: actions.exportJson
    },
    import: {
      disabled: readOnly,
      run: () => actions.importJson()
    },
    include: ["export", "import"],
    labels: {
      export: "Export JSON",
      import: "Import JSON"
    }
  });
  const documentIoWorkbenchActions = documentIoActions.map((command) => ({
    id: command.id === "export" ? "export-json" : "import-json",
    label: command.label,
    disabled: command.disabled,
    run() {
      if (!command.run) {
        return;
      }
      return command.run({
        altKey: false,
        ctrlKey: false,
        key: "",
        metaKey: false,
        shiftKey: false,
        target: null
      });
    }
  }));
  return [
    {
      id: "undo",
      label: "Undo",
      shortcut: getGraphEditorShortcutLabel("undo"),
      disabled: readOnly || !canUndo,
      run: actions.undo
    },
    {
      id: "redo",
      label: "Redo",
      shortcut: getGraphEditorShortcutLabel("redo"),
      disabled: readOnly || !canRedo,
      run: actions.redo
    },
    {
      id: "copy",
      label: "Copy",
      shortcut: getGraphEditorShortcutLabel("copy"),
      disabled: !hasSelection,
      run: actions.copySelection
    },
    {
      id: "paste",
      label: "Paste",
      shortcut: getGraphEditorShortcutLabel("paste"),
      disabled: readOnly || !canPaste,
      run: actions.pasteSelection
    },
    {
      id: "duplicate",
      label: "Duplicate",
      shortcut: getGraphEditorShortcutLabel("duplicate"),
      disabled: readOnly || nodeSelectionCount === 0,
      run: actions.duplicateSelection
    },
    {
      id: "delete",
      label: "Delete",
      shortcut: getGraphEditorShortcutLabel("delete"),
      destructive: true,
      disabled: readOnly || !hasSelection,
      run: actions.deleteSelection
    },
    {
      id: "select-all",
      label: "Select all",
      shortcut: getGraphEditorShortcutLabel("select-all"),
      disabled: false,
      run: actions.selectAll
    },
    {
      id: "fit-view",
      label: "Fit view",
      disabled: false,
      run: actions.fitView
    },
    {
      id: "auto-layout",
      label: layoutSelectionCount >= 2 ? "Arrange selection" : "Auto layout",
      disabled: readOnly,
      run: actions.autoLayout
    },
    ...documentIoWorkbenchActions,
    {
      id: "group-selection",
      label: "Group selection",
      disabled: readOnly || nodeSelectionCount < 1,
      run: actions.groupSelection
    },
    {
      id: "ungroup-selection",
      label: "Ungroup selection",
      disabled: readOnly || selectedGroupCount < 1,
      run: actions.ungroupSelection
    },
    {
      id: "tie-edges",
      label: "Tie connections",
      disabled: readOnly || selectedEdgeCount < 1,
      run: actions.tieSelection
    },
    {
      id: "untie-edges",
      label: "Untie connections",
      disabled: readOnly || selectedTiedEdgeCount < 1,
      run: actions.untieSelection
    },
    // Navigation (#161): available read-only; none of them edits the document.
    {
      id: "find-node",
      label: "Find node",
      shortcut: getGraphEditorShortcutLabel("find-node"),
      disabled: false,
      run: actions.findNode
    },
    {
      id: "trace-upstream",
      label: "Trace upstream",
      disabled: nodeSelectionCount === 0,
      run: () => actions.traceSelection("upstream")
    },
    {
      id: "trace-downstream",
      label: "Trace downstream",
      disabled: nodeSelectionCount === 0,
      run: () => actions.traceSelection("downstream")
    },
    {
      id: "collapse-groups",
      label: collapsibleGroupCount > 1 ? "Collapse groups" : "Collapse group",
      shortcut: getGraphEditorShortcutLabel("collapse-groups"),
      disabled: readOnly || collapsibleGroupCount < 1,
      run: actions.collapseSelection
    },
    {
      id: "expand-groups",
      label: expandableGroupCount > 1 ? "Expand groups" : "Expand group",
      shortcut: getGraphEditorShortcutLabel("expand-groups"),
      disabled: readOnly || expandableGroupCount < 1,
      run: actions.expandSelection
    },
    // Canvas notes (#218): beside the selected node or group, else in the middle of the view.
    {
      id: "add-note",
      label: "Add note",
      shortcut: getGraphEditorShortcutLabel("add-note"),
      disabled: readOnly || !annotationsEnabled,
      run: actions.addNote
    },
    // Align and distribute (#217): read-only canvases offer none of them.
    ...graphEditorAlignModes.map((mode) => ({
      id: mode,
      label: graphEditorAlignModeLabels[mode],
      shortcut: getGraphEditorShortcutLabel(mode) || void 0,
      disabled: readOnly || alignItemCount < getGraphEditorAlignMinimumItems(mode),
      run: () => actions.alignSelection(mode)
    }))
  ];
}
function createGraphWorkbenchHotkeyCommands(commands) {
  return commands.map((command) => ({
    disabled: command.disabled,
    hotkeys: graphEditorCommandShortcuts[command.id] ?? [],
    id: command.id,
    label: String(command.label ?? command.id),
    run: command.run
  }));
}

// src/react/workbench/connections.ts
import * as React34 from "react";
import { createUniqueEditorId } from "@moenarch/editor-core/entities";
function useGraphWorkbenchConnections({
  connectionValidationOptions,
  createEdge,
  connectDocument: customConnectDocument
}) {
  const getConnectionValidity = React34.useCallback(
    (sourceDocument, connection, options = {}) => validateGraphEditorConnection(
      sourceDocument,
      connection,
      createGraphWorkbenchConnectionValidationOptions(connectionValidationOptions, options)
    ),
    [connectionValidationOptions]
  );
  const connectDocument = React34.useCallback(
    (sourceDocument, connection, options = {}) => {
      const validity = getConnectionValidity(sourceDocument, connection, options);
      if (!validity.valid) {
        return { document: sourceDocument, connected: false };
      }
      if (customConnectDocument) {
        return customConnectDocument(sourceDocument, connection, validity);
      }
      const edge = createEdge?.(connection, { document: sourceDocument, validity }) ?? {
        id: createGraphWorkbenchEdgeId(sourceDocument, connection),
        ...connection
      };
      return {
        document: addGraphEditorEdge(sourceDocument, edge),
        connected: true
      };
    },
    [createEdge, customConnectDocument, getConnectionValidity]
  );
  return { getConnectionValidity, connectDocument };
}
function createGraphWorkbenchConnectionValidationOptions(options, overrides = {}) {
  return {
    ...options,
    ...overrides,
    arePortsCompatible: overrides.arePortsCompatible ?? options?.arePortsCompatible ?? haveCompatibleGraphCanvasPortTypes
  };
}
function getFirstValidGraphWorkbenchConnection(document2, sourceNodeId, targetNodeId, getConnectionValidity) {
  const sourceNode = document2.nodes.find((node) => node.id === sourceNodeId);
  const targetNode = document2.nodes.find((node) => node.id === targetNodeId);
  for (const sourcePort of sourceNode?.outputs ?? []) {
    for (const targetPort of targetNode?.inputs ?? []) {
      const connection = {
        sourceNodeId,
        sourcePortId: sourcePort.id,
        targetNodeId,
        targetPortId: targetPort.id
      };
      if (getConnectionValidity(document2, connection).valid) {
        return connection;
      }
    }
  }
  return null;
}
function createGraphWorkbenchEdgeId(document2, connection) {
  return createUniqueEditorId(
    `edge-${connection.sourceNodeId}-${connection.sourcePortId}-${connection.targetNodeId}-${connection.targetPortId}`,
    new Set(document2.edges.map((edge) => edge.id))
  );
}

// src/react/workbench/context-pad-position.ts
var graphWorkbenchContextPadFallbackSize = { width: 226, height: 50 };
function getInitialGraphWorkbenchContextPadContainerSize() {
  if (typeof window === "undefined") {
    return { width: 0, height: 0 };
  }
  return {
    width: window.visualViewport?.width ?? window.innerWidth,
    height: window.visualViewport?.height ?? window.innerHeight
  };
}
function updateGraphWorkbenchMeasuredSize(current, next) {
  if (Math.abs(current.width - next.width) < 0.5 && Math.abs(current.height - next.height) < 0.5) {
    return current;
  }
  return next;
}
function getGraphWorkbenchContextPadPosition({
  node,
  nodeSize,
  viewport,
  padSize,
  containerSize
}) {
  const gap = graphWorkbenchOverlayMargin;
  const nodeLeft = viewport.x + node.x * viewport.zoom;
  const nodeTop = viewport.y + node.y * viewport.zoom;
  const nodeRight = viewport.x + (node.x + nodeSize.width) * viewport.zoom;
  const nodeBottom = viewport.y + (node.y + nodeSize.height) * viewport.zoom;
  const right = { left: nodeRight + gap, top: nodeTop };
  if (fitsGraphWorkbenchContextPadHorizontally(right.left, padSize.width, containerSize.width)) {
    return clampGraphWorkbenchContextPadToContainer(right, padSize, containerSize);
  }
  const left = { left: nodeLeft - padSize.width - gap, top: nodeTop };
  if (fitsGraphWorkbenchContextPadHorizontally(left.left, padSize.width, containerSize.width)) {
    return clampGraphWorkbenchContextPadToContainer(left, padSize, containerSize);
  }
  const below = { left: nodeLeft, top: nodeBottom + gap };
  if (fitsGraphWorkbenchContextPadVertically(below.top, padSize.height, containerSize.height)) {
    return clampGraphWorkbenchContextPadToContainer(below, padSize, containerSize);
  }
  return clampGraphWorkbenchContextPadToContainer(
    { left: nodeLeft, top: nodeTop - padSize.height - gap },
    padSize,
    containerSize
  );
}
function fitsGraphWorkbenchContextPadHorizontally(left, width, containerWidth) {
  if (containerWidth <= 0) {
    return true;
  }
  return left >= graphWorkbenchOverlayMargin && left + width <= containerWidth - graphWorkbenchOverlayMargin;
}
function fitsGraphWorkbenchContextPadVertically(top, height, containerHeight) {
  if (containerHeight <= 0) {
    return true;
  }
  return top >= graphWorkbenchOverlayMargin && top + height <= containerHeight - graphWorkbenchOverlayMargin;
}
function clampGraphWorkbenchContextPadToContainer(position, padSize, containerSize) {
  if (containerSize.width <= 0 || containerSize.height <= 0) {
    return position;
  }
  const minLeft = graphWorkbenchOverlayMargin;
  const minTop = graphWorkbenchOverlayMargin;
  const maxLeft = Math.max(
    minLeft,
    containerSize.width - padSize.width - graphWorkbenchOverlayMargin
  );
  const maxTop = Math.max(
    minTop,
    containerSize.height - padSize.height - graphWorkbenchOverlayMargin
  );
  return {
    left: Math.min(Math.max(position.left, minLeft), maxLeft),
    top: Math.min(Math.max(position.top, minTop), maxTop)
  };
}

// src/react/workbench/document-helpers.ts
import { createUniqueEditorId as createUniqueEditorId2 } from "@moenarch/editor-core/entities";
import { createStableEditorJsonEquals } from "@moenarch/editor-core/json";
var emptySelection2 = { nodeIds: [], edgeIds: [] };
var graphWorkbenchJsonFileAccept = "application/json,.json";
var graphWorkbenchCanvasLayoutOptions = { showPortColumnHeaders: false };
function getGraphWorkbenchDocumentBounds(document2) {
  if (document2.nodes.length === 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }
  const boxes = document2.nodes.map((node) => {
    const size = getGraphEditorNodeSize(node);
    return {
      x: node.x,
      y: node.y,
      width: size.width,
      height: size.height
    };
  });
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxX = Math.max(...boxes.map((box) => box.x + box.width));
  const maxY = Math.max(...boxes.map((box) => box.y + box.height));
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  };
}
var graphWorkbenchDocumentsEqual = createStableEditorJsonEquals();
function normalizeGraphWorkbenchDocument(document2, normalizeDocument) {
  return normalizeDocument?.(document2) ?? normalizeGraphEditorDocument(document2, { mode: "repair" });
}
function selectionFromPasteResult(result) {
  const groupId = result.groupIds?.[0];
  const nodeId = result.nodeIds[0];
  const edgeId = result.edgeIds[0];
  return {
    nodeIds: result.nodeIds,
    edgeIds: result.edgeIds,
    ...result.groupIds?.length ? { groupIds: result.groupIds } : {},
    ...groupId ? { primary: { type: "group", id: groupId } } : nodeId ? { primary: { type: "node", id: nodeId } } : edgeId ? { primary: { type: "edge", id: edgeId } } : {}
  };
}
function createGraphWorkbenchDocumentOperation(document2, selection, history = true) {
  return {
    id: "graph.replace-document",
    label: "Update document",
    apply: () => document2,
    selectionAfter: selection,
    metadata: { graphEditor: { history } }
  };
}
function createGraphWorkbenchNodeId(baseId, document2) {
  return createUniqueEditorId2(baseId, new Set(document2.nodes.map((node) => node.id)));
}

// src/react/workbench/hotkeys.ts
import * as React35 from "react";
import {
  isEditorEditableTarget,
  matchesEditorHotkey
} from "@moenarch/editor-core/hotkeys";
function useGraphWorkbenchHotkeys({
  commands,
  disabled = false,
  allowEditableTargets = false,
  scopeRef
}) {
  React35.useEffect(() => {
    if (disabled || typeof document === "undefined") {
      return;
    }
    const scope = scopeRef?.current ?? null;
    const onKeyDown = (event) => {
      if (scope && !isGraphWorkbenchHotkeyInScope(scope, event)) {
        return;
      }
      if (!allowEditableTargets && isEditorEditableTarget(event.target)) {
        return;
      }
      const command = commands.find(
        (candidate) => !candidate.disabled && candidate.run && candidate.hotkeys?.some((hotkey) => matchesEditorHotkey(event, hotkey))
      );
      if (!command?.run) {
        return;
      }
      event.preventDefault();
      void command.run(event);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [allowEditableTargets, commands, disabled, scopeRef]);
}
function isGraphWorkbenchHotkeyInScope(scope, event) {
  const target = event.target;
  if (target instanceof Node && scope.contains(target)) {
    return true;
  }
  const activeElement = document.activeElement;
  return activeElement === document.body || Boolean(activeElement && scope.contains(activeElement));
}

// src/react/workbench/inspector-defaults.ts
function getDefaultNodeInspectorSections(node) {
  return [
    {
      id: "general",
      title: "General",
      defaultOpen: true,
      fields: [
        { id: "label", label: "Label", type: "text", value: node.label },
        {
          id: "description",
          label: "Description",
          type: "textarea",
          value: node.description ?? ""
        },
        { id: "kind", label: "Kind", type: "text", value: node.kind ?? "" },
        { id: "category", label: "Category", type: "text", value: node.category ?? "" }
      ]
    },
    {
      id: "presentation",
      title: "Presentation",
      fields: [
        { id: "tone", label: "Tone", type: "text", value: node.tone ?? "" },
        { id: "status", label: "Status", type: "text", value: node.status ?? "" },
        {
          id: "variant",
          label: "Variant",
          type: "select",
          value: node.variant ?? "default",
          options: [
            { label: "Default", value: "default" },
            { label: "Compact", value: "compact" }
          ]
        },
        { id: "minimized", label: "Minimized", type: "boolean", value: Boolean(node.minimized) }
      ]
    },
    {
      id: "data",
      title: "Data",
      defaultOpen: false,
      fields: [
        {
          id: "data",
          label: "Data",
          type: "code",
          readOnly: true,
          value: JSON.stringify(node.data ?? {}, null, 2)
        },
        {
          id: "metadata",
          label: "Metadata",
          type: "code",
          readOnly: true,
          value: JSON.stringify(node.metadata ?? {}, null, 2)
        }
      ]
    }
  ];
}
function getDefaultEdgeInspectorSections(edge) {
  return [
    {
      id: "connection",
      title: "Connection",
      defaultOpen: true,
      fields: [
        {
          id: "sourceNodeId",
          label: "Source node",
          type: "text",
          readOnly: true,
          value: edge.sourceNodeId
        },
        {
          id: "sourcePortId",
          label: "Source port",
          type: "text",
          readOnly: true,
          value: edge.sourcePortId
        },
        {
          id: "targetNodeId",
          label: "Target node",
          type: "text",
          readOnly: true,
          value: edge.targetNodeId
        },
        {
          id: "targetPortId",
          label: "Target port",
          type: "text",
          readOnly: true,
          value: edge.targetPortId
        }
      ]
    },
    {
      id: "presentation",
      title: "Presentation",
      fields: [
        { id: "status", label: "Status", type: "text", value: edge.status ?? "" },
        { id: "color", label: "Color", type: "color", value: edge.color ?? "#000000" }
      ]
    },
    {
      id: "data",
      title: "Data",
      defaultOpen: false,
      fields: [
        {
          id: "data",
          label: "Data",
          type: "code",
          readOnly: true,
          value: JSON.stringify(edge.data ?? {}, null, 2)
        },
        {
          id: "metadata",
          label: "Metadata",
          type: "code",
          readOnly: true,
          value: JSON.stringify(edge.metadata ?? {}, null, 2)
        }
      ]
    }
  ];
}
function getDefaultGroupInspectorSections(group) {
  return [
    {
      id: "general",
      title: "General",
      defaultOpen: true,
      fields: [
        { id: "label", label: "Label", type: "text", value: group.label },
        {
          // The collapse state (#162).
          id: "minimized",
          label: "Collapsed",
          type: "boolean",
          value: Boolean(group.minimized)
        }
      ]
    },
    {
      id: "members",
      title: "Members",
      defaultOpen: false,
      fields: [
        {
          id: "nodeIds",
          label: "Node IDs",
          type: "code",
          readOnly: true,
          value: JSON.stringify(group.nodeIds, null, 2)
        }
      ]
    }
  ];
}
function getDefaultNodeInspectorPatch(values) {
  const variant = values.variant === "compact" ? "compact" : "default";
  return {
    label: String(values.label ?? ""),
    description: optionalString(values.description),
    kind: optionalString(values.kind),
    category: optionalString(values.category),
    tone: optionalString(values.tone),
    status: optionalString(values.status),
    variant,
    minimized: Boolean(values.minimized)
  };
}
function getDefaultEdgeInspectorPatch(values) {
  return {
    status: optionalString(values.status),
    color: optionalString(values.color)
  };
}
function getDefaultGroupInspectorPatch(values) {
  return {
    label: String(values.label ?? ""),
    // Expanded groups carry no flag, so expanding saves like a never-collapsed group (#162).
    minimized: values.minimized ? true : void 0
  };
}
function optionalString(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text : void 0;
}

// src/react/workbench/components/useGraphWorkbenchController.tsx
import * as React47 from "react";

// src/react/workbench/action-error.ts
import * as React36 from "react";
function useGraphWorkbenchActionError(onActionError) {
  const [actionError, setActionError] = React36.useState(null);
  const actionErrorIdRef = React36.useRef(0);
  const clearActionError = React36.useCallback(() => {
    setActionError(null);
  }, []);
  const reportActionError = React36.useCallback(
    (code, error, fallbackMessage) => {
      const nextError = {
        id: `${code}-${++actionErrorIdRef.current}`,
        code,
        message: fallbackMessage,
        ...formatGraphWorkbenchActionErrorDetail(error)
      };
      setActionError(nextError);
      onActionError?.(nextError);
    },
    [onActionError]
  );
  return { actionError, clearActionError, reportActionError };
}
function formatGraphWorkbenchActionErrorDetail(error) {
  if (error === null || error === void 0) {
    return {};
  }
  if (error instanceof Error) {
    return { detail: error.message };
  }
  return { detail: String(error) };
}

// src/react/workbench/annotation-actions.ts
import * as React38 from "react";

// src/react/workbench/view-state.ts
import * as React37 from "react";
var graphWorkbenchDefaultZoom = 0.9;
function getGraphWorkbenchViewport(document2) {
  return document2.viewport ?? { x: 0, y: 0, zoom: graphWorkbenchDefaultZoom };
}
function useGraphWorkbenchViewState({
  showMiniMap,
  minZoom,
  maxZoom,
  onViewportChange,
  readLatest,
  dispatch
}) {
  const [showPalette, setShowPalette] = React37.useState(true);
  const [showInspector, setShowInspector] = React37.useState(true);
  const [internalShowMiniMap, setShowMiniMap] = React37.useState(showMiniMap);
  const [wireTieMode, setWireTieMode] = React37.useState(false);
  const [editingAnnotationId, setEditingAnnotationId] = React37.useState(null);
  const [nodeFinderOpen, setNodeFinderOpen] = React37.useState(false);
  const [dependencyTrace, setDependencyTrace] = React37.useState(
    null
  );
  React37.useEffect(() => {
    setShowMiniMap(showMiniMap);
  }, [showMiniMap]);
  const getViewportCenterPosition = React37.useCallback(() => {
    const viewport = getGraphWorkbenchViewport(readLatest().document);
    return {
      x: Math.round((240 - viewport.x) / Math.max(viewport.zoom, 0.1)),
      y: Math.round((180 - viewport.y) / Math.max(viewport.zoom, 0.1))
    };
  }, [readLatest]);
  const updateViewport = React37.useCallback(
    (viewport) => {
      dispatch(
        createGraphEditorUpdateViewportOperation(viewport, {
          history: false,
          selectionAfter: readLatest().selection
        })
      );
      onViewportChange?.(viewport);
    },
    [dispatch, onViewportChange, readLatest]
  );
  const viewportControlRef = React37.useRef(null);
  const fitView = React37.useCallback(() => {
    if (viewportControlRef.current) {
      viewportControlRef.current.fitView();
      return;
    }
    const bounds = getGraphWorkbenchDocumentBounds(readLatest().document);
    const viewport = {
      x: Math.round(48 - bounds.x * graphWorkbenchDefaultZoom),
      y: Math.round(48 - bounds.y * graphWorkbenchDefaultZoom),
      zoom: graphWorkbenchDefaultZoom
    };
    updateViewport(viewport);
  }, [readLatest, updateViewport]);
  const findNode = React37.useCallback(() => setNodeFinderOpen(true), []);
  const clearDependencyTrace = React37.useCallback(() => setDependencyTrace(null), []);
  const traceSelection = React37.useCallback(
    (direction) => {
      const { nodeIds } = readLatest().selection;
      if (nodeIds.length === 0) {
        return;
      }
      setDependencyTrace(
        (current) => current && current.direction === direction && current.nodeIds.length === nodeIds.length && current.nodeIds.every((nodeId, index) => nodeId === nodeIds[index]) ? null : { nodeIds: [...nodeIds], direction }
      );
    },
    [readLatest]
  );
  const setZoom = React37.useCallback(
    (zoom) => {
      if (viewportControlRef.current) {
        viewportControlRef.current.zoomTo(zoom);
        return;
      }
      const safeZoom = Math.min(Math.max(zoom, minZoom), maxZoom);
      const viewport = {
        ...readLatest().document.viewport ?? { x: 0, y: 0, zoom: 1 },
        zoom: safeZoom
      };
      updateViewport(viewport);
    },
    [maxZoom, minZoom, readLatest, updateViewport]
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
    wireTieMode
  };
}

// src/react/workbench/annotation-actions.ts
function useGraphWorkbenchAnnotationActions({
  readLatest,
  dispatch,
  readOnly,
  enableAnnotations,
  viewportControlRef,
  setEditingAnnotationId
}) {
  const changeAnnotations = React38.useCallback(
    (change) => {
      if (readOnly || !enableAnnotations) {
        return;
      }
      const { selection } = readLatest();
      dispatch(createGraphEditorAnnotationOperation(change, { selectionBefore: selection }));
    },
    [dispatch, enableAnnotations, readLatest, readOnly]
  );
  const addNote = React38.useCallback(() => {
    if (readOnly || !enableAnnotations) {
      return;
    }
    const { document: document2, selection } = readLatest();
    const primary = selection.primary;
    let target;
    let targetBounds;
    if (primary?.type === "node") {
      const node = document2.nodes.find((candidate) => candidate.id === primary.id);
      if (node) {
        target = { type: "node", id: node.id };
        targetBounds = {
          x: node.x,
          y: node.y,
          ...getGraphEditorNodeSize(node, graphWorkbenchCanvasLayoutOptions)
        };
      }
    } else if (primary?.type === "group") {
      const bounds = getGraphEditorGroupBounds(document2, (node) => ({
        x: node.x,
        y: node.y,
        ...getGraphEditorNodeSize(node, graphWorkbenchCanvasLayoutOptions)
      })).find((group) => group.groupId === primary.id)?.bounds;
      if (bounds) {
        target = { type: "group", id: primary.id };
        targetBounds = bounds;
      }
    }
    const viewport = getGraphWorkbenchViewport(document2);
    const zoom = Math.max(viewport.zoom, 0.1);
    const visibleBounds = viewportControlRef.current?.getVisibleBounds?.() ?? {
      x: -viewport.x / zoom,
      y: -viewport.y / zoom,
      width: 480 / zoom,
      height: 360 / zoom
    };
    const annotation = createGraphEditorAnnotation(document2.annotations, {
      ...target ? { target, targetBounds } : {},
      visibleBounds
    });
    dispatch(
      createGraphEditorAnnotationOperation(
        { type: "create", annotation },
        { selectionBefore: selection }
      )
    );
    setEditingAnnotationId(annotation.id);
  }, [dispatch, enableAnnotations, readLatest, readOnly]);
  return { addNote, changeAnnotations };
}

// src/react/workbench/arrange-actions.ts
import * as React39 from "react";
function useGraphWorkbenchArrangeActions({
  readLatest,
  dispatch,
  commitDocument,
  readOnly,
  layoutDocument,
  layoutOptions
}) {
  const autoLayout = React39.useCallback(() => {
    if (readOnly) {
      return;
    }
    const { document: document2, selection } = readLatest();
    const selectedNodeIds = getGraphWorkbenchLayoutSelectionNodeIds(document2, selection);
    const nodeIds = selectedNodeIds.length >= 2 ? selectedNodeIds : void 0;
    if (layoutDocument) {
      commitDocument(layoutDocument(document2, nodeIds ? { nodeIds } : void 0));
      return;
    }
    dispatch(
      createGraphEditorLayoutOperation({
        direction: "right",
        nodeSeparation: 80,
        rankSeparation: 120,
        ...layoutOptions,
        ...nodeIds ? { nodeIds } : {},
        selectionBefore: selection,
        selectionAfter: selection
      })
    );
  }, [commitDocument, dispatch, layoutDocument, layoutOptions, readLatest, readOnly]);
  const alignSelection = React39.useCallback(
    (mode) => {
      if (readOnly) {
        return;
      }
      const { document: document2, selection } = readLatest();
      const options = {
        nodeIds: selection.nodeIds,
        groupIds: selection.groupIds ?? [],
        pinnedNodeIds: layoutOptions?.pinnedNodeIds ?? [],
        // The geometry GraphCanvas draws the workbench with, so aligned edges line up on screen.
        layoutOptions: graphWorkbenchCanvasLayoutOptions
      };
      if (alignGraphEditorItems(document2, mode, options).changedNodeIds.length === 0) {
        return;
      }
      dispatch(
        createGraphEditorAlignOperation(mode, {
          ...options,
          selectionBefore: selection,
          selectionAfter: selection
        })
      );
    },
    [dispatch, layoutOptions?.pinnedNodeIds, readLatest, readOnly]
  );
  return { alignSelection, autoLayout };
}
function getGraphWorkbenchLayoutSelectionNodeIds(document2, selection) {
  const ids = new Set(selection.nodeIds);
  const groupIds = new Set(selection.groupIds ?? []);
  for (const group of document2.groups ?? []) {
    if (groupIds.has(group.id)) {
      group.nodeIds.forEach((nodeId) => ids.add(nodeId));
    }
  }
  return ids.size === 0 ? [] : document2.nodes.flatMap((node) => ids.has(node.id) ? [node.id] : []);
}

// src/react/workbench/clipboard.ts
import {
  readEditorClipboardJson,
  writeEditorClipboardJson
} from "@moenarch/editor-core/browser";
import * as React40 from "react";
function useGraphWorkbenchClipboard({
  readLatest,
  readOnly,
  copySelection: customCopySelection,
  pasteClipboardPayload,
  commitDocument,
  dispatch,
  clearActionError,
  reportActionError
}) {
  const [clipboardPayload, setClipboardPayload] = React40.useState(null);
  const clipboardPayloadRef = React40.useRef(null);
  const clipboardTextFallbackRef = React40.useRef({});
  const copySelection = React40.useCallback(async () => {
    try {
      const { document: document2, selection } = readLatest();
      const payload = customCopySelection?.(document2, selection) ?? copyGraphEditorSelection(document2, selection);
      clipboardPayloadRef.current = payload;
      setClipboardPayload(payload);
      if (isGraphWorkbenchEmptyClipboardPayload(payload) || typeof payload !== "object" && payload !== null) {
        clearActionError();
        return;
      }
      try {
        const copied = await writeEditorClipboardJson(payload, {
          fallback: clipboardTextFallbackRef.current
        });
        if (copied) {
          clearActionError();
        } else {
          reportActionError("copy-selection", "Clipboard write used fallback", "Copy failed");
        }
      } catch (error) {
        reportActionError("copy-selection", error, "Copy failed");
      }
    } catch (error) {
      reportActionError("copy-selection", error, "Copy failed");
    }
  }, [clearActionError, customCopySelection, readLatest, reportActionError]);
  const readClipboardPayload = React40.useCallback(async () => {
    const payload = await readEditorClipboardJson({
      fallback: clipboardTextFallbackRef.current
    });
    if (isGraphWorkbenchReadableClipboardPayload(payload, Boolean(pasteClipboardPayload))) {
      return payload;
    }
    return clipboardPayloadRef.current ?? clipboardPayload;
  }, [clipboardPayload, pasteClipboardPayload]);
  const pasteSelection = React40.useCallback(async () => {
    if (readOnly) {
      return;
    }
    try {
      const payload = await readClipboardPayload();
      if (!payload) {
        reportActionError("paste-selection", null, "Paste failed");
        return;
      }
      const { document: document2, selection } = readLatest();
      if (pasteClipboardPayload) {
        const result = pasteClipboardPayload(document2, payload);
        commitDocument(result.document, {
          selectionAfter: selectionFromPasteResult(result)
        });
        clearActionError();
        return;
      }
      dispatch(
        createGraphEditorPasteOperation(
          payload,
          { selectionBefore: selection }
        )
      );
      clearActionError();
    } catch (error) {
      reportActionError("paste-selection", error, "Paste failed");
    }
  }, [
    clearActionError,
    commitDocument,
    dispatch,
    pasteClipboardPayload,
    readClipboardPayload,
    readLatest,
    readOnly,
    reportActionError
  ]);
  return { clipboardPayload, copySelection, pasteSelection };
}
function isGraphWorkbenchEmptyClipboardPayload(payload) {
  if (!payload || typeof payload !== "object") {
    return true;
  }
  const candidate = payload;
  return Array.isArray(candidate.nodes) && Array.isArray(candidate.edges) && candidate.nodes.length === 0 && candidate.edges.length === 0 && (!Array.isArray(candidate.groups) || candidate.groups.length === 0);
}
function isGraphWorkbenchReadableClipboardPayload(payload, acceptsCustomPayload) {
  if (!payload || typeof payload !== "object") {
    return false;
  }
  return payload.format === graphEditorClipboardFormat || acceptsCustomPayload;
}

// src/react/workbench/document-file.ts
import { downloadEditorJson, readEditorJsonFile } from "@moenarch/editor-core/browser";
import * as React41 from "react";
function useGraphWorkbenchDocumentFile({
  readLatest,
  commitDocument,
  readOnly,
  onImportDocument,
  onExportDocument,
  normalizeDocument,
  clearActionError,
  reportActionError
}) {
  const exportJson = React41.useCallback(() => {
    const { document: document2 } = readLatest();
    onExportDocument?.(document2);
    if (onExportDocument || typeof document2 === "undefined" || typeof window === "undefined") {
      return;
    }
    downloadEditorJson(document2, { filename: "graph-editor-document.json" });
  }, [onExportDocument, readLatest]);
  const latestImportJsonRef = React41.useRef(null);
  const importJson = React41.useCallback(
    async (file) => {
      if (readOnly) {
        return;
      }
      if (!file) {
        const picked = await pickGraphWorkbenchJsonFile();
        if (picked) {
          await latestImportJsonRef.current?.(picked);
        }
        return;
      }
      try {
        const imported = onImportDocument ? await onImportDocument(file) : await readEditorJsonFile(file);
        const normalized = normalizeGraphWorkbenchDocument(imported, normalizeDocument);
        commitDocument(normalized, { selectionAfter: emptySelection2 });
        clearActionError();
      } catch (error) {
        reportActionError("import-json", error, "Import failed");
      }
    },
    [
      clearActionError,
      commitDocument,
      normalizeDocument,
      onImportDocument,
      readOnly,
      reportActionError
    ]
  );
  React41.useLayoutEffect(() => {
    latestImportJsonRef.current = importJson;
  }, [importJson]);
  return { exportJson, importJson };
}
function pickGraphWorkbenchJsonFile() {
  const ownerDocument = globalThis.document;
  if (!ownerDocument) {
    return Promise.resolve(void 0);
  }
  return new Promise((resolve) => {
    const input = ownerDocument.createElement("input");
    input.type = "file";
    input.accept = graphWorkbenchJsonFileAccept;
    input.addEventListener("change", () => resolve(input.files?.[0] ?? void 0), { once: true });
    input.addEventListener("cancel", () => resolve(void 0), { once: true });
    input.click();
  });
}

// src/react/workbench/group-actions.ts
import * as React42 from "react";
function useGraphWorkbenchGroupActions({
  readLatest,
  dispatch,
  commitDocument,
  commitSelection,
  readOnly,
  createGroup
}) {
  const groupSelection = React42.useCallback(() => {
    const { document: document2, selection } = readLatest();
    if (readOnly || selection.nodeIds.length < 1) {
      return;
    }
    if (createGroup) {
      const nextDocument = createGroup(document2, selection.nodeIds);
      const previousGroupIds = new Set((document2.groups ?? []).map((group2) => group2.id));
      const group = (nextDocument.groups ?? []).find(
        (candidate) => !previousGroupIds.has(candidate.id)
      );
      commitDocument(nextDocument, {
        selectionAfter: group ? {
          nodeIds: [],
          edgeIds: [],
          groupIds: [group.id],
          primary: { type: "group", id: group.id }
        } : selection
      });
      return;
    }
    dispatch(
      createGraphEditorCreateGroupOperation(selection.nodeIds, { selectionBefore: selection })
    );
  }, [commitDocument, createGroup, dispatch, readLatest, readOnly]);
  const ungroupSelection = React42.useCallback(() => {
    const { selection } = readLatest();
    if (readOnly || !selection.groupIds?.length) {
      return;
    }
    dispatch(
      createGraphEditorUngroupOperation(selection.groupIds, {
        selectionBefore: selection,
        selectionAfter: { nodeIds: selection.nodeIds, edgeIds: selection.edgeIds }
      })
    );
  }, [dispatch, readLatest, readOnly]);
  const setGroupsCollapsed = React42.useCallback(
    (groupIds, collapsed) => {
      if (readOnly || groupIds.length === 0) {
        return;
      }
      const { document: document2, selection } = readLatest();
      const nextDocument = setGraphEditorGroupsCollapsed(document2, groupIds, collapsed);
      if (nextDocument === document2) {
        return;
      }
      const selectionAfter = collapsed ? foldGraphEditorSelectionIntoCollapsedGroups(
        selection,
        getGraphEditorCollapsedGroupMembership(nextDocument)
      ) : selection;
      dispatch(
        createGraphEditorCollapseGroupsOperation(groupIds, collapsed, {
          selectionBefore: selection,
          selectionAfter
        })
      );
    },
    [dispatch, readLatest, readOnly]
  );
  const collapseSelection = React42.useCallback(() => {
    const { document: document2, selection } = readLatest();
    setGroupsCollapsed(getGraphEditorGroupCollapseTargets(document2, selection, true), true);
  }, [readLatest, setGroupsCollapsed]);
  const expandSelection = React42.useCallback(() => {
    const { document: document2, selection } = readLatest();
    setGroupsCollapsed(getGraphEditorGroupCollapseTargets(document2, selection, false), false);
  }, [readLatest, setGroupsCollapsed]);
  const revealNodes = React42.useCallback(
    (nodeIds) => {
      const { document: document2, selection } = readLatest();
      const nodeSelection = {
        nodeIds: [...nodeIds],
        edgeIds: [],
        ...nodeIds.length > 0 ? { primary: { type: "node", id: nodeIds.at(-1) } } : {}
      };
      const groupIds = getGraphEditorCollapsedGroupIdsForNodes(document2, nodeIds);
      if (readOnly || groupIds.length === 0) {
        commitSelection(nodeSelection);
        return;
      }
      dispatch(
        createGraphEditorCollapseGroupsOperation(groupIds, false, {
          selectionBefore: selection,
          selectionAfter: normalizeGraphEditorSelection(document2, nodeSelection)
        })
      );
    },
    [commitSelection, dispatch, readLatest, readOnly]
  );
  return {
    collapseSelection,
    expandSelection,
    groupSelection,
    revealNodes,
    setGroupsCollapsed,
    ungroupSelection
  };
}

// src/react/workbench/node-actions.ts
import * as React43 from "react";
function useGraphWorkbenchNodeActions({
  readLatest,
  dispatch,
  commitDocument,
  readOnly,
  filteredItems,
  getViewportCenterPosition,
  connectionValidationOptions,
  createEdge,
  connectDocument: customConnectDocument,
  normalizeDocument,
  duplicateSelection: customDuplicateSelection,
  removeSelection
}) {
  const addTemplateNode = React43.useCallback(
    (template, position = getViewportCenterPosition()) => {
      if (readOnly) {
        return;
      }
      const id = createGraphWorkbenchNodeId(template.id, readLatest().document);
      dispatch(
        createGraphEditorAddNodeOperation({
          template,
          id,
          position,
          selectionAfter: { nodeIds: [id], edgeIds: [], primary: { type: "node", id } }
        })
      );
    },
    [dispatch, getViewportCenterPosition, readLatest, readOnly]
  );
  const { getConnectionValidity, connectDocument } = useGraphWorkbenchConnections({
    connectionValidationOptions,
    createEdge,
    connectDocument: customConnectDocument
  });
  const appendTemplateNode = React43.useCallback(
    (template, sourceNodeId) => {
      if (readOnly) {
        return;
      }
      const { document: document2, selection } = readLatest();
      const selectedNodeId = selection.nodeIds.at(-1);
      const sourceNode = document2.nodes.find((node) => node.id === sourceNodeId) ?? document2.nodes.find((node) => node.id === selectedNodeId) ?? null;
      if (!sourceNode || !sourceNode.outputs?.length) {
        return;
      }
      const templates = template ? [template] : filteredItems;
      for (const candidateTemplate of templates) {
        if (!candidateTemplate.inputs?.length) {
          continue;
        }
        const id = createGraphWorkbenchNodeId(candidateTemplate.id, document2);
        const sourceSize = getGraphEditorNodeSize(sourceNode);
        const nextNode = {
          ...candidateTemplate,
          id,
          x: sourceNode.x + sourceSize.width + 120,
          y: sourceNode.y
        };
        const documentWithNode = normalizeGraphWorkbenchDocument(
          {
            ...document2,
            nodes: [...document2.nodes, nextNode]
          },
          normalizeDocument
        );
        const connection = getFirstValidGraphWorkbenchConnection(
          documentWithNode,
          sourceNode.id,
          nextNode.id,
          getConnectionValidity
        );
        if (!connection) {
          continue;
        }
        const result = connectDocument(documentWithNode, connection);
        if (!result.connected) {
          continue;
        }
        commitDocument(result.document, {
          selectionAfter: { nodeIds: [id], edgeIds: [], primary: { type: "node", id } }
        });
        return;
      }
    },
    [
      commitDocument,
      connectDocument,
      filteredItems,
      getConnectionValidity,
      normalizeDocument,
      readLatest,
      readOnly
    ]
  );
  const duplicateSelection = React43.useCallback(() => {
    const { document: document2, selection } = readLatest();
    if (readOnly || selection.nodeIds.length === 0) {
      return;
    }
    if (customDuplicateSelection) {
      const result = customDuplicateSelection(document2, selection);
      commitDocument(result.document, {
        selectionAfter: selectionFromPasteResult(result)
      });
      return;
    }
    dispatch(createGraphEditorDuplicateSelectionOperation(selection));
  }, [commitDocument, customDuplicateSelection, dispatch, readLatest, readOnly]);
  const deleteSelection = React43.useCallback(() => {
    if (readOnly) {
      return;
    }
    const { document: document2, selection } = readLatest();
    if (removeSelection) {
      commitDocument(removeSelection(document2, selection), { selectionAfter: emptySelection2 });
      return;
    }
    dispatch(createGraphEditorRemoveSelectionOperation(selection));
  }, [commitDocument, dispatch, readLatest, readOnly, removeSelection]);
  return { addTemplateNode, appendTemplateNode, deleteSelection, duplicateSelection };
}

// src/react/workbench/runtime-state.ts
import * as React45 from "react";

// src/react/workbench/latest-state.ts
import * as React44 from "react";
function useGraphWorkbenchLatestState(rendered) {
  const renderedRef = React44.useRef(rendered);
  renderedRef.current = rendered;
  const proposalRef = React44.useRef(null);
  const read = React44.useCallback(() => {
    const proposal = proposalRef.current;
    return proposal && proposal.base === renderedRef.current.runtime ? proposal.state : renderedRef.current;
  }, []);
  const propose = React44.useCallback((runtime) => {
    const document2 = runtime.document;
    const proposal = {
      base: renderedRef.current.runtime,
      state: {
        runtime,
        document: document2,
        selection: foldGraphEditorSelectionIntoCollapsedGroups(
          normalizeGraphEditorSelection(document2, runtime.selection),
          getGraphEditorCollapsedGroupMembership(document2)
        )
      }
    };
    proposalRef.current = proposal;
    queueGraphWorkbenchMicrotask(() => {
      if (proposalRef.current === proposal) {
        proposalRef.current = null;
      }
    });
  }, []);
  return { read, propose };
}
function queueGraphWorkbenchMicrotask(callback) {
  if (typeof queueMicrotask === "function") {
    queueMicrotask(callback);
    return;
  }
  void Promise.resolve().then(callback);
}

// src/react/workbench/runtime-state.ts
var emptyDocument = { nodes: [], edges: [] };
function useGraphWorkbenchRuntimeState({
  document: controlledDocument,
  runtime: controlledRuntime,
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds,
  readOnly,
  disableHistory,
  initialSelection,
  historyLimit,
  operationHistoryLimit,
  maxHistory,
  onDocumentChange,
  onSelectionStateChange,
  onRuntimeChange,
  connectionValidationOptions,
  normalizeDocument
}) {
  const [internalRuntime, setInternalRuntime] = React45.useState(
    () => createGraphEditorRuntime({
      initialDocument: controlledRuntime?.document ?? (controlledDocument && normalizeGraphWorkbenchDocument(controlledDocument, normalizeDocument)) ?? emptyDocument,
      initialSelection,
      historyLimit: historyLimit ?? maxHistory,
      operationHistoryLimit,
      disableHistory,
      connectionValidationOptions
    })
  );
  const hostRuntimeState = controlledRuntime ?? internalRuntime;
  const document2 = hostRuntimeState.document;
  const dragHistoryBaseRef = React45.useRef(null);
  const externalSelectionProvided = selectedNodeIds !== void 0 || selectedEdgeIds !== void 0 || selectedGroupIds !== void 0;
  const externalSelectionKey = externalSelectionProvided ? JSON.stringify([selectedNodeIds ?? [], selectedEdgeIds ?? [], selectedGroupIds ?? []]) : null;
  const externalSelection = React45.useMemo(() => {
    if (externalSelectionKey === null) {
      return null;
    }
    const [nodeIds, edgeIds, groupIds] = JSON.parse(externalSelectionKey);
    return { nodeIds, edgeIds, ...groupIds?.length ? { groupIds } : {} };
  }, [externalSelectionKey]);
  const selection = React45.useMemo(
    () => foldGraphEditorSelectionIntoCollapsedGroups(
      normalizeGraphEditorSelection(document2, externalSelection ?? hostRuntimeState.selection),
      getGraphEditorCollapsedGroupMembership(document2)
    ),
    [document2, externalSelection, hostRuntimeState.selection]
  );
  const runtimeState = React45.useMemo(
    () => externalSelection && !graphWorkbenchSelectionIdsEqual(hostRuntimeState.selection, selection) ? setGraphEditorRuntimeSelection(hostRuntimeState, selection) : hostRuntimeState,
    [externalSelection, hostRuntimeState, selection]
  );
  const hostDocument = React45.useMemo(
    () => controlledRuntime || !controlledDocument ? null : normalizeGraphWorkbenchDocument(controlledDocument, normalizeDocument),
    [controlledDocument, controlledRuntime, normalizeDocument]
  );
  const hostDocumentSyncRef = React45.useRef(null);
  React45.useEffect(() => {
    if (!hostDocument) {
      hostDocumentSyncRef.current = null;
      return;
    }
    const sync = hostDocumentSyncRef.current;
    if (sync?.source === hostDocument && sync.synced === internalRuntime.document) {
      return;
    }
    if (graphWorkbenchDocumentsEqual(internalRuntime.document, hostDocument)) {
      hostDocumentSyncRef.current = { source: hostDocument, synced: internalRuntime.document };
      return;
    }
    const nextRuntime = resetGraphEditorRuntime(internalRuntime, hostDocument, {
      selection: externalSelection ?? internalRuntime.selection
    });
    hostDocumentSyncRef.current = { source: hostDocument, synced: nextRuntime.document };
    setInternalRuntime(nextRuntime);
  }, [externalSelection, hostDocument, internalRuntime]);
  const { read: readLatest, propose: proposeRuntime } = useGraphWorkbenchLatestState({
    runtime: runtimeState,
    document: document2,
    selection
  });
  const commitSelection = React45.useCallback(
    (nextSelection) => {
      const { runtime } = readLatest();
      const normalized = normalizeGraphEditorSelection(runtime.document, nextSelection);
      const nextRuntime = setGraphEditorRuntimeSelection(runtime, normalized);
      proposeRuntime(nextRuntime);
      if (!externalSelectionProvided && !controlledRuntime) {
        setInternalRuntime(nextRuntime);
      }
      onRuntimeChange?.(nextRuntime);
      onSelectionStateChange?.(normalized);
    },
    [
      controlledRuntime,
      externalSelectionProvided,
      onRuntimeChange,
      onSelectionStateChange,
      proposeRuntime,
      readLatest
    ]
  );
  const commitRuntime = React45.useCallback(
    (nextRuntime) => {
      const { runtime: previousRuntime } = readLatest();
      proposeRuntime(nextRuntime);
      if (!controlledRuntime) {
        setInternalRuntime(nextRuntime);
      }
      onRuntimeChange?.(nextRuntime);
      if (nextRuntime.document !== previousRuntime.document) {
        onDocumentChange?.(nextRuntime.document);
      }
      if (nextRuntime.selection !== previousRuntime.selection) {
        onSelectionStateChange?.(nextRuntime.selection);
      }
    },
    [
      controlledRuntime,
      onDocumentChange,
      onRuntimeChange,
      onSelectionStateChange,
      proposeRuntime,
      readLatest
    ]
  );
  const dispatch = React45.useCallback(
    (operation, options = {}) => {
      commitRuntime(applyGraphEditorOperation(readLatest().runtime, operation, options));
    },
    [commitRuntime, readLatest]
  );
  const commitDocument = React45.useCallback(
    (nextDocument, options = {}) => {
      const { runtime: runtimeState2, document: document3, selection: selection2 } = readLatest();
      const normalizedDocument = normalizeGraphWorkbenchDocument(nextDocument, normalizeDocument);
      if (options.drag === "move") {
        dragHistoryBaseRef.current ??= document3;
        const nextRuntime = applyGraphEditorOperation(
          runtimeState2,
          createGraphWorkbenchDocumentOperation(
            normalizedDocument,
            options.selectionAfter ?? selection2,
            false
          )
        );
        commitRuntime(nextRuntime);
        return;
      }
      if (options.drag === "end" || dragHistoryBaseRef.current && options.drag === void 0 && options.history !== false) {
        const baseDocument = dragHistoryBaseRef.current;
        dragHistoryBaseRef.current = null;
        if (baseDocument && !graphWorkbenchDocumentsEqual(baseDocument, normalizedDocument)) {
          const baseRuntime = resetGraphEditorRuntime(runtimeState2, baseDocument, {
            selection: selection2,
            preserveOperationHistory: true
          });
          const nextRuntime = applyGraphEditorOperation(
            baseRuntime,
            createGraphWorkbenchDocumentOperation(
              normalizedDocument,
              options.selectionAfter ?? selection2,
              options.history !== false
            )
          );
          commitRuntime(nextRuntime);
          return;
        }
        commitRuntime(runtimeState2);
        return;
      }
      dispatch(
        createGraphWorkbenchDocumentOperation(
          normalizedDocument,
          options.selectionAfter ?? selection2,
          options.history !== false
        )
      );
    },
    [commitRuntime, dispatch, normalizeDocument, readLatest]
  );
  const undo = React45.useCallback(() => {
    const { runtime } = readLatest();
    if (readOnly || !runtime.canUndo) {
      return;
    }
    commitRuntime(undoGraphEditorRuntime(runtime));
  }, [commitRuntime, readLatest, readOnly]);
  const redo = React45.useCallback(() => {
    const { runtime } = readLatest();
    if (readOnly || !runtime.canRedo) {
      return;
    }
    commitRuntime(redoGraphEditorRuntime(runtime));
  }, [commitRuntime, readLatest, readOnly]);
  return {
    commitDocument,
    commitSelection,
    dispatch,
    document: document2,
    readLatest,
    redo,
    runtimeState,
    selection,
    undo
  };
}
function graphWorkbenchSelectionIdsEqual(left, right) {
  const sameIds = (a = [], b = []) => a.length === b.length && a.every((id, index) => id === b[index]);
  return sameIds(left.nodeIds, right.nodeIds) && sameIds(left.edgeIds, right.edgeIds) && sameIds(left.groupIds, right.groupIds);
}

// src/react/workbench/wire-tie-actions.ts
import * as React46 from "react";
function useGraphWorkbenchWireTieActions({
  readLatest,
  dispatch,
  readOnly
}) {
  const tieSelection = React46.useCallback(() => {
    const { document: document2, selection } = readLatest();
    if (readOnly || selection.edgeIds.length === 0) {
      return;
    }
    const nodeById = new Map(
      document2.nodes.map((node) => [node.id, node])
    );
    const selectedEdgeIds = new Set(selection.edgeIds);
    const plan = planGraphCanvasWireTieFromEndpoints(
      document2.edges.filter((edge) => selectedEdgeIds.has(edge.id)).map((edge) => ({
        id: edge.id,
        source: getWorkflowEdgeEndpointPoint(
          nodeById,
          edge,
          "source",
          void 0,
          graphWorkbenchCanvasLayoutOptions
        ),
        target: getWorkflowEdgeEndpointPoint(
          nodeById,
          edge,
          "target",
          void 0,
          graphWorkbenchCanvasLayoutOptions
        )
      }))
    );
    const change = plan ? planGraphEditorWireTieForEdges(document2.wireTies, plan.edgeIds, plan.position) : null;
    if (change) {
      dispatch(createGraphEditorWireTieOperation(change, { selectionBefore: selection }));
    }
  }, [dispatch, readLatest, readOnly]);
  const untieSelection = React46.useCallback(() => {
    const { selection } = readLatest();
    if (readOnly || selection.edgeIds.length === 0) {
      return;
    }
    dispatch(
      createGraphEditorWireTieOperation(
        { type: "untie", edgeIds: [...selection.edgeIds] },
        { selectionBefore: selection }
      )
    );
  }, [dispatch, readLatest, readOnly]);
  return { tieSelection, untieSelection };
}

// src/react/workbench/components/useGraphWorkbenchController.tsx
function useGraphWorkbenchController({
  document: controlledDocument,
  runtime: controlledRuntime,
  nodeTemplates = [],
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds,
  readOnly = false,
  showMiniMap = true,
  minZoom = 0.5,
  maxZoom = 1.75,
  disableHistory = false,
  initialSelection,
  historyLimit,
  operationHistoryLimit,
  maxHistory = 100,
  onDocumentChange,
  onSelectionStateChange,
  onViewportChange,
  onImportDocument,
  onExportDocument,
  onRuntimeChange,
  onActionError,
  onCommand,
  connectionValidationOptions,
  createEdge,
  connectDocument: customConnectDocument,
  normalizeDocument,
  layoutDocument,
  layoutOptions,
  copySelection: customCopySelection,
  pasteClipboardPayload,
  duplicateSelection: customDuplicateSelection,
  removeSelection,
  createGroup,
  commands: customCommands,
  enableAnnotations = true
}) {
  const { actionError, clearActionError, reportActionError } = useGraphWorkbenchActionError(onActionError);
  const {
    commitDocument,
    commitSelection,
    dispatch,
    document: document2,
    readLatest,
    redo,
    runtimeState,
    selection,
    undo
  } = useGraphWorkbenchRuntimeState({
    document: controlledDocument,
    runtime: controlledRuntime,
    selectedNodeIds,
    selectedEdgeIds,
    selectedGroupIds,
    readOnly,
    disableHistory,
    initialSelection,
    historyLimit,
    operationHistoryLimit,
    maxHistory,
    onDocumentChange,
    onSelectionStateChange,
    onRuntimeChange,
    connectionValidationOptions,
    normalizeDocument
  });
  const edits = { readLatest, dispatch, commitDocument, readOnly };
  const {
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
    wireTieMode
  } = useGraphWorkbenchViewState({
    showMiniMap,
    minZoom,
    maxZoom,
    onViewportChange,
    readLatest,
    dispatch
  });
  const [searchValue, setSearchValue] = React47.useState("");
  const filteredItems = React47.useMemo(
    () => filterGraphWorkbenchPaletteTemplates(nodeTemplates, searchValue),
    [nodeTemplates, searchValue]
  );
  const groups = React47.useMemo(
    () => createGraphWorkbenchPaletteCategoryGroups(filteredItems),
    [filteredItems]
  );
  const layoutSelectionNodeIds = React47.useMemo(
    () => getGraphWorkbenchLayoutSelectionNodeIds(document2, selection),
    [document2, selection]
  );
  const selectedNode = document2.nodes.find((node) => node.id === selection.nodeIds.at(-1));
  const selectedEdge = document2.edges.find((edge) => edge.id === selection.edgeIds.at(-1));
  const selectedGroup = (document2.groups ?? []).find(
    (group) => group.id === selection.groupIds?.at(-1)
  );
  const diagnostics = runtimeState.diagnostics;
  const selectedDiagnostics = React47.useMemo(
    () => diagnostics.filter(
      (diagnostic) => selectedNode && (diagnostic.nodeId === selectedNode.id || diagnostic.sourceNodeId === selectedNode.id || diagnostic.targetNodeId === selectedNode.id) || selectedEdge && diagnostic.edgeId === selectedEdge.id || selectedGroup && diagnostic.groupId === selectedGroup.id
    ),
    [diagnostics, selectedEdge, selectedGroup, selectedNode]
  );
  const { addTemplateNode, appendTemplateNode, deleteSelection, duplicateSelection } = useGraphWorkbenchNodeActions({
    ...edits,
    filteredItems,
    getViewportCenterPosition,
    connectionValidationOptions,
    createEdge,
    connectDocument: customConnectDocument,
    normalizeDocument,
    duplicateSelection: customDuplicateSelection,
    removeSelection
  });
  const { clipboardPayload, copySelection, pasteSelection } = useGraphWorkbenchClipboard({
    readLatest,
    readOnly,
    copySelection: customCopySelection,
    pasteClipboardPayload,
    commitDocument,
    dispatch,
    clearActionError,
    reportActionError
  });
  const { exportJson, importJson } = useGraphWorkbenchDocumentFile(
    {
      ...edits,
      onImportDocument,
      onExportDocument,
      normalizeDocument,
      clearActionError,
      reportActionError
    }
  );
  const {
    collapseSelection,
    expandSelection,
    groupSelection,
    revealNodes,
    setGroupsCollapsed,
    ungroupSelection
  } = useGraphWorkbenchGroupActions({
    ...edits,
    commitSelection,
    createGroup
  });
  const { tieSelection, untieSelection } = useGraphWorkbenchWireTieActions(edits);
  const { addNote, changeAnnotations } = useGraphWorkbenchAnnotationActions({
    ...edits,
    enableAnnotations,
    viewportControlRef,
    setEditingAnnotationId
  });
  const { alignSelection, autoLayout } = useGraphWorkbenchArrangeActions({ ...edits, layoutDocument, layoutOptions });
  const actionsRef = React47.useRef({});
  const runCommand = React47.useCallback(
    (commandId) => {
      onCommand?.(commandId);
      try {
        const result = actionsRef.current[commandId]?.();
        if (result instanceof Promise) {
          return result.catch((error) => {
            reportActionError("command", error, "Command failed");
          });
        }
        return result;
      } catch (error) {
        reportActionError("command", error, "Command failed");
      }
    },
    [onCommand, reportActionError]
  );
  const controller = React47.useMemo(() => {
    const controllerActions = {
      addTemplateNode,
      appendTemplateNode,
      deleteSelection,
      setSelection: commitSelection,
      updateDocument: commitDocument,
      undo,
      redo,
      copySelection,
      pasteSelection,
      duplicateSelection,
      selectAll() {
        const { document: document3 } = readLatest();
        commitSelection({
          nodeIds: document3.nodes.map((node) => node.id),
          edgeIds: [],
          primary: document3.nodes.at(-1) ? { type: "node", id: document3.nodes.at(-1).id } : void 0
        });
      },
      fitView,
      findNode,
      traceSelection,
      clearDependencyTrace,
      autoLayout,
      groupSelection,
      ungroupSelection,
      tieSelection,
      untieSelection,
      collapseSelection,
      expandSelection,
      setGroupsCollapsed,
      revealNodes,
      alignSelection,
      addNote,
      changeAnnotations,
      importJson,
      exportJson,
      runCommand
    };
    const tiedEdgeIds = getGraphEditorWireTieByEdgeId(document2.wireTies);
    const commands = createGraphWorkbenchActions({
      actions: controllerActions,
      canPaste: Boolean(clipboardPayload) || typeof navigator !== "undefined" && typeof navigator.clipboard?.readText === "function",
      canRedo: runtimeState.canRedo,
      canUndo: runtimeState.canUndo,
      hasSelection: selection.nodeIds.length > 0 || selection.edgeIds.length > 0,
      layoutSelectionCount: layoutSelectionNodeIds.length,
      nodeSelectionCount: selection.nodeIds.length,
      readOnly,
      runtime: runtimeState.runtime,
      selectedGroupCount: selection.groupIds?.length ?? 0,
      selectedEdgeCount: selection.edgeIds.length,
      selectedTiedEdgeCount: selection.edgeIds.filter((edgeId) => tiedEdgeIds.has(edgeId)).length,
      collapsibleGroupCount: getGraphEditorGroupCollapseTargets(document2, selection, true).length,
      expandableGroupCount: getGraphEditorGroupCollapseTargets(document2, selection, false).length,
      alignItemCount: getGraphEditorAlignItems(document2, selection).length,
      annotationsEnabled: enableAnnotations
    });
    const baseController = {
      runtime: runtimeState,
      dispatch,
      document: document2,
      readOnly,
      selection,
      selectedNode,
      selectedEdge,
      selectedGroup,
      diagnostics,
      selectedDiagnostics,
      history: {
        ...runtimeState.operationHistory,
        canUndo: runtimeState.canUndo,
        canRedo: runtimeState.canRedo
      },
      status: {
        actionError,
        clearActionError
      },
      palette: {
        groups,
        items: nodeTemplates,
        filteredItems,
        searchValue,
        setSearchValue
      },
      view: {
        showPalette,
        showInspector,
        showMiniMap: internalShowMiniMap,
        setShowPalette,
        setShowInspector,
        setShowMiniMap,
        minZoom,
        maxZoom,
        setZoom,
        viewportControlRef,
        wireTieMode,
        setWireTieMode,
        nodeFinderOpen,
        setNodeFinderOpen,
        dependencyTrace,
        setDependencyTrace,
        annotationsEnabled: enableAnnotations,
        editingAnnotationId,
        setEditingAnnotationId
      },
      actions: controllerActions,
      commands
    };
    const additionalCommands = typeof customCommands === "function" ? customCommands(baseController) : customCommands ?? [];
    return {
      ...baseController,
      commands: [...commands, ...additionalCommands]
    };
  }, [
    addTemplateNode,
    appendTemplateNode,
    actionError,
    alignSelection,
    autoLayout,
    clipboardPayload,
    clearActionError,
    collapseSelection,
    commitDocument,
    commitSelection,
    copySelection,
    deleteSelection,
    diagnostics,
    document2,
    duplicateSelection,
    expandSelection,
    exportJson,
    filteredItems,
    fitView,
    groupSelection,
    groups,
    importJson,
    internalShowMiniMap,
    layoutSelectionNodeIds,
    nodeTemplates,
    pasteSelection,
    readLatest,
    readOnly,
    redo,
    revealNodes,
    runCommand,
    searchValue,
    selectedDiagnostics,
    selectedEdge,
    selectedNode,
    selection,
    setGroupsCollapsed,
    dispatch,
    runtimeState,
    customCommands,
    maxZoom,
    minZoom,
    setZoom,
    showInspector,
    showPalette,
    selectedGroup,
    undo,
    ungroupSelection,
    tieSelection,
    untieSelection,
    wireTieMode,
    nodeFinderOpen,
    dependencyTrace,
    findNode,
    traceSelection,
    clearDependencyTrace,
    addNote,
    changeAnnotations,
    enableAnnotations,
    editingAnnotationId
  ]);
  React47.useLayoutEffect(() => {
    actionsRef.current = Object.fromEntries(
      controller.commands.map((command) => [command.id, command.run])
    );
  }, [controller.commands]);
  return controller;
}

// src/react/workbench/components/GraphWorkbench.tsx
import * as React51 from "react";
import {
  formatEditorShortcutLabel as formatEditorShortcutLabel3,
  isEditorEditableTarget as isEditorEditableTarget3,
  matchesEditorHotkey as matchesEditorHotkey3
} from "@moenarch/editor-core/hotkeys";
import {
  EditorPane,
  EditorPaneContent,
  EditorPaneHeader,
  EditorPaneLayout,
  EditorPaneMain,
  cn as cn22
} from "@moritzbrantner/ui";

// src/react/workbench/components/GraphWorkbenchCanvas.tsx
import { isEditorEditableTarget as isEditorEditableTarget2, matchesEditorHotkey as matchesEditorHotkey2 } from "@moenarch/editor-core/hotkeys";
import * as React49 from "react";

// src/react/workbench/components/GraphWorkbenchContextPad.tsx
import {
  ArrowLeftFromLineIcon as ArrowLeftFromLineIcon3,
  ArrowRightFromLineIcon as ArrowRightFromLineIcon3,
  ChevronsDownUpIcon,
  CopyIcon,
  GroupIcon,
  PlusIcon as PlusIcon2,
  Rows3Icon,
  StickyNoteIcon as StickyNoteIcon3,
  Trash2Icon as Trash2Icon2
} from "lucide-react";
import * as React48 from "react";

// src/react/workbench/components/GraphWorkbenchIconButton.tsx
import { Button as Button4 } from "@moritzbrantner/ui";
import { jsx as jsx32 } from "react/jsx-runtime";
function GraphWorkbenchIconButton({
  label,
  children,
  disabled,
  onClick
}) {
  return /* @__PURE__ */ jsx32(
    Button4,
    {
      type: "button",
      variant: "outline",
      size: "icon-sm",
      "aria-label": label,
      title: label,
      disabled,
      onClick,
      children
    }
  );
}

// src/react/workbench/components/GraphWorkbenchCommandButton.tsx
import { jsx as jsx33 } from "react/jsx-runtime";
function GraphWorkbenchCommandButton({
  controller,
  commandId,
  children
}) {
  const command = controller.commands.find((candidate) => candidate.id === commandId);
  return /* @__PURE__ */ jsx33(
    GraphWorkbenchIconButton,
    {
      label: String(command?.label ?? commandId),
      disabled: command?.disabled,
      onClick: () => void command?.run(),
      children
    }
  );
}

// src/react/workbench/components/GraphWorkbenchAlignMenu.tsx
import {
  Button as Button5,
  DropdownMenu as DropdownMenu5,
  DropdownMenuContent as DropdownMenuContent5,
  DropdownMenuItem as DropdownMenuItem5,
  DropdownMenuSeparator as DropdownMenuSeparator3,
  DropdownMenuShortcut as DropdownMenuShortcut2,
  DropdownMenuTrigger as DropdownMenuTrigger5,
  EditorToolbarButton
} from "@moritzbrantner/ui";
import {
  AlignCenterHorizontalIcon,
  AlignCenterVerticalIcon,
  AlignEndHorizontalIcon,
  AlignEndVerticalIcon,
  AlignHorizontalSpaceAroundIcon,
  AlignStartHorizontalIcon,
  AlignStartVerticalIcon,
  AlignVerticalSpaceAroundIcon
} from "lucide-react";
import { Fragment as Fragment9, jsx as jsx34, jsxs as jsxs22 } from "react/jsx-runtime";
var alignModeIcons = {
  "align-left": AlignStartVerticalIcon,
  "align-center-x": AlignCenterVerticalIcon,
  "align-right": AlignEndVerticalIcon,
  "align-top": AlignStartHorizontalIcon,
  "align-center-y": AlignCenterHorizontalIcon,
  "align-bottom": AlignEndHorizontalIcon,
  "distribute-horizontal": AlignHorizontalSpaceAroundIcon,
  "distribute-vertical": AlignVerticalSpaceAroundIcon
};
function GraphWorkbenchAlignMenu({ controller, variant }) {
  if (controller.readOnly) {
    return null;
  }
  const commands = graphEditorAlignModes.flatMap((mode) => {
    const command = controller.commands.find((candidate) => candidate.id === mode);
    return command ? [{ mode, command }] : [];
  });
  const label = "Align and distribute";
  const disabled = commands.every(({ command }) => command.disabled);
  const icon = /* @__PURE__ */ jsx34(AlignStartVerticalIcon, {});
  return /* @__PURE__ */ jsxs22(DropdownMenu5, { modal: false, children: [
    /* @__PURE__ */ jsx34(DropdownMenuTrigger5, { asChild: true, children: variant === "toolbar" ? /* @__PURE__ */ jsx34(
      EditorToolbarButton,
      {
        label,
        icon,
        disabled,
        "data-slot": "graph-workbench-align-menu-trigger"
      }
    ) : /* @__PURE__ */ jsx34(
      Button5,
      {
        type: "button",
        variant: "outline",
        size: "icon-sm",
        "aria-label": label,
        title: label,
        disabled,
        "data-slot": "graph-workbench-align-menu-trigger",
        children: icon
      }
    ) }),
    /* @__PURE__ */ jsx34(
      DropdownMenuContent5,
      {
        "data-slot": "graph-workbench-align-menu",
        align: "start",
        sideOffset: 6,
        className: "min-w-56",
        "aria-label": label,
        onKeyDown: (event) => event.stopPropagation(),
        children: commands.map(({ mode, command }) => {
          const Icon = alignModeIcons[mode];
          return /* @__PURE__ */ jsx34(MenuItemGroup, { separated: mode === "distribute-horizontal", children: /* @__PURE__ */ jsxs22(
            DropdownMenuItem5,
            {
              "data-align-mode": mode,
              "aria-keyshortcuts": command.keyShortcuts,
              disabled: command.disabled,
              onSelect: () => void command.run(),
              children: [
                /* @__PURE__ */ jsx34(Icon, { className: "size-4", "aria-hidden": "true" }),
                command.label,
                command.shortcut ? /* @__PURE__ */ jsx34(DropdownMenuShortcut2, { "aria-hidden": "true", children: command.shortcut }) : null
              ]
            }
          ) }, mode);
        })
      }
    )
  ] });
}
function MenuItemGroup({ separated, children }) {
  return /* @__PURE__ */ jsxs22(Fragment9, { children: [
    separated ? /* @__PURE__ */ jsx34(DropdownMenuSeparator3, {}) : null,
    children
  ] });
}

// src/react/workbench/components/GraphWorkbenchContextPad.tsx
import { jsx as jsx35, jsxs as jsxs23 } from "react/jsx-runtime";
function GraphWorkbenchContextPad({ controller }) {
  const padRef = React48.useRef(null);
  const [padSize, setPadSize] = React48.useState(graphWorkbenchContextPadFallbackSize);
  const [containerSize, setContainerSize] = React48.useState(
    () => getInitialGraphWorkbenchContextPadContainerSize()
  );
  const node = controller.selectedNode;
  React48.useLayoutEffect(() => {
    const pad = padRef.current;
    if (!pad) {
      return;
    }
    const container = pad.offsetParent instanceof HTMLElement ? pad.offsetParent : null;
    const measure = () => {
      const padRect = pad.getBoundingClientRect();
      const containerRect = container?.getBoundingClientRect();
      setPadSize(
        (current) => updateGraphWorkbenchMeasuredSize(current, {
          width: padRect.width || graphWorkbenchContextPadFallbackSize.width,
          height: padRect.height || graphWorkbenchContextPadFallbackSize.height
        })
      );
      if (containerRect) {
        setContainerSize(
          (current) => updateGraphWorkbenchMeasuredSize(current, {
            width: containerRect.width,
            height: containerRect.height
          })
        );
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(pad);
    if (container) {
      resizeObserver.observe(container);
    }
    return () => resizeObserver.disconnect();
  }, [node?.id]);
  if (!node) {
    return null;
  }
  const canAlign = controller.commands.some(
    (command) => command.id === "align-left" && !command.disabled
  );
  const viewport = controller.document.viewport ?? { x: 0, y: 0, zoom: 1 };
  const nodeSize = getGraphEditorNodeSize(node);
  const parent = padRef.current?.offsetParent;
  const position = getGraphWorkbenchContextPadPosition({
    node: { x: node.x, y: node.y },
    nodeSize,
    viewport,
    padSize,
    containerSize
  });
  const clampedPosition = clampGraphOverlayPosition(
    { x: position.left, y: position.top },
    parent instanceof HTMLElement ? parent : null,
    padRef.current,
    padSize
  );
  const style = { left: clampedPosition.x, top: clampedPosition.y };
  return /* @__PURE__ */ jsxs23(
    "div",
    {
      ref: padRef,
      "data-slot": "graph-workbench-context-pad",
      className: "absolute z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1 rounded-md border bg-popover p-1 text-popover-foreground shadow-sm",
      style,
      children: [
        /* @__PURE__ */ jsx35(
          GraphWorkbenchIconButton,
          {
            label: "Append node",
            disabled: controller.readOnly || controller.palette.filteredItems.length === 0,
            onClick: () => controller.actions.appendTemplateNode(void 0, node.id),
            children: /* @__PURE__ */ jsx35(PlusIcon2, {})
          }
        ),
        /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "duplicate", children: /* @__PURE__ */ jsx35(CopyIcon, {}) }),
        /* @__PURE__ */ jsx35(
          GraphWorkbenchIconButton,
          {
            label: node.minimized ? "Expand node" : "Minimize node",
            disabled: controller.readOnly,
            onClick: () => controller.actions.updateDocument(
              updateGraphEditorNode(controller.document, node.id, { minimized: !node.minimized })
            ),
            children: /* @__PURE__ */ jsx35(Rows3Icon, {})
          }
        ),
        /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "group-selection", children: /* @__PURE__ */ jsx35(GroupIcon, {}) }),
        controller.view.annotationsEnabled ? (
          // A note added from the pad is attached to this node (#218).
          /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "add-note", children: /* @__PURE__ */ jsx35(StickyNoteIcon3, {}) })
        ) : null,
        /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "trace-upstream", children: /* @__PURE__ */ jsx35(ArrowLeftFromLineIcon3, {}) }),
        /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "trace-downstream", children: /* @__PURE__ */ jsx35(ArrowRightFromLineIcon3, {}) }),
        /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "collapse-groups", children: /* @__PURE__ */ jsx35(ChevronsDownUpIcon, {}) }),
        canAlign ? /* @__PURE__ */ jsx35(GraphWorkbenchAlignMenu, { controller, variant: "pad" }) : null,
        /* @__PURE__ */ jsx35(GraphWorkbenchCommandButton, { controller, commandId: "delete", children: /* @__PURE__ */ jsx35(Trash2Icon2, {}) })
      ]
    }
  );
}

// src/react/workbench/components/GraphWorkbenchCanvas.tsx
import { jsx as jsx36, jsxs as jsxs24 } from "react/jsx-runtime";
function GraphWorkbenchCanvas({
  controller,
  hotkeys = graphEditorDefaultHotkeys,
  showMiniMap = true,
  onViewportChange,
  connectionValidationOptions,
  createEdge,
  connectDocument,
  onConnectionReject,
  getConnectionRejectionMessage,
  renderContextPad,
  renderCanvasOverlay,
  onCanvasContextMenuCapture,
  onCanvasDoubleClickCapture,
  onConnectionDrop,
  getNodeDropOnEdge,
  onNodeDropOnEdge,
  getEdgeMenuItems,
  getGroupMenuItems,
  groupMenuLabel,
  renderGroupTitle,
  surfaceGestures,
  semanticZoom,
  nodeFinder
}) {
  const containerRef = React49.useRef(null);
  const canvasNodes = controller.document.nodes;
  const canvasEdges = controller.document.edges;
  const canvasGroups = controller.document.groups ?? [];
  const updateCanvasNodes = (nodes, options) => {
    const nextNodes = nodes;
    controller.actions.updateDocument(
      followGraphEditorAttachmentsToNodes(
        { ...controller.document, nodes: nextNodes },
        controller.document.nodes
      ),
      options
    );
  };
  const updateCanvasEdges = (edges) => {
    controller.actions.updateDocument({
      ...controller.document,
      edges
    });
  };
  const handleConfiguredKeyDownCapture = (event) => {
    if (isEditorEditableTarget2(event.target) || isGraphCanvasWireTieKeyboardEvent(event) || // A focused note owns its arrows, Enter and Delete (#218).
    isGraphCanvasAnnotationKeyboardEvent(event) || // The node finder and the trace bar (#161) own their keys.
    isGraphCanvasChromeTarget(event.target) || // A portaled menu (node or Edge actions) owns its keys; Delete there deletes nothing.
    !(event.target instanceof Node && event.currentTarget.contains(event.target))) {
      return;
    }
    const nativeEvent = event.nativeEvent;
    if (matchesConfiguredHotkey(nativeEvent, "selection.clear", hotkeys)) {
      return;
    }
    const fineMoveDirection = getConfiguredDirection(nativeEvent, "move-fine", hotkeys);
    if (fineMoveDirection) {
      consumeKeyboardEvent(event);
      if (!controller.readOnly) {
        moveSelection(fineMoveDirection, 1);
      }
      return;
    }
    const moveDirection = getConfiguredDirection(nativeEvent, "move", hotkeys);
    if (moveDirection) {
      consumeKeyboardEvent(event);
      if (!controller.readOnly) {
        moveSelection(moveDirection, 10);
      }
      return;
    }
    if (getConfiguredDirection(nativeEvent, "navigate", hotkeys)) {
      return;
    }
    if (matchesConfiguredHotkey(nativeEvent, "delete", hotkeys)) {
      consumeKeyboardEvent(event);
      controller.actions.deleteSelection();
      return;
    }
    const command = controller.commands.find((candidate) => {
      if (candidate.disabled) {
        return false;
      }
      const commandHotkeys = hotkeys[candidate.id];
      return commandHotkeys?.some((hotkey) => matchesEditorHotkey2(nativeEvent, hotkey)) ?? false;
    });
    if (command) {
      consumeKeyboardEvent(event);
      void controller.actions.runCommand(command.id);
      return;
    }
    if (isLegacyGraphCanvasKeyboardEvent(nativeEvent)) {
      consumeKeyboardEvent(event);
    }
  };
  const moveSelection = (direction, distance) => {
    const delta = getGraphCanvasKeyboardNudgeDelta(direction, distance);
    const groupIds = new Set(controller.selection.groupIds ?? []);
    const nodeIds = new Set(controller.selection.nodeIds);
    for (const group of controller.document.groups ?? []) {
      if (groupIds.has(group.id)) {
        group.nodeIds.forEach((nodeId) => nodeIds.add(nodeId));
      }
    }
    const nextNodes = nudgeGraphCanvasNodes(canvasNodes, [...nodeIds], delta, /* @__PURE__ */ new Set());
    if (nextNodes !== canvasNodes) {
      updateCanvasNodes(nextNodes, {});
    }
  };
  return /* @__PURE__ */ jsxs24(
    "div",
    {
      ref: containerRef,
      className: "relative h-full min-h-0",
      onKeyDownCapture: handleConfiguredKeyDownCapture,
      onContextMenuCapture: (event) => onCanvasContextMenuCapture?.(event, controller),
      onDoubleClickCapture: (event) => onCanvasDoubleClickCapture?.(event, controller),
      onDragOver: (event) => {
        if (event.dataTransfer.types.includes("application/x-graph-workbench-template")) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }
      },
      onDrop: (event) => {
        const templateId = event.dataTransfer.getData("application/x-graph-workbench-template");
        const template = controller.palette.items.find((item) => item.id === templateId);
        if (!template) {
          return;
        }
        event.preventDefault();
        const surface = event.target?.closest(
          "[data-slot='workflow-builder-surface']"
        );
        const surfaceRect = surface?.getBoundingClientRect();
        const viewport = controller.document.viewport ?? { x: 0, y: 0, zoom: 1 };
        const fallback = { x: 80, y: 80 };
        const position = surfaceRect ? {
          x: Math.round((event.clientX - surfaceRect.left - viewport.x) / viewport.zoom),
          y: Math.round((event.clientY - surfaceRect.top - viewport.y) / viewport.zoom)
        } : fallback;
        controller.actions.addTemplateNode(template, position);
      },
      children: [
        /* @__PURE__ */ jsx36(
          GraphCanvas,
          {
            className: "h-full",
            surfaceHeight: "100%",
            nodes: canvasNodes,
            edges: canvasEdges,
            groups: canvasGroups,
            onGroupCollapsedChange: (groupId, collapsed) => controller.actions.setGroupsCollapsed([groupId], collapsed),
            wireTies: controller.document.wireTies,
            onWireTiesChange: (_wireTies, change) => controller.dispatch(
              createGraphEditorWireTieOperation(change)
            ),
            wireTieMode: controller.view.wireTieMode,
            onWireTieModeChange: controller.view.setWireTieMode,
            annotations: controller.document.annotations,
            enableAnnotations: controller.view.annotationsEnabled,
            onAnnotationsChange: (_annotations, change) => controller.actions.changeAnnotations(change),
            editingAnnotationId: controller.view.editingAnnotationId,
            onEditingAnnotationIdChange: controller.view.setEditingAnnotationId,
            readOnly: controller.readOnly,
            selectedNodeIds: controller.selection.nodeIds,
            selectedEdgeIds: controller.selection.edgeIds,
            selectedGroupIds: controller.selection.groupIds ?? [],
            getNodeDragGroupIds: (nodeId) => {
              const group = (controller.document.groups ?? []).find(
                (candidate) => candidate.nodeIds.includes(nodeId)
              );
              return group?.nodeIds ?? [nodeId];
            },
            onNodePointerSelect: (nodeId) => {
              const group = (controller.document.groups ?? []).find(
                (candidate) => candidate.nodeIds.includes(nodeId)
              );
              return group ? { type: "group", id: group.id } : void 0;
            },
            isCancelKeyboardEvent: (event) => matchesConfiguredHotkey(event.nativeEvent, "selection.clear", hotkeys),
            getKeyboardNavigationDirection: (event) => getConfiguredDirection(event.nativeEvent, "navigate", hotkeys),
            showMiniMap,
            surfaceGestures,
            semanticZoom,
            nodeFinder,
            nodeFinderOpen: controller.view.nodeFinderOpen,
            onNodeFinderOpenChange: controller.view.setNodeFinderOpen,
            dependencyTrace: controller.view.dependencyTrace,
            onDependencyTraceChange: controller.view.setDependencyTrace,
            showToolbar: false,
            showPortColumnHeaders: false,
            viewport: controller.document.viewport,
            viewportControlRef: controller.view.viewportControlRef,
            minZoom: controller.view.minZoom,
            maxZoom: controller.view.maxZoom,
            onViewportChange: (viewport) => {
              controller.dispatch(
                createGraphEditorUpdateViewportOperation(viewport, {
                  history: false
                })
              );
              onViewportChange?.(viewport);
            },
            onNodesChange: (nodes) => updateCanvasNodes(nodes, { history: false, drag: "move" }),
            onNodesChangeEnd: (nodes) => updateCanvasNodes(nodes, { drag: "end" }),
            onEdgesChange: updateCanvasEdges,
            isConnectionValid: (connection) => validateGraphEditorConnection(
              controller.document,
              connection,
              createGraphWorkbenchConnectionValidationOptions(connectionValidationOptions, {
                ignoreEdgeId: connection.ignoreEdgeId
              })
            ),
            onConnectionCreate: (connection) => {
              if (connectDocument) {
                const validity = validateGraphEditorConnection(
                  controller.document,
                  connection,
                  createGraphWorkbenchConnectionValidationOptions(connectionValidationOptions)
                );
                const result = connectDocument(controller.document, connection, validity);
                if (!result.connected) {
                  return false;
                }
                controller.actions.updateDocument(result.document, {
                  selectionAfter: result.edge ? {
                    nodeIds: [],
                    edgeIds: [result.edge.id],
                    primary: { type: "edge", id: result.edge.id }
                  } : { nodeIds: [], edgeIds: [] }
                });
                return true;
              }
              controller.dispatch(
                createGraphEditorAddEdgeOperation({
                  connection,
                  validationOptions: createGraphWorkbenchConnectionValidationOptions(
                    connectionValidationOptions
                  ),
                  createEdge: createEdge ? (nextConnection, context) => createEdge(nextConnection, {
                    document: context.document,
                    validity: context.validity
                  }) : void 0,
                  selectionAfter: { nodeIds: [], edgeIds: [] }
                })
              );
              return true;
            },
            onConnectionRewire: (edge, connection) => {
              controller.dispatch(
                createGraphEditorUpdateEdgeOperation(
                  edge.id,
                  connection,
                  {
                    selectionAfter: {
                      nodeIds: [],
                      edgeIds: [edge.id],
                      primary: { type: "edge", id: edge.id }
                    }
                  }
                )
              );
              return true;
            },
            onConnectionReject,
            onConnectionDrop: onConnectionDrop && ((drop) => onConnectionDrop(drop, controller)),
            getNodeDropOnEdge: getNodeDropOnEdge && ((input) => getNodeDropOnEdge(input, controller)),
            onNodeDropOnEdge: onNodeDropOnEdge && ((drop) => onNodeDropOnEdge(drop, controller)),
            getEdgeMenuItems: getEdgeMenuItems && ((edge) => getEdgeMenuItems(edge, controller)),
            getGroupMenuItems: getGroupMenuItems && ((group) => getGroupMenuItems(group, controller)),
            groupMenuLabel,
            renderGroupTitle: renderGroupTitle && ((context) => renderGroupTitle({ ...context, group: context.group }, controller)),
            getConnectionRejectionMessage,
            onConnectionDelete: (edge) => {
              controller.dispatch(
                createGraphEditorRemoveSelectionOperation({
                  nodeIds: [],
                  edgeIds: [edge.id],
                  primary: { type: "edge", id: edge.id }
                })
              );
            },
            onSelectionStateChange: controller.actions.setSelection
          }
        ),
        renderContextPad ? renderContextPad(controller) : /* @__PURE__ */ jsx36(GraphWorkbenchContextPad, { controller }),
        renderCanvasOverlay?.(controller, { containerRef })
      ]
    }
  );
}
var graphCanvasDirections = ["up", "right", "down", "left"];
function getConfiguredDirection(event, action, hotkeys) {
  return graphCanvasDirections.find(
    (direction) => hotkeys[`${action}.${direction}`].some((hotkey) => matchesEditorHotkey2(event, hotkey))
  ) ?? null;
}
function matchesConfiguredHotkey(event, id, hotkeys) {
  return hotkeys[id].some((hotkey) => matchesEditorHotkey2(event, hotkey));
}
function consumeKeyboardEvent(event) {
  event.preventDefault();
  event.stopPropagation();
}
function isLegacyGraphCanvasKeyboardEvent(event) {
  if (event.key === "Delete" || event.key === "Backspace" || event.key === "Escape") {
    return true;
  }
  if (!graphCanvasDirections.some((direction) => event.key === `Arrow${capitalize(direction)}`)) {
    return false;
  }
  if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
    return true;
  }
  return !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}
function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// src/react/workbench/components/GraphWorkbenchHotkeySettings.tsx
import {
  formatEditorShortcutLabel as formatEditorShortcutLabel2,
  formatEditorShortcutSpokenLabel,
  getEditorHotkeyFromKeyboardEvent,
  isEditorHotkeyValid
} from "@moenarch/editor-core/hotkeys";
import { jsx as jsx37, jsxs as jsxs25 } from "react/jsx-runtime";
var hotkeyGroups = ["Commands", "Navigation", "Movement"];
var modifierKeys2 = /* @__PURE__ */ new Set(["Alt", "Control", "Meta", "Shift"]);
var hotkeyLabels = new Map(
  graphEditorHotkeyDefinitions.map((definition) => [definition.id, definition.label])
);
function GraphWorkbenchHotkeySettings({
  hotkeys,
  overrides,
  onHotkeysChange,
  onResetHotkey,
  onResetAll
}) {
  return /* @__PURE__ */ jsxs25("details", { className: "mb-2 rounded-md border bg-background", children: [
    /* @__PURE__ */ jsx37("summary", { className: "cursor-pointer select-none px-3 py-2 text-sm font-medium", children: "Keyboard shortcuts" }),
    /* @__PURE__ */ jsxs25(
      "div",
      {
        className: "max-h-[28rem] overflow-auto border-t p-3",
        onKeyDown: (event) => event.stopPropagation(),
        children: [
          /* @__PURE__ */ jsxs25("div", { className: "mb-3 flex items-center justify-between gap-3", children: [
            /* @__PURE__ */ jsx37("p", { className: "text-xs text-muted-foreground", children: "Focus a shortcut field and press the keys you want to add. Remove every binding to disable an action." }),
            /* @__PURE__ */ jsx37(
              "button",
              {
                type: "button",
                className: "shrink-0 rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted",
                onClick: onResetAll,
                children: "Reset all"
              }
            )
          ] }),
          /* @__PURE__ */ jsx37("div", { className: "space-y-4", children: hotkeyGroups.map((group) => /* @__PURE__ */ jsxs25("section", { "aria-labelledby": `graph-hotkeys-${group.toLowerCase()}`, children: [
            /* @__PURE__ */ jsx37(
              "h3",
              {
                id: `graph-hotkeys-${group.toLowerCase()}`,
                className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
                children: group
              }
            ),
            /* @__PURE__ */ jsx37("div", { className: "divide-y rounded-md border", children: graphEditorHotkeyDefinitions.filter((definition) => definition.group === group).map((definition) => /* @__PURE__ */ jsx37(
              GraphWorkbenchHotkeyRow,
              {
                id: definition.id,
                label: definition.label,
                hotkeys,
                overridden: Object.prototype.hasOwnProperty.call(overrides, definition.id),
                onHotkeysChange,
                onResetHotkey
              },
              definition.id
            )) })
          ] }, group)) })
        ]
      }
    )
  ] });
}
function GraphWorkbenchHotkeyRow({
  id,
  label,
  hotkeys,
  overridden,
  onHotkeysChange,
  onResetHotkey
}) {
  const bindings = hotkeys[id];
  const conflicts = Array.from(
    new Set(bindings.flatMap((binding) => getGraphEditorHotkeyConflicts(id, binding, hotkeys)))
  );
  return /* @__PURE__ */ jsxs25("div", { className: "grid gap-2 p-2 md:grid-cols-[minmax(10rem,1fr)_minmax(12rem,2fr)_auto] md:items-start", children: [
    /* @__PURE__ */ jsxs25("div", { children: [
      /* @__PURE__ */ jsx37("div", { className: "text-sm font-medium", children: label }),
      /* @__PURE__ */ jsx37("code", { className: "text-[0.7rem] text-muted-foreground", children: id })
    ] }),
    /* @__PURE__ */ jsxs25("div", { children: [
      /* @__PURE__ */ jsx37("div", { className: "mb-1 flex min-h-7 flex-wrap items-center gap-1", children: bindings.length === 0 ? /* @__PURE__ */ jsx37("span", { className: "text-xs text-muted-foreground", children: "Unbound" }) : bindings.map((binding) => /* @__PURE__ */ jsxs25(
        "span",
        {
          className: "inline-flex items-center gap-1 rounded border px-1.5 py-0.5",
          children: [
            /* @__PURE__ */ jsx37("kbd", { className: "text-xs", children: formatEditorShortcutLabel2(binding) }),
            /* @__PURE__ */ jsx37(
              "button",
              {
                type: "button",
                className: "rounded px-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground",
                "aria-label": `Remove ${formatEditorShortcutSpokenLabel(binding)} from ${label}`,
                onClick: () => onHotkeysChange(
                  id,
                  bindings.filter((candidate) => candidate !== binding)
                ),
                children: "\xD7"
              }
            )
          ]
        },
        binding
      )) }),
      /* @__PURE__ */ jsx37(
        "input",
        {
          readOnly: true,
          "aria-label": `Add shortcut for ${label}`,
          className: "h-8 w-full rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring",
          placeholder: "Press shortcut to add",
          onKeyDown: (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (modifierKeys2.has(event.key)) {
              return;
            }
            const hotkey = getEditorHotkeyFromKeyboardEvent(event.nativeEvent);
            if (!isEditorHotkeyValid(hotkey) || bindings.includes(hotkey)) {
              return;
            }
            onHotkeysChange(id, [...bindings, hotkey]);
          }
        }
      ),
      conflicts.length > 0 ? /* @__PURE__ */ jsxs25("p", { role: "alert", className: "mt-1 text-xs text-destructive", children: [
        "Conflicts with",
        " ",
        conflicts.map((conflict) => hotkeyLabels.get(conflict) ?? conflict).join(", "),
        "."
      ] }) : null
    ] }),
    /* @__PURE__ */ jsx37(
      "button",
      {
        type: "button",
        className: "rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-50",
        disabled: !overridden,
        onClick: () => onResetHotkey(id),
        children: "Reset"
      }
    )
  ] });
}

// src/react/workbench/components/GraphWorkbenchInspector.tsx
import { jsx as jsx38 } from "react/jsx-runtime";
function GraphWorkbenchInspector({
  controller,
  inspectorSchema
}) {
  const node = controller.selectedNode;
  const edge = controller.selectedEdge;
  const group = controller.selectedGroup;
  const selection = node ?? edge ?? group;
  const title = node ? node.label : edge ? edge.id : group ? group.label : "No selection";
  const description = node ? node.kind ?? "Node" : edge ? `${edge.sourceNodeId}.${edge.sourcePortId} -> ${edge.targetNodeId}.${edge.targetPortId}` : group ? `${group.nodeIds.length} nodes` : "Select a node, group, or connection to edit its properties.";
  const sections = node ? inspectorSchema?.getNodeSections?.(node) ?? getDefaultNodeInspectorSections(node) : edge ? inspectorSchema?.getEdgeSections?.(edge) ?? getDefaultEdgeInspectorSections(edge) : group ? inspectorSchema?.getGroupSections?.(group) ?? getDefaultGroupInspectorSections(group) : [];
  return /* @__PURE__ */ jsx38(
    InspectorPanel,
    {
      className: "min-h-0 flex-1 rounded-none border-0 bg-transparent",
      title,
      description,
      sections,
      readOnly: controller.readOnly || !selection,
      validationMessages: Object.fromEntries(
        controller.selectedDiagnostics.map((diagnostic, index) => [
          index === 0 ? "label" : `diagnostic-${index}`,
          diagnostic.message
        ])
      ),
      onApply: (values) => {
        if (node) {
          const patch = inspectorSchema?.applyNodeValues?.(node, values) ?? getDefaultNodeInspectorPatch(values);
          controller.actions.updateDocument(
            updateGraphEditorNode(controller.document, node.id, patch)
          );
        }
        if (edge) {
          const patch = inspectorSchema?.applyEdgeValues?.(edge, values) ?? getDefaultEdgeInspectorPatch(values);
          controller.actions.updateDocument(
            updateGraphEditorEdge(controller.document, edge.id, patch)
          );
        }
        if (group) {
          const patch = inspectorSchema?.applyGroupValues?.(group, values) ?? getDefaultGroupInspectorPatch(values);
          controller.actions.updateDocument(
            updateGraphEditorGroup(controller.document, group.id, patch)
          );
        }
      }
    },
    selection ? `${node ? "node" : edge ? "edge" : "group"}:${selection.id}` : "empty"
  );
}

// src/react/workbench/components/GraphWorkbenchPalette.tsx
import { Input as Input3 } from "@moritzbrantner/ui";

// src/react/workbench/components/GraphWorkbenchPaletteGroup.tsx
import { Button as Button6 } from "@moritzbrantner/ui";
import { jsx as jsx39, jsxs as jsxs26 } from "react/jsx-runtime";
function GraphWorkbenchPaletteGroup({
  group,
  controller
}) {
  return /* @__PURE__ */ jsxs26("section", { children: [
    /* @__PURE__ */ jsx39("div", { className: "mb-1 text-xs font-semibold uppercase text-muted-foreground", children: group.label }),
    /* @__PURE__ */ jsx39("div", { className: "grid gap-1", children: group.templates.map((template) => /* @__PURE__ */ jsx39(
      Button6,
      {
        type: "button",
        variant: "outline",
        disabled: controller.readOnly,
        draggable: !controller.readOnly,
        onDragStart: (event) => {
          event.dataTransfer.setData("application/x-graph-workbench-template", template.id);
          event.dataTransfer.effectAllowed = "copy";
        },
        onClick: () => controller.actions.addTemplateNode(template),
        children: template.label
      },
      template.id
    )) }),
    group.children.map((child) => /* @__PURE__ */ jsx39(GraphWorkbenchPaletteGroup, { group: child, controller }, child.id))
  ] });
}

// src/react/workbench/components/GraphWorkbenchPalette.tsx
import { jsx as jsx40, jsxs as jsxs27 } from "react/jsx-runtime";
function GraphWorkbenchPalette({ controller }) {
  return /* @__PURE__ */ jsxs27("div", { "data-slot": "graph-workbench-palette", className: "min-h-0", children: [
    /* @__PURE__ */ jsx40(
      Input3,
      {
        value: controller.palette.searchValue,
        "aria-label": "Search nodes",
        placeholder: "Search nodes",
        onChange: (event) => controller.palette.setSearchValue(event.target.value)
      }
    ),
    /* @__PURE__ */ jsx40("div", { className: "mt-3 grid gap-3", onDragOver: (event) => event.preventDefault(), children: controller.palette.groups.length > 0 ? controller.palette.groups.map((group) => /* @__PURE__ */ jsx40(GraphWorkbenchPaletteGroup, { group, controller }, group.id)) : /* @__PURE__ */ jsx40("div", { className: "rounded-md border border-dashed p-3 text-sm text-muted-foreground", children: "No nodes match the current search." }) })
  ] });
}

// src/react/workbench/components/GraphWorkbenchToolbar.tsx
import {
  Badge as Badge3,
  EditorToolbar,
  EditorToolbarButton as EditorToolbarButton2,
  EditorToolbarGroup,
  Separator as Separator3,
  cn as cn21
} from "@moritzbrantner/ui";
import {
  ArrowLeftFromLineIcon as ArrowLeftFromLineIcon4,
  ArrowRightFromLineIcon as ArrowRightFromLineIcon4,
  ChevronsDownUpIcon as ChevronsDownUpIcon2,
  ChevronsUpDownIcon,
  ClipboardPasteIcon,
  CopyIcon as CopyIcon2,
  DownloadIcon,
  FileUpIcon,
  GroupIcon as GroupIcon2,
  MapIcon,
  Maximize2Icon as Maximize2Icon2,
  MinusIcon as MinusIcon2,
  NetworkIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PlusIcon as PlusIcon3,
  Redo2Icon,
  Rows3Icon as Rows3Icon2,
  SearchIcon as SearchIcon3,
  StickyNoteIcon as StickyNoteIcon4,
  Trash2Icon as Trash2Icon3,
  Undo2Icon,
  WorkflowIcon as WorkflowIcon2,
  XIcon as XIcon4,
  CableIcon,
  SplineIcon,
  UnlinkIcon as UnlinkIcon2
} from "lucide-react";
import * as React50 from "react";
import { Fragment as Fragment10, jsx as jsx41, jsxs as jsxs28 } from "react/jsx-runtime";
var GraphWorkbenchPaneIdsContext = React50.createContext(null);
function GraphWorkbenchToolbar({ controller }) {
  const importInputRef = React50.useRef(null);
  const paneIds = React50.useContext(GraphWorkbenchPaneIdsContext);
  const narrow = paneIds?.presentation === "overlay";
  const zoom = controller.document.viewport?.zoom ?? 1;
  const actionError = controller.status.actionError;
  const commandButton = (commandId, icon) => {
    const command = controller.commands.find((candidate) => candidate.id === commandId);
    return /* @__PURE__ */ jsx41(
      EditorToolbarButton2,
      {
        label: String(command?.label ?? commandId),
        icon,
        shortcut: command?.shortcut,
        "aria-keyshortcuts": command?.keyShortcuts,
        disabled: command?.disabled,
        onClick: () => void command?.run()
      }
    );
  };
  const traceButton = (direction, icon) => {
    const commandId = direction === "upstream" ? "trace-upstream" : "trace-downstream";
    const command = controller.commands.find((candidate) => candidate.id === commandId);
    const pressed = controller.view.dependencyTrace?.direction === direction;
    return /* @__PURE__ */ jsx41(
      EditorToolbarButton2,
      {
        label: String(command?.label ?? commandId),
        icon,
        shortcut: command?.shortcut,
        "aria-keyshortcuts": command?.keyShortcuts,
        pressed,
        disabled: !pressed && command?.disabled,
        onClick: () => pressed ? controller.actions.clearDependencyTrace() : void command?.run()
      }
    );
  };
  const miniMapButton = /* @__PURE__ */ jsx41(
    EditorToolbarButton2,
    {
      label: controller.view.showMiniMap ? "Hide minimap" : "Show minimap",
      icon: /* @__PURE__ */ jsx41(MapIcon, {}),
      onClick: () => controller.view.setShowMiniMap(!controller.view.showMiniMap)
    }
  );
  const viewGroup = /* @__PURE__ */ jsxs28(EditorToolbarGroup, { "aria-label": "View", children: [
    commandButton("auto-layout", /* @__PURE__ */ jsx41(NetworkIcon, {})),
    commandButton("fit-view", /* @__PURE__ */ jsx41(Maximize2Icon2, {})),
    /* @__PURE__ */ jsx41(
      EditorToolbarButton2,
      {
        label: "Zoom out",
        icon: /* @__PURE__ */ jsx41(MinusIcon2, {}),
        disabled: zoom <= controller.view.minZoom,
        onClick: () => controller.view.setZoom(zoom - 0.1)
      }
    ),
    /* @__PURE__ */ jsxs28("span", { className: "min-w-10 text-center text-xs text-muted-foreground [font-variant-numeric:tabular-nums]", children: [
      Math.round(zoom * 100),
      "%"
    ] }),
    /* @__PURE__ */ jsx41(
      EditorToolbarButton2,
      {
        label: "Zoom in",
        icon: /* @__PURE__ */ jsx41(PlusIcon3, {}),
        disabled: zoom >= controller.view.maxZoom,
        onClick: () => controller.view.setZoom(zoom + 0.1)
      }
    ),
    narrow ? miniMapButton : null
  ] });
  const panelsGroup = /* @__PURE__ */ jsxs28(EditorToolbarGroup, { "aria-label": "Panels", children: [
    /* @__PURE__ */ jsx41(
      EditorToolbarButton2,
      {
        label: controller.view.showPalette ? "Hide palette" : "Show palette",
        icon: /* @__PURE__ */ jsx41(PanelLeftIcon, {}),
        "aria-controls": paneIds?.palette,
        "aria-expanded": paneIds ? controller.view.showPalette : void 0,
        onClick: () => controller.view.setShowPalette(!controller.view.showPalette)
      }
    ),
    /* @__PURE__ */ jsx41(
      EditorToolbarButton2,
      {
        label: controller.view.showInspector ? "Hide inspector" : "Show inspector",
        icon: /* @__PURE__ */ jsx41(PanelRightIcon, {}),
        "aria-controls": paneIds?.inspector,
        "aria-expanded": paneIds ? controller.view.showInspector : void 0,
        onClick: () => controller.view.setShowInspector(!controller.view.showInspector)
      }
    ),
    narrow ? null : miniMapButton
  ] });
  return /* @__PURE__ */ jsxs28("div", { "data-slot": "graph-workbench-toolbar", className: "flex flex-wrap items-center gap-2", children: [
    /* @__PURE__ */ jsxs28("div", { className: "flex min-w-0 flex-1 items-center gap-2 text-sm font-medium", children: [
      /* @__PURE__ */ jsx41(WorkflowIcon2, { className: "size-4 shrink-0 text-muted-foreground", "aria-hidden": "true" }),
      /* @__PURE__ */ jsx41("span", { children: "Graph" }),
      /* @__PURE__ */ jsxs28(Badge3, { variant: "secondary", children: [
        controller.document.nodes.length,
        " nodes"
      ] }),
      controller.diagnostics.length > 0 ? /* @__PURE__ */ jsxs28(Badge3, { variant: "destructive", children: [
        controller.diagnostics.length,
        " issues"
      ] }) : null,
      actionError ? /* @__PURE__ */ jsxs28(
        "div",
        {
          role: "alert",
          className: "flex min-w-0 max-w-[18rem] items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive",
          children: [
            /* @__PURE__ */ jsx41("span", { className: "truncate", title: actionError.detail, children: actionError.message }),
            /* @__PURE__ */ jsx41(
              GraphWorkbenchIconButton,
              {
                label: "Dismiss error",
                onClick: controller.status.clearActionError,
                children: /* @__PURE__ */ jsx41(XIcon4, {})
              }
            )
          ]
        }
      ) : null
    ] }),
    /* @__PURE__ */ jsx41(
      "input",
      {
        ref: importInputRef,
        type: "file",
        accept: graphWorkbenchJsonFileAccept,
        className: "hidden",
        tabIndex: -1,
        onChange: (event) => {
          const file = event.currentTarget.files?.[0];
          void controller.actions.importJson(file);
          event.currentTarget.value = "";
        }
      }
    ),
    /* @__PURE__ */ jsxs28(
      EditorToolbar,
      {
        "aria-label": "Workbench commands",
        density: "compact",
        overflow: narrow ? "scroll" : "wrap",
        className: cn21(
          "min-w-0 border-0 bg-transparent p-0 shadow-none",
          narrow ? "w-full" : "w-auto"
        ),
        children: [
          narrow ? /* @__PURE__ */ jsxs28(Fragment10, { children: [
            panelsGroup,
            /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" }),
            viewGroup,
            /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" })
          ] }) : null,
          /* @__PURE__ */ jsxs28(EditorToolbarGroup, { "aria-label": "File", children: [
            /* @__PURE__ */ jsx41(
              EditorToolbarButton2,
              {
                label: "Import JSON",
                icon: /* @__PURE__ */ jsx41(FileUpIcon, {}),
                disabled: controller.readOnly,
                onClick: () => importInputRef.current?.click()
              }
            ),
            /* @__PURE__ */ jsx41(
              EditorToolbarButton2,
              {
                label: "Export JSON",
                icon: /* @__PURE__ */ jsx41(DownloadIcon, {}),
                onClick: controller.actions.exportJson
              }
            )
          ] }),
          /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" }),
          /* @__PURE__ */ jsxs28(EditorToolbarGroup, { "aria-label": "Edit", children: [
            commandButton("undo", /* @__PURE__ */ jsx41(Undo2Icon, {})),
            commandButton("redo", /* @__PURE__ */ jsx41(Redo2Icon, {})),
            commandButton("copy", /* @__PURE__ */ jsx41(CopyIcon2, {})),
            commandButton("paste", /* @__PURE__ */ jsx41(ClipboardPasteIcon, {})),
            commandButton("delete", /* @__PURE__ */ jsx41(Trash2Icon3, {})),
            commandButton("group-selection", /* @__PURE__ */ jsx41(GroupIcon2, {})),
            commandButton("ungroup-selection", /* @__PURE__ */ jsx41(Rows3Icon2, {})),
            commandButton("collapse-groups", /* @__PURE__ */ jsx41(ChevronsDownUpIcon2, {})),
            commandButton("expand-groups", /* @__PURE__ */ jsx41(ChevronsUpDownIcon, {}))
          ] }),
          /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" }),
          controller.readOnly ? null : /* @__PURE__ */ jsxs28(Fragment10, { children: [
            /* @__PURE__ */ jsx41(EditorToolbarGroup, { "aria-label": "Arrange", children: /* @__PURE__ */ jsx41(GraphWorkbenchAlignMenu, { controller, variant: "toolbar" }) }),
            /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" })
          ] }),
          /* @__PURE__ */ jsxs28(EditorToolbarGroup, { "aria-label": "Wire ties", children: [
            /* @__PURE__ */ jsx41(
              EditorToolbarButton2,
              {
                label: "Tie tool",
                icon: /* @__PURE__ */ jsx41(SplineIcon, {}),
                pressed: controller.view.wireTieMode,
                disabled: controller.readOnly,
                onClick: () => controller.view.setWireTieMode(!controller.view.wireTieMode)
              }
            ),
            commandButton("tie-edges", /* @__PURE__ */ jsx41(CableIcon, {})),
            commandButton("untie-edges", /* @__PURE__ */ jsx41(UnlinkIcon2, {}))
          ] }),
          /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" }),
          controller.view.annotationsEnabled ? /* @__PURE__ */ jsxs28(Fragment10, { children: [
            /* @__PURE__ */ jsx41(EditorToolbarGroup, { "aria-label": "Notes", children: commandButton("add-note", /* @__PURE__ */ jsx41(StickyNoteIcon4, {})) }),
            /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" })
          ] }) : null,
          /* @__PURE__ */ jsxs28(EditorToolbarGroup, { "aria-label": "Navigate", children: [
            commandButton("find-node", /* @__PURE__ */ jsx41(SearchIcon3, {})),
            traceButton("upstream", /* @__PURE__ */ jsx41(ArrowLeftFromLineIcon4, {})),
            traceButton("downstream", /* @__PURE__ */ jsx41(ArrowRightFromLineIcon4, {}))
          ] }),
          /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" }),
          narrow ? null : /* @__PURE__ */ jsxs28(Fragment10, { children: [
            viewGroup,
            /* @__PURE__ */ jsx41(Separator3, { orientation: "vertical", className: "h-6" }),
            panelsGroup
          ] })
        ]
      }
    )
  ] });
}

// src/react/workbench/components/GraphWorkbench.tsx
import { jsx as jsx42, jsxs as jsxs29 } from "react/jsx-runtime";
function GraphWorkbench(props) {
  const {
    className,
    showMiniMap = true,
    inspectorSchema,
    onViewportChange,
    connectionValidationOptions,
    createEdge,
    connectDocument,
    onConnectionReject,
    getConnectionRejectionMessage,
    renderToolbar,
    renderPalette,
    renderInspector,
    renderContextPad,
    renderCanvasOverlay,
    onCanvasContextMenuCapture,
    onCanvasDoubleClickCapture,
    onConnectionDrop,
    getNodeDropOnEdge,
    onNodeDropOnEdge,
    getEdgeMenuItems,
    getGroupMenuItems,
    groupMenuLabel,
    renderGroupTitle,
    surfaceGestures,
    semanticZoom,
    nodeFinder,
    hotkeys: controlledHotkeys,
    defaultHotkeys = {},
    onHotkeysChange
  } = props;
  const controller = useGraphWorkbenchController(props);
  const [internalHotkeyOverrides, setInternalHotkeyOverrides] = React51.useState(() => ({ ...defaultHotkeys }));
  const hotkeyOverrides = controlledHotkeys ?? internalHotkeyOverrides;
  const resolvedHotkeys = React51.useMemo(
    () => resolveGraphEditorHotkeys(hotkeyOverrides),
    [hotkeyOverrides]
  );
  const workbenchRef = React51.useRef(null);
  const commitHotkeyOverrides = React51.useCallback(
    (next) => {
      if (controlledHotkeys === void 0) {
        setInternalHotkeyOverrides(next);
      }
      onHotkeysChange?.(next);
    },
    [controlledHotkeys, onHotkeysChange]
  );
  const setHotkeyBindings = React51.useCallback(
    (id, bindings) => {
      commitHotkeyOverrides({ ...hotkeyOverrides, [id]: [...bindings] });
    },
    [commitHotkeyOverrides, hotkeyOverrides]
  );
  const resetHotkey = React51.useCallback(
    (id) => {
      const next = { ...hotkeyOverrides };
      delete next[id];
      commitHotkeyOverrides(next);
    },
    [commitHotkeyOverrides, hotkeyOverrides]
  );
  const resetAllHotkeys = React51.useCallback(() => {
    commitHotkeyOverrides({});
  }, [commitHotkeyOverrides]);
  const [presentation, setPresentation] = React51.useState("docked");
  const [paletteDrawerOpen, setPaletteDrawerOpen] = React51.useState(false);
  const [inspectorDrawerOpen, setInspectorDrawerOpen] = React51.useState(false);
  const overlay = presentation === "overlay";
  const showRails = !overlay || Boolean(renderToolbar);
  const paneIdPrefix = React51.useId().replaceAll(":", "");
  const paneIds = React51.useMemo(
    () => ({
      palette: `graph-workbench-${paneIdPrefix}-palette`,
      inspector: `graph-workbench-${paneIdPrefix}-inspector`,
      presentation
    }),
    [paneIdPrefix, presentation]
  );
  const handlePresentationChange = React51.useCallback((next) => {
    setPresentation(next);
    setPaletteDrawerOpen(false);
    setInspectorDrawerOpen(false);
  }, []);
  const configuredController = React51.useMemo(
    () => ({
      ...controller,
      view: overlay ? {
        ...controller.view,
        showPalette: paletteDrawerOpen,
        showInspector: inspectorDrawerOpen,
        setShowPalette: setPaletteDrawerOpen,
        setShowInspector: setInspectorDrawerOpen
      } : controller.view,
      commands: controller.commands.map((command) => {
        const bindings = resolvedHotkeys[command.id];
        return bindings ? {
          ...command,
          shortcut: formatEditorShortcutLabel3(bindings[0] ?? ""),
          keyShortcuts: toAriaKeyShortcuts(bindings)
        } : command;
      })
    }),
    [controller, inspectorDrawerOpen, overlay, paletteDrawerOpen, resolvedHotkeys]
  );
  const paletteController = React51.useMemo(
    () => overlay ? {
      ...configuredController,
      actions: {
        ...configuredController.actions,
        addTemplateNode: (template, position) => {
          configuredController.actions.addTemplateNode(template, position);
          setPaletteDrawerOpen(false);
        }
      }
    } : configuredController,
    [configuredController, overlay]
  );
  const liveController = useLiveGraphWorkbenchController(configuredController);
  const livePaletteController = useLiveGraphWorkbenchController(paletteController);
  const hotkeyCommands = React51.useMemo(
    () => createGraphWorkbenchHotkeyCommands(configuredController.commands).map((command) => ({
      ...command,
      hotkeys: resolvedHotkeys[command.id] ?? command.hotkeys
    })),
    [configuredController.commands, resolvedHotkeys]
  );
  useGraphWorkbenchHotkeys({
    allowEditableTargets: false,
    commands: hotkeyCommands,
    scopeRef: workbenchRef
  });
  const handleKeyDown = React51.useCallback(
    (event) => {
      if (event.defaultPrevented || isEditorEditableTarget3(event.target)) {
        return;
      }
      if (resolvedHotkeys["selection.clear"].some(
        (hotkey) => matchesEditorHotkey3(event.nativeEvent, hotkey)
      )) {
        event.preventDefault();
        event.stopPropagation();
        configuredController.actions.setSelection(emptySelection2);
      }
    },
    [configuredController.actions, resolvedHotkeys]
  );
  const view = configuredController.view;
  return /* @__PURE__ */ jsx42(
    "div",
    {
      ref: workbenchRef,
      "data-slot": "graph-workbench",
      "data-presentation": presentation,
      className: cn22("flex min-h-[36rem] min-w-0 flex-col outline-none", className),
      tabIndex: 0,
      onKeyDown: handleKeyDown,
      children: /* @__PURE__ */ jsx42(GraphWorkbenchPaneIdsContext.Provider, { value: paneIds, children: /* @__PURE__ */ jsxs29(
        EditorPaneLayout,
        {
          "data-slot": "graph-workbench-panes",
          className: "min-h-0 flex-1 rounded-md border bg-background",
          onPresentationChange: handlePresentationChange,
          children: [
            /* @__PURE__ */ jsxs29(
              EditorPane,
              {
                id: paneIds.palette,
                side: "start",
                rail: showRails,
                label: "Palette",
                defaultSize: 256,
                minSize: 192,
                maxSize: 420,
                collapsed: !controller.view.showPalette,
                onCollapsedChange: (collapsed) => controller.view.setShowPalette(!collapsed),
                overlayOpen: paletteDrawerOpen,
                onOverlayOpenChange: setPaletteDrawerOpen,
                children: [
                  /* @__PURE__ */ jsx42(EditorPaneHeader, { title: "Nodes" }),
                  /* @__PURE__ */ jsx42(EditorPaneContent, { children: renderPalette ? renderPalette(paletteController) : /* @__PURE__ */ jsx42(
                    GraphWorkbenchPaletteRegion,
                    {
                      controller: livePaletteController,
                      groups: paletteController.palette.groups,
                      searchValue: paletteController.palette.searchValue,
                      readOnly: paletteController.readOnly
                    }
                  ) })
                ]
              }
            ),
            /* @__PURE__ */ jsxs29(
              EditorPaneMain,
              {
                "data-slot": "graph-workbench-main",
                className: "flex flex-col gap-2 overflow-hidden p-2",
                children: [
                  renderToolbar ? renderToolbar(configuredController) : /* @__PURE__ */ jsx42(GraphWorkbenchToolbar, { controller: configuredController }),
                  /* @__PURE__ */ jsx42(
                    GraphWorkbenchHotkeySettings,
                    {
                      hotkeys: resolvedHotkeys,
                      overrides: hotkeyOverrides,
                      onHotkeysChange: setHotkeyBindings,
                      onResetHotkey: resetHotkey,
                      onResetAll: resetAllHotkeys
                    }
                  ),
                  /* @__PURE__ */ jsx42("div", { className: "min-h-0 flex-1", children: /* @__PURE__ */ jsx42(
                    GraphWorkbenchCanvas,
                    {
                      controller: configuredController,
                      hotkeys: resolvedHotkeys,
                      showMiniMap: view.showMiniMap ?? showMiniMap,
                      onViewportChange,
                      connectionValidationOptions,
                      createEdge,
                      connectDocument,
                      onConnectionReject,
                      getConnectionRejectionMessage,
                      renderContextPad,
                      renderCanvasOverlay,
                      onCanvasContextMenuCapture,
                      onCanvasDoubleClickCapture,
                      onConnectionDrop,
                      getNodeDropOnEdge,
                      onNodeDropOnEdge,
                      getEdgeMenuItems,
                      getGroupMenuItems,
                      groupMenuLabel,
                      renderGroupTitle,
                      surfaceGestures,
                      semanticZoom,
                      nodeFinder
                    }
                  ) })
                ]
              }
            ),
            /* @__PURE__ */ jsxs29(
              EditorPane,
              {
                id: paneIds.inspector,
                side: "end",
                rail: showRails,
                label: "Inspector",
                defaultSize: 320,
                minSize: 240,
                maxSize: 560,
                collapsed: !controller.view.showInspector,
                onCollapsedChange: (collapsed) => controller.view.setShowInspector(!collapsed),
                overlayOpen: inspectorDrawerOpen,
                onOverlayOpenChange: setInspectorDrawerOpen,
                children: [
                  /* @__PURE__ */ jsx42(EditorPaneHeader, { title: "Inspector" }),
                  /* @__PURE__ */ jsx42("div", { className: "flex min-h-0 flex-1 flex-col", children: renderInspector ? renderInspector(configuredController) : /* @__PURE__ */ jsx42(
                    GraphWorkbenchInspectorRegion,
                    {
                      controller: liveController,
                      inspectorSchema,
                      selectedNode: configuredController.selectedNode,
                      selectedEdge: configuredController.selectedEdge,
                      selectedGroup: configuredController.selectedGroup,
                      readOnly: configuredController.readOnly,
                      diagnosticsKey: getGraphWorkbenchDiagnosticsKey(
                        configuredController.selectedDiagnostics
                      )
                    }
                  ) })
                ]
              }
            )
          ]
        }
      ) })
    }
  );
}
function useLiveGraphWorkbenchController(controller) {
  const latestRef = React51.useRef(controller);
  latestRef.current = controller;
  const [live] = React51.useState(
    () => new Proxy({}, {
      get: (_target, key) => Reflect.get(latestRef.current, key)
    })
  );
  return live;
}
var GraphWorkbenchPaletteRegion = React51.memo(function GraphWorkbenchPaletteRegion2({
  controller
}) {
  return /* @__PURE__ */ jsx42(GraphWorkbenchPalette, { controller });
});
var GraphWorkbenchInspectorRegion = React51.memo(function GraphWorkbenchInspectorRegion2({
  controller,
  inspectorSchema
}) {
  return /* @__PURE__ */ jsx42(GraphWorkbenchInspector, { controller, inspectorSchema });
});
function getGraphWorkbenchDiagnosticsKey(diagnostics) {
  return diagnostics.map((diagnostic) => diagnostic.message).join("\n");
}

// src/react/workbench/components/GraphWorkbenchOverlayPanel.tsx
import { cn as cn23 } from "@moritzbrantner/ui";
import { jsx as jsx43 } from "react/jsx-runtime";
function GraphWorkbenchOverlayPanel({ children, className }) {
  return /* @__PURE__ */ jsx43(
    "div",
    {
      className: cn23(
        "rounded-md border bg-popover p-3 text-popover-foreground shadow-sm",
        className
      ),
      children
    }
  );
}

export {
  getGraphCanvasConnectionValidity,
  describeGraphCanvasConnectionRejection,
  getGraphCanvasConnectionTargets,
  graphCanvasChromeAttribute,
  isGraphCanvasChromeTarget,
  graphCanvasNodeFinderDefaults,
  resolveGraphCanvasNodeFinder,
  graphCanvasOverlayAttribute,
  graphCanvasVirtualizationDefaultThreshold,
  graphCanvasVirtualizationDefaultOverscan,
  resolveGraphCanvasVirtualization,
  getGraphCanvasVisibleGraphBounds,
  planGraphCanvasNodeRender,
  graphCanvasEdgeCurveMargin,
  getGraphCanvasEdgeCurveBounds,
  planGraphCanvasEdgeRender,
  graphNodeDetailLevels,
  maxGraphNodeDetailLevel,
  describeGraphNodeOverview,
  getGraphNodeConnectionTargetState,
  getGraphNodePortTypeLabel,
  getGraphNodePortTypeSource,
  getGraphNodeSize,
  getGraphNodeBodyHeight,
  getGraphNodePortCenterOffset,
  graphCanvasSemanticZoomDefaults,
  resolveGraphCanvasSemanticZoom,
  getGraphCanvasDetailLevel,
  getGraphCanvasNodeDetailLevel,
  graphCanvasWireTieSlotSpacing,
  getGraphCanvasWireTieRoutes,
  getGraphCanvasWireTieSlotOffset,
  getGraphCanvasWireTieHandleSize,
  getGraphCanvasWireTieBounds,
  getGraphCanvasEdgeCubics,
  getGraphCanvasCubicsPath,
  getGraphCanvasRoutedEdgeCurveBounds,
  getGraphCanvasStrokeCrossing,
  planGraphCanvasWireTieFromStroke,
  planGraphCanvasWireTieFromEndpoints,
  isGraphCanvasWireTieKeyboardEvent,
  graphCanvasAnnotationIconSize,
  isGraphCanvasAnnotationKeyboardEvent,
  getGraphCanvasAnnotationBounds,
  getGraphCanvasRenderedAnnotations,
  isGraphCanvasAnnotationHidden,
  getGraphCanvasAnnotationAttachCandidates,
  graphCanvasEdgeDropScreenTolerance,
  getGraphCanvasEdgeDropTolerance,
  getGraphCanvasCubicsDistance,
  findGraphCanvasEdgeNearPoint,
  getGraphCanvasEdgeAnchorPoint,
  graphCanvasDefaultSurfaceGestures,
  resolveGraphCanvasWheelAction,
  resolveGraphCanvasSurfaceDragAction,
  getGraphCanvasSurfaceGesturesFromBindings,
  graphCanvasWorkCounterNames,
  createGraphCanvasWorkCounters,
  resetGraphCanvasWorkCounters,
  diffGraphCanvasWorkCounters,
  getGraphCanvasBoundsUnion,
  graphCanvasViewportPadding,
  getGraphCanvasViewportForBounds,
  isGraphCanvasBoundsInView,
  graphConnectionDragHoverAttribute,
  graphConnectionDragEnterEvent,
  graphConnectionDragLeaveEvent,
  GraphNodeActions,
  graphNodeDragAttribute,
  graphNodeInteractiveSelector,
  getGraphNodeDragOwnership,
  isGraphNodeDragTarget,
  isGraphNodeContentTarget,
  GraphNodeBody,
  GraphNode,
  GraphInputOnlyNode,
  GraphOutputOnlyNode,
  GraphNodeDragHandle,
  GraphCanvasDependencyTraceBar,
  GraphCanvasMiniMap,
  GraphCanvasNode,
  GraphCanvasNodeFinder,
  describeGraphCanvasNodeFinderResult,
  GraphCanvasToolbar,
  GraphCanvas,
  createGraphWorkbenchPaletteCategoryGroups,
  getGraphWorkbenchPaletteCategoryPath,
  getGraphWorkbenchPaletteTemplateSearchText,
  filterGraphWorkbenchPaletteTemplates,
  graphWorkbenchOverlayMargin,
  clampGraphOverlayPosition,
  getGraphOverlayMaxHeight,
  getGraphPalettePinnedStyle,
  InspectorPanel,
  useGraphWorkbenchController,
  GraphWorkbenchAlignMenu,
  GraphWorkbenchContextPad,
  GraphWorkbenchCanvas,
  GraphWorkbenchHotkeySettings,
  GraphWorkbenchInspector,
  GraphWorkbenchPalette,
  GraphWorkbenchToolbar,
  GraphWorkbench,
  GraphWorkbenchOverlayPanel
};
