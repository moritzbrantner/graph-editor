import { EditorOperationLogMigrations, SerializedEditorOperation, SerializedEditorOperationLog, EditorOperationLogAdapter, ReadEditorOperationLogOptions } from '@moenarch/editor-core/operations';
import { s as GraphEditorNode, y as GraphEditorSelectionState, p as GraphEditorEdge, z as GraphEditorViewport, h as GraphEditorDocument } from './types-BUH3ynID.js';
import { b as GraphEditorWireTieChange, G as GraphEditorAnnotationChange } from './wire-ties-CpKugI5J.js';
import { GraphEditorLayoutOptions } from './layout.js';
import { G as GraphEditorAlignOperationPayload, b as GraphEditorOperation } from './align-Bh42s8Sb.js';
import { GraphEditorDocumentPatch } from './patches.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import './node-metrics-CKAC_WBK.js';
import './spatial-Cotv9V_1.js';
import '@moenarch/editor-core/patches';

declare const graphEditorOperationLogFormat = "@moritzbrantner/graph-editor/operations";
declare const graphEditorOperationLogSchemaVersion = 1;
type GraphEditorSerializedOperationPayload<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    type: "graph.add-node";
    node: GraphEditorNode<TNodeData, TPortType>;
} | {
    type: "graph.update-node";
    nodeId: string;
    patch: Partial<GraphEditorNode<TNodeData, TPortType>>;
} | {
    type: "graph.move-nodes";
    positionsByNodeId: Record<string, {
        x: number;
        y: number;
    }>;
} | {
    type: "graph.remove-selection";
    selection: GraphEditorSelectionState;
} | {
    type: "graph.add-edge";
    edge: GraphEditorEdge<TEdgeData>;
} | {
    type: "graph.update-edge";
    edgeId: string;
    patch: Partial<GraphEditorEdge<TEdgeData>>;
} | {
    type: "graph.remove-edge";
    edgeId: string;
} | {
    type: "graph.create-group";
    nodeIds: string[];
    id?: string;
    label?: string;
} | {
    type: "graph.ungroup";
    groupIds: string[];
} | {
    type: "graph.collapse-groups";
    groupIds: string[];
    collapsed: boolean;
} | {
    type: "graph.layout";
    options?: GraphEditorLayoutOptions<TNodeData>;
} | ({
    type: "graph.align";
} & GraphEditorAlignOperationPayload) | {
    type: "graph.update-viewport";
    viewport: GraphEditorViewport;
} | {
    type: "graph.replace-document";
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
} | {
    type: "graph.patch";
    patch: GraphEditorDocumentPatch;
} | {
    type: "graph.wire-tie";
    change: GraphEditorWireTieChange;
} | {
    type: "graph.annotation";
    change: GraphEditorAnnotationChange;
} | {
    type: "graph.duplicate-selection";
    unsupported: true;
    reason?: string;
} | {
    type: "graph.paste";
    unsupported: true;
    reason?: string;
};
type GraphEditorSerializedOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = SerializedEditorOperation<GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>, GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>["type"], typeof graphEditorOperationLogSchemaVersion>;
type SerializedGraphEditorOperationLog<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = SerializedEditorOperationLog<GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>, typeof graphEditorOperationLogFormat, typeof graphEditorOperationLogSchemaVersion>;
type GraphEditorOperationLogMigrations<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = EditorOperationLogMigrations<GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>>;
type SerializeGraphEditorOperationOptions = {
    id?: string;
    label?: string;
    origin?: GraphEditorSerializedOperation["origin"];
    mergeKey?: string;
    createdAt?: string | Date;
    metadata?: Record<string, unknown>;
};
declare const graphEditorOperationLogAdapter: EditorOperationLogAdapter<GraphEditorSerializedOperation>;
declare function serializeGraphEditorOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(type: GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>["type"], payload: GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>, options?: SerializeGraphEditorOperationOptions): GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>;
declare function serializeGraphEditorOperationLog<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(operations: readonly GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>[], options?: {
    exportedAt?: string | Date | false;
    metadata?: Record<string, unknown>;
}): SerializedGraphEditorOperationLog<TNodeData, TEdgeData, TPortType>;
declare function readGraphEditorOperationLog<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(input: unknown, options?: ReadEditorOperationLogOptions<GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>>): readonly GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>[];
declare function graphEditorOperationFromSerializedOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(operation: GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

export { type GraphEditorOperationLogMigrations, type GraphEditorSerializedOperation, type GraphEditorSerializedOperationPayload, type SerializeGraphEditorOperationOptions, type SerializedGraphEditorOperationLog, graphEditorOperationFromSerializedOperation, graphEditorOperationLogAdapter, graphEditorOperationLogFormat, graphEditorOperationLogSchemaVersion, readGraphEditorOperationLog, serializeGraphEditorOperation, serializeGraphEditorOperationLog };
