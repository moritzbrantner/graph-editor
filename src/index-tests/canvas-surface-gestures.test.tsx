// oxlint-disable no-await-in-loop -- pointer gestures are dispatched in order.
import {
  GraphCanvas,
  getGraphCanvasSurfaceGesturesFromBindings,
  graphCanvasDefaultSurfaceGestures,
  resolveGraphCanvasSurfaceDragAction,
  resolveGraphCanvasWheelAction,
  type GraphCanvasModifierState,
  type GraphCanvasNodeData,
  type GraphCanvasSurfaceGestureAvailability,
  type GraphCanvasSurfaceGestures,
  type GraphCanvasViewport,
} from "@moritzbrantner/graph-editor";
import type { Binding } from "@moritzbrantner/input-bindings";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test } from "vitest";

import {
  getGraphCanvasWheelDelta,
  getGraphCanvasWheelPan,
  getGraphCanvasWheelZoomFactor,
} from "../react/graph-canvas/surface-gestures";

afterEach(cleanup);

/** Every combination of the four modifier keys. */
const modifierStates: GraphCanvasModifierState[] = Array.from({ length: 16 }, (_, bits) => ({
  ctrl: Boolean(bits & 1),
  shift: Boolean(bits & 2),
  alt: Boolean(bits & 4),
  meta: Boolean(bits & 8),
}));
/** Every combination of the gates `enablePan`, `enableMarqueeSelection`, `enableWheelZoom` and ties. */
const availabilities: GraphCanvasSurfaceGestureAvailability[] = Array.from(
  { length: 16 },
  (_, bits) => ({
    pan: Boolean(bits & 1),
    marquee: Boolean(bits & 2),
    zoom: Boolean(bits & 4),
    wireTie: Boolean(bits & 8),
  }),
);

/** The empty-surface press GraphCanvas hardcoded before #191: the oracle for the defaults. */
function legacyDragAction(
  state: GraphCanvasModifierState,
  on: GraphCanvasSurfaceGestureAvailability,
) {
  if (on.wireTie && state.alt) return "wire-tie";
  if (on.marquee && (!on.pan || state.shift || state.ctrl || state.meta)) return "marquee";
  return on.pan ? "pan" : "none";
}

/** The wheel GraphCanvas hardcoded before #191. */
function legacyWheelAction(
  state: GraphCanvasModifierState,
  on: GraphCanvasSurfaceGestureAvailability,
) {
  return on.zoom && (state.ctrl || state.meta) ? "zoom" : "none";
}

/** Workflow Editor's canvas default (workflow-editor#254), the first non-default host. */
const workflowGestures: GraphCanvasSurfaceGestures = {
  wheel: [
    { modifiers: { ctrl: true }, action: "zoom" },
    { modifiers: { shift: true }, action: "pan-y" },
    { action: "pan-x" },
  ],
  drag: [
    { modifiers: { shift: true }, action: "marquee" },
    { modifiers: { ctrl: true }, action: "marquee" },
    { modifiers: { meta: true }, action: "marquee" },
    { action: "pan" },
  ],
  wheelZoom: "continuous",
};

