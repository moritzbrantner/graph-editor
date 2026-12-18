import { y as GraphEditorWireTie, n as GraphEditorEdge, q as GraphEditorNode } from './types-sxdIii8k.js';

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

export { type GraphEditorWireTieChange as G, applyGraphEditorWireTieChange as a, createGraphEditorWireTieId as c, followGraphEditorWireTiesToNodes as f, getGraphEditorWireTieByEdgeId as g, normalizeGraphEditorWireTies as n, planGraphEditorWireTieForEdges as p };
