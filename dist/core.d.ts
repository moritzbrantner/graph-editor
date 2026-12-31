import { p as GraphEditorEdge, s as GraphEditorNode, u as GraphEditorPort, h as GraphEditorDocument, b as GraphEditorBounds, r as GraphEditorGroupBounds, y as GraphEditorSelectionState, f as GraphEditorConnectionValidity, d as GraphEditorConnectionInvalidReason, c as GraphEditorConnectionInput, e as GraphEditorConnectionValidationOptions, i as GraphEditorDocumentContext, m as GraphEditorDocumentNormalizationOptions, q as GraphEditorGroup, n as GraphEditorDocumentValidationOptions, g as GraphEditorCreateGroupOptions, o as GraphEditorDuplicateNodeOptions, x as GraphEditorSelectionMode, v as GraphEditorSelectableBounds, w as GraphEditorSelectionItem, j as GraphEditorDocumentDiagnostic } from './types-BUH3ynID.js';
export { G as GraphEditorAnnotation, a as GraphEditorAnnotationTarget, k as GraphEditorDocumentDiagnosticCode, l as GraphEditorDocumentNormalizationMode, t as GraphEditorNodeTemplate, z as GraphEditorViewport, A as GraphEditorWireTie } from './types-BUH3ynID.js';
import { G as GraphEditorAnnotationChange, b as GraphEditorWireTieChange } from './wire-ties-CpKugI5J.js';
export { C as CreateGraphEditorAnnotationOptions, a as GraphEditorAnnotationTargetIds, c as applyGraphEditorAnnotationChange, d as applyGraphEditorWireTieChange, e as clampGraphEditorAnnotationSize, f as createGraphEditorAnnotation, g as createGraphEditorAnnotationId, h as createGraphEditorWireTieId, i as detachGraphEditorAnnotationsFromMissingTargets, j as followGraphEditorAnnotationsToNodes, k as followGraphEditorAttachmentsToNodes, l as followGraphEditorWireTiesToNodes, m as getGraphEditorAnnotationBounds, n as getGraphEditorAnnotationTargetIds, o as getGraphEditorAnnotationTitle, p as getGraphEditorWireTieByEdgeId, q as graphEditorAnnotationDefaultSize, r as graphEditorAnnotationMaxSize, s as graphEditorAnnotationMinSize, t as graphEditorAnnotationTargetGap, u as normalizeGraphEditorAnnotations, v as normalizeGraphEditorWireTies, w as planGraphEditorWireTieForEdges } from './wire-ties-CpKugI5J.js';
import { G as GraphEditorClipboardPayload, a as GraphEditorPasteOptions, b as GraphEditorPasteResult } from './clipboard-types-DIc0zIvi.js';
export { g as graphEditorClipboardFormat, a as graphEditorClipboardVersion, b as graphEditorDocumentFormat, c as graphEditorSchemaVersion } from './constants-_NXtRtPP.js';
import { o as GraphEditorSpatialIndex } from './spatial-index-FleGHOZ2.js';
export { G as GraphEditorDependencyAdjacency, a as GraphEditorDependencyDirection, b as GraphEditorDependencyEdge, c as GraphEditorDependencyEdgeRole, d as GraphEditorDependencyTrace, e as GraphEditorDependencyTraceRole, f as GraphEditorNodeSearch, g as GraphEditorNodeSearchField, h as GraphEditorNodeSearchOptions, i as GraphEditorNodeSearchResult, j as GraphEditorNodeSearchResults, k as GraphEditorNodeSearchText, l as GraphEditorSearchableAnnotation, m as GraphEditorSearchableGroup, n as GraphEditorSearchableNode, p as GraphEditorSpatialIndexOptions, q as GraphEditorSpatialIndexStats, r as GraphEditorSpatialQueryOptions, s as createGraphEditorNodeSearch, t as createGraphEditorSpatialIndex, u as describeGraphEditorDependencyTrace, v as graphEditorNodeSearchDefaultLimit, w as normalizeGraphEditorSearchText, x as traceGraphEditorDependencies } from './spatial-index-FleGHOZ2.js';
export { G as GraphEditorDocumentValidationError, a as assertGraphEditorDocument, g as graphEditorDocumentAdapter, r as readGraphEditorDocument } from './document-io-DfE8qWuI.js';
import { EditorSelection } from '@moenarch/editor-core/selection';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import '@moenarch/editor-core/serialization';