describe("surface gesture resolution", () => {
  test("the defaults reproduce the pre-#191 press and wheel for every modifier and gate", () => {
    for (const state of modifierStates) {
      for (const on of availabilities) {
        expect(
          resolveGraphCanvasSurfaceDragAction(undefined, state, on),
          JSON.stringify({ state, on }),
        ).toBe(legacyDragAction(state, on));
        expect(
          resolveGraphCanvasWheelAction(undefined, state, on),
          JSON.stringify({ state, on }),
        ).toBe(legacyWheelAction(state, on));
        expect(resolveGraphCanvasSurfaceDragAction({}, state, on)).toBe(
          resolveGraphCanvasSurfaceDragAction(graphCanvasDefaultSurfaceGestures, state, on),
        );
      }
    }
  });

  test("the first matching rule whose gesture is enabled wins", () => {
    const none = { ctrl: false, shift: false, alt: false, meta: false };
    const all = { pan: true, marquee: true, zoom: true, wireTie: true };
    expect(resolveGraphCanvasWheelAction(workflowGestures, none, all)).toBe("pan-x");
    expect(resolveGraphCanvasWheelAction(workflowGestures, { ...none, shift: true }, all)).toBe(
      "pan-y",
    );
    expect(resolveGraphCanvasWheelAction(workflowGestures, { ...none, ctrl: true }, all)).toBe(
      "zoom",
    );
    // Rule order, not specificity: ctrl+shift matches the ctrl rule first.
    expect(
      resolveGraphCanvasWheelAction(workflowGestures, { ...none, ctrl: true, shift: true }, all),
    ).toBe("zoom");
    // A disabled gesture falls through to the next rule.
    expect(
      resolveGraphCanvasWheelAction(
        workflowGestures,
        { ...none, ctrl: true },
        { ...all, zoom: false },
      ),
    ).toBe("pan-x");
    expect(resolveGraphCanvasWheelAction(workflowGestures, none, { ...all, pan: false })).toBe(
      "none",
    );
    // `false` forbids a modifier.
    const exact: GraphCanvasSurfaceGestures = {
      drag: [{ modifiers: { shift: true, alt: false }, action: "marquee" }],
    };
    expect(resolveGraphCanvasSurfaceDragAction(exact, { ...none, shift: true }, all)).toBe(
      "marquee",
    );
    expect(
      resolveGraphCanvasSurfaceDragAction(exact, { ...none, shift: true, alt: true }, all),
    ).toBe("none");
  });

  test("wheel deltas count pixels, lines and pages", () => {
    const page = { width: 800, height: 500 };
    expect(getGraphCanvasWheelDelta({ deltaX: 3, deltaY: -40, deltaMode: 0 }, page)).toEqual({
      x: 3,
      y: -40,
    });
    expect(getGraphCanvasWheelDelta({ deltaX: 0, deltaY: 3, deltaMode: 1 }, page)).toEqual({
      x: 0,
      y: 48,
    });
    expect(getGraphCanvasWheelDelta({ deltaX: 1, deltaY: -1, deltaMode: 2 }, page)).toEqual({
      x: 800,
      y: -500,
    });
  });

  test("wheel pans move against the delta and fall back to the other axis", () => {
    expect(getGraphCanvasWheelPan("pan-x", { x: 0, y: 30 })).toEqual({ x: -30, y: 0 });
    expect(getGraphCanvasWheelPan("pan-x", { x: 12, y: 30 })).toEqual({ x: -12, y: 0 });
    expect(getGraphCanvasWheelPan("pan-y", { x: 20, y: 0 })).toEqual({ x: 0, y: -20 });
    expect(getGraphCanvasWheelPan("pan", { x: 5, y: -7 })).toEqual({ x: -5, y: 7 });
    expect(getGraphCanvasWheelPan("zoom", { x: 5, y: -7 })).toEqual({ x: 0, y: 0 });
  });

  test("step zoom keeps 10% steps; continuous zoom follows the delta size", () => {
    expect(getGraphCanvasWheelZoomFactor("step", { x: 0, y: 1 })).toBe(0.9);
    expect(getGraphCanvasWheelZoomFactor("step", { x: 0, y: -400 })).toBe(1.1);
    expect(getGraphCanvasWheelZoomFactor("continuous", { x: 0, y: -100 })).toBeCloseTo(
      Math.exp(0.2),
    );
    expect(getGraphCanvasWheelZoomFactor("continuous", { x: 0, y: 4 })).toBeCloseTo(
      Math.exp(-0.008),
    );
  });

  test("input-bindings wheel and mouse-button bindings derive exact-modifier rules", () => {
    const bindings: Binding[] = [
      { id: "zoom-up", action: "canvas.zoom", sequence: [wheel("up", { ctrl: true })] },
      { id: "zoom-down", action: "canvas.zoom", sequence: [wheel("down", { ctrl: true })] },
      { id: "pan-y", action: "canvas.pan-vertical", sequence: [wheel("down", { shift: true })] },
      { id: "pan-x", action: "canvas.pan-horizontal", sequence: [wheel("down")] },
      { id: "marquee", action: "canvas.marquee", sequence: [button(0, { shift: true })] },
      { id: "pan", action: "canvas.pan", sequence: [button(0)] },
      // Ignored: another button, a sequence, a key, an unmapped action, AltGr, a wrong device.
      { id: "middle", action: "canvas.pan", sequence: [button(1)] },
      { id: "chord", action: "canvas.pan", sequence: [button(0), button(0)] },
      { id: "key", action: "canvas.pan", sequence: [{ key: { kind: "logical", value: "h" } }] },
      { id: "other", action: "canvas.delete", sequence: [button(0, { alt: true })] },
      { id: "altgr", action: "canvas.pan", sequence: [button(0, { altGraph: true })] },
      { id: "wheel-marquee", action: "canvas.marquee", sequence: [wheel("up", { alt: true })] },
    ];
    expect(
      getGraphCanvasSurfaceGesturesFromBindings(bindings, {
        "canvas.zoom": "zoom",
        "canvas.pan-vertical": "pan-y",
        "canvas.pan-horizontal": "pan-x",
        "canvas.marquee": "marquee",
        "canvas.pan": "pan",
      }),
    ).toEqual({
      wheel: [
        { modifiers: exact({ ctrl: true }), action: "zoom" },
        { modifiers: exact({ shift: true }), action: "pan-y" },
        { modifiers: exact({}), action: "pan-x" },
      ],
      drag: [
        { modifiers: exact({ shift: true }), action: "marquee" },
        { modifiers: exact({}), action: "pan" },
      ],
    });
  });
});

