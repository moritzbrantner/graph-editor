import {
  GraphWorkbench,
  getGraphCanvasBoundsUnion,
  graphCanvasViewportPadding,
  isGraphCanvasBoundsInView,
  type GraphEditorBounds,
  type GraphEditorDocument,
  type GraphEditorViewport,
  type GraphWorkbenchController,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test } from "vitest";

afterEach(() => cleanup());

// GraphWorkbench toolbar zoom and Fit view run the canvas's own viewport commands (#206). jsdom
// has no layout: the surface gets a size, and graph-space boxes come from the rendered styles.

const area = { width: 800, height: 600 };
const port = (id: string) => ({ id, label: id });

function renderWorkbench(
  document: GraphEditorDocument,
  props: { minZoom?: number; maxZoom?: number } = {},
) {
  const controller: { current: GraphWorkbenchController | null } = { current: null };
  function Host() {
    const [current, setCurrent] = React.useState(document);
    return (
      <GraphWorkbench
        {...props}
        document={current}
        onDocumentChange={setCurrent}
        renderInspector={(next) => {
          controller.current = next;
          return null;
        }}
      />
    );
  }
  const view = render(<Host />);
  const surface = view.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-surface']",
  )!;
  Object.defineProperty(surface, "clientWidth", { configurable: true, value: area.width });
  Object.defineProperty(surface, "clientHeight", { configurable: true, value: area.height });
  const viewport = () => controller.current!.document.viewport as GraphEditorViewport;
  return { ...view, controller, viewport };
}

/** Graph-space boxes of everything drawn: nodes, group frames or cards, and wire ties. */
function drawnBoxes(container: HTMLElement) {
  return [
    ...container.querySelectorAll<HTMLElement>(
      [
        "[data-slot='workflow-builder-node']",
        "[data-slot='workflow-builder-group']",
        "[data-slot='workflow-builder-wire-tie-frame']",
      ].join(","),
    ),
  ].map((element): GraphEditorBounds => ({
    x: Number.parseFloat(element.style.left),
    y: Number.parseFloat(element.style.top),
    width: Number.parseFloat(element.style.width),
    height: Number.parseFloat(element.style.height),
  }));
}

/** The graph point at the middle of the surface. */
const middleOf = (viewport: GraphEditorViewport) => ({
  x: (area.width / 2 - viewport.x) / viewport.zoom,
  y: (area.height / 2 - viewport.y) / viewport.zoom,
});

const grid = (columns: number, rows: number): GraphEditorDocument => ({
  nodes: Array.from({ length: columns * rows }, (_, index) => ({
    id: `n${index}`,
    label: `Node ${index}`,
    x: (index % columns) * 480,
    y: Math.floor(index / columns) * 360,
  })),
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
});