type GraphEditorFoundationNode<TNodeData = Record<string, unknown>, TPortType = unknown> = GraphEditorNode<TNodeData, TPortType> & {
    type: string;
};
type GraphEditorFoundationEdge<TEdgeData = Record<string, unknown>> = GraphEditorEdge<TEdgeData> & {
    sourceId: string;
    targetId: string;
    properties: GraphEditorEdge<TEdgeData>;
};
type GraphEditorFoundationPort<TPortType = unknown, TPortData = Record<string, unknown>> = GraphEditorPort<TPortType, TPortData> & {
    direction: "input" | "output";
};
type GraphEditorGraphAdapter<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    getNodes: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => readonly GraphEditorFoundationNode<TNodeData, TPortType>[];
    getEdges: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => readonly GraphEditorFoundationEdge<TEdgeData>[];
    getPorts: (node: GraphEditorFoundationNode<TNodeData, TPortType>) => readonly GraphEditorFoundationPort<TPortType>[];
};
declare function createGraphEditorGraphAdapter<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(): GraphEditorGraphAdapter<TNodeData, TEdgeData, TPortType>;
declare function toEditorGraphNode<TNodeData, TPortType>(node: GraphEditorNode<TNodeData, TPortType>): GraphEditorFoundationNode<TNodeData, TPortType>;
declare function toEditorGraphEdge<TEdgeData>(edge: GraphEditorEdge<TEdgeData>): GraphEditorFoundationEdge<TEdgeData>;
declare function toEditorGraphPort<TPortType, TPortData>(port: GraphEditorPort<TPortType, TPortData>, direction: GraphEditorFoundationPort<TPortType, TPortData>["direction"]): GraphEditorFoundationPort<TPortType, TPortData>;

declare function getGraphEditorGroupBounds<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, getNodeBounds: (node: GraphEditorNode<TNodeData, TPortType>) => GraphEditorBounds, options?: {
    padding?: number;
    hiddenNodeIds?: readonly string[];
}): GraphEditorGroupBounds[];
declare function graphEditorBoundsContainPoint(bounds: GraphEditorBounds, point: {
    x: number;
    y: number;
}): boolean;
declare function graphEditorBoundsIntersect(left: GraphEditorBounds, right: GraphEditorBounds): boolean;
declare function normalizeGraphEditorBounds(bounds: GraphEditorBounds): GraphEditorBounds;

declare function copyGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, options?: {
    sourceDocumentId?: string;
    copiedAt?: string;
}): GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType>;
declare function pasteGraphEditorClipboardPayload<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, payload: GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType>, options?: GraphEditorPasteOptions): GraphEditorPasteResult<TNodeData, TEdgeData, TPortType>;
declare function duplicateGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, options?: Pick<GraphEditorPasteOptions, "offsetX" | "offsetY" | "validationOptions">): GraphEditorPasteResult<TNodeData, TEdgeData, TPortType>;

/**
 * Default, domain-neutral explanation for each built-in connection rejection reason. Each phrase
 * completes "Cannot connect A to B: …", so hosts can localize by passing their own table.
 */
declare const graphEditorConnectionRejectionReasonText: Readonly<Record<GraphEditorConnectionInvalidReason, string>>;
/** Explanation used when a rejection carries neither a host message nor a known reason. */
declare const graphEditorConnectionRejectionFallbackText = "the connection is not allowed";
/**
 * Explains why a connection was rejected, without re-validating it.
 *
 * The validity comes from the authoritative checker (`validateGraphEditorConnection` or a host's
 * own). A host-supplied `message` wins and is returned verbatim (trimmed, without a trailing
 * period), so domain-specific details pass through without Graph Editor interpreting them.
 * Otherwise the built-in `reason` maps to `reasonText`. Returns `null` for a valid connection.
 */
