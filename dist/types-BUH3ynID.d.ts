import { EditorEntityId, EditorEntityBase } from '@moenarch/editor-core/entities';
import { EditorViewportState } from '@moenarch/editor-core/viewport';

type GraphEditorPort<TPortType = unknown, TPortData = Record<string, unknown>> = {
    id: string;
    label: string;
    kind?: string;
    type?: TPortType;
    required?: boolean;
    description?: string;
    badge?: string;
    color?: string;
    data?: TPortData;
    metadata?: Record<string, unknown>;
};
type GraphEditorNode<TNodeData = Record<string, unknown>, TPortType = unknown> = {
    id: EditorEntityId;
    label: string;
    type?: EditorEntityBase["type"];
    parentId?: EditorEntityBase["parentId"];
    order?: EditorEntityBase["order"];
    description?: string;
    kind?: string;
    category?: string;
    categoryPath?: readonly string[];
    eyebrow?: string;
    packageLabel?: string;
    status?: "idle" | "running" | "success" | "error" | "warning" | string;
    tone?: "neutral" | "info" | "success" | "warning" | "error" | string;
    variant?: "default" | "compact";
    minimized?: boolean;
    tags?: string[];
    x: number;
    y: number;
    inputs?: Array<GraphEditorPort<TPortType>>;
    outputs?: Array<GraphEditorPort<TPortType>>;
    data?: TNodeData;
    metadata?: Record<string, unknown>;
};
type GraphEditorEdge<TEdgeData = Record<string, unknown>> = {
    id: EditorEntityId;
    sourceNodeId: EditorEntityId;
    sourcePortId: string;
    targetNodeId: EditorEntityId;
    targetPortId: string;
    type?: string;
    color?: string;
    status?: "idle" | "running" | "success" | "error" | "warning" | string;
    data?: TEdgeData;
    metadata?: Record<string, unknown>;
};
type GraphEditorGroup<TGroupData = Record<string, unknown>> = {
    id: EditorEntityId;
    label: string;
    nodeIds: EditorEntityId[];
    type?: EditorEntityBase["type"];
    parentId?: EditorEntityBase["parentId"];
    order?: EditorEntityBase["order"];
    minimized?: boolean;
    data?: TGroupData;
};
/**
 * A wire tie: presentation/layout metadata that gathers existing Edges into one visual bundle
 * routed through a movable point. It is not a node, port, edge or connection: every member Edge
 * keeps its own identity, endpoints and selection. `edgeIds` order is the slot order of the
 * members inside the tie; `x`/`y` are graph coordinates, independent of zoom and pan. An Edge
 * belongs to at most one tie, and a tie keeps at least one member.
 */
type GraphEditorWireTie = {
    id: EditorEntityId;
    edgeIds: EditorEntityId[];
    x: number;
    y: number;
};
/** What a note (#218) is attached to: a node or a group, by id. */
type GraphEditorAnnotationTarget = {
    type: "node" | "group";
    id: EditorEntityId;
};
/**
 * A canvas note (#218): presentation metadata holding plain text in a box on the canvas. It is
 * not a node, port or Edge and never changes connectivity, validation of the graph or a host's
 * compiled meaning. `x`/`y` are the box's top-left corner and `width`/`height` its size, all in
 * graph units. With `attachedTo`, the note follows that node or group when it moves; when the
 * target is deleted the note stays and becomes free-standing.
 */
