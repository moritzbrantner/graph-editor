// oxlint-disable no-unused-vars
import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
  GraphCanvas,
  GraphCanvasToolbar,
  GraphWorkbench,
  GraphWorkbenchContextPad,
  GraphNode,
  InspectorPanel,
  applyGraphEditorOperation,
  applyGraphEditorDocumentPatch,
  beginGraphEditorMoveInteraction,
  cancelGraphEditorInteraction,
  clearGraphEditorSelection,
  commitGraphEditorInteraction,
  commitGraphEditorInteractionOperation,
  createGraphEditorInteractionSession,
  copyGraphEditorSelection,
  connectGraphEditorNodes,
  createGraphEditorAddEdgeOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorCommands,
  graphEditorAlignModes,
  type GraphEditorAlignMode,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorGroup,
  createGraphEditorGraphAdapter,
  createGraphEditorMoveNodesOperation,
  createGraphEditorPasteOperation,
  createGraphEditorPatchOperation,
  createGraphEditorPluginRegistry,
  createGraphEditorMemoryStorage,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorRuntime,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorUpdateViewportOperation,
  diffGraphEditorDocuments,
  duplicateGraphEditorSelection,
  editorSelectionToGraphEditorSelection,
  graphEditorOperationFromSerializedOperation,
  graphEditorOperationLogAdapter,
  createGraphEditorLocalStorage,
  getGraphEditorPluginDiagnostics,
  getGraphWorkbenchCommandFromKeyboardEvent,
  getGraphEditorCommandFromKeyboardEvent,
  getGraphEditorGroupBounds,
  getGraphEditorSelectionFromBounds,
  getGraphEditorNodeSize,
  graphEditorSelectionToEditorSelection,
  graphEditorDocumentAdapter,
  invertGraphEditorDocumentPatch,
  isGraphEditorDocumentPatchEmpty,
  layoutGraphEditorDocument,
  loadGraphEditorRuntimePersistence,
  markGraphEditorRuntimeSaved,
  normalizeGraphEditorDocument,
  normalizeGraphEditorBounds,
  pasteGraphEditorClipboardPayload,
  parseGraphEditorDocumentJson,
  previewGraphEditorMoveInteraction,
  redoGraphEditorRuntime,
  readGraphEditorOperationLog,
  readSerializedGraphEditorDocument,
  resolveGraphEditorPluginCommands,
  saveGraphEditorRuntimePersistence,
  serializeGraphEditorDocument,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  setGraphEditorRuntimeSelection,
  undoGraphEditorRuntime,
  updateGraphEditorSelection,
  updateGraphEditorEdge,
  validateGraphEditorConnection,
  validateGraphEditorDocument,
  type GraphEditorConnectionInput,
  type GraphEditorConnectionValidity,
  type GraphEditorDocument,
  type GraphEditorEdge,
  type GraphEditorNodeTemplate,
  type GraphEditorSelectionState,
  type GraphCanvasMiniMapProps,
  type GraphCanvasNodeData,
  type GraphCanvasNodeProps,
  type GraphCanvasToolbarProps,
  type GraphWorkbenchActionError,
  type InspectorActionsProps,
  type InspectorFieldGroupProps,
  type InspectorFieldOption,
  type InspectorFieldProps,
  type InspectorPanelHeaderProps,
  type InspectorPanelSectionData,
  type InspectorPanelSectionProps,
  type GraphWorkbenchController,
  type GraphEditorPlugin,
  type GraphEditorSerializedOperation,
} from "@moritzbrantner/graph-editor";
import {
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  redoEditorSnapshotHistory,
  undoEditorSnapshotHistory,
} from "@moenarch/editor-core/history";
import { EditorJsonParseError, serializeEditorDocument } from "@moenarch/editor-core/serialization";
import {
  createEditorEntitySelection,
  getEditorSelectedEntityIds,
} from "@moenarch/editor-core/selection";
import {
  assertEditorDocumentAdapter,
  assertEditorOperationLogAdapter,
} from "@moenarch/editor-core/testing";
import { workbenchExamples } from "../../examples/workbench/src/workbench-examples";
import {
  appendMetricTemplate,
  appendPayloadTemplate,
  appendSourceDocument,
  renderClipboardWorkbench,
  renderWorkbenchHarness,
} from "./support";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type PublicReactTypeSurface = {
  actionError: GraphWorkbenchActionError;
  canvasMiniMapProps: GraphCanvasMiniMapProps;
  canvasNodeProps: GraphCanvasNodeProps;
  canvasToolbarProps: GraphCanvasToolbarProps;
  inspectorActionsProps: InspectorActionsProps;
  inspectorFieldGroupProps: InspectorFieldGroupProps;
  inspectorFieldOption: InspectorFieldOption;
  inspectorFieldProps: InspectorFieldProps;
  inspectorPanelHeaderProps: InspectorPanelHeaderProps;
  inspectorPanelSectionData: InspectorPanelSectionData;
  inspectorPanelSectionProps: InspectorPanelSectionProps;
};