function wheel(
  direction: "up" | "down",
  modifiers: Partial<GraphCanvasModifierState> = {},
): Binding["sequence"][number] {
  return { device: "wheel", direction, modifiers };
}

function button(
  index: number,
  modifiers: Partial<GraphCanvasModifierState> & { altGraph?: boolean } = {},
): Binding["sequence"][number] {
  return { device: "mouseButton", button: index, modifiers };
}

function exact(modifiers: Partial<GraphCanvasModifierState>): GraphCanvasModifierState {
  return { ctrl: false, shift: false, alt: false, meta: false, ...modifiers };
}

const ports = {
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
};

function renderCanvas(props: Partial<React.ComponentProps<typeof GraphCanvas>> = {}) {
  const viewports: GraphCanvasViewport[] = [];
  const nodes: GraphCanvasNodeData[] = [{ id: "a", label: "A", x: 0, y: 0, ...ports }];
  const result = render(
    React.createElement(GraphCanvas, {
      nodes,
      edges: [],
      showToolbar: false,
      showMiniMap: false,
      onViewportChange: (viewport) => viewports.push(viewport),
      ...props,
    }),
  );
  const surface = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-surface']",
  )!;
  const marquee = () => result.container.querySelector("[data-slot='workflow-builder-marquee']");
  /** Returns whether the canvas took the wheel (prevented its default). */
  const turn = (init: WheelEventInit) =>
    !fireEvent.wheel(surface, { clientX: 100, clientY: 50, ...init });
  /** A primary drag on the empty surface; reports whether a marquee showed while dragging. */
  const drag = async (
    modifiers: { shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean } = {},
    pointerType = "mouse",
  ) => {
    const pointer = { button: 0, pointerId: 1, pointerType, isPrimary: true, ...modifiers };
    fireEvent.pointerDown(surface, { ...pointer, clientX: 900, clientY: 900 });
    fireEvent.pointerMove(surface, { ...pointer, clientX: 960, clientY: 940 });
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    const marqueeShown = marquee() !== null;
    fireEvent.pointerUp(surface, { ...pointer, clientX: 960, clientY: 940 });
    return marqueeShown;
  };
  return { ...result, surface, viewports, turn, drag };
}