describe("GraphWorkbench toolbar zoom (#206)", () => {
  test("zooming in and out keeps the middle of the visible canvas in place", () => {
    const { viewport } = renderWorkbench({ ...grid(2, 2), viewport: { x: 100, y: 50, zoom: 1 } });
    const middle = middleOf(viewport());

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(viewport()).toEqual({ x: 70, y: 25, zoom: 1.1 });
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(viewport().zoom).toBeCloseTo(0.9);
    // Each step rounds the translation to a whole pixel.
    const after = middleOf(viewport());
    expect(Math.abs(after.x - middle.x) * viewport().zoom).toBeLessThanOrEqual(2);
    expect(Math.abs(after.y - middle.y) * viewport().zoom).toBeLessThanOrEqual(2);
  });

  test("zoom stops at the workbench's zoom limits, which the buttons reflect", () => {
    const { viewport } = renderWorkbench(
      { ...grid(1, 1), viewport: { x: 0, y: 0, zoom: 0.35 } },
      { minZoom: 0.3, maxZoom: 2 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(viewport().zoom).toBe(0.3);
    expect(screen.getByRole("button", { name: "Zoom out" })).toHaveProperty("disabled", true);
  });
});

describe("GraphWorkbench Fit view (#206)", () => {
  test("fits nodes, a collapsed group's card and a wire tie with padding, centered", () => {
    const { container, viewport } = renderWorkbench({
      nodes: [
        { id: "a", label: "A", x: 0, y: 0, outputs: [port("out")] },
        { id: "b", label: "B", x: 400, y: 200, inputs: [port("in")] },
        { id: "c", label: "C", x: 400, y: 500, inputs: [port("in")] },
        { id: "d", label: "D", x: 900, y: 500 },
      ],
      edges: [
        { id: "e", sourceNodeId: "a", sourcePortId: "out", targetNodeId: "b", targetPortId: "in" },
      ],
      groups: [{ id: "g", label: "G", nodeIds: ["b", "c"], minimized: true }],
      wireTies: [{ id: "t", edgeIds: ["e"], x: 200, y: -300 }],
      viewport: { x: 0, y: 0, zoom: 1.5 },
    });

    fireEvent.click(screen.getByRole("button", { name: "Fit view" }));

    const fitted = viewport();
    const boxes = drawnBoxes(container);
    // Nodes a and d, the group's card and the tie (the card stands for b and c).
    expect(boxes).toHaveLength(4);
    const bounds = getGraphCanvasBoundsUnion(boxes)!;
    expect(bounds.y).toBeLessThan(-300);
    for (const box of boxes) {
      expect(isGraphCanvasBoundsInView(box, fitted, area, graphCanvasViewportPadding - 1)).toBe(
        true,
      );
    }
    // Fitted, not a fixed zoom: the bounds fill one side of the surface, less the padding.
    const padding = graphCanvasViewportPadding * 2;
    expect(fitted.zoom).toBeCloseTo(
      Math.min((area.width - padding) / bounds.width, (area.height - padding) / bounds.height),
    );
    const middle = middleOf(fitted);
    expect(Math.abs(middle.x - (bounds.x + bounds.width / 2)) * fitted.zoom).toBeLessThanOrEqual(1);
    expect(Math.abs(middle.y - (bounds.y + bounds.height / 2)) * fitted.zoom).toBeLessThanOrEqual(
      1,
    );
  });

  test("a small graph fits at the maximum zoom; a large one at the minimum, centered", () => {
    const small = renderWorkbench({ ...grid(1, 1), viewport: { x: 0, y: 0, zoom: 0.5 } });
    fireEvent.click(screen.getByRole("button", { name: "Fit view" }));
    expect(small.viewport().zoom).toBe(1.75);
    cleanup();

    const large = renderWorkbench(grid(12, 8));
    fireEvent.click(screen.getByRole("button", { name: "Fit view" }));
    const fitted = large.viewport();
    expect(fitted.zoom).toBe(0.5);
    const middle = middleOf(fitted);
    expect(middle.x).toBeCloseTo((11 * 480 + 310) / 2, -1);
  });

  test("the fit-view command and controller action run the same fit as the toolbar", () => {
    const { controller, viewport } = renderWorkbench({
      ...grid(3, 2),
      viewport: { x: 400, y: 300, zoom: 1.75 },
    });
    fireEvent.click(screen.getByRole("button", { name: "Fit view" }));
    const fitted = viewport();
    act(() =>
      controller.current!.actions.updateDocument(
        { ...controller.current!.document, viewport: { x: 0, y: 0, zoom: 1 } },
        { history: false },
      ),
    );
    act(() => void controller.current!.actions.runCommand("fit-view"));
    expect(viewport()).toEqual(fitted);
  });
});

describe("getGraphCanvasBoundsUnion", () => {
  test("holds every box, or is null without boxes", () => {
    expect(getGraphCanvasBoundsUnion([])).toBeNull();
    expect(
      getGraphCanvasBoundsUnion([
        { x: 10, y: 20, width: 30, height: 40 },
        { x: -5, y: 50, width: 10, height: 0 },
      ]),
    ).toEqual({ x: -5, y: 20, width: 45, height: 40 });
  });
});
