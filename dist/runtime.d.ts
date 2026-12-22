import { ApplyEditorOperationOptions } from '@moenarch/editor-core/operations';
import { EditorRuntimeState } from '@moenarch/editor-core/runtime';
import { h as GraphEditorDocument, y as GraphEditorSelectionState } from './types-BUH3ynID.js';
import { b as GraphEditorOperation } from './align-Bh42s8Sb.js';
import { a as GraphEditorRuntimeState, G as GraphEditorRuntimeOptions } from './types-BscPzpG2.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import './node-metrics-CKAC_WBK.js';
import './spatial-Cotv9V_1.js';
import './wire-ties-CpKugI5J.js';
import './layout.js';
import './patches.js';
import '@moenarch/editor-core/patches';
import './plugins.js';
import '@moenarch/editor-core/plugins';
import '@moenarch/editor-core/commands';

declare function createGraphEditorRuntime<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(options: GraphEditorRuntimeOptions<TNodeData, TEdgeData, TPortType>): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function applyGraphEditorOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>, options?: ApplyEditorOperationOptions): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function undoGraphEditorRuntime<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function redoGraphEditorRuntime<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function resetGraphEditorRuntime<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: {
    selection?: GraphEditorSelectionState | null;
    markSaved?: boolean;
    /**
     * Keeps the undo/redo stacks instead of clearing them. For restoring the document a live
     * gesture started from (for example after unrecorded drag frames) so the gesture can then be
     * recorded as one operation on top of the existing history.
     */
    preserveOperationHistory?: boolean;
}): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function setGraphEditorRuntimeSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState | null): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function markGraphEditorRuntimeSaved<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
declare function replaceGraphEditorRuntimeCoreState<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, runtime: EditorRuntimeState<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState>, options?: {
    clearIssues?: boolean;
    clearOperationHistory?: boolean;
}): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;

export { GraphEditorRuntimeOptions, GraphEditorRuntimeState, applyGraphEditorOperation, createGraphEditorRuntime, markGraphEditorRuntimeSaved, redoGraphEditorRuntime, replaceGraphEditorRuntimeCoreState, resetGraphEditorRuntime, setGraphEditorRuntimeSelection, undoGraphEditorRuntime };
