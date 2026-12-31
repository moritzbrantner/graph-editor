import {
  applyGraphEditorOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorGroup,
  createGraphEditorRuntime,
  undoGraphEditorRuntime,
  type GraphEditorDocument,
  type GraphEditorGroup,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

// Grouping nodes that already belong to a group moves them into the new group (#233).

const node = (id: string, index: number) => ({ id, label: id.toUpperCase(), x: index * 240, y: 0 });
function documentWith(groups: GraphEditorGroup[]): GraphEditorDocument {
  return {
    nodes: ["a", "b", "c", "d", "e"].map(node),
    edges: [],
    groups,
  };
}
const members = (document: GraphEditorDocument) =>
  (document.groups ?? []).map((group) => [group.id, group.nodeIds]);

describe("createGraphEditorGroup with nodes that are already grouped", () => {
  test("grouping a member with an outside node moves the member into the new group", () => {
    const grouped = createGraphEditorGroup(
      documentWith([{ id: "g", label: "Old", nodeIds: ["a", "b", "c"] }]),
      { id: "new", nodeIds: ["c", "d"] },
    );
    expect(members(grouped)).toEqual([
      ["g", ["a", "b"]],
      ["new", ["c", "d"]],
    ]);
  });

  test("an old group left with fewer than two members is dropped", () => {
    // The first case of #233: the new group used to hold only `c`.
    const grouped = createGraphEditorGroup(
      documentWith([{ id: "g", label: "Old", nodeIds: ["a", "b"] }]),
      { id: "new", nodeIds: ["b", "c"] },
    );
    expect(members(grouped)).toEqual([["new", ["b", "c"]]]);
  });

  test("grouping all members of a group again replaces that group", () => {
    // The second case of #233: nothing used to be created.
    const grouped = createGraphEditorGroup(
      documentWith([{ id: "g", label: "Old", nodeIds: ["a", "b"] }]),
      { id: "new", label: "New", nodeIds: ["a", "b"] },
    );
    expect(grouped.groups).toEqual([{ id: "new", label: "New", nodeIds: ["a", "b"] }]);
  });

  test("nodes from several groups move together, and untouched groups stay as they are", () => {
    const grouped = createGraphEditorGroup(
      documentWith([
        { id: "g1", label: "One", nodeIds: ["a", "b"], minimized: true },
        { id: "g2", label: "Two", nodeIds: ["c", "d"] },
        { id: "single", label: "Single", nodeIds: ["e"] },
      ]),
      { id: "new", nodeIds: ["b", "c"] },
    );
    // `g1` and `g2` each lost a member and hold one node, so they go. `single` lost nothing.
    expect(members(grouped)).toEqual([
      ["single", ["e"]],
      ["new", ["b", "c"]],
    ]);
  });

  test("a note on a dropped group stays where it is, detached", () => {
    const document: GraphEditorDocument = {
      ...documentWith([{ id: "g", label: "Old", nodeIds: ["a", "b"] }]),
      annotations: [
        {
          id: "note",
          text: "About the old group",
          x: 0,
          y: -160,
          width: 200,
          height: 80,
          attachedTo: { type: "group", id: "g" },
        },
      ],
    };
    const grouped = createGraphEditorGroup(document, { id: "new", nodeIds: ["b", "c"] });
    expect(grouped.annotations).toHaveLength(1);
    expect(grouped.annotations?.[0]).toMatchObject({ id: "note", x: 0, y: -160 });
    expect(grouped.annotations?.[0]?.attachedTo).toBeUndefined();
  });

  test("the operation selects the new group, and one undo restores the old groups", () => {
    const initialDocument = documentWith([{ id: "g", label: "Old", nodeIds: ["a", "b"] }]);
    const runtime = createGraphEditorRuntime({ initialDocument });
    const regrouped = applyGraphEditorOperation(
      runtime,
      createGraphEditorCreateGroupOperation(["a", "b"], { id: "new" }),
    );
    expect(members(regrouped.document)).toEqual([["new", ["a", "b"]]]);
    expect(regrouped.selection).toMatchObject({
      groupIds: ["new"],
      primary: { type: "group", id: "new" },
    });
    expect(members(undoGraphEditorRuntime(regrouped).document)).toEqual([["g", ["a", "b"]]]);
  });
});
