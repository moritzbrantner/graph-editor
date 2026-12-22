import {
  getGraphEditorAlignItems,
  getGraphEditorAlignMinimumItems,
  graphEditorAlignModeLabels,
  graphEditorAlignModes
} from "./chunk-KSTBUIJ4.js";
import {
  getGraphEditorGroupCollapseTargets,
  getGraphEditorWireTieByEdgeId
} from "./chunk-6GQEM2D5.js";

// src/commands.ts
import {
  resolveEditorCommands
} from "@moenarch/editor-core/commands";
import {
  formatEditorShortcutLabel,
  isEditorEditableTarget,
  matchesEditorHotkey,
  resolveEditorHotkeys
} from "@moenarch/editor-core/hotkeys";
var graphEditorCommandShortcuts = {
  undo: ["Mod+Z"],
  redo: ["Mod+Shift+Z", "Mod+Y"],
  copy: ["Mod+C"],
  paste: ["Mod+V"],
  duplicate: ["Mod+D"],
  delete: ["Delete", "Backspace"],
  "select-all": ["Mod+A"],
  "fit-view": [],
  "auto-layout": [],
  "export-json": [],
  "import-json": [],
  "group-selection": [],
  "ungroup-selection": [],
  "tie-edges": [],
  "untie-edges": [],
  "find-node": ["Mod+F"],
  "trace-upstream": [],
  "trace-downstream": [],
  "collapse-groups": ["Mod+ArrowUp"],
  "expand-groups": ["Mod+ArrowDown"],
  "add-note": ["Shift+N"],
  // Align and distribute (#217) are unbound by default: Alt+letter shortcuts type characters on
  // macOS keyboards. Bind them in the hotkey settings or with `hotkeys`.
  "align-left": [],
  "align-center-x": [],
  "align-right": [],
  "align-top": [],
  "align-center-y": [],
  "align-bottom": [],
  "distribute-horizontal": [],
  "distribute-vertical": []
};
function createGraphEditorCommands(options) {
  const definitions = createGraphEditorCommandDefinitions(options);
  return resolveEditorCommands(definitions, options.context).map((command2) => {
    command2.disabled = command2.disabled || options.disabled?.[command2.id] === true;
    return command2;
  });
}
function getGraphEditorShortcutLabel(commandId, hotkeys = {}) {
  const resolvedHotkeys = resolveEditorHotkeys(graphEditorCommandShortcuts, hotkeys);
  return formatEditorShortcutLabel(resolvedHotkeys[commandId][0] ?? "");
}
function getGraphEditorCommandFromKeyboardEvent(event, hotkeys = {}) {
  if (isEditorEditableTarget(event.target)) {
    return null;
  }
  const keyboardEvent = {
    altKey: Boolean(event.altKey),
    ctrlKey: Boolean(event.ctrlKey),
    key: event.key,
    metaKey: Boolean(event.metaKey),
    shiftKey: Boolean(event.shiftKey),
    target: event.target
  };
  const resolvedHotkeys = resolveEditorHotkeys(graphEditorCommandShortcuts, hotkeys);
  return Object.entries(resolvedHotkeys).find(
    ([, commandHotkeys]) => commandHotkeys.some((hotkey) => matchesEditorHotkey(keyboardEvent, hotkey))
  )?.[0] ?? null;
}
function isGraphEditorEditableTarget(target) {
  return isEditorEditableTarget(target);
}
function createGraphEditorCommandDefinitions(options) {
  const selection = options.context.selection;
  const hasSelection = selection.nodeIds.length > 0 || selection.edgeIds.length > 0 || (selection.groupIds?.length ?? 0) > 0;
  const nodeSelectionCount = selection.nodeIds.length;
  const selectedGroupCount = options.context.selectedGroupCount ?? selection.groupIds?.length ?? 0;
  const canUndo = options.context.canUndo ?? false;
  const canRedo = options.context.canRedo ?? false;
  const canPaste = options.context.canPaste ?? false;
  const hotkeys = resolveEditorHotkeys(graphEditorCommandShortcuts, options.hotkeys);
  let alignItemCount;
  const getAlignItemCount = () => alignItemCount ??= getGraphEditorAlignItems(options.context.document, selection).length;
  return [
    command("undo", options, hotkeys, { canRun: () => canUndo }),
    command("redo", options, hotkeys, { canRun: () => canRedo }),
    command("copy", options, hotkeys, { canRun: () => hasSelection }),
    command("paste", options, hotkeys, { canRun: () => canPaste }),
    command("duplicate", options, hotkeys, { canRun: () => nodeSelectionCount > 0 }),
    command("delete", options, hotkeys, {
      canRun: () => hasSelection,
      destructive: true
    }),
    command("select-all", options, hotkeys, { canRun: () => true }),
    command("fit-view", options, hotkeys, { canRun: () => true }),
    command("auto-layout", options, hotkeys, { canRun: () => true }),
    command("export-json", options, hotkeys, { canRun: () => true }),
    command("import-json", options, hotkeys, { canRun: () => true }),
    command("group-selection", options, hotkeys, { canRun: () => nodeSelectionCount > 0 }),
    command("ungroup-selection", options, hotkeys, { canRun: () => selectedGroupCount > 0 }),
    command("tie-edges", options, hotkeys, { canRun: () => selection.edgeIds.length > 0 }),
    command("untie-edges", options, hotkeys, {
      canRun: () => {
        const tiedEdgeIds = getGraphEditorWireTieByEdgeId(options.context.document.wireTies);
        return selection.edgeIds.some((edgeId) => tiedEdgeIds.has(edgeId));
      }
    }),
    command("find-node", options, hotkeys, { canRun: () => true }),
    command("trace-upstream", options, hotkeys, { canRun: () => nodeSelectionCount > 0 }),
    command("trace-downstream", options, hotkeys, { canRun: () => nodeSelectionCount > 0 }),
    command("collapse-groups", options, hotkeys, {
      canRun: () => getGraphEditorGroupCollapseTargets(options.context.document, selection, true).length > 0
    }),
    command("expand-groups", options, hotkeys, {
      canRun: () => getGraphEditorGroupCollapseTargets(options.context.document, selection, false).length > 0
    }),
    // A note (#218) can always be added to an editable document; hosts without notes disable it.
    command("add-note", options, hotkeys, { canRun: () => true }),
    // Selected nodes and selected groups (each one item) align; 2 items to align, 3 to distribute.
    ...graphEditorAlignModes.map(
      (mode) => command(mode, options, hotkeys, {
        canRun: () => getAlignItemCount() >= getGraphEditorAlignMinimumItems(mode)
      })
    )
  ];
}
function command(id, options, hotkeys, config) {
  return {
    id,
    label: typeof options.labels?.[id] === "string" ? options.labels[id] : graphEditorCommandLabels[id],
    hotkeys: hotkeys[id],
    canRun: (context) => options.disabled?.[id] !== true && (isReadOnlyAllowedCommand(id) || context.readOnly !== true) && config.canRun(),
    run: options.actions[id],
    ...config.destructive ? { group: "destructive" } : {}
  };
}
function isReadOnlyAllowedCommand(id) {
  return id === "copy" || id === "export-json" || id === "fit-view" || id === "select-all" || id === "find-node" || id === "trace-upstream" || id === "trace-downstream";
}
var graphEditorCommandLabels = {
  undo: "Undo",
  redo: "Redo",
  copy: "Copy",
  paste: "Paste",
  duplicate: "Duplicate",
  delete: "Delete",
  "select-all": "Select all",
  "fit-view": "Fit view",
  "auto-layout": "Auto layout",
  "export-json": "Export JSON",
  "import-json": "Import JSON",
  "group-selection": "Group selection",
  "ungroup-selection": "Ungroup selection",
  "tie-edges": "Tie connections",
  "untie-edges": "Untie connections",
  "find-node": "Find node",
  "trace-upstream": "Trace upstream",
  "trace-downstream": "Trace downstream",
  "collapse-groups": "Collapse group",
  "expand-groups": "Expand group",
  "add-note": "Add note",
  ...graphEditorAlignModeLabels
};

export {
  graphEditorCommandShortcuts,
  createGraphEditorCommands,
  getGraphEditorShortcutLabel,
  getGraphEditorCommandFromKeyboardEvent,
  isGraphEditorEditableTarget
};
