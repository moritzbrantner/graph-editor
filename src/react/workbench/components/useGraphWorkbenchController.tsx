"use client";

import * as React from "react";

import {
  getGraphEditorGroupCollapseTargets,
  getGraphEditorWireTieByEdgeId,
  type GraphEditorDocumentDiagnostic,
} from "../../../core";
import { getGraphEditorAlignItems } from "../../../spatial";
import {
  createGraphWorkbenchPaletteCategoryGroups,
  filterGraphWorkbenchPaletteTemplates,
} from "../../palette-model";
import type { GraphWorkbenchCommandId } from "../../workbench-commands";
import { useGraphWorkbenchActionError } from "../action-error";
import { useGraphWorkbenchAnnotationActions } from "../annotation-actions";
import {
  getGraphWorkbenchLayoutSelectionNodeIds,
  useGraphWorkbenchArrangeActions,
} from "../arrange-actions";
import { useGraphWorkbenchClipboard } from "../clipboard";
import { createGraphWorkbenchActions } from "../commands";
import { useGraphWorkbenchDocumentFile } from "../document-file";
import { useGraphWorkbenchGroupActions } from "../group-actions";
import { useGraphWorkbenchNodeActions } from "../node-actions";
import { useGraphWorkbenchRuntimeState } from "../runtime-state";
import type { GraphWorkbenchController, GraphWorkbenchProps } from "../types";
import { useGraphWorkbenchViewState } from "../view-state";
import { useGraphWorkbenchWireTieActions } from "../wire-tie-actions";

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
  const { actionError, clearActionError, reportActionError } =
    useGraphWorkbenchActionError(onActionError);
  const {
    commitDocument,
    commitSelection,
    dispatch,
    document,
    readLatest,
    redo,
    runtimeState,
    selection,
    undo,
  } = useGraphWorkbenchRuntimeState<TNodeData, TEdgeData, TPortType>({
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
    normalizeDocument,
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
    wireTieMode,
  } = useGraphWorkbenchViewState<TNodeData, TEdgeData, TPortType>({
    showMiniMap,
    minZoom,
    maxZoom,
    onViewportChange,
    readLatest,
    dispatch,
  });

  const [searchValue, setSearchValue] = React.useState("");
  const filteredItems = React.useMemo(
    () => filterGraphWorkbenchPaletteTemplates(nodeTemplates, searchValue),
    [nodeTemplates, searchValue],
  );
  const groups = React.useMemo(
    () => createGraphWorkbenchPaletteCategoryGroups(filteredItems),
    [filteredItems],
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

  const { addTemplateNode, appendTemplateNode, deleteSelection, duplicateSelection } =
    useGraphWorkbenchNodeActions<TNodeData, TEdgeData, TPortType>({
      ...edits,
      filteredItems,
      getViewportCenterPosition,
      connectionValidationOptions,
      createEdge,
      connectDocument: customConnectDocument,
      normalizeDocument,
      duplicateSelection: customDuplicateSelection,
      removeSelection,
    });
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
  const { exportJson, importJson } = useGraphWorkbenchDocumentFile<TNodeData, TEdgeData, TPortType>(
    {
      ...edits,
      onImportDocument,
      onExportDocument,
      normalizeDocument,
      clearActionError,
      reportActionError,
    },
  );
  const {
    collapseSelection,
    expandSelection,
    groupSelection,
    revealNodes,
    setGroupsCollapsed,
    ungroupSelection,
  } = useGraphWorkbenchGroupActions<TNodeData, TEdgeData, TPortType>({
    ...edits,
    commitSelection,
    createGroup,
  });
  const { tieSelection, untieSelection } = useGraphWorkbenchWireTieActions(edits);
  const { addNote, changeAnnotations } = useGraphWorkbenchAnnotationActions({
    ...edits,
    enableAnnotations,
    viewportControlRef,
    setEditingAnnotationId,
  });
  const { alignSelection, autoLayout } = useGraphWorkbenchArrangeActions<
    TNodeData,
    TEdgeData,
    TPortType
  >({ ...edits, layoutDocument, layoutOptions });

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
