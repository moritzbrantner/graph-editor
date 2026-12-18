import { EditorDocumentMigrations, ReadEditorDocumentOptions, SerializeEditorDocumentOptions, SerializedEditorDocument } from '@moenarch/editor-core/serialization';
import { f as GraphEditorDocument } from './types-C0ZUjgGW.js';
import { b as graphEditorDocumentFormat, c as graphEditorSchemaVersion } from './constants-_NXtRtPP.js';
export { g as graphEditorDocumentAdapter } from './document-io-DP1aeXGP.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';

type SerializedGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = SerializedEditorDocument<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, typeof graphEditorDocumentFormat, typeof graphEditorSchemaVersion>;
type GraphEditorDocumentMigrations<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = EditorDocumentMigrations<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>;
type GraphEditorSerializeDocumentOptions = SerializeEditorDocumentOptions;
type SerializeGraphEditorDocumentOptions = SerializeEditorDocumentOptions;
type GraphEditorReadDocumentOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = ReadEditorDocumentOptions<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>;
type ReadGraphEditorDocumentOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = GraphEditorReadDocumentOptions<TNodeData, TEdgeData, TPortType>;

declare function serializeGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: SerializeGraphEditorDocumentOptions): SerializedGraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function readSerializedGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(input: unknown, options?: ReadGraphEditorDocumentOptions<TNodeData, TEdgeData, TPortType>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function parseGraphEditorDocumentJson<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(text: string, options?: ReadGraphEditorDocumentOptions<TNodeData, TEdgeData, TPortType>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

export { type GraphEditorDocumentMigrations, type GraphEditorReadDocumentOptions, type GraphEditorSerializeDocumentOptions, type ReadGraphEditorDocumentOptions, type SerializeGraphEditorDocumentOptions, type SerializedGraphEditorDocument, parseGraphEditorDocumentJson, readSerializedGraphEditorDocument, serializeGraphEditorDocument };