declare function describeGraphEditorConnectionRejection(validity: GraphEditorConnectionValidity, reasonText?: Partial<Record<GraphEditorConnectionInvalidReason, string>>): string | null;

declare function createGraphEditorDocumentContext<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType>;
declare function validateGraphEditorConnection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, options?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>): GraphEditorConnectionValidity;
declare function connectGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, options?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

declare function normalizeGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: GraphEditorDocumentNormalizationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

type GraphEditorIndexedNode<TData = Record<string, unknown>, TPortType = unknown> = {
    id: string;
    index: number;
    label: string;
    properties: GraphEditorNode<TData, TPortType>;
};
type GraphEditorIndexedEdge<TData = Record<string, unknown>> = {
    directed: true;
    id: string;
    index: number;
    source: string;
    target: string;
    properties: GraphEditorEdge<TData>;
};
type GraphEditorSubgraph<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    nodes: Array<GraphEditorIndexedNode<TNodeData, TPortType>>;
    edges: Array<GraphEditorIndexedEdge<TEdgeData>>;
    summary: {
        edgeCount: number;
        offset: number;
        selectedNodeCount: number;
        totalCount: number;
    };
};
type GraphEditorGraphIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    getEdgeById(edgeId: string): GraphEditorIndexedEdge<TEdgeData> | null;
    getNodeById(nodeId: string): GraphEditorIndexedNode<TNodeData, TPortType> | null;
    getSubgraph(query: {
        offset?: number;
        limit?: number;
    }): GraphEditorSubgraph<TNodeData, TEdgeData, TPortType>;
};
declare function createGraphEditorGraphIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): {
    getEdgeById(edgeId: string): GraphEditorIndexedEdge<TEdgeData> | null;
    getNodeById(nodeId: string): GraphEditorIndexedNode<TNodeData, TPortType> | null;
    getSubgraph(query: {
        offset?: number;
        limit?: number;
    }): {
        edges: GraphEditorIndexedEdge<TEdgeData>[];
        nodes: GraphEditorIndexedNode<TNodeData, TPortType>[];
        summary: {
            edgeCount: number;
            offset: number;
            selectedNodeCount: number;
            totalCount: number;
        };
    };
};
declare function detectGraphEditorCycles<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): string[][];
declare function wouldCreateGraphEditorCycle<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, context?: GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType>): boolean;
declare function isGraphEditorDirectedAcyclicGraph<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): boolean;
declare function topologicallySortGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): GraphEditorNode<TNodeData, TPortType>[];

/**
 * Collapsed visual groups (#162).
 *
 * A group's `minimized` flag is its collapse state: presentation metadata persisted with the
 * document, like node positions or wire ties. Collapsing never adds, removes or rewires a node or
 * an Edge, and never turns a group into a subgraph: the projection below only decides what a
 * renderer draws. Every consumer (canvas, minimap, fit view, hosts) reads the same projection.
 */
/** Width of a collapsed group card. */
declare const graphEditorCollapsedGroupWidth = 240;
/** Height of a collapsed group card's header (toggle, title and member count). */
declare const graphEditorCollapsedGroupHeaderHeight = 44;
/** Height of one boundary port row on a collapsed group card. */
declare const graphEditorCollapsedGroupPortRowHeight = 26;
/** Space below the last boundary port row. */
declare const graphEditorCollapsedGroupPaddingBottom = 8;
/** Padding around member bounds that forms an expanded group frame (and places a card). */
declare const graphEditorGroupFramePadding = 24;
type CollapseNode = {
    id: string;
    label?: string;
    inputs?: ReadonlyArray<{
        id: string;
        label?: string;
    }>;
    outputs?: ReadonlyArray<{
        id: string;
        label?: string;
    }>;
};
type CollapseEdge = {
    id: string;
    sourceNodeId: string;
    sourcePortId: string;
    targetNodeId: string;
    targetPortId: string;
};
type CollapseGroup = Pick<GraphEditorGroup, "id" | "label" | "nodeIds" | "minimized">;
/** The structural document shape the projection reads; GraphCanvas props satisfy it too. */
type GraphEditorGroupCollapseDocument = {
    nodes: readonly CollapseNode[];
    edges: readonly CollapseEdge[];
    groups?: readonly CollapseGroup[];
};
/**
 * One boundary port of a collapsed group: a member port that has at least one Edge crossing the
 * group boundary. Edges keep their identity and endpoints; a renderer draws them to `point`.
 */
