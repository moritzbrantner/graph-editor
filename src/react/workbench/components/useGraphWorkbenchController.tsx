"use client";

import { downloadEditorJson, readEditorJsonFile } from "@moenarch/editor-core/browser";
import * as React from "react";

import {
  createGraphEditorAnnotation,
  foldGraphEditorSelectionIntoCollapsedGroups,
  getGraphEditorGroupBounds,
  type GraphEditorAnnotationChange,
  type GraphEditorAnnotationTarget,
  type GraphEditorBounds,
  getGraphEditorCollapsedGroupIdsForNodes,
  getGraphEditorCollapsedGroupMembership,
  getGraphEditorGroupCollapseTargets,
  normalizeGraphEditorSelection,
  setGraphEditorGroupsCollapsed,
  type GraphEditorConnectionInput,
  type GraphEditorDependencyDirection,
  type GraphEditorDocument,
  type GraphEditorDocumentDiagnostic,
  type GraphEditorEdge,
  type GraphEditorNode,
  type GraphEditorNodeTemplate,
  type GraphEditorSelectionState,
  type GraphEditorViewport,
  getGraphEditorWireTieByEdgeId,
  planGraphEditorWireTieForEdges,
} from "../../../core";
import { getGraphEditorNodeSize } from "../../../node-metrics";
import {
  alignGraphEditorItems,
  getGraphEditorAlignItems,
  type GraphEditorAlignMode,
} from "../../../spatial";
import {
  createGraphEditorAddNodeOperation,
  createGraphEditorAlignOperation,
  createGraphEditorAnnotationOperation,
  createGraphEditorCollapseGroupsOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorLayoutOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorUngroupOperation,
  createGraphEditorUpdateViewportOperation,
  type GraphEditorOperation,
  createGraphEditorWireTieOperation,
} from "../../../operations";
import {
  applyGraphEditorOperation,
  createGraphEditorRuntime,
  redoGraphEditorRuntime,
  resetGraphEditorRuntime,
  setGraphEditorRuntimeSelection,
  undoGraphEditorRuntime,
  type GraphEditorRuntimeState,
} from "../../../runtime";
import { getWorkflowEdgeEndpointPoint } from "../../graph-canvas/port-geometry";
import type { GraphCanvasDependencyTrace, GraphCanvasNodeData } from "../../graph-canvas/types";
import { type GraphCanvasViewportControl } from "../../graph-canvas/viewport";
import { planGraphCanvasWireTieFromEndpoints } from "../../graph-canvas/wire-ties";
import {
  createGraphWorkbenchPaletteCategoryGroups,
  filterGraphWorkbenchPaletteTemplates,
  type GraphWorkbenchPaletteItem,
} from "../../palette-model";
import { type GraphWorkbenchCommandId } from "../../workbench-commands";
import { useGraphWorkbenchActionError } from "../action-error";
import { useGraphWorkbenchClipboard } from "../clipboard";
import { createGraphWorkbenchActions } from "../commands";
import {
  getFirstValidGraphWorkbenchConnection,
  useGraphWorkbenchConnections,
} from "../connections";
import {
  createGraphWorkbenchDocumentOperation,
  createGraphWorkbenchNodeId,
  emptySelection,
  getGraphWorkbenchDocumentBounds,
  graphWorkbenchDocumentsEqual,
  graphWorkbenchJsonFileAccept,
  normalizeGraphWorkbenchDocument,
  selectionFromPasteResult,
  graphWorkbenchCanvasLayoutOptions,
} from "../document-helpers";
import { useGraphWorkbenchLatestState } from "../latest-state";
import {
  type GraphWorkbenchCommitOptions,
  type GraphWorkbenchController,
  type GraphWorkbenchProps,
} from "../types";

const emptyDocument: GraphEditorDocument<any, any, any> = { nodes: [], edges: [] };
const graphWorkbenchDefaultZoom = 0.9;

