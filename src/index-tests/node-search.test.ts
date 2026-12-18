import {
  createGraphEditorNodeSearch,
  normalizeGraphEditorSearchText,
  type GraphEditorNode,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

// Node search (#161): existing nodes by label, id, category, group and host text.

const node = (
  id: string,
  label: string,
  extra: Partial<GraphEditorNode> = {},
): GraphEditorNode => ({
  id,
  label,
  x: 0,
  y: 0,
  ...extra,
});

const nodes = [
  node("merge-1", "Merge", { categoryPath: ["Tables", "Combine"] }),
  node("merge-2", "Merge", { kind: "transform" }),
  node("merge-sort", "Merge sort"),
  node("emerge", "Emerge"),
  node("load", "Load image", { tags: ["io"] }),
  node("resize", "Resize image", { category: "Image" }),
  node("hidden", "Merge hidden"),
];
const groups = [
  { id: "g-reports", label: "Reports", nodeIds: ["merge-2", "load"] },
  { id: "g-other", label: "Other", nodeIds: ["merge-2"] },
];

describe("createGraphEditorNodeSearch", () => {
  test("ranks exact labels, prefixes, word prefixes and substrings, with identity context", () => {
    const search = createGraphEditorNodeSearch(nodes, {
      groups,
      excludeNodeIds: new Set(["hidden"]),
    });
    expect(search.size).toBe(6);
    const { results, total, candidates } = search.search("merge");
    expect(candidates).toBe(6);
    expect(total).toBe(4);
    expect(results.map((result) => [result.nodeId, result.rank])).toEqual([
      ["merge-1", 0],
      ["merge-2", 0],
      ["merge-sort", 2],
      ["emerge", 4],
    ]);
    // Equal labels stay apart by their detail, first group and id.
    expect(results[0]).toMatchObject({ label: "Merge", detail: "Tables / Combine" });
    expect(results[1]).toMatchObject({
      label: "Merge",
      detail: "transform",
      groupId: "g-reports",
      groupLabel: "Reports",
    });
  });

  test("ids, details, groups, tags and tokens across fields match", () => {
    const search = createGraphEditorNodeSearch(nodes, { groups });
    expect(search.search("merge-2").results[0]).toMatchObject({ nodeId: "merge-2", field: "id" });
    expect(search.search("sort").results.map((result) => result.nodeId)).toEqual(["merge-sort"]);
    expect(search.search("image").results.map((result) => result.nodeId)).toEqual([
      "load",
      "resize",
    ]);
    expect(search.search("merge reports").results).toEqual([
      expect.objectContaining({ nodeId: "merge-2", field: "label" }),
    ]);
    expect(search.search("reports").results.map((result) => result.field)).toEqual([
      "group",
      "group",
    ]);
    expect(search.search("io").results.map((result) => result.nodeId)).toEqual(["load"]);
    expect(search.search("  ").results).toEqual([]);
    expect(search.search("nothing here").total).toBe(0);
  });

  test("host text replaces the title and detail and adds hidden keywords", () => {
    const search = createGraphEditorNodeSearch(nodes, {
      getNodeSearchText: (candidate) =>
        candidate.id === "load"
          ? { label: "Load PNG", detail: "Loader · v2", keywords: ["Nested: Decode header"] }
          : undefined,
    });
    expect(search.search("decode").results).toEqual([
      expect.objectContaining({
        nodeId: "load",
        label: "Load PNG",
        detail: "Loader · v2",
        field: "keyword",
      }),
    ]);
    expect(search.search("load png").results[0]?.rank).toBe(0);
  });

  test("limits results but reports the total, and normalizes Unicode and case", () => {
    const many = Array.from({ length: 120 }, (_, index) =>
      node(`n${String(index).padStart(3, "0")}`, `Step ${index}`),
    );
    const search = createGraphEditorNodeSearch(many);
    const { results, total } = search.search("step", { limit: 5 });
    expect(total).toBe(120);
    expect(results.map((result) => result.label)).toEqual([
      "Step 0",
      "Step 1",
      "Step 10",
      "Step 100",
      "Step 101",
    ]);
    expect(normalizeGraphEditorSearchText("  Ｍerge  ＩＭＡＧＥ ")).toBe("merge image");
    const composed = createGraphEditorNodeSearch([node("cafe", "Café")]);
    expect(composed.search("Café").results).toHaveLength(1);
  });
});