type GraphEditorCollapsedGroupPort = {
    /** Stable id: `${direction}:${nodeId}:${portId}`. */
    id: string;
    direction: "input" | "output";
    nodeId: string;
    portId: string;
    nodeLabel: string;
    portLabel: string;
    /** Crossing Edges at this port, in document order. */
    edgeIds: string[];
    /** Anchor on the card's left (input) or right (output) side, in graph coordinates. */
    point: {
        x: number;
        y: number;
    };
};
type GraphEditorCollapsedGroup = {
    groupId: string;
    label: string;
    /** The card: deterministic from member geometry, at the expanded frame's top-left corner. */
    bounds: GraphEditorBounds;
    /** The frame the group would draw expanded (member bounds plus padding). */
    expandedBounds: GraphEditorBounds;
    /** Members the card stands for (existing, not hidden by the host), in group order. */
    nodeIds: string[];
    /** Edges with both endpoints in this group: hidden while collapsed. */
    internalEdgeIds: string[];
    /** Edges entering the group (target inside, source outside), in document order. */
    incomingEdgeIds: string[];
    /** Edges leaving the group (source inside, target outside), in document order. */
    outgoingEdgeIds: string[];
    /** Boundary ports: inputs first, then outputs, each in member then port order. */
    ports: GraphEditorCollapsedGroupPort[];
};
type GraphEditorGroupCollapseProjection = {
    /** Collapsed groups that draw a card, in document order. */
    groups: GraphEditorCollapsedGroup[];
    groupById: ReadonlyMap<string, GraphEditorCollapsedGroup>;
    /** The collapsed group that hides each member node. */
    groupIdByNodeId: ReadonlyMap<string, string>;
    /** Member nodes a renderer must not draw. */
    hiddenNodeIds: ReadonlySet<string>;
    /** Internal Edges a renderer must not draw. */
    hiddenEdgeIds: ReadonlySet<string>;
    /** Boundary ports of every card, in card order. */
    ports: GraphEditorCollapsedGroupPort[];
};
type GraphEditorGroupCollapseOptions = {
    /** Bounds of a node as drawn; members' bounds place the card. */
    getNodeBounds: (node: CollapseNode) => GraphEditorBounds;
    /** Nodes the host already hides: they neither place a card nor count as members. */
    hiddenNodeIds?: readonly string[];
    /** Frame padding around member bounds. Defaults to `graphEditorGroupFramePadding`. */
    padding?: number;
};
/** Whether a group is collapsed (`minimized: true`). */
declare function isGraphEditorGroupCollapsed(group: Pick<GraphEditorGroup, "minimized">): boolean;
/** Whether any group of the document is collapsed; cheap, so renderers can skip the projection. */
declare function hasGraphEditorCollapsedGroups(groups: readonly CollapseGroup[] | undefined): boolean;
/**
 * Sets the collapse state of `groupIds`. Expanding removes the flag, so a document that was never
 * collapsed and one collapsed then expanded serialize identically. Returns the same document when
 * nothing changes. Nodes, Edges, wire ties and every other field are untouched.
 */
declare function setGraphEditorGroupsCollapsed<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupIds: readonly string[], collapsed: boolean): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
/**
 * The groups a collapse (`collapsed: true`) or expand command acts on for a selection: selected
 * groups and the groups holding selected nodes, whose state would change, in document order.
 */
