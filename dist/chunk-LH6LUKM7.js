import {
  graphEditorCommandShortcuts
} from "./chunk-5Z6OHIHD.js";
import {
  graphEditorAlignModeLabels,
  graphEditorAlignModes
} from "./chunk-ERP2B35P.js";

// src/hotkeys.ts
import {
  getEditorHotkeyConflicts as getEditorCoreHotkeyConflicts,
  resolveEditorHotkeys
} from "@moenarch/editor-core/hotkeys";
var graphEditorDefaultHotkeys = {
  ...graphEditorCommandShortcuts,
  "selection.clear": ["Escape"],
  "navigate.up": ["ArrowUp"],
  "navigate.right": ["ArrowRight"],
  "navigate.down": ["ArrowDown"],
  "navigate.left": ["ArrowLeft"],
  "move.up": ["Shift+ArrowUp"],
  "move.right": ["Shift+ArrowRight"],
  "move.down": ["Shift+ArrowDown"],
  "move.left": ["Shift+ArrowLeft"],
  "move-fine.up": ["Alt+Shift+ArrowUp"],
  "move-fine.right": ["Alt+Shift+ArrowRight"],
  "move-fine.down": ["Alt+Shift+ArrowDown"],
  "move-fine.left": ["Alt+Shift+ArrowLeft"]
};
var graphEditorHotkeyDefinitions = [
  { id: "undo", label: "Undo", group: "Commands" },
  { id: "redo", label: "Redo", group: "Commands" },
  { id: "copy", label: "Copy", group: "Commands" },
  { id: "paste", label: "Paste", group: "Commands" },
  { id: "duplicate", label: "Duplicate", group: "Commands" },
  { id: "delete", label: "Delete selection", group: "Commands" },
  { id: "select-all", label: "Select all", group: "Commands" },
  { id: "fit-view", label: "Fit view", group: "Commands" },
  { id: "auto-layout", label: "Auto layout", group: "Commands" },
  { id: "export-json", label: "Export JSON", group: "Commands" },
  { id: "import-json", label: "Import JSON", group: "Commands" },
  { id: "group-selection", label: "Group selection", group: "Commands" },
  { id: "ungroup-selection", label: "Ungroup selection", group: "Commands" },
  { id: "tie-edges", label: "Tie connections", group: "Commands" },
  { id: "untie-edges", label: "Untie connections", group: "Commands" },
  { id: "find-node", label: "Find node", group: "Navigation" },
  { id: "trace-upstream", label: "Trace upstream", group: "Navigation" },
  { id: "trace-downstream", label: "Trace downstream", group: "Navigation" },
  { id: "collapse-groups", label: "Collapse group", group: "Commands" },
  { id: "expand-groups", label: "Expand group", group: "Commands" },
  { id: "add-note", label: "Add note", group: "Commands" },
  ...graphEditorAlignModes.map((id) => ({
    id,
    label: graphEditorAlignModeLabels[id],
    group: "Commands"
  })),
  { id: "selection.clear", label: "Clear selection / cancel", group: "Navigation" },
  { id: "navigate.up", label: "Navigate up", group: "Navigation" },
  { id: "navigate.right", label: "Navigate right", group: "Navigation" },
  { id: "navigate.down", label: "Navigate down", group: "Navigation" },
  { id: "navigate.left", label: "Navigate left", group: "Navigation" },
  { id: "move.up", label: "Move selection up", group: "Movement" },
  { id: "move.right", label: "Move selection right", group: "Movement" },
  { id: "move.down", label: "Move selection down", group: "Movement" },
  { id: "move.left", label: "Move selection left", group: "Movement" },
  { id: "move-fine.up", label: "Move selection up finely", group: "Movement" },
  { id: "move-fine.right", label: "Move selection right finely", group: "Movement" },
  { id: "move-fine.down", label: "Move selection down finely", group: "Movement" },
  { id: "move-fine.left", label: "Move selection left finely", group: "Movement" }
];
function resolveGraphEditorHotkeys(overrides = {}) {
  return resolveEditorHotkeys(graphEditorDefaultHotkeys, overrides);
}
function getGraphEditorHotkeyConflicts(id, hotkey, hotkeys = graphEditorDefaultHotkeys) {
  return getEditorCoreHotkeyConflicts(id, hotkey, hotkeys);
}

export {
  graphEditorDefaultHotkeys,
  graphEditorHotkeyDefinitions,
  resolveGraphEditorHotkeys,
  getGraphEditorHotkeyConflicts
};
