import {
  createGraphEditorDocumentContext,
  describeGraphEditorDependencyTrace,
  traceGraphEditorDependencies,
  type GraphEditorDependencyDirection,
  type GraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

// Dependency tracing (#161): upstream/downstream paths through the document context's edge lists.

type Edge = [id: string, source: string, target: string];

function context(nodeIds: readonly string[], edges: readonly Edge[]) {
  const document: GraphEditorDocument = {
    nodes: nodeIds.map((id, index) => ({ id, label: id.toUpperCase(), x: index * 10, y: 0 })),
    edges: edges.map(([id, sourceNodeId, targetNodeId]) => ({
      id,
      sourceNodeId,
      sourcePortId: "out",
      targetNodeId,
      targetPortId: "in",
    })),
  };
  return createGraphEditorDocumentContext(document);
}

/**
 * Reference oracle (PRINCIPLE-010): reachability by repeated relaxation over the plain edge list,
 * with no adjacency, queue or visit order.
 */
function oracle(
  nodeIds: readonly string[],
  edges: readonly Edge[],
  roots: readonly string[],
  direction: GraphEditorDependencyDirection,
) {
  const reach = (way: "upstream" | "downstream") => {
    const nodes = new Set(roots);
    const tracedEdges = new Set<string>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const [id, source, target] of edges) {
        if (!nodeIds.includes(source) || !nodeIds.includes(target)) {
          continue;
        }
        const [from, to] = way === "upstream" ? [target, source] : [source, target];
        if (nodes.has(from)) {
          if (!tracedEdges.has(id)) {
            tracedEdges.add(id);
            changed = true;
          }
          if (!nodes.has(to)) {
            nodes.add(to);
            changed = true;
          }
        }
      }
    }
    return { nodes, edges: tracedEdges };
  };
  const up = direction === "downstream" ? null : reach("upstream");
  const down = direction === "upstream" ? null : reach("downstream");
  return {
    nodes: new Set([...(up?.nodes ?? []), ...(down?.nodes ?? [])]),
    edges: new Set([...(up?.edges ?? []), ...(down?.edges ?? [])]),
  };
}

const sorted = (values: Iterable<string>) => [...values].sort();

// a → b → d → e, a → c → d (a diamond), d → f, plus a parallel second edge b → d.
const diamondNodes = ["a", "b", "c", "d", "e", "f", "x"];
const diamondEdges: Edge[] = [
  ["ab", "a", "b"],
  ["ac", "a", "c"],
  ["bd", "b", "d"],
  ["bd2", "b", "d"],
  ["cd", "c", "d"],
  ["de", "d", "e"],
  ["df", "d", "f"],
];

