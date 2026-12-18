import { EditorDocumentAdapter } from '@moenarch/editor-core/serialization';
import { h as GraphEditorDocumentDiagnostic, l as GraphEditorDocumentValidationOptions, G as GraphEditorDocument } from './types-sxdIii8k.js';

declare class GraphEditorDocumentValidationError extends Error {
    name: "GraphEditorDocumentValidationError";
    diagnostics: GraphEditorDocumentDiagnostic[];
    constructor(diagnostics: GraphEditorDocumentDiagnostic[]);
}
declare function assertGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(value: unknown, options?: GraphEditorDocumentValidationOptions): asserts value is GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare const graphEditorDocumentAdapter: EditorDocumentAdapter<GraphEditorDocument>;
declare function readGraphEditorDocument(input: unknown, path?: string): GraphEditorDocument;

export { GraphEditorDocumentValidationError as G, assertGraphEditorDocument as a, graphEditorDocumentAdapter as g, readGraphEditorDocument as r };
