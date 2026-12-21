import {
  createGraphEditorDocumentContext,
  detectGraphEditorCycles,
  isGraphEditorDirectedAcyclicGraph,
  topologicallySortGraphEditorNodes,
  type GraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { expect, test } from "vitest";

function graph(count: number, pairs: [number, number][]): GraphEditorDocument {
  return {
    nodes: Array.from({ length: count }, (_, i) => ({
      id: String(i),
      label: String(i),
      x: i,
      y: 0,
    })),
    edges: pairs.map(([from, to], i) => ({
      id: String(i),
      sourceNodeId: String(from),
      targetNodeId: String(to),
      sourcePortId: "out",
      targetPortId: "in",
    })),
  };
}

test("orders a sink-first chain without consuming the call stack", () => {
  const count = 20_000;
  const document = graph(
    count,
    Array.from({ length: count - 1 }, (_, i) => [i + 1, i]),
  );
  const sorted = topologicallySortGraphEditorNodes(document);
  expect(sorted.length).toBe(count);
  expect(sorted.every((node, i) => node === document.nodes[count - 1 - i])).toBe(true);
});

test("reachability handles more parallel edges than a function can take as arguments", () => {
  const document = graph(
    3,
    Array.from({ length: 150_000 }, () => [0, 1]),
  );
  const context = createGraphEditorDocumentContext(document);
  expect(context.canReach("0", "2")).toBe(false);
  expect(context.canReach("0", "1")).toBe(true);
});

// Small independent reference: scan the document in edge order at each recursive call.
function reference(document: GraphEditorDocument, reverse: boolean) {
  const seen = new Set<string>();
  const path: string[] = [];
  const order: string[] = [];
  const cycles: string[][] = [];
  function visit(id: string) {
    if (path.includes(id)) {
      cycles.push([...path.slice(path.indexOf(id)), id]);
      return;
    }
    if (seen.has(id) || !document.nodes.some((node) => node.id === id)) return;
    seen.add(id);
    path.push(id);
    for (const edge of document.edges) {
      if (reverse && edge.targetNodeId === id) visit(edge.sourceNodeId);
      if (!reverse && edge.sourceNodeId === id) visit(edge.targetNodeId);
    }
    path.pop();
    order.push(id);
  }
  for (const node of document.nodes) visit(node.id);
  return { order, cycles };
}

test("preserves document and edge order for every directed graph on three nodes", () => {
  for (let mask = 0; mask < 512; mask++) {
    const pairs: [number, number][] = [];
    for (let i = 8; i >= 0; i--) if (mask & (1 << i)) pairs.push([Math.floor(i / 3), i % 3]);
    const document = graph(3, pairs);
    const { cycles } = reference(document, false);
    expect(detectGraphEditorCycles(document)).toEqual(cycles);
    expect(isGraphEditorDirectedAcyclicGraph(document)).toBe(cycles.length === 0);
    expect(topologicallySortGraphEditorNodes(document).map((node) => node.id)).toEqual(
      reference(document, true).order,
    );
  }
});

test("retains parallel cycle paths and ignores missing endpoints", () => {
  const document = graph(3, [
    [0, 1],
    [1, 0],
    [1, 0],
    [0, 9],
    [8, 2],
  ]);
  expect(detectGraphEditorCycles(document)).toEqual([
    ["0", "1", "0"],
    ["0", "1", "0"],
  ]);
  expect(topologicallySortGraphEditorNodes(document).map((node) => node.id)).toEqual([
    "1",
    "0",
    "2",
  ]);
});
