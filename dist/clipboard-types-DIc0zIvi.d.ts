import { s as GraphEditorNode, p as GraphEditorEdge, q as GraphEditorGroup, n as GraphEditorDocumentValidationOptions, h as GraphEditorDocument } from './types-BUH3ynID.js';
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
    /** Validation the pasted document must pass. Defaults to every rule. */
    validationOptions?: GraphEditorDocumentValidationOptions;
};
type GraphEditorPasteResult<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    nodeIds: string[];
    edgeIds: string[];
    groupIds?: string[];
};

export type { GraphEditorClipboardPayload as G, GraphEditorPasteOptions as a, GraphEditorPasteResult as b };
