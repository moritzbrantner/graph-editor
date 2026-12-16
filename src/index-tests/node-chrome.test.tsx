import {
  GraphCanvas,
  GraphNode,
  getGraphCanvasConnectionTargets,
  getGraphNodeConnectionTargetState,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphNodeConnectionTargets,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test } from "vitest";

afterEach(() => cleanup());

// Node chrome, focus, actions and connection affordances (#49).

const ports = {
  inputs: [{ id: "in", label: "In", type: "string" }],
  outputs: [{ id: "out", label: "Out", type: "string" }],
};

function slot(container: ParentNode, name: string) {
  return container.querySelector<HTMLElement>(`[data-slot="${name}"]`);
}

function port(container: HTMLElement, nodeId: string, direction: "input" | "output", id: string) {
  return container.querySelector<HTMLButtonElement>(
    `[data-node-id='${nodeId}'] [data-slot='workflow-node-port'][data-port-direction='${direction}'][data-port-id='${id}']`,
  )!;
}

function connectionTarget(button: HTMLButtonElement) {
  return (
    button.closest<HTMLElement>("[data-slot='workflow-node-port-frame']") ?? button
  ).getAttribute("data-connection-target");
}

function description(button: HTMLButtonElement) {
  const id = button.getAttribute("aria-describedby");
  return id ? (button.ownerDocument.getElementById(id)?.textContent ?? "") : "";
}

describe("generic node chrome", () => {
  test("secondary actions live in one contextual action surface", () => {
    const { container } = render(
      <GraphNode
        node={{ id: "a", label: "A", ...ports }}
        menuItems={[{ id: "x", label: "X" }]}
        actions={<button type="button">Run A</button>}
      />,
    );
    const actions = slot(container, "graph-node-actions")!;
    expect(actions).not.toBeNull();
    expect(container.querySelectorAll('[data-slot="graph-node-actions"]')).toHaveLength(1);
    // Collapse stays visible while secondary actions are hidden.
    expect(
      slot(container, "workflow-node-minimize")!.closest('[data-slot="graph-node-actions"]'),
    ).toBeNull();
    expect(
      [...actions.querySelectorAll("button")].map(
        (button) => button.dataset.slot ?? button.textContent,
      ),
    ).toEqual(["Run A", "workflow-node-menu-trigger"]);
    // Transparent until the node is hovered, focused or selected; never removed from the tab order.
    expect(actions.className).toContain("opacity-0");
    expect(actions.className).toContain("group-hover/graph-node:opacity-100");
    expect(actions.className).toContain("group-focus-within/graph-node:opacity-100");
    expect(actions.className).toContain("group-data-[selected=true]/graph-node:opacity-100");
    for (const button of actions.querySelectorAll("button")) {
      expect(button.tabIndex).toBe(0);
      expect(button.disabled).toBe(false);
    }
  });

  test("an idle node without actions has a quiet header", () => {
    const { container } = render(
      <GraphNode node={{ id: "a", label: "A", status: "idle", minimized: false, ...ports }} />,
    );
    // No status dot, no disabled menu trigger, and a controlled node without a handler cannot
    // minimize, so no action surface at all.
    expect(slot(container, "graph-node-status-dot")).toBeNull();
    expect(slot(container, "workflow-node-menu-trigger")).toBeNull();
    expect(slot(container, "graph-node-actions")).toBeNull();
  });

  test("an error status stays persistent outside the contextual actions", () => {
    const { container } = render(
      <GraphNode
        node={{ id: "a", label: "A", status: "error", ...ports }}
        menuItems={[{ id: "x", label: "X" }]}
      />,
    );
    const dot = slot(container, "graph-node-status-dot")!;
    expect(dot.dataset.tone).toBe("error");
    expect(dot.closest('[data-slot="graph-node-actions"]')).toBeNull();
  });

  test("selection and keyboard focus are separate shell states", () => {
    const { container, rerender } = render(<GraphNode node={{ id: "a", label: "A", ...ports }} />);
    const shell = () => slot(container, "workflow-node")!;
    expect(shell().dataset.selected).toBeUndefined();
    // Focus is an offset outline on any focus-visible descendant, independent of selection.
    expect(shell().className).toContain("has-[:focus-visible]:outline-foreground");
    expect(shell().className).toContain("has-[:focus-visible]:outline-offset-2");
    expect(shell().className).toContain("border-border");

    rerender(<GraphNode node={{ id: "a", label: "A", ...ports }} selected />);
    expect(shell().dataset.selected).toBe("true");
    expect(shell().className).toContain("border-primary");
    expect(shell().className).toContain("has-[:focus-visible]:outline-foreground");

    rerender(<GraphNode node={{ id: "c", label: "C", variant: "compact", ...ports }} selected />);
    expect(shell().dataset.presentation).toBe("compact");
    expect(shell().className).toContain("has-[:focus-visible]:outline-foreground");
    expect(shell().className).toContain("border-primary");
  });

  test("read-only nodes keep their menu but disable connections", () => {
    const { container } = render(
      <GraphNode
        node={{ id: "a", label: "A", minimized: false, ...ports }}
        readOnly
        inputDisabled
        menuItems={[{ id: "x", label: "X" }]}
        onInputClick={() => undefined}
        onOutputClick={() => undefined}
      />,
    );
    expect(slot(container, "workflow-node-menu-trigger")).not.toBeNull();
    for (const button of container.querySelectorAll<HTMLButtonElement>(
      '[data-slot="workflow-node-port"]',
    )) {
      expect(button.disabled).toBe(true);
    }
  });
});

