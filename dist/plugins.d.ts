import { EditorPlugin, EditorPluginDiagnostic, EditorPluginRegistry } from '@moenarch/editor-core/plugins';
import { EditorCommandDiagnostic, EditorCommandContext, EditorResolvedCommandDefinition } from '@moenarch/editor-core/commands';
import { EditorOperationPreflightContext, EditorOperationPreflightIssue } from '@moenarch/editor-core/operations';
import { EditorRuntimeOptions } from '@moenarch/editor-core/runtime';
import { G as GraphEditorDocument, w as GraphEditorSelectionState, x as GraphEditorViewport } from './types-sxdIii8k.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';

type GraphEditorPlugin<TDocument = GraphEditorDocument, TSelection = GraphEditorSelectionState> = EditorPlugin<TDocument, TSelection>;
type GraphEditorPluginRegistry<TDocument = GraphEditorDocument, TSelection = GraphEditorSelectionState> = EditorPluginRegistry<TDocument, TSelection>;
type GraphEditorPluginDiagnostic = EditorPluginDiagnostic;
declare function createGraphEditorPluginRegistry<TDocument = GraphEditorDocument, TSelection = GraphEditorSelectionState>(plugins: readonly GraphEditorPlugin<TDocument, TSelection>[]): GraphEditorPluginRegistry<TDocument, TSelection>;
declare function getGraphEditorPluginDiagnostics<TDocument = GraphEditorDocument, TSelection = GraphEditorSelectionState>(registry: GraphEditorPluginRegistry<TDocument, TSelection>): readonly (GraphEditorPluginDiagnostic | EditorCommandDiagnostic<string>)[];
declare function resolveGraphEditorPluginRuntimeOptions<TDocument = GraphEditorDocument, TSelection = GraphEditorSelectionState>(registry: GraphEditorPluginRegistry<TDocument, TSelection>, baseOptions: EditorRuntimeOptions<TDocument, TSelection>): EditorRuntimeOptions<TDocument, TSelection> & {
    preflight: (context: EditorOperationPreflightContext<TDocument, TSelection>) => readonly EditorOperationPreflightIssue[];
};
declare function resolveGraphEditorPluginCommands<TDocument = GraphEditorDocument, TSelection = GraphEditorSelectionState, TViewport = GraphEditorViewport>(registry: GraphEditorPluginRegistry<TDocument, TSelection>, context: EditorCommandContext<TDocument, TSelection, TViewport>): readonly EditorResolvedCommandDefinition<string>[];

export { type GraphEditorPlugin, type GraphEditorPluginDiagnostic, type GraphEditorPluginRegistry, createGraphEditorPluginRegistry, getGraphEditorPluginDiagnostics, resolveGraphEditorPluginCommands, resolveGraphEditorPluginRuntimeOptions };
