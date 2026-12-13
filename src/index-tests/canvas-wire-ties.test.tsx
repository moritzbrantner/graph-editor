import {
  GraphCanvas,
  GraphWorkbench,
  createGraphEditorRuntime,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphEditorDocument,
  type GraphEditorRuntimeState,
  type GraphEditorWireTie,
  type GraphEditorWireTieChange,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
// oxlint-disable no-await-in-loop -- drag frames run strictly in sequence
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

// Wire ties in GraphCanvas (#83): one gesture owner, previews that Escape cancels, keyboard
// alternatives, and member edges that stay independent. jsdom has no layout, so client
// coordinates equal graph coordinates at zoom 1.

const sourceIds = ["a", "b", "c", "d"];
const targetIds = ["w", "x", "y", "z"];

function crossingNodes(): GraphCanvasNodeData[] {
  return [
    ...sourceIds.map((id, index) => ({
      id,
      label: id.toUpperCase(),
      x: 0,
      y: index * 160,
      outputs: [{ id: "out", label: "Out" }],
    })),
    ...targetIds.map((id, index) => ({
      id,
      label: id.toUpperCase(),
      x: 700,
      y: index * 160,
      inputs: [{ id: "in", label: "In" }],
    })),
  ];
}

function crossingEdges(): GraphCanvasEdge[] {
  return [
    { id: "a-z", sourceNodeId: "a", sourcePortId: "out", targetNodeId: "z", targetPortId: "in" },
    { id: "b-y", sourceNodeId: "b", sourcePortId: "out", targetNodeId: "y", targetPortId: "in" },
    { id: "c-x", sourceNodeId: "c", sourcePortId: "out", targetNodeId: "x", targetPortId: "in" },
    { id: "d-w", sourceNodeId: "d", sourcePortId: "out", targetNodeId: "w", targetPortId: "in" },
  ];
}

type HarnessProps = {
  initialTies?: GraphEditorWireTie[];
  readOnly?: boolean;
  onChange?: (ties: GraphEditorWireTie[], change: GraphEditorWireTieChange) => void;
  onEdgesChange?: (edges: GraphCanvasEdge[]) => void;
  wireTieMode?: boolean;
  onWireTieModeChange?: (enabled: boolean) => void;
};

function Harness({
  initialTies = [],
  readOnly,
  onChange,
  onEdgesChange,
  wireTieMode,
  onWireTieModeChange,
}: HarnessProps) {
  const [wireTies, setWireTies] = React.useState(initialTies);
  const [nodes, setNodes] = React.useState(crossingNodes);
  return (
    <GraphCanvas
      nodes={nodes}
      edges={crossingEdges()}
      onNodesChange={setNodes}
      onEdgesChange={onEdgesChange}
      wireTies={wireTies}
      onWireTiesChange={(next, change) => {
        onChange?.(next, change);
        setWireTies(next);
      }}
      wireTieMode={wireTieMode}
      onWireTieModeChange={onWireTieModeChange}
      readOnly={readOnly}
      defaultViewport={{ x: 0, y: 0, zoom: 1 }}
      showMiniMap={false}
      showToolbar={false}
      virtualization={false}
    />
  );
}

const surface = () =>
  document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
const canvas = () => document.querySelector<HTMLElement>("[data-slot='workflow-builder']")!;
const tieElement = (id = "t1") =>
  document.querySelector<HTMLElement>(
    `[data-slot='workflow-builder-wire-tie'][data-wire-tie-id='${id}']`,
  );
const edgePath = (id: string) =>
  document
    .querySelector(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${id}']`)!
    .getAttribute("d")!;

function stroke(from: { x: number; y: number }, to: { x: number; y: number }, altKey = true) {
  act(() => {
    fireEvent.pointerDown(surface(), { button: 0, altKey, clientX: from.x, clientY: from.y });
  });
  act(() => {
    fireEvent.pointerMove(surface(), { clientX: to.x, clientY: to.y });
  });
}

afterEach(() => cleanup());

describe("GraphCanvas wire ties", () => {
  test("members route through their own tie slot and stay individually addressable", () => {
    render(
      <Harness initialTies={[{ id: "t1", edgeIds: ["a-z", "b-y", "c-x"], x: 500, y: 240 }]} />,
    );
    const tie = tieElement()!;
    expect(tie.dataset.edgeCount).toBe("3");
    expect(tie.getAttribute("aria-label")).toBe("Wire tie t1 with 3 connections");
    // The member count is printed on the tie, so it never relies on color alone.
    expect(tie.textContent).toContain("3");
    expect(edgePath("a-z")).toContain("500 232");
    expect(edgePath("b-y")).toContain("500 240");
    expect(edgePath("c-x")).toContain("500 248");
    // The untied edge keeps its single curve.
    expect(edgePath("d-w").match(/C/g)).toHaveLength(1);
    const hit = document.querySelector("[data-edge-id='b-y']")!;
    expect(hit.getAttribute("data-wire-tie-id")).toBe("t1");
    expect(hit.getAttribute("aria-description")).toBe(
      "B · Out → Y · In, routed through wire tie t1",
    );
  });

  test("a stroke across edges creates one tie; Escape discards the preview", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    // Escape cancels a stroke in progress: no tie, no change.
    stroke({ x: 505, y: -40 }, { x: 505, y: 700 });
    expect(document.querySelector("[data-slot='workflow-builder-wire-tie-stroke']")).not.toBeNull();
    act(() => {
      fireEvent.keyDown(canvas(), { key: "Escape" });
    });
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 505, clientY: 700 });
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector("[data-slot='workflow-builder-wire-tie-stroke']")).toBeNull();

    // A completed stroke ties exactly the crossed edges, ordered top to bottom.
    stroke({ x: 505, y: -40 }, { x: 505, y: 700 });
    expect(
      document
        .querySelector("[data-slot='workflow-builder-wire-tie-stroke']")
        ?.getAttribute("data-crossings"),
    ).toBe("4");
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 505, clientY: 700 });
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    const [ties, change] = onChange.mock.calls[0]!;
    expect(change.type).toBe("create");
    expect(ties).toHaveLength(1);
    expect([...ties[0].edgeIds].sort()).toEqual(["a-z", "b-y", "c-x", "d-w"]);
    expect(ties[0].x).toBe(505);
    expect(tieElement("wire-tie")?.dataset.edgeCount).toBe("4");
    expect(
      document.querySelector("[data-slot='workflow-builder-wire-tie-status']")?.textContent,
    ).toBe("Tied 4 connections.");
  });

  test("the tie tool turns a plain surface drag into a stroke and then switches off", () => {
    const onChange = vi.fn();
    const onWireTieModeChange = vi.fn();
    render(<Harness onChange={onChange} wireTieMode onWireTieModeChange={onWireTieModeChange} />);
    expect(surface().dataset.wireTieMode).toBe("true");
    expect(surface().className).toContain("touch-none");
    stroke({ x: 505, y: -40 }, { x: 505, y: 700 }, false);
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 505, clientY: 700 });
    });
    expect(onWireTieModeChange).toHaveBeenCalledWith(false);
    expect(onChange.mock.calls[0]![1]).toMatchObject({ type: "create" });
  });

  test("dragging a tie previews its members and commits one move on release", () => {
    const onChange = vi.fn();
    render(
      <Harness
        onChange={onChange}
        initialTies={[{ id: "t1", edgeIds: ["a-z", "b-y", "c-x"], x: 500, y: 240 }]}
      />,
    );
    act(() => {
      fireEvent.pointerDown(tieElement()!, { button: 0, clientX: 500, clientY: 240 });
    });
    expect(document.activeElement).toBe(tieElement());
    for (let step = 1; step <= 4; step += 1) {
      act(() => {
        fireEvent.pointerMove(surface(), { clientX: 500 + step * 10, clientY: 240 + step * 25 });
      });
    }
    // The preview moves the tie and its members without committing anything yet.
    expect(onChange).not.toHaveBeenCalled();
    expect(tieElement()!.dataset.x).toBe("540");
    expect(tieElement()!.dataset.dragging).toBe("true");
    expect(edgePath("b-y")).toContain("540 340");
    // No surface gesture runs alongside: no marquee, no pan.
    expect(document.querySelector("[data-slot='workflow-builder-marquee']")).toBeNull();
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 540, clientY: 340 });
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![1]).toEqual({ type: "move", tieId: "t1", x: 540, y: 340 });

    // Escape mid-drag restores the committed position and commits nothing.
    act(() => {
      fireEvent.pointerDown(tieElement()!, { button: 0, clientX: 540, clientY: 340 });
    });
    act(() => {
      fireEvent.pointerMove(surface(), { clientX: 640, clientY: 100 });
    });
    expect(tieElement()!.dataset.x).toBe("640");
    act(() => {
      fireEvent.keyDown(canvas(), { key: "Escape" });
    });
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 640, clientY: 100 });
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(tieElement()!.dataset.x).toBe("540");

    // A tap (no movement past the threshold) only focuses the tie.
    act(() => {
      fireEvent.pointerDown(tieElement()!, { button: 0, clientX: 540, clientY: 340 });
    });
    act(() => {
      fireEvent.pointerMove(surface(), { clientX: 541, clientY: 341 });
    });
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 541, clientY: 341 });
    });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("keyboard moves and removes a focused tie without touching edges or selection", () => {
    const onChange = vi.fn();
    const onEdgesChange = vi.fn();
    render(
      <Harness
        onChange={onChange}
        onEdgesChange={onEdgesChange}
        initialTies={[{ id: "t1", edgeIds: ["a-z", "b-y"], x: 500, y: 240 }]}
      />,
    );
    // Select an edge first: Delete on the focused tie must still not delete it.
    act(() => {
      fireEvent.click(document.querySelector("[data-edge-id='a-z']")!);
    });
    const tie = tieElement()!;
    act(() => tie.focus());
    act(() => {
      fireEvent.keyDown(tie, { key: "ArrowRight" });
    });
    act(() => {
      fireEvent.keyDown(tieElement()!, { key: "ArrowDown", altKey: true });
    });
    expect(onChange.mock.calls.map(([, change]) => change)).toEqual([
      { type: "move", tieId: "t1", x: 510, y: 240 },
      { type: "move", tieId: "t1", x: 510, y: 241 },
    ]);
    act(() => {
      fireEvent.keyDown(tieElement()!, { key: "Delete" });
    });
    expect(onChange.mock.calls.at(-1)![1]).toEqual({ type: "remove", tieIds: ["t1"] });
    expect(tieElement()).toBeNull();
    expect(onEdgesChange).not.toHaveBeenCalled();
    expect(document.querySelectorAll("[data-slot='workflow-builder-edge']")).toHaveLength(4);
  });

  test("the remove control unties without removing edges", () => {
    const onChange = vi.fn();
    render(
      <Harness
        onChange={onChange}
        initialTies={[{ id: "t1", edgeIds: ["a-z", "b-y"], x: 500, y: 240 }]}
      />,
    );
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Remove wire tie t1" }));
    });
    expect(onChange.mock.calls[0]![1]).toEqual({ type: "remove", tieIds: ["t1"] });
    expect(document.querySelectorAll("[data-slot='workflow-builder-edge']")).toHaveLength(4);
  });

  test("hovering, focusing or selecting a member reveals its whole route and ports", () => {
    render(<Harness initialTies={[{ id: "t1", edgeIds: ["a-z", "b-y"], x: 500, y: 240 }]} />);
    expect(document.querySelector("[data-slot='workflow-builder-wire-tie-reveal']")).toBeNull();
    act(() => {
      (document.querySelector("[data-edge-id='b-y']") as SVGElement & HTMLOrSVGElement).focus();
    });
    const labels = [
      ...document.querySelectorAll("[data-slot='workflow-builder-wire-tie-endpoint']"),
    ].map((label) => label.textContent);
    expect(labels).toEqual(["From B · Out", "To Y · In"]);
    expect(
      document
        .querySelector("[data-slot='workflow-builder-wire-tie-reveal']")
        ?.getAttribute("data-edge-id"),
    ).toBe("b-y");
    // The other member steps back; the revealed edge is never hidden.
    expect(
      document
        .querySelector("[data-slot='workflow-builder-edge'][data-wire-tie-id='t1'][data-dimmed]")
        ?.closest("g")
        ?.querySelector("[data-slot='workflow-builder-edge-hit']")
        ?.getAttribute("data-edge-id"),
    ).toBe("a-z");
    // Keyboard multi-select: Shift+Enter extends the edge selection.
    act(() => {
      fireEvent.keyDown(document.querySelector("[data-edge-id='b-y']")!, { key: "Enter" });
    });
    act(() => {
      fireEvent.keyDown(document.querySelector("[data-edge-id='c-x']")!, {
        key: "Enter",
        shiftKey: true,
      });
    });
    expect(
      [...document.querySelectorAll("[data-slot='workflow-builder-edge'][data-selected]")].length,
    ).toBe(1);
  });

  test("read-only canvases render ties but start no tie gesture", () => {
    const onChange = vi.fn();
    render(
      <Harness
        readOnly
        onChange={onChange}
        initialTies={[{ id: "t1", edgeIds: ["a-z", "b-y"], x: 500, y: 240 }]}
      />,
    );
    expect(tieElement()).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Remove wire tie t1" })).toBeNull();
    stroke({ x: 505, y: -40 }, { x: 505, y: 700 });
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 505, clientY: 700 });
    });
    act(() => {
      fireEvent.pointerDown(tieElement()!, { button: 0, clientX: 500, clientY: 240 });
    });
    act(() => {
      fireEvent.pointerMove(surface(), { clientX: 600, clientY: 300 });
    });
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 600, clientY: 300 });
    });
    act(() => {
      fireEvent.keyDown(tieElement()!, { key: "ArrowRight" });
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("GraphWorkbench wire ties", () => {
  function crossingDocument(): GraphEditorDocument {
    return { nodes: crossingNodes(), edges: crossingEdges() } as GraphEditorDocument;
  }

  function WorkbenchHarness({
    runtimeRef,
  }: {
    runtimeRef: { current: GraphEditorRuntimeState | null };
  }) {
    const [runtime, setRuntime] = React.useState(() =>
      createGraphEditorRuntime({ initialDocument: crossingDocument() }),
    );
    runtimeRef.current = runtime;
    return <GraphWorkbench runtime={runtime} onRuntimeChange={setRuntime} />;
  }

  test("tie and untie commands act on selected connections as single undoable operations", () => {
    const runtimeRef: { current: GraphEditorRuntimeState | null } = { current: null };
    render(<WorkbenchHarness runtimeRef={runtimeRef} />);
    const tieCommand = screen.getByRole("button", { name: /^Tie connections/ });
    expect((tieCommand as HTMLButtonElement).disabled).toBe(true);

    act(() => {
      fireEvent.click(document.querySelector("[data-edge-id='a-z']")!);
    });
    for (const edgeId of ["b-y", "c-x"]) {
      act(() => {
        fireEvent.click(document.querySelector(`[data-edge-id='${edgeId}']`)!, { ctrlKey: true });
      });
    }
    expect(runtimeRef.current!.selection.edgeIds).toEqual(["a-z", "b-y", "c-x"]);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Tie connections/ }));
    });
    const tie = runtimeRef.current!.document.wireTies?.[0];
    expect(tie?.edgeIds).toEqual(["a-z", "b-y", "c-x"]);
    expect(tieElement(tie!.id)?.dataset.edgeCount).toBe("3");

    // A focused tie owns Delete: the tie goes, the selected edges stay.
    act(() => tieElement(tie!.id)!.focus());
    act(() => {
      fireEvent.keyDown(tieElement(tie!.id)!, { key: "Delete" });
    });
    expect(runtimeRef.current!.document.wireTies).toBeUndefined();
    expect(runtimeRef.current!.document.edges).toHaveLength(4);

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Undo/ }));
    });
    expect(runtimeRef.current!.document.wireTies?.[0]?.edgeIds).toEqual(["a-z", "b-y", "c-x"]);

    // Untie takes only the selected connection out of the tie.
    act(() => {
      fireEvent.click(document.querySelector("[data-edge-id='b-y']")!);
    });
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Untie connections/ }));
    });
    expect(runtimeRef.current!.document.wireTies?.[0]?.edgeIds).toEqual(["a-z", "c-x"]);
    expect(runtimeRef.current!.document.edges).toHaveLength(4);

    // Deleting a member edge updates membership; nothing else changes.
    act(() => {
      fireEvent.click(document.querySelector("[data-edge-id='a-z']")!);
    });
    act(() => {
      fireEvent.keyDown(document.querySelector("[data-edge-id='a-z']")!, { key: "Delete" });
    });
    expect(runtimeRef.current!.document.edges.map((edge) => edge.id)).toEqual([
      "b-y",
      "c-x",
      "d-w",
    ]);
    expect(runtimeRef.current!.document.wireTies?.[0]?.edgeIds).toEqual(["c-x"]);
  });

  test("a node drag is one undo step on top of earlier edits, ties included", async () => {
    const runtimeRef: { current: GraphEditorRuntimeState | null } = { current: null };
    render(<WorkbenchHarness runtimeRef={runtimeRef} />);
    act(() => {
      fireEvent.click(document.querySelector("[data-edge-id='a-z']")!);
    });
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Tie connections/ }));
    });
    expect(runtimeRef.current!.document.wireTies).toHaveLength(1);

    const header = document.querySelector<HTMLElement>(
      "[data-node-id='w'] [data-slot='workflow-node-header']",
    )!;
    act(() => {
      fireEvent.pointerDown(header, { button: 0, clientX: 720, clientY: 10, pointerId: 1 });
    });
    for (let step = 1; step <= 3; step += 1) {
      act(() => {
        fireEvent.pointerMove(surface(), { clientX: 720 + step * 20, clientY: 10 + step * 10 });
      });
      await act(async () => {
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      });
    }
    act(() => {
      fireEvent.pointerUp(surface(), { clientX: 780, clientY: 40, pointerId: 1 });
    });
    const moved = runtimeRef.current!.document.nodes.find((node) => node.id === "w")!;
    expect(moved.x).not.toBe(700);

    // Undo reverts the drag, then the tie: the drag no longer wipes the history before it.
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Undo/ }));
    });
    expect(runtimeRef.current!.document.nodes.find((node) => node.id === "w")!.x).toBe(700);
    expect(runtimeRef.current!.document.wireTies).toHaveLength(1);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Undo/ }));
    });
    expect(runtimeRef.current!.document.wireTies).toBeUndefined();
  });

  test("the tie tool toggle drives a canvas stroke", () => {
    const runtimeRef: { current: GraphEditorRuntimeState | null } = { current: null };
    render(<WorkbenchHarness runtimeRef={runtimeRef} />);
    const toggle = screen.getByRole("button", { name: /^Tie tool/ });
    act(() => {
      fireEvent.click(toggle);
    });
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(surface().dataset.wireTieMode).toBe("true");
    // Pressing Escape on the canvas leaves the tool.
    act(() => {
      fireEvent.keyDown(canvas(), { key: "Escape" });
    });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });
});