declare function getGraphEditorGroupCollapseTargets(document: Pick<GraphEditorGroupCollapseDocument, "groups">, selection: GraphEditorSelectionState, collapsed: boolean): string[];
/** Collapsed groups that hide any of `nodeIds`, in document order: the groups to expand to reveal them. */
declare function getGraphEditorCollapsedGroupIdsForNodes(document: Pick<GraphEditorGroupCollapseDocument, "groups">, nodeIds: readonly string[]): string[];
/** Height of a collapsed group card with `portCount` boundary port rows. */
declare function getGraphEditorCollapsedGroupHeight(portCount: number): number;
/**
 * What a renderer draws for the document's collapsed groups: a card per collapsed group with
 * members, the members and internal Edges it hides, and a boundary port for every member port
 * whose Edges cross the boundary. Pure and deterministic: equal input gives equal output.
 *
 * - The card sits at the top-left corner of the frame the group would draw expanded, so expand
 *   and collapse fold in place, and moving the members moves the card.
 * - An Edge between two collapsed groups attaches to a boundary port of each.
 * - A node in several groups belongs to the first group that lists it.
 * - A collapsed group without visible members (empty, or all members hidden by the host) draws
 *   no card and hides nothing.
 */
declare function getGraphEditorGroupCollapseProjection(document: GraphEditorGroupCollapseDocument, options: GraphEditorGroupCollapseOptions): GraphEditorGroupCollapseProjection;
/**
 * Which nodes and Edges collapsed groups hide, without geometry: the same membership
 * `getGraphEditorGroupCollapseProjection` uses, for headless consumers such as selection folding
 * or commands.
 */
declare function getGraphEditorCollapsedGroupMembership(document: GraphEditorGroupCollapseDocument, hiddenNodeIds?: readonly string[]): Pick<GraphEditorGroupCollapseProjection, "groupIdByNodeId" | "hiddenNodeIds" | "hiddenEdgeIds">;
/**
 * The selection a user can act on while groups are collapsed: a selected hidden member is
 * replaced by its collapsed group, and selected internal Edges are dropped, so no command edits
 * something that is not drawn. Returns the same selection when nothing is hidden.
 */
declare function foldGraphEditorSelectionIntoCollapsedGroups(selection: GraphEditorSelectionState, projection: Pick<GraphEditorGroupCollapseProjection, "groupIdByNodeId" | "hiddenEdgeIds">): GraphEditorSelectionState;
/**
 * Plain-language summary of a collapsed group for assistive technology and tooltips, for example
 * "3 nodes; 2 incoming and 1 outgoing connection; 4 internal connections hidden".
 */
declare function describeGraphEditorCollapsedGroup(group: Pick<GraphEditorCollapsedGroup, "nodeIds" | "incomingEdgeIds" | "outgoingEdgeIds" | "internalEdgeIds">): string;

declare function addGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, node: GraphEditorNode<TNodeData, TPortType>, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function updateGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, patch: Partial<GraphEditorNode<TNodeData, TPortType>>, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function removeGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function moveGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, position: {
    x: number;
    y: number;
}, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function addGraphEditorEdge<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, edge: GraphEditorEdge<TEdgeData>, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function updateGraphEditorEdge<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, edgeId: string, patch: Partial<GraphEditorEdge<TEdgeData>>, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function removeGraphEditorEdge<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, edgeId: string, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
/** Applies one wire-tie change (create, extend, move, remove, untie) to a document. */
declare function changeGraphEditorWireTies<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, change: GraphEditorWireTieChange, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
/** Applies one note change (create, edit, move, resize, attach, remove) to a document (#218). */
declare function changeGraphEditorAnnotations<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, change: GraphEditorAnnotationChange, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function duplicateGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, options?: GraphEditorDuplicateNodeOptions, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options: GraphEditorCreateGroupOptions, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function updateGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupId: string, patch: Partial<GraphEditorGroup>, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function moveGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupId: string, delta: {
    x: number;
    y: number;
}, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function ungroupGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupId: string, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
/**
 * Splits Edges by what removing these nodes and Edges does to them: an Edge goes when it is named
 * or when one of its ends goes. `removeGraphEditorSelection` and `GraphCanvas`, which has node
 * and Edge lists instead of a document, both remove by this rule.
 */
