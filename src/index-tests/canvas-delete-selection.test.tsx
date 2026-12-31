import {
  GraphCanvas,
  type GraphCanvasDisconnectReason,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

// Delete in the plain GraphCanvas removes the whole selection (#238), not only its primary item.

const port = (id: string) => ({ id, label: id === "in" ? "In" : "Out" });
function initialNodes(): GraphCanvasNodeData[] {
  return [
    { id: "src", label: "Source", x: 0, y: 100, outputs: [port("out")] },
    { id: "a", label: "Alpha", x: 300, y: 40, inputs: [port("in")], outputs: [port("out")] },
    { id: "b", label: "Beta", x: 300, y: 240, inputs: [port("in")], outputs: [port("out")] },
    { id: "sink", label: "Sink", x: 700, y: 100, inputs: [port("in")] },
  ];
}
const edge = (id: string, source: string, target: string): GraphCanvasEdge => ({
  id,
  sourceNodeId: source,
  sourcePortId: "out",
  targetNodeId: target,
  targetPortId: "in",
});
function initialEdges(): GraphCanvasEdge[] {
  return [
    edge("src-a", "src", "a"),
    edge("a-b", "a", "b"),
    edge("b-sink", "b", "sink"),
    edge("src-sink", "src", "sink"),
  ];
}

type Disconnect = (edge: GraphCanvasEdge, reason: GraphCanvasDisconnectReason) => void;
type State = {
  nodes: GraphCanvasNodeData[];
  edges: GraphCanvasEdge[];
  selection: GraphEditorSelectionState;
};

function renderCanvas({
  selection: initialSelection,
  readOnly,
  onConnectionDisconnect,
  ownsEdgeDeletion,
}: {
  selection: GraphEditorSelectionState;
  readOnly?: boolean;
  onConnectionDisconnect?: Disconnect;
  /** The host removes Edges in `onConnectionDelete`, as the intent callbacks in docs/canvas.md do. */
  ownsEdgeDeletion?: Disconnect;
}) {
  const state = { current: null as unknown as State };
  const onNodesChange = vi.fn();
  const onEdgesChange = vi.fn();
  function Harness() {
    const [nodes, setNodes] = React.useState(initialNodes);
    const [edges, setEdges] = React.useState(initialEdges);
    const [selection, setSelection] = React.useState(initialSelection);
    state.current = { nodes, edges, selection };
    return (
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        readOnly={readOnly}
        semanticZoom={false}
        selectedNodeIds={selection.nodeIds}
        selectedEdgeIds={selection.edgeIds}
        onSelectionStateChange={setSelection}
        onNodesChange={(next) => {
          onNodesChange(next);
          setNodes(next);
        }}
        onEdgesChange={(next) => {
          onEdgesChange(next);
          setEdges(next);
        }}
        onConnectionDisconnect={onConnectionDisconnect}
        onConnectionDelete={
          ownsEdgeDeletion &&
          ((removed, reason) => {
            ownsEdgeDeletion(removed, reason);
            setEdges((current) => current.filter((candidate) => candidate.id !== removed.id));
          })
        }
      />
    );
  }
  render(<Harness />);
  const pressDelete = () =>
    act(() => {
      fireEvent.keyDown(document.querySelector("[data-slot='workflow-builder-surface']")!, {
        key: "Delete",
      });
    });
  return { state, onNodesChange, onEdgesChange, pressDelete };
}

const ids = (items: readonly { id: string }[]) => items.map((item) => item.id);
const disconnected = (onConnectionDisconnect: ReturnType<typeof vi.fn<Disconnect>>) =>
  onConnectionDisconnect.mock.calls.map(([removed, reason]) => [removed.id, reason]);

afterEach(() => cleanup());

describe("GraphCanvas Delete", () => {
  test("removes every selected node with its edges, and reports each edge once", () => {
    const onConnectionDisconnect = vi.fn<Disconnect>();
    const { state, onNodesChange, onEdgesChange, pressDelete } = renderCanvas({
      selection: { nodeIds: ["a", "b"], edgeIds: [], primary: { type: "node", id: "b" } },
      onConnectionDisconnect,
    });
    pressDelete();

    expect(ids(state.current.nodes)).toEqual(["src", "sink"]);
    expect(ids(state.current.edges)).toEqual(["src-sink"]);
    expect(onNodesChange).toHaveBeenCalledTimes(1);
    expect(onEdgesChange).toHaveBeenCalledTimes(1);
    expect(disconnected(onConnectionDisconnect)).toEqual([
      ["src-a", "node-delete"],
      ["a-b", "node-delete"],
      ["b-sink", "node-delete"],
    ]);
    expect(state.current.selection).toMatchObject({ nodeIds: [], edgeIds: [] });
  });

  test("removes every selected edge and leaves the nodes alone", () => {
    const onConnectionDisconnect = vi.fn<Disconnect>();
    const { state, onNodesChange, onEdgesChange, pressDelete } = renderCanvas({
      selection: {
        nodeIds: [],
        edgeIds: ["src-a", "b-sink"],
        primary: { type: "edge", id: "b-sink" },
      },
      onConnectionDisconnect,
    });
    pressDelete();

    expect(ids(state.current.nodes)).toEqual(["src", "a", "b", "sink"]);
    expect(ids(state.current.edges)).toEqual(["a-b", "src-sink"]);
    expect(onNodesChange).not.toHaveBeenCalled();
    expect(onEdgesChange).toHaveBeenCalledTimes(1);
    expect(disconnected(onConnectionDisconnect)).toEqual([
      ["src-a", "edge-delete"],
      ["b-sink", "edge-delete"],
    ]);
    expect(state.current.selection).toMatchObject({ nodeIds: [], edgeIds: [] });
  });

  test("removes selected nodes and edges together; a selected edge of a removed node counts once", () => {
    const onConnectionDisconnect = vi.fn<Disconnect>();
    const { state, pressDelete } = renderCanvas({
      selection: {
        nodeIds: ["a"],
        edgeIds: ["a-b", "src-sink"],
        primary: { type: "node", id: "a" },
      },
      onConnectionDisconnect,
    });
    pressDelete();

    expect(ids(state.current.nodes)).toEqual(["src", "b", "sink"]);
    expect(ids(state.current.edges)).toEqual(["b-sink"]);
    expect(disconnected(onConnectionDisconnect)).toEqual([
      ["src-a", "node-delete"],
      ["a-b", "edge-delete"],
      ["src-sink", "edge-delete"],
    ]);
  });

  test("a host that owns edge deletion receives every selected edge", () => {
    const onConnectionDisconnect = vi.fn<Disconnect>();
    const ownsEdgeDeletion = vi.fn<Disconnect>();
    const { state, onEdgesChange, pressDelete } = renderCanvas({
      selection: {
        nodeIds: [],
        edgeIds: ["src-a", "b-sink"],
        primary: { type: "edge", id: "b-sink" },
      },
      onConnectionDisconnect,
      ownsEdgeDeletion,
    });
    pressDelete();

    expect(disconnected(ownsEdgeDeletion)).toEqual([
      ["src-a", "edge-delete"],
      ["b-sink", "edge-delete"],
    ]);
    expect(onEdgesChange).not.toHaveBeenCalled();
    expect(ids(state.current.edges)).toEqual(["a-b", "src-sink"]);
    expect(disconnected(onConnectionDisconnect)).toEqual([
      ["src-a", "edge-delete"],
      ["b-sink", "edge-delete"],
    ]);
  });

  test("a host that owns edge deletion still gets the edges of removed nodes as one change", () => {
    const ownsEdgeDeletion = vi.fn<Disconnect>();
    const { state, onEdgesChange, pressDelete } = renderCanvas({
      selection: {
        nodeIds: ["a"],
        edgeIds: ["src-sink"],
        primary: { type: "node", id: "a" },
      },
      ownsEdgeDeletion,
    });
    pressDelete();

    expect(disconnected(ownsEdgeDeletion)).toEqual([["src-sink", "edge-delete"]]);
    // The one change names what stays, so it cannot bring the selected Edge back.
    expect(onEdgesChange.mock.calls.map(([next]) => ids(next))).toEqual([["b-sink"]]);
    expect(ids(state.current.nodes)).toEqual(["src", "b", "sink"]);
    expect(ids(state.current.edges)).toEqual(["b-sink"]);
  });

  test("a read-only canvas deletes nothing", () => {
    const onConnectionDisconnect = vi.fn<Disconnect>();
    const { state, onNodesChange, onEdgesChange, pressDelete } = renderCanvas({
      selection: { nodeIds: ["a", "b"], edgeIds: ["src-sink"] },
      readOnly: true,
      onConnectionDisconnect,
    });
    pressDelete();

    expect(ids(state.current.nodes)).toEqual(["src", "a", "b", "sink"]);
    expect(onNodesChange).not.toHaveBeenCalled();
    expect(onEdgesChange).not.toHaveBeenCalled();
    expect(onConnectionDisconnect).not.toHaveBeenCalled();
  });
});