type GraphEditorAnnotation = {
    id: EditorEntityId;
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
    attachedTo?: GraphEditorAnnotationTarget;
    data?: Record<string, unknown>;
};
type GraphEditorViewport = EditorViewportState;
type GraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    nodes: Array<GraphEditorNode<TNodeData, TPortType>>;
    edges: Array<GraphEditorEdge<TEdgeData>>;
    groups?: Array<GraphEditorGroup>;
    /** Visual Edge bundles (#83): layout metadata that never changes connectivity. */
    wireTies?: Array<GraphEditorWireTie>;
    /** Canvas notes (#218): presentation metadata that never changes connectivity. */
    annotations?: Array<GraphEditorAnnotation>;
    viewport?: GraphEditorViewport;
};
type GraphEditorNodeTemplate<TNodeData = Record<string, unknown>, TPortType = unknown> = Omit<GraphEditorNode<TNodeData, TPortType>, "x" | "y">;
type GraphEditorSelectionItem = {
    type: "node";
    id: string;
} | {
    type: "edge";
    id: string;
} | {
    type: "group";
    id: string;
};
type GraphEditorSelectionState = {
    nodeIds: string[];
    edgeIds: string[];
    groupIds?: string[];
    primary?: GraphEditorSelectionItem;
};
type GraphEditorSelectionMode = "replace" | "toggle" | "extend";
type GraphEditorBounds = {
    x: number;
    y: number;
    width: number;
    height: number;
};
type GraphEditorSelectableBounds = GraphEditorSelectionItem & {
    bounds: GraphEditorBounds;
};
type GraphEditorGroupBounds = {
    groupId: string;
    bounds: GraphEditorBounds;
    nodeIds: string[];
};
type GraphEditorConnectionInput = {
    sourceNodeId: EditorEntityId;
    sourcePortId: string;
    targetNodeId: EditorEntityId;
    targetPortId: string;
};
type GraphEditorConnectionInvalidReason = "cycle" | "duplicate" | "input-occupied" | "kind-mismatch" | "missing-node" | "missing-port" | "self-connection" | "type-mismatch";
type GraphEditorConnectionValidity = {
    valid: boolean;
    reason?: GraphEditorConnectionInvalidReason;
    /**
     * Optional human-readable detail from the checker that produced this validity, such as a host
     * `arePortsCompatible` explaining a domain type mismatch. Editors surface it verbatim instead of
     * the built-in reason text and never interpret it.
     */
    message?: string;
};
type GraphEditorDocumentDiagnosticCode = "invalid-document" | "invalid-node" | "invalid-port" | "invalid-edge" | "invalid-viewport" | "duplicate-node-id" | "duplicate-port-id" | "duplicate-edge-id" | "duplicate-group-id" | "duplicate-group-node" | "missing-edge-node" | "missing-edge-port" | "missing-group-node" | "self-edge" | "cycle" | "invalid-group" | "invalid-wire-tie" | "duplicate-wire-tie-id" | "duplicate-wire-tie-edge" | "missing-wire-tie-edge" | "invalid-annotation" | "duplicate-annotation-id" | "missing-annotation-target";
type GraphEditorDocumentDiagnostic = {
    code: GraphEditorDocumentDiagnosticCode;
    message: string;
    path: string;
    nodeId?: string;
    groupId?: string;
    wireTieId?: string;
    annotationId?: string;
    edgeId?: string;
    sourcePortId?: string;
    targetPortId?: string;
    sourceNodeId?: string;
    targetNodeId?: string;
};
type GraphEditorDocumentValidationOptions = {
    allowCycles?: boolean;
    allowMissingDeclaredPorts?: boolean;
    allowSelfEdges?: boolean;
};
type GraphEditorDocumentNormalizationMode = "strict" | "repair";
type GraphEditorDocumentNormalizationOptions = GraphEditorDocumentValidationOptions & {
    mode?: GraphEditorDocumentNormalizationMode;
};
type GraphEditorConnectionValidationOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    allowCycles?: boolean;
    allowDuplicateEdges?: boolean;
    allowOccupiedInputs?: boolean;
    allowSelfConnections?: boolean;
    ignoreEdgeId?: string;
    arePortsCompatible?: (sourcePort: GraphEditorPort<TPortType>, targetPort: GraphEditorPort<TPortType>, context: GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType>) => GraphEditorConnectionValidity | boolean;
};
type GraphEditorDocumentContext<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    nodeById: ReadonlyMap<EditorEntityId, GraphEditorNode<TNodeData, TPortType>>;
    edgeById: ReadonlyMap<EditorEntityId, GraphEditorEdge<TEdgeData>>;
    adjacencyByNodeId: ReadonlyMap<EditorEntityId, readonly EditorEntityId[]>;
    incomingEdgesByNodeId: ReadonlyMap<EditorEntityId, readonly GraphEditorEdge<TEdgeData>[]>;
    outgoingEdgesByNodeId: ReadonlyMap<EditorEntityId, readonly GraphEditorEdge<TEdgeData>[]>;
    getInputPort(nodeId: string, portId: string): GraphEditorPort<TPortType> | null;
    getOutputPort(nodeId: string, portId: string): GraphEditorPort<TPortType> | null;
    getIncomingEdgeToPort(nodeId: string, portId: string): GraphEditorEdge<TEdgeData> | null;
    canReach(sourceNodeId: string, targetNodeId: string): boolean;
};
type GraphEditorDuplicateNodeOptions = {
    offsetX?: number;
    offsetY?: number;
    createId?: (baseId: string, existingIds: ReadonlySet<string>) => string;
};
type GraphEditorCreateGroupOptions = {
    id?: string;
    label?: string;
    nodeIds: readonly string[];
};

export type { GraphEditorWireTie as A, GraphEditorAnnotation as G, GraphEditorAnnotationTarget as a, GraphEditorBounds as b, GraphEditorConnectionInput as c, GraphEditorConnectionInvalidReason as d, GraphEditorConnectionValidationOptions as e, GraphEditorConnectionValidity as f, GraphEditorCreateGroupOptions as g, GraphEditorDocument as h, GraphEditorDocumentContext as i, GraphEditorDocumentDiagnostic as j, GraphEditorDocumentDiagnosticCode as k, GraphEditorDocumentNormalizationMode as l, GraphEditorDocumentNormalizationOptions as m, GraphEditorDocumentValidationOptions as n, GraphEditorDuplicateNodeOptions as o, GraphEditorEdge as p, GraphEditorGroup as q, GraphEditorGroupBounds as r, GraphEditorNode as s, GraphEditorNodeTemplate as t, GraphEditorPort as u, GraphEditorSelectableBounds as v, GraphEditorSelectionItem as w, GraphEditorSelectionMode as x, GraphEditorSelectionState as y, GraphEditorViewport as z };
