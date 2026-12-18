import { a as GraphEditorAnnotationTarget, b as GraphEditorBounds, G as GraphEditorAnnotation, q as GraphEditorGroup, s as GraphEditorNode, h as GraphEditorDocument, A as GraphEditorWireTie, p as GraphEditorEdge } from './types-BUH3ynID.js';

/**
 * Canvas annotations (#218): free-standing plain-text notes on the graph.
 *
 * A note is presentation metadata in `GraphEditorDocument.annotations`, like wire ties (#83) and
 * the collapse state (#162). It is never a node, port or Edge, so it never changes validation of
 * the graph's connectivity, layout semantics or what a host compiles. A note may be attached to a
 * node or a group: it then follows its target when the target moves, and when the target is
 * deleted the note stays where it is and becomes free-standing (no text is ever lost implicitly).
 */
/** Size of a new note, in graph units. */
declare const graphEditorAnnotationDefaultSize: {
    readonly width: 220;
    readonly height: 120;
};
/** Smallest note, in graph units: room for one line of text and the note's controls. */
declare const graphEditorAnnotationMinSize: {
    readonly width: 120;
    readonly height: 56;
};
/** Largest note, in graph units. */
declare const graphEditorAnnotationMaxSize: {
    readonly width: 2400;
    readonly height: 1600;
};
/** Gap between a note created for a node or group and that target's bounds, in graph units. */
declare const graphEditorAnnotationTargetGap = 24;
/**
 * One change to a document's notes. Every note edit (canvas gesture, keyboard, command or
 * replayed operation) is one of these, so a completed edit is one operation and one undo step.
 *
 * - `create`: a new note (its id is made unique if taken).
 * - `edit`: replaces a note's text.
 * - `move`: moves a note's top-left corner to graph coordinates `x`/`y`.
 * - `resize`: sets a note's size (clamped to the minimum and maximum size).
 * - `attach`: attaches a note to a node or group, or with `target: null` detaches it.
 * - `remove`: deletes notes.
 */
type GraphEditorAnnotationChange = {
    type: "create";
    annotation: GraphEditorAnnotation;
} | {
    type: "edit";
    annotationId: string;
    text: string;
} | {
    type: "move";
    annotationId: string;
    x: number;
    y: number;
} | {
    type: "resize";
    annotationId: string;
    width: number;
    height: number;
} | {
    type: "attach";
    annotationId: string;
    target: GraphEditorAnnotationTarget | null;
} | {
    type: "remove";
    annotationIds: string[];
};
/** The existing ids a note may be attached to. */
type GraphEditorAnnotationTargetIds = {
    nodeIds: {
        has(id: string): boolean;
    };
    groupIds: {
        has(id: string): boolean;
    };
};
/** Clamps a note size into the minimum and maximum size; invalid values take the default. */
declare function clampGraphEditorAnnotationSize(size: {
    width: unknown;
    height: unknown;
}): {
    width: number;
    height: number;
};
/**
 * Canonical notes: entries that are not objects, lack a non-empty id or finite coordinates, or
 * repeat an earlier id are dropped; ids are trimmed; text that is not a string becomes empty;
 * sizes are clamped; and with `targets`, an attachment whose node or group is missing is removed
 * while the note itself stays. Order is preserved, so equal input gives equal output.
 */
declare function normalizeGraphEditorAnnotations(value: unknown, targets?: GraphEditorAnnotationTargetIds): GraphEditorAnnotation[];
/**
 * Applies one change to a note list and returns the next list (the same array when nothing
 * changes). With `targets`, the result is normalized against those nodes and groups, so a change
 * never introduces a dangling attachment.
 */
