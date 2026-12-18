import { type EditorCommandDefinition } from "@moenarch/editor-core/hotkeys";
import { createEditorDocumentIoCommands } from "@moenarch/editor-core/runtime";

import { type GraphEditorDocument, type GraphEditorSelectionState } from "../../core";
import { type GraphEditorRuntimeState } from "../../runtime";
import {
  getGraphEditorAlignMinimumItems,
  graphEditorAlignModeLabels,
  graphEditorAlignModes,
} from "../../spatial";
import {
  graphWorkbenchCommandShortcuts,
  getGraphWorkbenchShortcutLabel,
  type GraphWorkbenchAction,
  type GraphWorkbenchCommandId,
} from "../workbench-commands";
import { type GraphWorkbenchController } from "./types";

export function createGraphWorkbenchActions<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>({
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
  annotationsEnabled = true,
}: {
  actions: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>["actions"];
  canPaste: boolean;
  canRedo: boolean;
  canUndo: boolean;
  hasSelection: boolean;
  /** Nodes the layout command would arrange; two or more arrange only the selection. */
  layoutSelectionCount?: number;
  nodeSelectionCount: number;
  readOnly: boolean;
  runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>["runtime"];
  selectedGroupCount: number;
  /** Selected connections; "Tie connections" needs at least one. */
  selectedEdgeCount?: number;
  /** Selected connections that are in a wire tie; "Untie connections" needs at least one. */
  selectedTiedEdgeCount?: number;
  /** Groups "Collapse group" would collapse: selected or holding selected nodes, expanded. */
  collapsibleGroupCount?: number;
  /** Groups "Expand group" would expand: selected (or holding selected nodes) and collapsed. */
  expandableGroupCount?: number;
  /** Items the align commands act on: selected nodes and selected groups (one item each). */
  alignItemCount?: number;
  /** Whether canvas notes are on (#218); "Add note" is disabled otherwise. */
  annotationsEnabled?: boolean;
}): GraphWorkbenchAction[] {
  const documentIoActions = createEditorDocumentIoCommands<
    GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    GraphEditorSelectionState
  >({
    runtime,
    export: {
      disabled: false,
      run: actions.exportJson,
    },
    import: {
      disabled: readOnly,
      run: () => actions.importJson(),
    },
    include: ["export", "import"],
    labels: {
      export: "Export JSON",
      import: "Import JSON",
    },
  });
  const documentIoWorkbenchActions: GraphWorkbenchAction[] = documentIoActions.map((command) => ({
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
        target: null,
      });
    },
  }));

  return [
    {
      id: "undo",
      label: "Undo",
      shortcut: getGraphWorkbenchShortcutLabel("undo"),
      disabled: readOnly || !canUndo,
      run: actions.undo,
    },
    {
      id: "redo",
      label: "Redo",
      shortcut: getGraphWorkbenchShortcutLabel("redo"),
      disabled: readOnly || !canRedo,
      run: actions.redo,
    },
    {
      id: "copy",
      label: "Copy",
      shortcut: getGraphWorkbenchShortcutLabel("copy"),
      disabled: !hasSelection,
      run: actions.copySelection,
    },
    {
      id: "paste",
      label: "Paste",
      shortcut: getGraphWorkbenchShortcutLabel("paste"),
      disabled: readOnly || !canPaste,
      run: actions.pasteSelection,
    },
    {
      id: "duplicate",
      label: "Duplicate",
      shortcut: getGraphWorkbenchShortcutLabel("duplicate"),
      disabled: readOnly || nodeSelectionCount === 0,
      run: actions.duplicateSelection,
    },
    {
      id: "delete",
      label: "Delete",
      shortcut: getGraphWorkbenchShortcutLabel("delete"),
      destructive: true,
      disabled: readOnly || !hasSelection,
      run: actions.deleteSelection,
    },
    {
      id: "select-all",
      label: "Select all",
      shortcut: getGraphWorkbenchShortcutLabel("select-all"),
      disabled: false,
      run: actions.selectAll,
    },
    {
      id: "fit-view",
      label: "Fit view",
      disabled: false,
      run: actions.fitView,
    },
    {
      id: "auto-layout",
      label: layoutSelectionCount >= 2 ? "Arrange selection" : "Auto layout",
      disabled: readOnly,
      run: actions.autoLayout,
    },
    ...documentIoWorkbenchActions,
    {
      id: "group-selection",
      label: "Group selection",
      disabled: readOnly || nodeSelectionCount < 1,
      run: actions.groupSelection,
    },
    {
      id: "ungroup-selection",
      label: "Ungroup selection",
      disabled: readOnly || selectedGroupCount < 1,
      run: actions.ungroupSelection,
    },
    {
      id: "tie-edges",
      label: "Tie connections",
      disabled: readOnly || selectedEdgeCount < 1,
      run: actions.tieSelection,
    },
    {
      id: "untie-edges",
      label: "Untie connections",
      disabled: readOnly || selectedTiedEdgeCount < 1,
      run: actions.untieSelection,
    },
    // Navigation (#161): available read-only; none of them edits the document.
    {
      id: "find-node",
      label: "Find node",
      shortcut: getGraphWorkbenchShortcutLabel("find-node"),
      disabled: false,
      run: actions.findNode,
    },
    {
      id: "trace-upstream",
      label: "Trace upstream",
      disabled: nodeSelectionCount === 0,
      run: () => actions.traceSelection("upstream"),
    },
    {
      id: "trace-downstream",
      label: "Trace downstream",
      disabled: nodeSelectionCount === 0,
      run: () => actions.traceSelection("downstream"),
    },
    {
      id: "collapse-groups",
      label: collapsibleGroupCount > 1 ? "Collapse groups" : "Collapse group",
      shortcut: getGraphWorkbenchShortcutLabel("collapse-groups"),
      disabled: readOnly || collapsibleGroupCount < 1,
      run: actions.collapseSelection,
    },
    {
      id: "expand-groups",
      label: expandableGroupCount > 1 ? "Expand groups" : "Expand group",
      shortcut: getGraphWorkbenchShortcutLabel("expand-groups"),
      disabled: readOnly || expandableGroupCount < 1,
      run: actions.expandSelection,
    },
    // Canvas notes (#218): beside the selected node or group, else in the middle of the view.
    {
      id: "add-note",
      label: "Add note",
      shortcut: getGraphWorkbenchShortcutLabel("add-note"),
      disabled: readOnly || !annotationsEnabled,
      run: actions.addNote,
    },
    // Align and distribute (#217): read-only canvases offer none of them.
    ...graphEditorAlignModes.map((mode) => ({
      id: mode,
      label: graphEditorAlignModeLabels[mode],
      shortcut: getGraphWorkbenchShortcutLabel(mode) || undefined,
      disabled: readOnly || alignItemCount < getGraphEditorAlignMinimumItems(mode),
      run: () => actions.alignSelection(mode),
    })),
  ];
}

export function createGraphWorkbenchHotkeyCommands(
  commands: readonly GraphWorkbenchAction[],
): Array<EditorCommandDefinition<GraphWorkbenchCommandId | string>> {
  return commands.map((command) => ({
    disabled: command.disabled,
    hotkeys: graphWorkbenchCommandShortcuts[command.id as GraphWorkbenchCommandId] ?? [],
    id: command.id,
    label: String(command.label ?? command.id),
    run: command.run,
  }));
}
