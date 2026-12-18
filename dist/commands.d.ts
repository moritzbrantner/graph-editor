import { EditorCommandContext, EditorResolvedCommandDefinition } from '@moenarch/editor-core/commands';
import { EditorHotkeyMap } from '@moenarch/editor-core/hotkeys';
import * as React from 'react';
import { f as GraphEditorDocument, w as GraphEditorSelectionState, x as GraphEditorViewport } from './types-C0ZUjgGW.js';
import { a as GraphEditorAlignMode } from './spatial-CjGV47hQ.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import './node-metrics-71XP7dPC.js';

type GraphEditorCommandId = "undo" | "redo" | "copy" | "paste" | "duplicate" | "delete" | "select-all" | "fit-view" | "auto-layout" | "export-json" | "import-json" | "group-selection" | "ungroup-selection" | "tie-edges" | "untie-edges" | "find-node" | "trace-upstream" | "trace-downstream" | "collapse-groups" | "expand-groups" | GraphEditorAlignMode;
type GraphEditorCommand = EditorResolvedCommandDefinition<GraphEditorCommandId>;
type GraphEditorShortcutEvent = Pick<KeyboardEvent | React.KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey" | "target">;
type CreateGraphEditorCommandsOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    context: EditorCommandContext<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState, GraphEditorViewport> & {
        canPaste?: boolean;
        canRedo?: boolean;
        canUndo?: boolean;
        selectedGroupCount?: number;
    };
    actions: Record<GraphEditorCommandId, () => void | Promise<void>>;
    labels?: Partial<Record<GraphEditorCommandId, React.ReactNode>>;
    disabled?: Partial<Record<GraphEditorCommandId, boolean>>;
    hotkeys?: Partial<EditorHotkeyMap<GraphEditorCommandId>>;
};
declare const graphEditorCommandShortcuts: EditorHotkeyMap<GraphEditorCommandId>;
declare function createGraphEditorCommands<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(options: CreateGraphEditorCommandsOptions<TNodeData, TEdgeData, TPortType>): readonly GraphEditorCommand[];
declare function getGraphEditorShortcutLabel(commandId: GraphEditorCommandId, hotkeys?: Partial<EditorHotkeyMap<GraphEditorCommandId>>): string;
declare function getGraphEditorCommandFromKeyboardEvent(event: GraphEditorShortcutEvent, hotkeys?: Partial<EditorHotkeyMap<GraphEditorCommandId>>): GraphEditorCommandId | null;
declare function isGraphEditorEditableTarget(target: EventTarget | null): boolean;

export { type CreateGraphEditorCommandsOptions, type GraphEditorCommand, type GraphEditorCommandId, type GraphEditorShortcutEvent, createGraphEditorCommands, getGraphEditorCommandFromKeyboardEvent, getGraphEditorShortcutLabel, graphEditorCommandShortcuts, isGraphEditorEditableTarget };
