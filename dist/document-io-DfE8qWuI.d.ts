import { EditorDocumentAdapter } from '@moenarch/editor-core/serialization';
import { j as GraphEditorDocumentDiagnostic, n as GraphEditorDocumentValidationOptions, h as GraphEditorDocument } from './types-BUH3ynID.js';

declare class GraphEditorDocumentValidationError extends Error {
    name: "GraphEditorDocumentValidationError";
    diagnostics: GraphEditorDocumentDiagnostic[];
    constructor(diagnostics: GraphEditorDocumentDiagnostic[]);
}
declare function assertGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(value: unknown, options?: GraphEditorDocumentValidationOptions): asserts value is GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare const graphEditorDocumentAdapter: EditorDocumentAdapter<GraphEditorDocument>;
declare function readGraphEditorDocument(input: unknown, path?: string): GraphEditorDocument;

export { GraphEditorDocumentValidationError as G, assertGraphEditorDocument as a, graphEditorDocumentAdapter as g, readGraphEditorDocument as r };
