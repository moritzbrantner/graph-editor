import { LocalStorageEditorStorageOptions, EditorStorageAdapter } from '@moenarch/editor-core/browser';
import { LoadEditorRuntimePersistenceOptions, EditorPersistenceState, SaveEditorRuntimePersistenceOptions } from '@moenarch/editor-core/persistence';
import { G as GraphEditorDocument, w as GraphEditorSelectionState } from './types-sxdIii8k.js';
import { a as GraphEditorRuntimeState } from './types-Dy3qjNTA.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import '@moenarch/editor-core/operations';
import './plugins.js';
import '@moenarch/editor-core/plugins';
import '@moenarch/editor-core/commands';
import '@moenarch/editor-core/runtime';

type GraphEditorStorageAdapter<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = EditorStorageAdapter<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>;
type GraphEditorLocalStorageOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = LocalStorageEditorStorageOptions<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>;
type LoadGraphEditorRuntimePersistenceOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = LoadEditorRuntimePersistenceOptions<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState>;
type SaveGraphEditorRuntimePersistenceOptions = SaveEditorRuntimePersistenceOptions;
type LoadGraphEditorRuntimePersistenceResult<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
    persistence: EditorPersistenceState;
};
type SaveGraphEditorRuntimePersistenceResult<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = LoadGraphEditorRuntimePersistenceResult<TNodeData, TEdgeData, TPortType> & {
    saved: boolean;
    revision: number;
};
declare function createGraphEditorLocalStorage<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(options: GraphEditorLocalStorageOptions<TNodeData, TEdgeData, TPortType>): GraphEditorStorageAdapter<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorMemoryStorage<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(initialDocument?: GraphEditorDocument<TNodeData, TEdgeData, TPortType> | null): GraphEditorStorageAdapter<TNodeData, TEdgeData, TPortType>;
declare function loadGraphEditorRuntimePersistence<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, storage: GraphEditorStorageAdapter<TNodeData, TEdgeData, TPortType>, options?: LoadGraphEditorRuntimePersistenceOptions<TNodeData, TEdgeData, TPortType>): Promise<LoadGraphEditorRuntimePersistenceResult<TNodeData, TEdgeData, TPortType>>;
declare function saveGraphEditorRuntimePersistence<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, storage: GraphEditorStorageAdapter<TNodeData, TEdgeData, TPortType>, options?: SaveGraphEditorRuntimePersistenceOptions): Promise<SaveGraphEditorRuntimePersistenceResult<TNodeData, TEdgeData, TPortType>>;

export { type GraphEditorLocalStorageOptions, type GraphEditorStorageAdapter, type LoadGraphEditorRuntimePersistenceOptions, type LoadGraphEditorRuntimePersistenceResult, type SaveGraphEditorRuntimePersistenceOptions, type SaveGraphEditorRuntimePersistenceResult, createGraphEditorLocalStorage, createGraphEditorMemoryStorage, loadGraphEditorRuntimePersistence, saveGraphEditorRuntimePersistence };
