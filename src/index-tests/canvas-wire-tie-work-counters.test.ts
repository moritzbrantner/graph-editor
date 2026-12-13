import {
  GraphCanvas,
  createGraphCanvasWorkCounters,
  diffGraphCanvasWorkCounters,
  graphCanvasWorkCounterNames,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
  type GraphCanvasWorkCounters,
  type GraphEditorWireTie,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
// oxlint-disable no-await-in-loop -- gestures run strictly in sequence
import * as React from "react";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import {
  createLargeGraphEdges,
  createLargeGraphNodes,
  createLargeGraphWireTies,
  largeGraphFixtureSizes,
} from "../../examples/workbench/src/large-graph-fixtures";

/**
 * Deterministic work ratchet for wire ties on a dense, culled graph (#83): the medium fixture
 * with 200 ties. The scenario work is compared to `__baselines__/graph-canvas-work.wire-ties.json`
 * (regenerate with `bunx vitest run -u src/index-tests/canvas-wire-tie-work-counters.test.ts` and
 * review the diff). The structural ceilings below fail regardless of the baseline.
 */

const surfaceSize = { width: 1200, height: 640 };
const tieCount = 200;

type Driver = {
  setViewport: (viewport: GraphCanvasViewport) => void;
  rerender: () => void;
  wireTies: () => GraphEditorWireTie[];
};

function Harness({
  nodes: initialNodes,
  edges,
  wireTies: initialWireTies,
  counters,
  driver,
}: {
  nodes: GraphCanvasNodeData[];
  edges: GraphCanvasEdge[];
  wireTies: GraphEditorWireTie[];
  counters: GraphCanvasWorkCounters;
  driver: { current: Driver | null };
}) {
  const [nodes, setNodes] = React.useState(initialNodes);
  const [wireTies, setWireTies] = React.useState(initialWireTies);
  const [viewport, setViewport] = React.useState<GraphCanvasViewport>({ x: 0, y: 0, zoom: 1 });
  const [, setTick] = React.useState(0);
  driver.current = {
    setViewport,
    rerender: () => setTick((tick) => tick + 1),
    wireTies: () => wireTies,
  };
  return React.createElement(GraphCanvas, {
    nodes,
    edges,
    onNodesChange: setNodes,
    wireTies,
    onWireTiesChange: setWireTies,
    viewport,
    onViewportChange: setViewport,
    canvasSize: { ...surfaceSize },
    minZoom: 0.1,
    showToolbar: false,
    showMiniMap: false,
    workCounters: counters,
  });
}

async function nextFrame() {
  await act(async () => {
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
  });
}

let clientWidth: PropertyDescriptor | undefined;
let clientHeight: PropertyDescriptor | undefined;

beforeAll(() => {
  clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
  clientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => surfaceSize.width,
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get: () => surfaceSize.height,
  });
});