declare function applyGraphEditorAnnotationChange(annotations: readonly GraphEditorAnnotation[] | undefined, change: GraphEditorAnnotationChange, targets?: GraphEditorAnnotationTargetIds): GraphEditorAnnotation[];
/** A new note id that no note in `annotations` uses: `note`, then `note-2`, ... */
declare function createGraphEditorAnnotationId(annotations: readonly GraphEditorAnnotation[] | undefined): string;
/** The node and group ids of a document, for attachment checks. */
declare function getGraphEditorAnnotationTargetIds(document: Pick<GraphEditorDocument<any, any, any>, "nodes" | "groups">): GraphEditorAnnotationTargetIds;
/**
 * Drops attachments whose node or group is gone; the notes themselves stay where they are. Use it
 * before a strict normalization of a document whose nodes or groups were removed.
 */
declare function detachGraphEditorAnnotationsFromMissingTargets(annotations: GraphEditorAnnotation[] | undefined, targets: GraphEditorAnnotationTargetIds): GraphEditorAnnotation[] | undefined;
/**
 * Keeps attached notes on their targets after nodes moved. A note on a node moves by that node's
 * offset. A note on a group moves, in `rigid` mode (drags, nudges, align), only when every member
 * moved by the same offset, so it never drifts while one member is dragged; in `average` mode
 * (automatic layout) it moves by the mean offset of the members. Free-standing notes never move.
 * Returns `annotations` itself when no note moves.
 */
declare function followGraphEditorAnnotationsToNodes<TNodeData, TPortType>(annotations: readonly GraphEditorAnnotation[] | undefined, groups: readonly GraphEditorGroup[] | undefined, previousNodes: readonly GraphEditorNode<TNodeData, TPortType>[], nextNodes: readonly GraphEditorNode<TNodeData, TPortType>[], mode?: "rigid" | "average"): GraphEditorAnnotation[] | undefined;
/**
 * Keeps everything that hangs on nodes in place after nodes moved: wire ties (#83) and attached
 * notes (#218). `document` already holds the moved nodes; `previousNodes` are the nodes before the
 * move. Returns `document` itself when nothing follows.
 */
declare function followGraphEditorAttachmentsToNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, previousNodes: readonly GraphEditorNode<TNodeData, TPortType>[], mode?: "rigid" | "average"): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
/** Bounds of a note, in graph coordinates. */
declare function getGraphEditorAnnotationBounds(annotation: Pick<GraphEditorAnnotation, "x" | "y" | "width" | "height">): GraphEditorBounds;
type CreateGraphEditorAnnotationOptions = {
    id?: string;
    text?: string;
    /** Attaches the new note to this node or group. */
    target?: GraphEditorAnnotationTarget;
    /** The target's bounds: the note is placed beside them, to the right of their top edge. */
    targetBounds?: GraphEditorBounds;
    /** The visible graph area: without target bounds, the note is centered in it. */
    visibleBounds?: GraphEditorBounds;
    width?: number;
    height?: number;
};
/**
 * A new note for a `create` change, placed beside its target or in the middle of the visible
 * area, and stepped down and right past any note already at that exact spot so notes created one
 * after another never hide each other. Every entry point that adds a note (workbench command,
 * canvas toolbar, host code) uses this one placement.
 */
declare function createGraphEditorAnnotation(annotations: readonly GraphEditorAnnotation[] | undefined, options?: CreateGraphEditorAnnotationOptions): GraphEditorAnnotation;
/** The first non-empty line of a note, for labels, finder results and announcements. */
declare function getGraphEditorAnnotationTitle(annotation: Pick<GraphEditorAnnotation, "text">, maxLength?: number): string;

/**
 * One change to a document's wire ties. Every tie edit (canvas gesture, keyboard, command or
 * replayed operation) is expressed as one of these, so a completed edit is one operation.
 *
 * - `create`: a new tie; its members leave any tie they were in.
 * - `extend`: adds members to an existing tie (they leave their previous tie).
 * - `move`: moves a tie to graph coordinates `x`/`y`.
 * - `remove`: deletes ties; their member Edges are untouched.
 * - `untie`: removes Edges from whatever tie holds them; Edges are untouched.
 */
