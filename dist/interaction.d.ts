import { EditorEntityId, EditorPoint } from '@moenarch/editor-core/entities';
import { G as GraphEditorDocument, b as GraphEditorConnectionInput } from './types-sxdIii8k.js';
import { G as GraphEditorOperation } from './types-DjO_MbZ4.js';
import { a as GraphEditorRuntimeState } from './types-Dy3qjNTA.js';
import '@moenarch/editor-core/viewport';
import '@moenarch/editor-core/operations';
import './wire-ties-BlIQpHIX.js';
import './layout.js';
import './patches.js';
import '@moenarch/editor-core/patches';
import './plugins.js';
import '@moenarch/editor-core/plugins';
import '@moenarch/editor-core/commands';
import '@moenarch/editor-core/runtime';

type GraphEditorInteractionState = {
    kind: "idle";
} | {
    kind: "graph-moving-nodes";
    nodeIds: readonly EditorEntityId[];
    origin: EditorPoint;
} | {
    kind: "graph-connecting";
    connection: Partial<GraphEditorConnectionInput> & {
        sourceNodeId: EditorEntityId;
        sourcePortId: string;
    };
} | {
    kind: "graph-rewiring-edge";
    edgeId: EditorEntityId;
    origin: "source" | "target";
} | {
    kind: "graph-marquee-selecting";
    origin: EditorPoint;
    current: EditorPoint;
};
type GraphEditorInteractionSession<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    committedDocument: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    previewDocument: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    state: GraphEditorInteractionState;
};
declare function createGraphEditorInteractionSession<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>;
declare function beginGraphEditorMoveInteraction<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(session: GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>, options: {
    nodeIds: readonly EditorEntityId[];
    origin: EditorPoint;
}): GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>;
declare function previewGraphEditorMoveInteraction<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(session: GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>, positionsByNodeId: Readonly<Record<string, {
    x: number;
    y: number;
}>>): GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>;
declare function cancelGraphEditorInteraction<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(session: GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>): GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>;
declare function commitGraphEditorInteraction<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(session: GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>): GraphEditorInteractionSession<TNodeData, TEdgeData, TPortType>;
declare function commitGraphEditorInteractionOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>, operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;

export { type GraphEditorInteractionSession, type GraphEditorInteractionState, beginGraphEditorMoveInteraction, cancelGraphEditorInteraction, commitGraphEditorInteraction, commitGraphEditorInteractionOperation, createGraphEditorInteractionSession, previewGraphEditorMoveInteraction };