afterAll(() => {
  if (clientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
  if (clientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", clientHeight);
});

afterEach(() => cleanup());

function compact(counters: GraphCanvasWorkCounters) {
  return Object.fromEntries(
    graphCanvasWorkCounterNames.flatMap((name) => (counters[name] ? [[name, counters[name]]] : [])),
  );
}

describe("GraphCanvas wire tie work counters", () => {
  test("a dense graph with ties matches its baseline and ceilings", async () => {
    const { nodes: nodeCount, edges: edgeCount } = largeGraphFixtureSizes.medium;
    const nodes = createLargeGraphNodes(nodeCount);
    const edges = createLargeGraphEdges(nodeCount, edgeCount);
    const wireTies = createLargeGraphWireTies(edges, tieCount);
    expect(wireTies).toHaveLength(tieCount);
    const counters = createGraphCanvasWorkCounters();
    const driver: { current: Driver | null } = { current: null };
    const fixture = render(
      React.createElement(Harness, { nodes, edges, wireTies, counters, driver }),
    );
    const surface = () =>
      fixture.container.querySelector<HTMLElement>('[data-slot="workflow-builder-surface"]')!;
    const tie = (id: string) =>
      fixture.container.querySelector<HTMLElement>(
        `[data-slot="workflow-builder-wire-tie"][data-wire-tie-id="${id}"]`,
      );
    const work: Record<string, GraphCanvasWorkCounters> = { mount: { ...counters } };
    const measure = async (name: string, run: () => Promise<void> | void) => {
      const before = { ...counters };
      await run();
      work[name] = diffGraphCanvasWorkCounters(counters, before);
    };

    // Culled: only ties near the viewport render, not all 200.
    const renderedTies = fixture.container.querySelectorAll(
      '[data-slot="workflow-builder-wire-tie"]',
    );
    expect(renderedTies.length).toBeGreaterThan(0);
    expect(renderedTies.length).toBeLessThan(40);

    await measure("idle", () => {
      for (let step = 0; step < 3; step += 1) act(() => driver.current!.rerender());
    });
    await measure("pan", () => {
      act(() => driver.current!.setViewport({ x: -600, y: 0, zoom: 1 }));
      act(() => driver.current!.setViewport({ x: 0, y: 0, zoom: 1 }));
    });
    await measure("tieDrag", async () => {
      const t0 = tie("t0")!;
      act(() => {
        fireEvent.pointerDown(t0, { button: 0, clientX: 364, clientY: 250, pointerId: 1 });
      });
      for (let step = 1; step <= 6; step += 1) {
        act(() => {
          fireEvent.pointerMove(surface(), { clientX: 364 + step * 9, clientY: 250 + step * 13 });
        });
        await nextFrame();
      }
      act(() => {
        fireEvent.pointerUp(surface(), { clientX: 418, clientY: 328, pointerId: 1 });
      });
    });
    expect(driver.current!.wireTies()[0]).toMatchObject({
      id: "t0",
      x: wireTies[0]!.x + 54,
      y: wireTies[0]!.y + 78,
    });
    await measure("tieKeyboard", () => {
      act(() => tie("t0")!.focus());
      for (const key of ["ArrowRight", "ArrowDown"]) {
        act(() => {
          fireEvent.keyDown(tie("t0")!, { key });
        });
      }
    });
    await measure("nodeDrag", async () => {
      const node = fixture.container.querySelector<HTMLElement>('[data-node-id="n1"]')!;
      act(() => {
        fireEvent.pointerDown(node, { button: 0, clientX: 520, clientY: 20, pointerId: 1 });
      });
      for (let step = 1; step <= 6; step += 1) {
        act(() => {
          fireEvent.pointerMove(surface(), { clientX: 520 + step * 7, clientY: 20 + step * 11 });
        });
        await nextFrame();
      }
      act(() => {
        fireEvent.pointerUp(surface(), { clientX: 562, clientY: 86, pointerId: 1 });
      });
      await nextFrame();
    });
    cleanup();

    await expect(
      `${JSON.stringify(
        {
          nodes: nodeCount,
          edges: edgeCount,
          wireTies: tieCount,
          scenarios: Object.fromEntries(
            Object.entries(work).map(([name, counters]) => [name, compact(counters)]),
          ),
        },
        null,
        2,
      )}\n`,
    ).toMatchFileSnapshot("./__baselines__/graph-canvas-work.wire-ties.json");

    // An idle host re-render does no canvas work, ties included.
    expect(compact(work.idle!)).toEqual({});
    for (const name of ["pan", "tieDrag", "tieKeyboard", "nodeDrag"]) {
      expect(work[name]!.nodeIndexBuilds, name).toBe(0);
      expect(work[name]!.edgeIndexBuilds, name).toBe(0);
    }
    // A tie move never re-plans or re-indexes nodes; per pointer move it regenerates only its
    // three members' paths, and the commit updates only their index entries.
    expect(work.tieDrag!.nodePlans).toBe(0);
    expect(work.tieDrag!.nodeIndexUpdates).toBe(0);
    expect(work.tieDrag!.edgeIndexUpdates).toBe(1);
    expect(work.tieKeyboard!.edgeIndexUpdates).toBe(2);
    // Each committed tie change regenerates the rendered edges once (bounded by the viewport),
    // never the document.
    expect(work.tieDrag!.edgeGeometry).toBeLessThan(edgeCount / 4);
  }, 120_000);
});