// Shared Studio theme tokens (#159).
describe("theme tokens", () => {
  const rawPalette =
    /\b(?:bg|text|border|ring|outline|stroke|fill)-(?:white|black|zinc|gray|sky|emerald|rose|amber|red|blue)\b/;

  test("node chrome draws only shared theme tokens in every state", () => {
    for (const props of [
      { node: { id: "a", label: "A", ...ports } },
      { node: { id: "a", label: "A", ...ports }, selected: true },
      { node: { id: "a", label: "A", status: "error", ...ports } },
      { node: { id: "a", label: "A", status: "warning", ...ports } },
      { node: { id: "a", label: "A", variant: "compact" as const, ...ports } },
      { node: { id: "a", label: "A", minimized: true, ...ports } },
      {
        node: { id: "a", label: "A", ...ports },
        connectionTargets: { input: { in: { state: "compatible" as const } } },
      },
    ]) {
      const { container, unmount } = render(<GraphNode {...props} menuItems={[]} />);
      for (const element of container.querySelectorAll<HTMLElement | SVGElement>("*")) {
        expect(element.getAttribute("class") ?? "").not.toMatch(rawPalette);
        expect(element.getAttribute("style") ?? "").not.toMatch(/#[0-9a-f]{3,6}\b|rgba?\(/i);
      }
      unmount();
    }
  });

  test("warning and error tint the unselected shell; selection takes the primary accent", () => {
    const { container, rerender } = render(
      <GraphNode node={{ id: "a", label: "A", status: "error", ...ports }} />,
    );
    const shell = () => slot(container, "workflow-node")!;
    expect(shell().className).toContain("border-destructive/70");
    rerender(<GraphNode node={{ id: "a", label: "A", status: "warning", ...ports }} />);
    expect(shell().className).toContain("border-warning/80");
    rerender(<GraphNode node={{ id: "a", label: "A", status: "error", ...ports }} selected />);
    expect(shell().className).toContain("border-primary");
    expect(shell().className).not.toContain("border-destructive/70");
  });

  test("status indicators differ in shape, not only in color", () => {
    const icon = (status: string) => {
      const { container, unmount } = render(
        <GraphNode node={{ id: "a", label: "A", status, ...ports }} />,
      );
      const indicator = slot(container, "graph-node-status-dot")!;
      const shape = indicator.innerHTML;
      unmount();
      return shape;
    };
    const shapes = ["error", "warning", "success", "running"].map(icon);
    expect(new Set(shapes).size).toBe(shapes.length);
  });

  test("port anchors take a host type variable over the theme's categorical tokens", () => {
    const { container } = render(
      <GraphNode
        node={{
          id: "a",
          label: "A",
          inputs: [
            { id: "geo", label: "Geometry", type: "Geometry Set" },
            { id: "none", label: "None", type: "void" },
            { id: "own", label: "Own", type: "string", color: "var(--host-color)" },
          ],
          outputs: [],
        }}
      />,
    );
    const dot = (id: string) =>
      container
        .querySelector(`[data-port-id='${id}']`)!
        .querySelector<HTMLElement>("[data-slot='workflow-node-port-dot']")!.style.backgroundColor;
    expect(dot("geo")).toMatch(
      /^var\(--graph-editor-port-geometry-set, var\(--chart-(?:[1-9]|10)\)\)$/,
    );
    expect(dot("none")).toBe("var(--graph-editor-port-void, var(--muted-foreground))");
    expect(dot("own")).toBe("var(--host-color)");
  });
});

describe("connection target states", () => {
  const targets: GraphNodeConnectionTargets = {
    input: {
      in: { state: "incompatible", message: "Cannot connect X Out to A In: nope." },
      other: { state: "compatible" },
    },
  };

  test("GraphNode renders the explicit state on ports and the shell", () => {
    const node = {
      id: "a",
      label: "A",
      inputs: [
        { id: "in", label: "In" },
        { id: "other", label: "Other" },
      ],
      outputs: [{ id: "out", label: "Out" }],
    };
    const { container, rerender } = render(
      <GraphNode node={node} connectionTargets={targets} onInputClick={() => undefined} />,
    );
    const shell = slot(container, "workflow-node")!;
    expect(shell.dataset.connectionTarget).toBe("compatible");
    const incompatible = container.querySelector<HTMLButtonElement>('[data-port-id="in"]')!;
    const compatible = container.querySelector<HTMLButtonElement>('[data-port-id="other"]')!;
    expect(connectionTarget(incompatible)).toBe("incompatible");
    expect(connectionTarget(compatible)).toBe("compatible");
    // The rejection stays discoverable: description and tooltip carry the exact sentence, and
    // the port stays enabled so activating it reports the rejection.
    expect(description(incompatible)).toContain("Cannot connect X Out to A In: nope.");
    expect(incompatible.title).toContain("Cannot connect X Out to A In: nope.");
    expect(incompatible.disabled).toBe(false);
    expect(description(compatible)).toContain("compatible connection target");
    expect(incompatible.querySelector('[data-slot="workflow-node-port-dot"]')!.className).toContain(
      "opacity-30",
    );

    // One-line presentations show the same states on their anchors.
    rerender(
      <GraphNode
        node={{ ...node, minimized: true }}
        connectionTargets={targets}
        onInputClick={() => undefined}
        onMinimizedChange={() => undefined}
      />,
    );
    const minimizedPort = container.querySelector<HTMLButtonElement>('[data-port-id="in"]')!;
    expect(minimizedPort.dataset.connectionTarget).toBe("incompatible");
    expect(minimizedPort.title).toContain("Cannot connect X Out to A In: nope.");
  });

  test("the node summary prefers origin, then compatible, then incompatible", () => {
    expect(getGraphNodeConnectionTargetState(undefined)).toBeUndefined();
    expect(getGraphNodeConnectionTargetState({})).toBeUndefined();
    expect(getGraphNodeConnectionTargetState(targets)).toBe("compatible");
    expect(getGraphNodeConnectionTargetState({ input: { in: { state: "incompatible" } } })).toBe(
      "incompatible",
    );
    expect(
      getGraphNodeConnectionTargetState({
        ...targets,
        output: { out: { state: "origin" } },
      }),
    ).toBe("origin");
  });

  const nodes: GraphCanvasNodeData[] = [
    {
      id: "a",
      label: "A",
      x: 0,
      y: 0,
      outputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "count", label: "Count", type: "number" },
      ],
    },
    {
      id: "b",
      label: "B",
      x: 400,
      y: 0,
      inputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "count", label: "Count", type: "number" },
      ],
      outputs: [{ id: "out", label: "Out", type: "string" }],
    },
  ];

  test("getGraphCanvasConnectionTargets classifies candidates with the authoritative checker", () => {
    const targetMap = getGraphCanvasConnectionTargets({
      nodes,
      edges: [],
      gesture: { type: "new", sourceNodeId: "a", sourcePortId: "text" },
    });
    expect(targetMap.get("a")).toEqual({ output: { text: { state: "origin" } } });
    expect(targetMap.get("b")).toEqual({
      input: {
        text: { state: "compatible" },
        count: {
          state: "incompatible",
          message: "Cannot connect A Text to B Count: the port types are incompatible.",
        },
      },
    });

    // A host checker decides; colors and types are not consulted.
    const hostMap = getGraphCanvasConnectionTargets({
      nodes,
      edges: [],
      gesture: { type: "new", sourceNodeId: "a", sourcePortId: "text" },
      isConnectionValid: ({ targetPortId }) =>
        targetPortId === "count"
          ? { valid: true }
          : { valid: false, reason: "type-mismatch", message: "Expected a count" },
    });
    expect(hostMap.get("b")?.input?.count).toEqual({ state: "compatible" });
    expect(hostMap.get("b")?.input?.text?.message).toBe(
      "Cannot connect A Text to B Text: Expected a count.",
    );

    // A source rewire classifies outputs against the edge's fixed target.
    const edge: GraphCanvasEdge = {
      id: "e",
      sourceNodeId: "a",
      sourcePortId: "text",
      targetNodeId: "b",
      targetPortId: "text",
    };
    const rewireMap = getGraphCanvasConnectionTargets({
      nodes,
      edges: [edge],
      gesture: { type: "rewire-source", edge },
    });
    expect(rewireMap.get("a")?.output).toEqual({
      text: { state: "compatible" },
      count: {
        state: "incompatible",
        message: "Cannot connect A Count to B Text: the port types are incompatible.",
      },
    });
    expect(rewireMap.get("b")?.input).toEqual({ text: { state: "origin" } });
    // Limiting the candidates leaves other nodes without states.
    expect(
      getGraphCanvasConnectionTargets({
        nodes,
        edges: [],
        gesture: { type: "new", sourceNodeId: "a", sourcePortId: "text" },
        candidateNodes: [nodes[0]!],
      }).has("b"),
    ).toBe(false);
  });

  test("GraphCanvas shows target states during keyboard and pointer gestures only", async () => {
    function Harness() {
      const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);
      return <GraphCanvas nodes={nodes} edges={edges} onEdgesChange={setEdges} />;
    }
    const { container } = render(<Harness />);
    const states = () =>
      [...container.querySelectorAll<HTMLButtonElement>('[data-slot="workflow-node-port"]')]
        .map((button) => connectionTarget(button))
        .filter(Boolean);
    expect(states()).toEqual([]);

    // Keyboard: activating an output marks it the origin and classifies every input.
    fireEvent.click(port(container, "a", "output", "text"));
    expect(connectionTarget(port(container, "a", "output", "text"))).toBe("origin");
    expect(connectionTarget(port(container, "b", "input", "text"))).toBe("compatible");
    expect(connectionTarget(port(container, "b", "input", "count"))).toBe("incompatible");
    expect(description(port(container, "b", "input", "count"))).toContain(
      "Cannot connect A Text to B Count: the port types are incompatible.",
    );
    expect(
      container.querySelector<HTMLElement>("[data-node-id='b'] [data-slot='workflow-node']")!
        .dataset.connectionTarget,
    ).toBe("compatible");
    act(() => {
      fireEvent.keyDown(container.querySelector("[data-slot='workflow-builder']")!, {
        key: "Escape",
      });
    });
    expect(states()).toEqual([]);

    // Pointer: the states appear on press and clear after the drop.
    const surface = container.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    fireEvent.pointerDown(port(container, "a", "output", "count"), {
      clientX: 240,
      clientY: 60,
      button: 0,
      pointerId: 1,
    });
    expect(connectionTarget(port(container, "b", "input", "count"))).toBe("compatible");
    expect(connectionTarget(port(container, "b", "input", "text"))).toBe("incompatible");
    fireEvent.pointerMove(surface, { clientX: 320, clientY: 60, pointerId: 1 });
    fireEvent.pointerUp(port(container, "b", "input", "count"), {
      clientX: 400,
      clientY: 60,
      pointerId: 1,
    });
    fireEvent.pointerUp(surface, { clientX: 400, clientY: 60, pointerId: 1 });
    await act(async () => {});
    expect(container.querySelectorAll("[data-slot='workflow-builder-edge']")).toHaveLength(1);
    expect(states()).toEqual([]);
  });

  test("read-only canvases show no target states", () => {
    const { container } = render(<GraphCanvas nodes={nodes} edges={[]} readOnly />);
    fireEvent.click(port(container, "a", "output", "text"));
    expect(container.querySelector("[data-connection-target]")).toBeNull();
  });
});

