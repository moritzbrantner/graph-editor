import { ApplyEditorPatchOptions, DiffEditorJsonOptions, EditorPatch } from '@moenarch/editor-core/patches';
export { invertEditorPatch as invertGraphEditorDocumentPatch, isEditorPatchEmpty as isGraphEditorDocumentPatchEmpty } from '@moenarch/editor-core/patches';
import { G as GraphEditorDocument } from './types-sxdIii8k.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';

type GraphEditorDocumentPatch = EditorPatch;
type DiffGraphEditorDocumentsOptions = DiffEditorJsonOptions;
type ApplyGraphEditorDocumentPatchOptions = ApplyEditorPatchOptions & {
    normalize?: boolean;
};
declare function diffGraphEditorDocuments<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(before: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, after: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: DiffGraphEditorDocumentsOptions): GraphEditorDocumentPatch;
declare function applyGraphEditorDocumentPatch<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, patch: GraphEditorDocumentPatch, options?: ApplyGraphEditorDocumentPatchOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

export { type ApplyGraphEditorDocumentPatchOptions, type DiffGraphEditorDocumentsOptions, type GraphEditorDocumentPatch, applyGraphEditorDocumentPatch, diffGraphEditorDocuments };
