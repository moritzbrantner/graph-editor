import { EditorHotkeyMap } from '@moenarch/editor-core/hotkeys';
import { GraphEditorCommandId } from './commands.js';
import '@moenarch/editor-core/commands';
import 'react';
import './types-C0ZUjgGW.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import './spatial-CjGV47hQ.js';
import './node-metrics-71XP7dPC.js';

type GraphEditorCanvasHotkeyId = "selection.clear" | "navigate.up" | "navigate.right" | "navigate.down" | "navigate.left" | "move.up" | "move.right" | "move.down" | "move.left" | "move-fine.up" | "move-fine.right" | "move-fine.down" | "move-fine.left";
type GraphEditorHotkeyId = GraphEditorCommandId | GraphEditorCanvasHotkeyId;
type GraphEditorHotkeyMap = EditorHotkeyMap<GraphEditorHotkeyId>;
type GraphEditorHotkeyOverrides = Partial<GraphEditorHotkeyMap>;
type GraphEditorHotkeyDefinition = {
    id: GraphEditorHotkeyId;
    label: string;
    group: "Commands" | "Navigation" | "Movement";
};
declare const graphEditorDefaultHotkeys: GraphEditorHotkeyMap;
declare const graphEditorHotkeyDefinitions: readonly GraphEditorHotkeyDefinition[];
declare function resolveGraphEditorHotkeys(overrides?: GraphEditorHotkeyOverrides): GraphEditorHotkeyMap;
declare function getGraphEditorHotkeyConflicts(id: GraphEditorHotkeyId, hotkey: string, hotkeys?: GraphEditorHotkeyMap): GraphEditorHotkeyId[];

export { type GraphEditorCanvasHotkeyId, type GraphEditorHotkeyDefinition, type GraphEditorHotkeyId, type GraphEditorHotkeyMap, type GraphEditorHotkeyOverrides, getGraphEditorHotkeyConflicts, graphEditorDefaultHotkeys, graphEditorHotkeyDefinitions, resolveGraphEditorHotkeys };
