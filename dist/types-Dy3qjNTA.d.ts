import { EditorOperationRuntimeState } from '@moenarch/editor-core/operations';
import { G as GraphEditorDocument, w as GraphEditorSelectionState, l as GraphEditorDocumentValidationOptions, d as GraphEditorConnectionValidationOptions, h as GraphEditorDocumentDiagnostic } from './types-sxdIii8k.js';
import { GraphEditorPlugin } from './plugins.js';

type GraphEditorRuntimeState<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = EditorOperationRuntimeState<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState> & {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    selection: GraphEditorSelectionState;
    diagnostics: GraphEditorDocumentDiagnostic[];
    selectedDiagnostics: GraphEditorDocumentDiagnostic[];
};
type GraphEditorRuntimeOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    initialDocument: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    initialSelection?: GraphEditorSelectionState | null;
    historyLimit?: number;
    operationHistoryLimit?: number;
    validationOptions?: GraphEditorDocumentValidationOptions;
    connectionValidationOptions?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>;
    plugins?: readonly GraphEditorPlugin<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState>[];
    disableHistory?: boolean;
};

export type { GraphEditorRuntimeOptions as G, GraphEditorRuntimeState as a };