export function useGraphWorkbenchController<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>({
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
  enableAnnotations = true,
}: GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>) {
  const [internalRuntime, setInternalRuntime] = React.useState(() =>
    createGraphEditorRuntime<TNodeData, TEdgeData, TPortType>({
      initialDocument:
        controlledRuntime?.document ??
        (controlledDocument &&
          normalizeGraphWorkbenchDocument(controlledDocument, normalizeDocument)) ??
        (emptyDocument as GraphEditorDocument<TNodeData, TEdgeData, TPortType>),
      initialSelection,
      historyLimit: historyLimit ?? maxHistory,
      operationHistoryLimit,
      disableHistory,
      connectionValidationOptions,
    }),
  );
  const [searchValue, setSearchValue] = React.useState("");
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
  const hostRuntimeState: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> =
    controlledRuntime ?? internalRuntime;
  const document: GraphEditorDocument<TNodeData, TEdgeData, TPortType> = hostRuntimeState.document;
  const dragHistoryBaseRef = React.useRef<GraphEditorDocument<
    TNodeData,
    TEdgeData,
    TPortType
  > | null>(null);
  const externalSelectionProvided =
    selectedNodeIds !== undefined ||
    selectedEdgeIds !== undefined ||
    selectedGroupIds !== undefined;
  // Keyed by the ids, not the arrays: hosts usually pass fresh arrays on every render, and an
  // unchanged selection must not count as a new one.
  const externalSelectionKey = externalSelectionProvided
    ? JSON.stringify([selectedNodeIds ?? [], selectedEdgeIds ?? [], selectedGroupIds ?? []])
    : null;
  const externalSelection = React.useMemo<GraphEditorSelectionState | null>(() => {
    if (externalSelectionKey === null) {
      return null;
    }
    const [nodeIds, edgeIds, groupIds] = JSON.parse(externalSelectionKey) as string[][];
    return { nodeIds, edgeIds, ...(groupIds?.length ? { groupIds } : {}) };
  }, [externalSelectionKey]);
  // Members of a collapsed group are not drawn (#162): selecting one selects its group instead, so
  // no command acts on something invisible.
  const selection = React.useMemo(
    () =>
      foldGraphEditorSelectionIntoCollapsedGroups(
        normalizeGraphEditorSelection(document, externalSelection ?? hostRuntimeState.selection),
        getGraphEditorCollapsedGroupMembership(document),
      ),
    [document, externalSelection, hostRuntimeState.selection],
  );
  // A controlled selection is authoritative: edits, history and `controller.runtime` start from
  // the selection the host shows, not from the last selection the runtime recorded itself.
  const runtimeState = React.useMemo(
    () =>
      externalSelection && !graphWorkbenchSelectionIdsEqual(hostRuntimeState.selection, selection)
        ? setGraphEditorRuntimeSelection(hostRuntimeState, selection)
        : hostRuntimeState,
    [externalSelection, hostRuntimeState, selection],
  );
  const layoutSelectionNodeIds = React.useMemo(
    () => getGraphWorkbenchLayoutSelectionNodeIds(document, selection),
    [document, selection],
  );
  const selectedNode = document.nodes.find((node) => node.id === selection.nodeIds.at(-1));
  const selectedEdge = document.edges.find((edge) => edge.id === selection.edgeIds.at(-1));
  const selectedGroup = (document.groups ?? []).find(
    (group) => group.id === selection.groupIds?.at(-1),
  );
  const diagnostics: GraphEditorDocumentDiagnostic[] = runtimeState.diagnostics;
  const selectedDiagnostics = React.useMemo(
    () =>
      diagnostics.filter(
        (diagnostic) =>
          (selectedNode &&
            (diagnostic.nodeId === selectedNode.id ||
              diagnostic.sourceNodeId === selectedNode.id ||
              diagnostic.targetNodeId === selectedNode.id)) ||
          (selectedEdge && diagnostic.edgeId === selectedEdge.id) ||
          (selectedGroup && diagnostic.groupId === selectedGroup.id),
      ),
    [diagnostics, selectedEdge, selectedGroup, selectedNode],
  );
  const filteredItems = React.useMemo(
    () => filterGraphWorkbenchPaletteTemplates(nodeTemplates, searchValue),
    [nodeTemplates, searchValue],
  );
  const groups = React.useMemo(
    () => createGraphWorkbenchPaletteCategoryGroups(filteredItems),
    [filteredItems],
  );

  // A `document` prop (without `runtime`) is controlled: edits are emitted through
  // `onDocumentChange` and stay only once the host passes them back. After every commit and every
  // new host document, the runtime converges on the host document: an edit the host did not take
  // (rejection) and a new host document both reset the runtime to it.
  const hostDocument = React.useMemo(
    () =>
      controlledRuntime || !controlledDocument
        ? null
        : normalizeGraphWorkbenchDocument(controlledDocument, normalizeDocument),
    [controlledDocument, controlledRuntime, normalizeDocument],
  );
  // The host document the runtime last converged on, and the runtime document that produced.
  const hostDocumentSyncRef = React.useRef<{
    source: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    synced: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  } | null>(null);
  React.useEffect(() => {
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
      selection: externalSelection ?? internalRuntime.selection,
    });
    // Recorded before the update, so a runtime that normalizes the host document differently does
    // not reset again on the next render.
    hostDocumentSyncRef.current = { source: hostDocument, synced: nextRuntime.document };
    setInternalRuntime(nextRuntime);
  }, [externalSelection, hostDocument, internalRuntime]);

  React.useEffect(() => {
    setShowMiniMap(showMiniMap);
  }, [showMiniMap]);

  const { actionError, clearActionError, reportActionError } =
    useGraphWorkbenchActionError(onActionError);

  // Every action reads its starting state here and commits through it, so actions called back to
  // back in one event compose in call order (#208).
  const { read: readLatest, propose: proposeRuntime } = useGraphWorkbenchLatestState({
    runtime: runtimeState,
    document,
    selection,
  });

  const commitSelection = React.useCallback(
    (nextSelection: GraphEditorSelectionState) => {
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
      readLatest,
    ],
  );

  const commitRuntime = React.useCallback(
    (nextRuntime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>) => {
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
      readLatest,
    ],
  );

  const dispatch = React.useCallback(
    (
      operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>,
      options: { merge?: boolean } = {},
    ) => {
      commitRuntime(applyGraphEditorOperation(readLatest().runtime, operation, options));
    },
    [commitRuntime, readLatest],
  );

  const commitDocument = React.useCallback(
    (
      nextDocument: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
      options: GraphWorkbenchCommitOptions = {},
    ) => {
      const { runtime: runtimeState, document, selection } = readLatest();
      const normalizedDocument = normalizeGraphWorkbenchDocument(nextDocument, normalizeDocument);

      if (options.drag === "move") {
        dragHistoryBaseRef.current ??= document;
        const nextRuntime = applyGraphEditorOperation(
          runtimeState,
          createGraphWorkbenchDocumentOperation(
            normalizedDocument,
            options.selectionAfter ?? selection,
            false,
          ),
        );
        commitRuntime(nextRuntime);
        return;
      }

      // A recorded edit during a node drag ends it, such as a host splitting an Edge with the
      // node dropped on it (#200): the move and the edit become one undo step.
      if (
        options.drag === "end" ||
        (dragHistoryBaseRef.current && options.drag === undefined && options.history !== false)
      ) {
        const baseDocument = dragHistoryBaseRef.current;
        dragHistoryBaseRef.current = null;

        if (baseDocument && !graphWorkbenchDocumentsEqual(baseDocument, normalizedDocument)) {
          // Back to the drag's start without clearing history, so the drag becomes one undo step
          // on top of every earlier edit instead of wiping them.
          const baseRuntime = resetGraphEditorRuntime(runtimeState, baseDocument, {
            selection,
            preserveOperationHistory: true,
          });
          const nextRuntime = applyGraphEditorOperation(
            baseRuntime,
            createGraphWorkbenchDocumentOperation(
              normalizedDocument,
              options.selectionAfter ?? selection,
              options.history !== false,
            ),
          );
          commitRuntime(nextRuntime);
          return;
        }
        commitRuntime(runtimeState);
        return;
      }

      dispatch(
        createGraphWorkbenchDocumentOperation(
          normalizedDocument,
          options.selectionAfter ?? selection,
          options.history !== false,
        ),
      );
    },
    [commitRuntime, dispatch, normalizeDocument, readLatest],
  );

  const getViewportCenterPosition = React.useCallback(() => {
    const viewport = readLatest().document.viewport ?? {
      x: 0,
      y: 0,
      zoom: graphWorkbenchDefaultZoom,
    };
    return {
      x: Math.round((240 - viewport.x) / Math.max(viewport.zoom, 0.1)),
      y: Math.round((180 - viewport.y) / Math.max(viewport.zoom, 0.1)),
    };
  }, [readLatest]);

  const addTemplateNode = React.useCallback(
    (template: GraphWorkbenchPaletteItem<TNodeData>, position = getViewportCenterPosition()) => {
      if (readOnly) {
        return;
      }

      const id = createGraphWorkbenchNodeId(template.id, readLatest().document);
      dispatch(
        createGraphEditorAddNodeOperation<TNodeData, TEdgeData, TPortType>({
          template: template as GraphEditorNodeTemplate<TNodeData, TPortType>,
          id,
          position,
          selectionAfter: { nodeIds: [id], edgeIds: [], primary: { type: "node", id } },
        }),
      );
    },
    [dispatch, getViewportCenterPosition, readLatest, readOnly],
  );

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

  const { getConnectionValidity, connectDocument } = useGraphWorkbenchConnections<
    TNodeData,
    TEdgeData,
    TPortType
  >({
    connectionValidationOptions,
    createEdge,
    connectDocument: customConnectDocument,
  });

  const appendTemplateNode = React.useCallback(
    (template?: GraphWorkbenchPaletteItem<TNodeData>, sourceNodeId?: string) => {
      if (readOnly) {
        return;
      }

      const { document, selection } = readLatest();
      const selectedNodeId = selection.nodeIds.at(-1);
      const sourceNode =
        document.nodes.find((node) => node.id === sourceNodeId) ??
        document.nodes.find((node) => node.id === selectedNodeId) ??
        null;
      if (!sourceNode || !sourceNode.outputs?.length) {
        return;
      }

      const templates = template ? [template] : filteredItems;
      for (const candidateTemplate of templates) {
        if (!candidateTemplate.inputs?.length) {
          continue;
        }

        const id = createGraphWorkbenchNodeId(candidateTemplate.id, document);
        const sourceSize = getGraphEditorNodeSize(sourceNode);
        const nextNode = {
          ...candidateTemplate,
          id,
          x: sourceNode.x + sourceSize.width + 120,
          y: sourceNode.y,
        } as GraphEditorNode<TNodeData, TPortType>;
        const documentWithNode = normalizeGraphWorkbenchDocument(
          {
            ...document,
            nodes: [...document.nodes, nextNode],
          },
          normalizeDocument,
        );
        const connection = getFirstValidGraphWorkbenchConnection(
          documentWithNode,
          sourceNode.id,
          nextNode.id,
          getConnectionValidity,
        );

        if (!connection) {
          continue;
        }

        const result = connectDocument(documentWithNode, connection);
        if (!result.connected) {
          continue;
        }

        commitDocument(result.document, {
          selectionAfter: { nodeIds: [id], edgeIds: [], primary: { type: "node", id } },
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
      readOnly,
    ],
  );

  const exportJson = React.useCallback(() => {
    const { document } = readLatest();
    onExportDocument?.(document);

    if (onExportDocument || typeof document === "undefined" || typeof window === "undefined") {
      return;
    }

    downloadEditorJson(document, { filename: "graph-editor-document.json" });
  }, [onExportDocument, readLatest]);

  const latestImportJsonRef = React.useRef<((file?: File) => Promise<void>) | null>(null);
  const importJson = React.useCallback(
    async (file?: File) => {
      if (readOnly) {
        return;
      }
      if (!file) {
        // The built-in command carries no file: ask for one (synchronously, while the user
        // activation lasts), then import it against the state current at that point.
        const picked = await pickGraphWorkbenchJsonFile();
        if (picked) {
          await latestImportJsonRef.current?.(picked);
        }
        return;
      }

      try {
        const imported = onImportDocument
          ? await onImportDocument(file)
          : await readEditorJsonFile<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>(file);
        const normalized = normalizeGraphWorkbenchDocument(imported, normalizeDocument);
        commitDocument(normalized, { selectionAfter: emptySelection });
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
      reportActionError,
    ],
  );
  React.useLayoutEffect(() => {
    latestImportJsonRef.current = importJson;
  }, [importJson]);

  const { clipboardPayload, copySelection, pasteSelection } = useGraphWorkbenchClipboard<
    TNodeData,
    TEdgeData,
    TPortType
  >({
    readLatest,
    readOnly,
    copySelection: customCopySelection,
    pasteClipboardPayload,
    commitDocument,
    dispatch,
    clearActionError,
    reportActionError,
  });

  const duplicateSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    if (readOnly || selection.nodeIds.length === 0) {
      return;
    }

    if (customDuplicateSelection) {
      const result = customDuplicateSelection(document, selection);
      commitDocument(result.document, {
        selectionAfter: selectionFromPasteResult(result),
      });
      return;
    }

    dispatch(createGraphEditorDuplicateSelectionOperation(selection));
  }, [commitDocument, customDuplicateSelection, dispatch, readLatest, readOnly]);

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

  const deleteSelection = React.useCallback(() => {
    if (readOnly) {
      return;
    }
    const { document, selection } = readLatest();
    if (removeSelection) {
      commitDocument(removeSelection(document, selection), { selectionAfter: emptySelection });
      return;
    }

    dispatch(createGraphEditorRemoveSelectionOperation(selection));
  }, [commitDocument, dispatch, readLatest, readOnly, removeSelection]);

  const groupSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    if (readOnly || selection.nodeIds.length < 1) {
      return;
    }

    if (createGroup) {
      const nextDocument = createGroup(document, selection.nodeIds);
      const previousGroupIds = new Set((document.groups ?? []).map((group) => group.id));
      const group = (nextDocument.groups ?? []).find(
        (candidate) => !previousGroupIds.has(candidate.id),
      );
      commitDocument(nextDocument, {
        selectionAfter: group
          ? {
              nodeIds: [],
              edgeIds: [],
              groupIds: [group.id],
              primary: { type: "group", id: group.id },
            }
          : selection,
      });
      return;
    }

    dispatch(
      createGraphEditorCreateGroupOperation(selection.nodeIds, { selectionBefore: selection }),
    );
  }, [commitDocument, createGroup, dispatch, readLatest, readOnly]);

  const ungroupSelection = React.useCallback(() => {
    const { selection } = readLatest();
    if (readOnly || !selection.groupIds?.length) {
      return;
    }

    dispatch(
      createGraphEditorUngroupOperation(selection.groupIds, {
        selectionBefore: selection,
        selectionAfter: { nodeIds: selection.nodeIds, edgeIds: selection.edgeIds },
      }),
    );
  }, [dispatch, readLatest, readOnly]);

  const tieSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    if (readOnly || selection.edgeIds.length === 0) {
      return;
    }
    // Placement and slot order come from the same port geometry GraphCanvas draws.
    const nodeById = new Map(
      document.nodes.map((node) => [node.id, node as unknown as GraphCanvasNodeData] as const),
    );
    const selectedEdgeIds = new Set(selection.edgeIds);
    const plan = planGraphCanvasWireTieFromEndpoints(
      document.edges
        .filter((edge) => selectedEdgeIds.has(edge.id))
        .map((edge) => ({
          id: edge.id,
          source: getWorkflowEdgeEndpointPoint(
            nodeById,
            edge,
            "source",
            undefined,
            graphWorkbenchCanvasLayoutOptions,
          ),
          target: getWorkflowEdgeEndpointPoint(
            nodeById,
            edge,
            "target",
            undefined,
            graphWorkbenchCanvasLayoutOptions,
          ),
        })),
    );
    const change = plan
      ? planGraphEditorWireTieForEdges(document.wireTies, plan.edgeIds, plan.position)
      : null;
    if (change) {
      dispatch(createGraphEditorWireTieOperation(change, { selectionBefore: selection }));
    }
  }, [dispatch, readLatest, readOnly]);

  const untieSelection = React.useCallback(() => {
    const { selection } = readLatest();
    if (readOnly || selection.edgeIds.length === 0) {
      return;
    }
    dispatch(
      createGraphEditorWireTieOperation(
        { type: "untie", edgeIds: [...selection.edgeIds] },
        { selectionBefore: selection },
      ),
    );
  }, [dispatch, readLatest, readOnly]);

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
    const viewport = document.viewport ?? { x: 0, y: 0, zoom: graphWorkbenchDefaultZoom };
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

  const setGroupsCollapsed = React.useCallback(
    (groupIds: readonly string[], collapsed: boolean) => {
      if (readOnly || groupIds.length === 0) {
        return;
      }
      const { document, selection } = readLatest();
      const nextDocument = setGraphEditorGroupsCollapsed(document, groupIds, collapsed);
      if (nextDocument === document) {
        return;
      }
      // Collapsing hides members: the selection keeps their groups instead (#162).
      const selectionAfter = collapsed
        ? foldGraphEditorSelectionIntoCollapsedGroups(
            selection,
            getGraphEditorCollapsedGroupMembership(nextDocument),
          )
        : selection;
      dispatch(
        createGraphEditorCollapseGroupsOperation(groupIds, collapsed, {
          selectionBefore: selection,
          selectionAfter,
        }),
      );
    },
    [dispatch, readLatest, readOnly],
  );

  const collapseSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    setGroupsCollapsed(getGraphEditorGroupCollapseTargets(document, selection, true), true);
  }, [readLatest, setGroupsCollapsed]);

  const expandSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    setGroupsCollapsed(getGraphEditorGroupCollapseTargets(document, selection, false), false);
  }, [readLatest, setGroupsCollapsed]);

  const revealNodes = React.useCallback(
    (nodeIds: readonly string[]) => {
      const { document, selection } = readLatest();
      const nodeSelection: GraphEditorSelectionState = {
        nodeIds: [...nodeIds],
        edgeIds: [],
        ...(nodeIds.length > 0 ? { primary: { type: "node", id: nodeIds.at(-1)! } } : {}),
      };
      const groupIds = getGraphEditorCollapsedGroupIdsForNodes(document, nodeIds);
      if (readOnly || groupIds.length === 0) {
        commitSelection(nodeSelection);
        return;
      }
      dispatch(
        createGraphEditorCollapseGroupsOperation(groupIds, false, {
          selectionBefore: selection,
          selectionAfter: normalizeGraphEditorSelection(document, nodeSelection),
        }),
      );
    },
    [commitSelection, dispatch, readLatest, readOnly],
  );

  const autoLayout = React.useCallback(() => {
    if (readOnly) {
      return;
    }

    const { document, selection } = readLatest();
    // Two or more selected nodes arrange only the selection; everything else stays anchored.
    const selectedNodeIds = getGraphWorkbenchLayoutSelectionNodeIds(document, selection);
    const nodeIds = selectedNodeIds.length >= 2 ? selectedNodeIds : undefined;

    if (layoutDocument) {
      commitDocument(layoutDocument(document, nodeIds ? { nodeIds } : undefined));
      return;
    }

    dispatch(
      createGraphEditorLayoutOperation<TNodeData, TEdgeData, TPortType>({
        direction: "right",
        nodeSeparation: 80,
        rankSeparation: 120,
        ...layoutOptions,
        ...(nodeIds ? { nodeIds } : {}),
        selectionBefore: selection,
        selectionAfter: selection,
      }),
    );
  }, [commitDocument, dispatch, layoutDocument, layoutOptions, readLatest, readOnly]);

  const alignSelection = React.useCallback(
    (mode: GraphEditorAlignMode) => {
      if (readOnly) {
        return;
      }
      const { document, selection } = readLatest();
      const options = {
        nodeIds: selection.nodeIds,
        groupIds: selection.groupIds ?? [],
        pinnedNodeIds: layoutOptions?.pinnedNodeIds ?? [],
        // The geometry GraphCanvas draws the workbench with, so aligned edges line up on screen.
        layoutOptions: graphWorkbenchCanvasLayoutOptions,
      };
      // Nothing to move records no empty undo step.
      if (alignGraphEditorItems(document, mode, options).changedNodeIds.length === 0) {
        return;
      }
      dispatch(
        createGraphEditorAlignOperation<TNodeData, TEdgeData, TPortType>(mode, {
          ...options,
          selectionBefore: selection,
          selectionAfter: selection,
        }),
      );
    },
    [dispatch, layoutOptions?.pinnedNodeIds, readLatest, readOnly],
  );

  const undo = React.useCallback(() => {
    const { runtime } = readLatest();
    if (readOnly || !runtime.canUndo) {
      return;
    }
    commitRuntime(undoGraphEditorRuntime(runtime));
  }, [commitRuntime, readLatest, readOnly]);

  const redo = React.useCallback(() => {
    const { runtime } = readLatest();
    if (readOnly || !runtime.canRedo) {
      return;
    }
    commitRuntime(redoGraphEditorRuntime(runtime));
  }, [commitRuntime, readLatest, readOnly]);

  const actionsRef = React.useRef<Record<string, () => void | Promise<void>>>({});
  const runCommand = React.useCallback(
    (commandId: GraphWorkbenchCommandId | string) => {
      onCommand?.(commandId);
      try {
        const result = actionsRef.current[commandId]?.();
        if (result instanceof Promise) {
          return result.catch((error: unknown) => {
            reportActionError("command", error, "Command failed");
          });
        }
        return result;
      } catch (error) {
        reportActionError("command", error, "Command failed");
      }
    },
    [onCommand, reportActionError],
  );

  const controller = React.useMemo<
    GraphWorkbenchController<TNodeData, TEdgeData, TPortType>
  >(() => {
    const controllerActions: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>["actions"] =
      {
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
          const { document } = readLatest();
          commitSelection({
            nodeIds: document.nodes.map((node) => node.id),
            edgeIds: [],
            primary: document.nodes.at(-1)
              ? { type: "node", id: document.nodes.at(-1)!.id }
              : undefined,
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
        runCommand,
      };
    const tiedEdgeIds = getGraphEditorWireTieByEdgeId(document.wireTies);
    const commands = createGraphWorkbenchActions({
      actions: controllerActions,
      canPaste:
        Boolean(clipboardPayload) ||
        (typeof navigator !== "undefined" && typeof navigator.clipboard?.readText === "function"),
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
      collapsibleGroupCount: getGraphEditorGroupCollapseTargets(document, selection, true).length,
      expandableGroupCount: getGraphEditorGroupCollapseTargets(document, selection, false).length,
      alignItemCount: getGraphEditorAlignItems(document, selection).length,
      annotationsEnabled: enableAnnotations,
    });

    const baseController = {
      runtime: runtimeState,
      dispatch,
      document,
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
        canRedo: runtimeState.canRedo,
      },
      status: {
        actionError,
        clearActionError,
      },
      palette: {
        groups,
        items: nodeTemplates,
        filteredItems,
        searchValue,
        setSearchValue,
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
        setEditingAnnotationId,
      },
      actions: controllerActions,
      commands,
    };
    const additionalCommands =
      typeof customCommands === "function"
        ? customCommands(baseController)
        : (customCommands ?? []);
    return {
      ...baseController,
      commands: [...commands, ...additionalCommands],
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
    document,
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
    editingAnnotationId,
  ]);

  React.useLayoutEffect(() => {
    actionsRef.current = Object.fromEntries(
      controller.commands.map((command) => [command.id, command.run]),
    );
  }, [controller.commands]);

  return controller;
}

/** The selected nodes and the members of selected groups, in document order. */
function getGraphWorkbenchLayoutSelectionNodeIds(
  document: GraphEditorDocument<any, any, any>,
  selection: GraphEditorSelectionState,
) {
  const ids = new Set(selection.nodeIds);
  const groupIds = new Set(selection.groupIds ?? []);
  for (const group of document.groups ?? []) {
    if (groupIds.has(group.id)) {
      group.nodeIds.forEach((nodeId) => ids.add(nodeId));
    }
  }
  return ids.size === 0
    ? []
    : document.nodes.flatMap((node) => (ids.has(node.id) ? [node.id] : []));
}

function graphWorkbenchSelectionIdsEqual(
  left: GraphEditorSelectionState,
  right: GraphEditorSelectionState,
) {
  const sameIds = (a: readonly string[] = [], b: readonly string[] = []) =>
    a.length === b.length && a.every((id, index) => id === b[index]);
  return (
    sameIds(left.nodeIds, right.nodeIds) &&
    sameIds(left.edgeIds, right.edgeIds) &&
    sameIds(left.groupIds, right.groupIds)
  );
}

/** Opens the browser's file picker for one JSON file; resolves `undefined` when cancelled. */
function pickGraphWorkbenchJsonFile(): Promise<File | undefined> {
  const ownerDocument = globalThis.document;
  if (!ownerDocument) {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    const input = ownerDocument.createElement("input");
    input.type = "file";
    input.accept = graphWorkbenchJsonFileAccept;
    input.addEventListener("change", () => resolve(input.files?.[0] ?? undefined), { once: true });
    input.addEventListener("cancel", () => resolve(undefined), { once: true });
    input.click();
  });
}