declare function partitionGraphEditorEdgesForRemoval<TEdge extends Pick<GraphEditorEdge, "id" | "sourceNodeId" | "targetNodeId">>(edges: readonly TEdge[], removal: {
    nodeIds: ReadonlySet<string>;
    edgeIds: ReadonlySet<string>;
}): {
    kept: TEdge[];
    removed: TEdge[];
};
declare function removeGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, validationOptions?: GraphEditorDocumentValidationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

/**
 * Bounded interaction queries over a retained `GraphEditorSpatialIndex`.
 *
 * Each helper only visits index candidates near the query instead of scanning the document, and
 * returns the same result as the equivalent whole-document scan. Work is observable through the
 * index's deterministic `getStats().candidateVisits` counter.
 */
type GraphEditorSpatialDirection = "up" | "right" | "down" | "left";
type GraphEditorNodeIdFilter = ReadonlySet<string> | readonly string[];
/** Node ids within `distance` graph units of `bounds` on both axes, in document order. */
declare function queryGraphEditorNodesNearBounds(index: Pick<GraphEditorSpatialIndex, "query">, bounds: GraphEditorBounds, options?: {
    distance?: number;
    excludeNodeIds?: GraphEditorNodeIdFilter;
}): string[];
type GraphEditorDirectionalQueryOptions = {
    /** Indexed nodes that are never returned, e.g. hidden nodes. */
    excludeNodeIds?: GraphEditorNodeIdFilter;
};
/**
 * Finds the node a directional keyboard move lands on, using node centers from `index`.
 *
 * Candidates lie strictly ahead of the origin center in `direction`. The winner has the smallest
 * perpendicular center offset, then the smallest distance along `direction`, then the
 * lexicographically first id (`localeCompare`). Instead of scanning every node, the search sweeps
 * a band around the origin's axis in doubling chunks, widening the band only while nothing is
 * found and narrowing it to the best perpendicular offset once something is. Returns `null` when
 * the origin is not indexed or no node lies ahead.
 */
declare function findGraphEditorNodeInDirection(index: Pick<GraphEditorSpatialIndex, "query" | "getNodeBounds" | "getIndexedBounds">, fromNodeId: string, direction: GraphEditorSpatialDirection, options?: GraphEditorDirectionalQueryOptions): string | null;

declare function normalizeGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState): GraphEditorSelectionState;
declare function clearGraphEditorSelection(): GraphEditorSelectionState;
declare function replaceGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, item: GraphEditorSelectionItem | null): GraphEditorSelectionState;
declare function updateGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, item: GraphEditorSelectionItem, mode?: GraphEditorSelectionMode): GraphEditorSelectionState;
declare function getGraphEditorSelectionFromBounds<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, bounds: GraphEditorBounds, items: readonly GraphEditorSelectableBounds[], options?: {
    mode?: GraphEditorSelectionMode;
    selection?: GraphEditorSelectionState;
}): GraphEditorSelectionState;
type GraphEditorSpatialSelectionOptions = {
    mode?: GraphEditorSelectionMode;
    selection?: GraphEditorSelectionState;
    /** Indexed nodes that are not selectable, e.g. hidden nodes. */
    excludeNodeIds?: GraphEditorNodeIdFilter;
    /** Additional non-node selectables (edges, group frames) tested against `bounds` directly. */
    items?: readonly GraphEditorSelectableBounds[];
};
/**
 * Marquee selection backed by the spatial index: nodes are queried from `index`, while
 * `items` (edges, groups) are tested directly. The result equals
 * `getGraphEditorSelectionFromBounds` over every node's bounds followed by `items`.
 */
declare function getGraphEditorSelectionFromSpatialIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, bounds: GraphEditorBounds, index: Pick<GraphEditorSpatialIndex, "query">, options?: GraphEditorSpatialSelectionOptions): GraphEditorSelectionState;
declare function graphEditorSelectionToEditorSelection(selection: GraphEditorSelectionState | null | undefined): EditorSelection;
declare function editorSelectionToGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: EditorSelection | null | undefined): GraphEditorSelectionState;

declare function validateGraphEditorDocument(value: unknown, options?: GraphEditorDocumentValidationOptions): GraphEditorDocumentDiagnostic[];