type GraphEditorWireTieChange = {
    type: "create";
    tie: GraphEditorWireTie;
} | {
    type: "extend";
    tieId: string;
    edgeIds: string[];
} | {
    type: "move";
    tieId: string;
    x: number;
    y: number;
} | {
    type: "remove";
    tieIds: string[];
} | {
    type: "untie";
    edgeIds: string[];
};
/**
 * Canonical wire ties for a set of existing Edge ids: invalid entries and duplicate tie ids are
 * dropped, ids are trimmed, members that are not existing Edges (or already claimed by an earlier
 * tie) are dropped, and ties left without members disappear. Order is preserved, so the result is
 * deterministic for equal input.
 */
declare function normalizeGraphEditorWireTies(value: unknown, edgeIds: ReadonlySet<string>): GraphEditorWireTie[];
/**
 * Applies one change to a tie list and returns the next list (the same array when nothing
 * changes). With `edgeIds`, the result is also normalized against those existing Edges, so a
 * change can never introduce a dangling reference.
 */
declare function applyGraphEditorWireTieChange(ties: readonly GraphEditorWireTie[] | undefined, change: GraphEditorWireTieChange, edgeIds?: ReadonlySet<string>): GraphEditorWireTie[];
/** A new tie id that no tie in `ties` uses: `wire-tie`, then `wire-tie-2`, ... */
declare function createGraphEditorWireTieId(ties: readonly GraphEditorWireTie[] | undefined): string;
/** The tie holding each tied Edge. */
declare function getGraphEditorWireTieByEdgeId(ties: readonly GraphEditorWireTie[] | undefined): ReadonlyMap<string, GraphEditorWireTie>;
/**
 * The change that ties the given Edges, for a "tie selected connections" command: when the Edges
 * already tied are all in one tie, the others join it (it keeps its id and position); otherwise a
 * new tie is created at `position`. Returns null when there is nothing to change.
 */
declare function planGraphEditorWireTieForEdges(ties: readonly GraphEditorWireTie[] | undefined, edgeIds: readonly string[], position: {
    x: number;
    y: number;
}, id?: string): GraphEditorWireTieChange | null;
/**
 * Keeps ties attached to moved nodes. `rigid` (node and group drags) translates a tie only when
 * every endpoint node of every member moved by the same offset, so a tie never drifts while one
 * endpoint moves. `average` (automatic layout) translates each tie by the mean offset of its
 * members' endpoint nodes. Returns `ties` itself when no tie moves.
 */
declare function followGraphEditorWireTiesToNodes<TNodeData, TEdgeData, TPortType>(ties: readonly GraphEditorWireTie[] | undefined, edges: readonly GraphEditorEdge<TEdgeData>[], previousNodes: readonly GraphEditorNode<TNodeData, TPortType>[], nextNodes: readonly GraphEditorNode<TNodeData, TPortType>[], mode?: "rigid" | "average"): GraphEditorWireTie[] | undefined;

export { type CreateGraphEditorAnnotationOptions as C, type GraphEditorAnnotationChange as G, type GraphEditorAnnotationTargetIds as a, type GraphEditorWireTieChange as b, applyGraphEditorAnnotationChange as c, applyGraphEditorWireTieChange as d, clampGraphEditorAnnotationSize as e, createGraphEditorAnnotation as f, createGraphEditorAnnotationId as g, createGraphEditorWireTieId as h, detachGraphEditorAnnotationsFromMissingTargets as i, followGraphEditorAnnotationsToNodes as j, followGraphEditorAttachmentsToNodes as k, followGraphEditorWireTiesToNodes as l, getGraphEditorAnnotationBounds as m, getGraphEditorAnnotationTargetIds as n, getGraphEditorAnnotationTitle as o, getGraphEditorWireTieByEdgeId as p, graphEditorAnnotationDefaultSize as q, graphEditorAnnotationMaxSize as r, graphEditorAnnotationMinSize as s, graphEditorAnnotationTargetGap as t, normalizeGraphEditorAnnotations as u, normalizeGraphEditorWireTies as v, planGraphEditorWireTieForEdges as w };
