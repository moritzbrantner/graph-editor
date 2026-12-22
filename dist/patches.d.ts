import { ApplyEditorPatchOptions, DiffEditorJsonOptions, EditorPatch } from '@moenarch/editor-core/patches';
export { invertEditorPatch as invertGraphEditorDocumentPatch, isEditorPatchEmpty as isGraphEditorDocumentPatchEmpty } from '@moenarch/editor-core/patches';
import { n as GraphEditorDocumentValidationOptions, h as GraphEditorDocument } from './types-BUH3ynID.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';

type GraphEditorDocumentPatch = EditorPatch;
type DiffGraphEditorDocumentsOptions = DiffEditorJsonOptions;
type ApplyGraphEditorDocumentPatchOptions = ApplyEditorPatchOptions & GraphEditorDocumentValidationOptions & {
    normalize?: boolean;
};
declare function diffGraphEditorDocuments<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(before: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, after: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: DiffGraphEditorDocumentsOptions): GraphEditorDocumentPatch;
declare function applyGraphEditorDocumentPatch<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, patch: GraphEditorDocumentPatch, options?: ApplyGraphEditorDocumentPatchOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

export { type ApplyGraphEditorDocumentPatchOptions, type DiffGraphEditorDocumentsOptions, type GraphEditorDocumentPatch, applyGraphEditorDocumentPatch, diffGraphEditorDocuments };