describe("traceGraphEditorDependencies", () => {
  test("upstream keeps every branch and parallel edge of a diamond", () => {
    const trace = traceGraphEditorDependencies(
      context(diamondNodes, diamondEdges),
      ["d"],
      "upstream",
    );
    expect(Object.fromEntries(trace.nodes)).toEqual({
      d: "root",
      b: "upstream",
      c: "upstream",
      a: "upstream",
    });
    expect(sorted(trace.edges.keys())).toEqual(["ab", "ac", "bd", "bd2", "cd"]);
    expect(trace.upstreamNodeCount).toBe(3);
    expect(trace.downstreamNodeCount).toBe(0);
    expect(trace.rootNodeIds).toEqual(["d"]);
  });

  test("downstream and both directions mark roles per direction", () => {
    const adjacency = context(diamondNodes, diamondEdges);
    const downstream = traceGraphEditorDependencies(adjacency, ["b"], "downstream");
    expect(Object.fromEntries(downstream.nodes)).toEqual({
      b: "root",
      d: "downstream",
      e: "downstream",
      f: "downstream",
    });
    expect(sorted(downstream.edges.keys())).toEqual(["bd", "bd2", "de", "df"]);

    const both = traceGraphEditorDependencies(adjacency, ["d"], "both");
    expect(both.nodes.get("a")).toBe("upstream");
    expect(both.nodes.get("e")).toBe("downstream");
    expect(both.nodes.has("x")).toBe(false);
    expect(both.edges.get("de")).toBe("downstream");
    expect(both.edges.get("cd")).toBe("upstream");
  });

  test("cycles terminate, and nodes reached both ways are marked `both`", () => {
    const nodes = ["a", "b", "c", "d"];
    const edges: Edge[] = [
      ["ab", "a", "b"],
      ["bc", "b", "c"],
      ["ca", "c", "a"],
      ["cd", "c", "d"],
      ["aa", "a", "a"],
    ];
    const adjacency = context(nodes, edges);
    const upstream = traceGraphEditorDependencies(adjacency, ["b"], "upstream");
    expect(Object.fromEntries(upstream.nodes)).toEqual({ b: "root", a: "upstream", c: "upstream" });
    expect(sorted(upstream.edges.keys())).toEqual(["aa", "ab", "bc", "ca"]);

    const both = traceGraphEditorDependencies(adjacency, ["b"], "both");
    expect(both.nodes.get("a")).toBe("both");
    expect(both.nodes.get("c")).toBe("both");
    expect(both.nodes.get("d")).toBe("downstream");
    expect(both.nodes.get("b")).toBe("root");
    expect(both.edges.get("ab")).toBe("both");
    expect(describeGraphEditorDependencyTrace(both, "B")).toBe(
      "Upstream and downstream of B: 3 nodes, 5 connections",
    );
  });

  test("several roots, duplicate and unknown roots", () => {
    const trace = traceGraphEditorDependencies(
      context(diamondNodes, diamondEdges),
      ["e", "f", "e", "missing"],
      "upstream",
    );
    expect(trace.rootNodeIds).toEqual(["e", "f", "missing"]);
    expect(trace.nodes.get("missing")).toBe("root");
    expect(sorted(trace.nodes.keys())).toEqual(["a", "b", "c", "d", "e", "f", "missing"]);
    expect(describeGraphEditorDependencyTrace(trace, "3 nodes")).toBe(
      "Upstream of 3 nodes: 4 nodes, 7 connections",
    );
  });

  test("matches the relaxation oracle on generated graphs", () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    for (let round = 0; round < 40; round += 1) {
      const nodeIds = Array.from({ length: 4 + Math.floor(random() * 12) }, (_, i) => `n${i}`);
      const edges: Edge[] = Array.from({ length: Math.floor(random() * 30) }, (_, i) => [
        `e${i}`,
        nodeIds[Math.floor(random() * nodeIds.length)]!,
        nodeIds[Math.floor(random() * nodeIds.length)]!,
      ]);
      const roots = [nodeIds[Math.floor(random() * nodeIds.length)]!];
      for (const direction of ["upstream", "downstream", "both"] as const) {
        const trace = traceGraphEditorDependencies(context(nodeIds, edges), roots, direction);
        const expected = oracle(nodeIds, edges, roots, direction);
        expect(sorted(trace.nodes.keys()), `round ${round} ${direction}`).toEqual(
          sorted(expected.nodes),
        );
        expect(sorted(trace.edges.keys()), `round ${round} ${direction}`).toEqual(
          sorted(expected.edges),
        );
      }
    }
  });

  test("work is bounded by the traced subgraph, not the document", () => {
    // A long chain next to a large unrelated component.
    const chain = Array.from({ length: 20 }, (_, i) => `c${i}`);
    const noise = Array.from({ length: 5000 }, (_, i) => `n${i}`);
    const edges: Edge[] = [
      ...chain.slice(1).map((id, i): Edge => [`ce${i}`, chain[i]!, id]),
      ...noise.slice(1).map((id, i): Edge => [`ne${i}`, noise[i]!, id]),
    ];
    const trace = traceGraphEditorDependencies(
      context([...chain, ...noise], edges),
      ["c19"],
      "upstream",
    );
    expect(trace.nodes.size).toBe(20);
    expect(trace.visits).toBe(19);
  });
});