export { GraphEditorAnnotationChange, GraphEditorBounds, GraphEditorClipboardPayload, type GraphEditorCollapsedGroup, type GraphEditorCollapsedGroupPort, GraphEditorConnectionInput, GraphEditorConnectionInvalidReason, GraphEditorConnectionValidationOptions, GraphEditorConnectionValidity, GraphEditorCreateGroupOptions, type GraphEditorDirectionalQueryOptions, GraphEditorDocument, GraphEditorDocumentContext, GraphEditorDocumentDiagnostic, GraphEditorDocumentNormalizationOptions, GraphEditorDocumentValidationOptions, GraphEditorDuplicateNodeOptions, GraphEditorEdge, type GraphEditorFoundationEdge, type GraphEditorFoundationNode, type GraphEditorFoundationPort, type GraphEditorGraphAdapter, type GraphEditorGraphIndex, GraphEditorGroup, GraphEditorGroupBounds, type GraphEditorGroupCollapseDocument, type GraphEditorGroupCollapseOptions, type GraphEditorGroupCollapseProjection, type GraphEditorIndexedEdge, type GraphEditorIndexedNode, GraphEditorNode, type GraphEditorNodeIdFilter, GraphEditorPasteOptions, GraphEditorPasteResult, GraphEditorPort, GraphEditorSelectableBounds, GraphEditorSelectionItem, GraphEditorSelectionMode, GraphEditorSelectionState, type GraphEditorSpatialDirection, GraphEditorSpatialIndex, type GraphEditorSpatialSelectionOptions, type GraphEditorSubgraph, GraphEditorWireTieChange, addGraphEditorEdge, addGraphEditorNode, changeGraphEditorAnnotations, changeGraphEditorWireTies, clearGraphEditorSelection, connectGraphEditorNodes, copyGraphEditorSelection, createGraphEditorDocumentContext, createGraphEditorGraphAdapter, createGraphEditorGraphIndex, createGraphEditorGroup, describeGraphEditorCollapsedGroup, describeGraphEditorConnectionRejection, detectGraphEditorCycles, duplicateGraphEditorNode, duplicateGraphEditorSelection, editorSelectionToGraphEditorSelection, findGraphEditorNodeInDirection, foldGraphEditorSelectionIntoCollapsedGroups, getGraphEditorCollapsedGroupHeight, getGraphEditorCollapsedGroupIdsForNodes, getGraphEditorCollapsedGroupMembership, getGraphEditorGroupBounds, getGraphEditorGroupCollapseProjection, getGraphEditorGroupCollapseTargets, getGraphEditorSelectionFromBounds, getGraphEditorSelectionFromSpatialIndex, graphEditorBoundsContainPoint, graphEditorBoundsIntersect, graphEditorCollapsedGroupHeaderHeight, graphEditorCollapsedGroupPaddingBottom, graphEditorCollapsedGroupPortRowHeight, graphEditorCollapsedGroupWidth, graphEditorConnectionRejectionFallbackText, graphEditorConnectionRejectionReasonText, graphEditorGroupFramePadding, graphEditorSelectionToEditorSelection, hasGraphEditorCollapsedGroups, isGraphEditorDirectedAcyclicGraph, isGraphEditorGroupCollapsed, moveGraphEditorGroup, moveGraphEditorNode, normalizeGraphEditorBounds, normalizeGraphEditorDocument, normalizeGraphEditorSelection, partitionGraphEditorEdgesForRemoval, pasteGraphEditorClipboardPayload, queryGraphEditorNodesNearBounds, removeGraphEditorEdge, removeGraphEditorNode, removeGraphEditorSelection, replaceGraphEditorSelection, setGraphEditorGroupsCollapsed, toEditorGraphEdge, toEditorGraphNode, toEditorGraphPort, topologicallySortGraphEditorNodes, ungroupGraphEditorGroup, updateGraphEditorEdge, updateGraphEditorGroup, updateGraphEditorNode, updateGraphEditorSelection, validateGraphEditorConnection, validateGraphEditorDocument, wouldCreateGraphEditorCycle };