void (null as PublicReactTypeSurface | null);

describe("@moritzbrantner/graph-editor", () => {
  test("resolves generic graph editor commands and shortcut events", async () => {
    const calls: string[] = [];
    const actions: Parameters<typeof createGraphEditorCommands>[0]["actions"] = {
      undo: () => {
        calls.push("undo");
      },
      redo: () => {
        calls.push("redo");
      },
      copy: () => {
        calls.push("copy");
      },
      paste: () => {
        calls.push("paste");
      },
      duplicate: () => {
        calls.push("duplicate");
      },
      delete: () => {
        calls.push("delete");
      },
      "select-all": () => {
        calls.push("select-all");
      },
      "fit-view": () => {
        calls.push("fit-view");
      },
      "auto-layout": () => {
        calls.push("auto-layout");
      },
      "export-json": () => {
        calls.push("export-json");
      },
      "import-json": () => {
        calls.push("import-json");
      },
      "group-selection": () => {
        calls.push("group-selection");
      },
      "ungroup-selection": () => {
        calls.push("ungroup-selection");
      },
      "tie-edges": () => {
        calls.push("tie-edges");
      },
      "untie-edges": () => {
        calls.push("untie-edges");
      },
      "find-node": () => {
        calls.push("find-node");
      },
      "trace-upstream": () => {
        calls.push("trace-upstream");
      },
      "trace-downstream": () => {
        calls.push("trace-downstream");
      },
      "collapse-groups": () => {
        calls.push("collapse-groups");
      },
      "expand-groups": () => {
        calls.push("expand-groups");
      },
      "add-note": () => {
        calls.push("add-note");
      },
      ...(Object.fromEntries(
        graphEditorAlignModes.map((mode) => [mode, () => void calls.push(mode)]),
      ) as Record<GraphEditorAlignMode, () => void>),
    };
    const commands = createGraphEditorCommands({
      actions,
      context: {
        document: { nodes: [], edges: [] },
        selection: { nodeIds: ["node-1"], edgeIds: [] },
        readOnly: false,
        canUndo: true,
        canRedo: false,
        canPaste: true,
      },
    });

    expect(
      getGraphEditorCommandFromKeyboardEvent({
        key: "d",
        ctrlKey: true,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        target: document.body,
      }),
    ).toBe("duplicate");
    expect(commands.find((command) => command.id === "redo")?.disabled).toBe(true);
    // Wire-tie commands need selected connections, and untie needs a tied one (#83).
    expect(commands.find((command) => command.id === "tie-edges")?.disabled).toBe(true);
    expect(commands.find((command) => command.id === "untie-edges")?.disabled).toBe(true);
    const edgeCommands = createGraphEditorCommands({
      actions,
      context: {
        document: {
          nodes: [],
          edges: [],
          wireTies: [{ id: "tie", edgeIds: ["edge-1"], x: 0, y: 0 }],
        },
        selection: { nodeIds: [], edgeIds: ["edge-1", "edge-2"] },
        readOnly: false,
      },
    });
    expect(edgeCommands.find((command) => command.id === "tie-edges")?.disabled).toBe(false);
    expect(edgeCommands.find((command) => command.id === "untie-edges")?.disabled).toBe(false);
    // Collapse and expand act on selected groups and the groups of selected nodes (#162).
    expect(commands.find((command) => command.id === "collapse-groups")?.disabled).toBe(true);
    const groupDocument = {
      nodes: [{ id: "node-1", label: "One", x: 0, y: 0 }],
      edges: [],
      groups: [
        { id: "open", label: "Open", nodeIds: ["node-1"] },
        { id: "closed", label: "Closed", nodeIds: [], minimized: true },
      ],
    };
    const groupCommands = createGraphEditorCommands({
      actions,
      context: {
        document: groupDocument,
        selection: { nodeIds: ["node-1"], edgeIds: [] },
        readOnly: false,
      },
    });
    expect(groupCommands.find((command) => command.id === "collapse-groups")?.disabled).toBe(false);
    expect(groupCommands.find((command) => command.id === "expand-groups")?.disabled).toBe(true);
    const readOnlyGroupCommands = createGraphEditorCommands({
      actions,
      context: {
        document: groupDocument,
        selection: { nodeIds: ["node-1"], edgeIds: [] },
        readOnly: true,
      },
    });
    expect(
      readOnlyGroupCommands.find((command) => command.id === "collapse-groups")?.disabled,
    ).toBe(true);
    expect(
      getGraphEditorCommandFromKeyboardEvent({
        key: "ArrowUp",
        ctrlKey: true,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        target: document.body,
      }),
    ).toBe("collapse-groups");
    await commands
      .find((command) => command.id === "duplicate")
      ?.run?.({
        altKey: false,
        ctrlKey: false,
        key: "",
        metaKey: false,
        shiftKey: false,
        target: document.body,
      });
    expect(calls).toEqual(["duplicate"]);
  });
});
