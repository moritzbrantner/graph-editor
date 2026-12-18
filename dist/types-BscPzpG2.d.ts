import { EditorOperationRuntimeState } from '@moenarch/editor-core/operations';
import { h as GraphEditorDocument, y as GraphEditorSelectionState, n as GraphEditorDocumentValidationOptions, e as GraphEditorConnectionValidationOptions, j as GraphEditorDocumentDiagnostic } from './types-BUH3ynID.js';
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
