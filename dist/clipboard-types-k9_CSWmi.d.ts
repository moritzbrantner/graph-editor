import { q as GraphEditorNode, n as GraphEditorEdge, o as GraphEditorGroup, f as GraphEditorDocument } from './types-C0ZUjgGW.js';
import { g as graphEditorClipboardFormat, a as graphEditorClipboardVersion } from './constants-_NXtRtPP.js';

type GraphEditorClipboardPayload<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    format: typeof graphEditorClipboardFormat;
    version: typeof graphEditorClipboardVersion;
    copiedAt: string;
    sourceDocumentId?: string;
    nodes: Array<GraphEditorNode<TNodeData, TPortType>>;
    edges: Array<GraphEditorEdge<TEdgeData>>;
    groups?: Array<GraphEditorGroup>;
};
type GraphEditorPasteOptions = {
    offsetX?: number;
    offsetY?: number;
    createNodeId?: (baseId: string, existingIds: ReadonlySet<string>) => string;
    createEdgeId?: (baseId: string, existingIds: ReadonlySet<string>) => string;
};
type GraphEditorPasteResult<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    nodeIds: string[];
    edgeIds: string[];
    groupIds?: string[];
};

export type { GraphEditorClipboardPayload as G, GraphEditorPasteOptions as a, GraphEditorPasteResult as b };
