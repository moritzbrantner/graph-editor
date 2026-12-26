import type * as React from "react";

export {
  graphEditorCommandShortcuts as graphWorkbenchCommandShortcuts,
  getGraphEditorCommandFromKeyboardEvent as getGraphWorkbenchCommandFromKeyboardEvent,
  getGraphEditorShortcutLabel as getGraphWorkbenchShortcutLabel,
  isGraphEditorEditableTarget as isGraphWorkbenchEditableTarget,
  type GraphEditorCommandId as GraphWorkbenchCommandId,
  type GraphEditorShortcutEvent as GraphWorkbenchShortcutEvent,
} from "../commands";

export type GraphWorkbenchAction = {
  id: import("../commands").GraphEditorCommandId | string;
  label: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  /** The first key binding as the reader's keyboard names it, for example `Ctrl+D` or `⌘D`. */
  shortcut?: string;
  /** Every key binding, as an `aria-keyshortcuts` value. */
  keyShortcuts?: string;
  disabled?: boolean;
  destructive?: boolean;
  run: () => void | Promise<void>;
};