describe("GraphCanvas surface gestures", () => {
  test("defaults: a plain wheel stays native, ctrl+wheel steps the zoom around the pointer", () => {
    const { turn, viewports } = renderCanvas();

    expect(turn({ deltaY: 100 })).toBe(false);
    expect(turn({ deltaY: 100, shiftKey: true })).toBe(false);
    expect(viewports).toEqual([]);

    expect(turn({ deltaY: -100, ctrlKey: true })).toBe(true);
    expect(viewports.at(-1)).toEqual({ x: -10, y: -5, zoom: 1.1 });
    expect(turn({ deltaY: 3, deltaMode: 1, metaKey: true })).toBe(true);
    expect(viewports.at(-1)?.zoom).toBeCloseTo(0.99);
  });

  test("defaults: a plain drag pans, a shift drag draws a marquee", async () => {
    const { drag, viewports } = renderCanvas();

    expect(await drag()).toBe(false);
    expect(viewports.at(-1)).toEqual({ x: 60, y: 40, zoom: 1 });
    const count = viewports.length;
    expect(await drag({ shiftKey: true })).toBe(true);
    expect(viewports).toHaveLength(count);
  });

  test("a disabled wheel zoom leaves ctrl+wheel to the browser", () => {
    const { turn, viewports } = renderCanvas({ enableWheelZoom: false });
    expect(turn({ deltaY: -100, ctrlKey: true })).toBe(false);
    expect(viewports).toEqual([]);
  });

  test("Workflow Editor's mapping: wheel pans by axis and ctrl+wheel zooms continuously", () => {
    const { turn, viewports } = renderCanvas({ surfaceGestures: workflowGestures });

    expect(turn({ deltaY: 100 })).toBe(true);
    expect(viewports.at(-1)).toEqual({ x: -100, y: 0, zoom: 1 });
    expect(turn({ deltaY: 40, shiftKey: true })).toBe(true);
    expect(viewports.at(-1)).toEqual({ x: -100, y: -40, zoom: 1 });
    // Shift+wheel that the browser reports on the horizontal axis still pans vertically.
    expect(turn({ deltaX: 10, shiftKey: true })).toBe(true);
    expect(viewports.at(-1)).toEqual({ x: -100, y: -50, zoom: 1 });
    // Line deltas count 16 pixels per line.
    expect(turn({ deltaY: -2, deltaMode: 1 })).toBe(true);
    expect(viewports.at(-1)).toEqual({ x: -68, y: -50, zoom: 1 });

    expect(turn({ deltaY: -100, ctrlKey: true })).toBe(true);
    const zoomed = viewports.at(-1)!;
    expect(zoomed.zoom).toBeCloseTo(Math.exp(0.2));
    // The graph point under the pointer (100, 50) stays under it.
    const before = { x: (100 - -68) / 1, y: (50 - -50) / 1 };
    expect(Math.abs(zoomed.x + before.x * zoomed.zoom - 100)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(zoomed.y + before.y * zoomed.zoom - 50)).toBeLessThanOrEqual(0.5);
  });

  test("wheel pans respect enablePan", () => {
    const { turn, viewports } = renderCanvas({
      surfaceGestures: workflowGestures,
      enablePan: false,
    });
    expect(turn({ deltaY: 100 })).toBe(false);
    expect(viewports).toEqual([]);
  });

  test("a remapped drag swaps pan and marquee for the mouse, but touch keeps panning", async () => {
    const { drag, viewports } = renderCanvas({
      surfaceGestures: {
        drag: [{ modifiers: { shift: true }, action: "pan" }, { action: "marquee" }],
      },
    });

    expect(await drag()).toBe(true);
    expect(viewports).toEqual([]);
    expect(await drag({ shiftKey: true })).toBe(false);
    expect(viewports.at(-1)).toEqual({ x: 60, y: 40, zoom: 1 });
    expect(await drag({}, "touch")).toBe(false);
    expect(viewports.at(-1)).toEqual({ x: 120, y: 80, zoom: 1 });
  });

  test("a press mapped to none starts no gesture and still clears the selection on click", () => {
    const selections: unknown[] = [];
    const { surface, viewports } = renderCanvas({
      surfaceGestures: { drag: [] },
      selectedNodeIds: ["a"],
      onSelectionStateChange: (selection) => selections.push(selection),
    });
    const pointer = { button: 0, pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 10 };
    fireEvent.pointerDown(surface, pointer);
    fireEvent.pointerUp(surface, pointer);
    expect(viewports).toEqual([]);
    expect(selections).toEqual([expect.objectContaining({ nodeIds: [] })]);
  });
});