describe("keyboard activation after a pointer connection (#174)", () => {
  const nodes: GraphCanvasNodeData[] = [
    { id: "a", label: "A", x: 0, y: 0, ...ports },
    { id: "b", label: "B", x: 400, y: 0, ...ports },
    { id: "c", label: "C", x: 0, y: 300, ...ports },
  ];

  function renderAndDragConnect() {
    function Harness() {
      const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);
      return <GraphCanvas nodes={nodes} edges={edges} onEdgesChange={setEdges} />;
    }
    const fixture = render(<Harness />);
    const { container } = fixture;
    const surface = container.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    fireEvent.pointerDown(port(container, "a", "output", "out"), {
      clientX: 240,
      clientY: 60,
      button: 0,
      pointerId: 1,
    });
    fireEvent.pointerMove(surface, { clientX: 320, clientY: 60, pointerId: 1 });
    fireEvent.pointerUp(port(container, "b", "input", "in"), {
      clientX: 400,
      clientY: 60,
      pointerId: 1,
    });
    fireEvent.pointerUp(surface, { clientX: 400, clientY: 60, pointerId: 1 });
    expect(container.querySelectorAll("[data-slot='workflow-builder-edge']")).toHaveLength(1);
    return {
      ...fixture,
      inputEnabled: () => !port(container, "c", "input", "in").disabled,
      nextTask: () =>
        act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }),
    };
  }

  test("a later keyboard activation of an output starts a connection", async () => {
    const { container, inputEnabled, nextTask } = renderAndDragConnect();
    await nextTask();
    // Enter on a port button dispatches a click without any pointer gesture.
    fireEvent.click(port(container, "a", "output", "out"));
    expect(inputEnabled()).toBe(true);
    expect(connectionTarget(port(container, "a", "output", "out"))).toBe("origin");
    fireEvent.click(port(container, "c", "input", "in"));
    expect(container.querySelectorAll("[data-slot='workflow-builder-edge']")).toHaveLength(2);
  });

  test("the click that ends the same gesture still starts nothing", async () => {
    const { container, inputEnabled, nextTask } = renderAndDragConnect();
    fireEvent.click(port(container, "a", "output", "out"));
    expect(inputEnabled()).toBe(false);
    // The suppression never outlives its gesture.
    await nextTask();
    fireEvent.click(port(container, "b", "output", "out"));
    expect(inputEnabled()).toBe(true);
  });
});
