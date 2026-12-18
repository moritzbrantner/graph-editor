import { describe, expect, test, vi } from "vitest";

import { normalizeGraphEditorSelection, type GraphEditorSelectionState } from "../core";
import type { GraphCanvasNodeData } from "../react/graph-canvas/index-core";
import {
  createGraphCanvasInteractionController,
  getGraphCanvasConnectionDragStructure,
  getGraphCanvasInteractionPinnedEdgeIds,
  getGraphCanvasInteractionPinnedNodeIds,
  graphCanvasConnectionDragStructuresEqual,
  type GraphCanvasInteractionDomain,
  type GraphCanvasInteractionFrameScheduler,
} from "../react/graph-canvas/interaction-controller";

const nodes: GraphCanvasNodeData[] = [
  { id: "a", label: "A", x: 0, y: 0 },
  { id: "b", label: "B", x: 300, y: 0 },
];

function manualFrames() {
  const callbacks = new Map<number, () => void>();
  let next = 0;
  const scheduler: GraphCanvasInteractionFrameScheduler = {
    request: (callback) => {
      next += 1;
      callbacks.set(next, callback);
      return next;
    },
    cancel: (handle) => {
      callbacks.delete(handle as number);
    },
  };
  return {
    scheduler,
    pending: () => callbacks.size,
    flush: () => {
      const queued = [...callbacks.values()];
      callbacks.clear();
      for (const callback of queued) callback();
    },
  };
}

function recordNotifications(
  controller: ReturnType<typeof createGraphCanvasInteractionController>,
) {
  const counts: Record<GraphCanvasInteractionDomain, number> = {
    viewport: 0,
    selection: 0,
    nodeDrag: 0,
    connection: 0,
    surfaceGesture: 0,
    pins: 0,
    wireTie: 0,
    edgeDrop: 0,
    annotation: 0,
  };
  for (const domain of Object.keys(counts) as GraphCanvasInteractionDomain[]) {
    controller.subscribe(domain, () => {
      counts[domain] += 1;
    });
  }
  return counts;
}

describe("GraphCanvas interaction controller", () => {
  test("pans and zooms through one clamped viewport transition", () => {
    const onViewportChange = vi.fn();
    const onZoomChange = vi.fn();
    const controller = createGraphCanvasInteractionController(
      { defaultViewport: { x: 10, y: 20, zoom: 1 } },
      { minZoom: 0.5, maxZoom: 2, onViewportChange, onZoomChange },
    );
    const counts = recordNotifications(controller);

    controller.beginPan({ x: 100, y: 100 });
    controller.updatePan({ x: 130, y: 90 });
    controller.updatePan({ x: 150, y: 120 });
    expect(controller.getViewport()).toEqual({ x: 60, y: 40, zoom: 1 });
    expect(controller.endSurfaceGesture()).toBeNull();
    expect(controller.updatePan({ x: 999, y: 999 })).toBe(false);

    controller.setZoom(9);
    expect(controller.getViewport().zoom).toBe(2);
    // Zooming about a point keeps that point fixed on screen.
    controller.zoomAt({ x: 60, y: 40 }, 0.5);
    expect(controller.getViewport()).toEqual({ x: 60, y: 40, zoom: 1 });

    expect(onViewportChange).toHaveBeenCalledTimes(4);
    expect(onZoomChange).toHaveBeenLastCalledWith(1);
    // Pointer moves only reach viewport subscribers; the gesture itself is two surface updates.
    expect(counts).toEqual({
      viewport: 4,
      selection: 0,
      nodeDrag: 0,
      connection: 0,
      surfaceGesture: 2,
      pins: 0,
      wireTie: 0,
      edgeDrop: 0,
      annotation: 0,
    });
  });

  test("controlled and uncontrolled viewports share the same commit path", () => {
    const onViewportChange = vi.fn();
    const controlled = { x: 5, y: 5, zoom: 1.5 };
    const controller = createGraphCanvasInteractionController(
      {},
      {
        viewport: controlled,
        onViewportChange,
      },
    );

    expect(controller.getViewport()).toBe(controlled);
    controller.setZoom(1);
    // The host owns the controlled value; the commit reports and is stored for later fallback.
    expect(onViewportChange).toHaveBeenCalledWith({ x: 5, y: 5, zoom: 1 });
    expect(controller.getViewport()).toBe(controlled);

    controller.setOptions({ zoom: 1.25 });
    const resolved = controller.getViewport();
    expect(resolved).toEqual({ x: 5, y: 5, zoom: 1.25 });
    // Stable snapshot identity while inputs are unchanged, as useSyncExternalStore requires.
    expect(controller.getViewport()).toBe(resolved);
  });

  test("controlled and uncontrolled selections share the same commit path", () => {
    const document = { nodes, edges: [], groups: [] };
    const committed: GraphEditorSelectionState[] = [];
    const options = {
      normalizeSelection: (selection: GraphEditorSelectionState) =>
        normalizeGraphEditorSelection(document, selection),
      onSelectionCommit: (selection: GraphEditorSelectionState) => committed.push(selection),
    };
    const controller = createGraphCanvasInteractionController({}, options);

    controller.commitSelection({ nodeIds: ["a", "missing"], edgeIds: [] });
    expect(controller.getSelection().nodeIds).toEqual(["a"]);

    const controlledSelection = { nodeIds: ["b"], edgeIds: [] };
    controller.setOptions({ ...options, selection: controlledSelection });
    expect(controller.getSelection()).toBe(controlledSelection);
    controller.commitSelection({ nodeIds: ["a"], edgeIds: [] });
    expect(controller.getSelection()).toBe(controlledSelection);

    expect(committed.map((selection) => selection.nodeIds)).toEqual([["a"], ["a"]]);
  });

  test("coalesces node drag positions to one onNodesChange per frame", () => {
    const frames = manualFrames();
    const onNodesChange = vi.fn();
    const onNodesChangeEnd = vi.fn();
    const controller = createGraphCanvasInteractionController(
      {},
      {
        onNodesChange,
        onNodesChangeEnd,
        frameScheduler: frames.scheduler,
      },
    );
    const counts = recordNotifications(controller);
    const moved = (x: number) => nodes.map((node) => (node.id === "a" ? { ...node, x } : node));

    controller.beginNodeDrag({
      nodeId: "a",
      nodeIds: ["a"],
      startX: 0,
      startY: 0,
      originalX: 0,
      originalY: 0,
      originalPositions: { a: { x: 0, y: 0 } },
    });
    for (const x of [10, 20, 30, 40, 50]) controller.scheduleNodesChange(moved(x));
    expect(onNodesChange).not.toHaveBeenCalled();
    expect(frames.pending()).toBe(1);
    frames.flush();
    expect(onNodesChange).toHaveBeenCalledTimes(1);
    expect(onNodesChange.mock.calls[0]![0][0].x).toBe(50);

    // A snapped position commits immediately and drops the queued frame.
    controller.scheduleNodesChange(moved(60));
    controller.scheduleNodesChange(moved(64), true);
    expect(frames.pending()).toBe(0);
    expect(onNodesChange).toHaveBeenCalledTimes(2);

    controller.scheduleNodesChange(moved(70));
    expect(controller.endNodeDrag(nodes)).toBe(true);
    expect(onNodesChangeEnd.mock.calls[0]![0][0].x).toBe(70);
    expect(controller.endNodeDrag(nodes)).toBe(false);
    frames.flush();
    expect(onNodesChange).toHaveBeenCalledTimes(2);
    // Per-frame positions go to the host; only begin and end touch the drag domain.
    expect(counts.nodeDrag).toBe(2);
    expect(counts.viewport + counts.selection + counts.connection + counts.surfaceGesture).toBe(0);
  });

  test("one press has one input owner: mouse events after a pointer event are refused", () => {
    const controller = createGraphCanvasInteractionController();
    // Without pointer events, mouse events are the input.
    expect(controller.acceptsInput("mousedown")).toBe(true);
    expect(controller.acceptsInput("pointerdown")).toBe(true);
    for (const type of ["mousedown", "mousemove", "mouseup", "mouseleave"]) {
      expect(controller.acceptsInput(type)).toBe(false);
    }
    expect(controller.acceptsInput("pointerup")).toBe(true);
  });

  test("only the first finger drives gestures (#179)", () => {
    const controller = createGraphCanvasInteractionController();
    expect(controller.acceptsInput("pointerdown", { pointerType: "touch", isPrimary: true })).toBe(
      true,
    );
    expect(controller.acceptsInput("pointerdown", { pointerType: "touch", isPrimary: false })).toBe(
      false,
    );
    expect(controller.acceptsInput("pointermove", { pointerType: "touch", isPrimary: false })).toBe(
      false,
    );
    // Mouse and pen are always primary; an unset flag (synthetic events) is accepted.
    expect(controller.acceptsInput("pointerdown", { pointerType: "mouse", isPrimary: false })).toBe(
      true,
    );
    expect(controller.acceptsInput("pointerdown", { pointerType: "touch" })).toBe(true);
  });

  test("a cancelled connection drag is dropped without completing", () => {
    const controller = createGraphCanvasInteractionController();
    const drag = {
      type: "new" as const,
      sourceNodeId: "a",
      sourcePortId: "out",
      startPoint: { x: 0, y: 0 },
      pointerPoint: { x: 0, y: 0 },
      started: true,
    };
    controller.beginConnectionDrag(drag, { sourceNodeId: "a", sourcePortId: "out" });
    expect(controller.cancelConnectionDrag()).toEqual(drag);
    expect(controller.getState().connection).toEqual({ pending: null, drag: null });
    expect(controller.cancelConnectionDrag()).toBeNull();
  });

  test("a node drag that never moves ends as a click and commits its click selection", () => {
    const onSelectionCommit = vi.fn();
    const controller = createGraphCanvasInteractionController(
      { defaultSelection: { nodeIds: ["a", "b"], edgeIds: [] } },
      { onSelectionCommit, frameScheduler: null },
    );
    const drag = {
      nodeId: "a",
      nodeIds: ["a", "b"],
      startX: 100,
      startY: 100,
      originalX: 0,
      originalY: 0,
      originalPositions: { a: { x: 0, y: 0 }, b: { x: 300, y: 0 } },
      clickSelection: { nodeIds: ["a"], edgeIds: [] },
    };

    // Jitter within the click tolerance, then a release: a click.
    controller.beginNodeDrag(drag);
    expect(controller.trackNodeDragPointer({ x: 102, y: 101 })).toBe(false);
    controller.endNodeDrag(nodes, true);
    expect(controller.getSelection().nodeIds).toEqual(["a"]);

    // A drag that left the tolerance keeps the selection, even back at its start.
    controller.commitSelection({ nodeIds: ["a", "b"], edgeIds: [] });
    onSelectionCommit.mockClear();
    controller.beginNodeDrag(drag);
    expect(controller.trackNodeDragPointer({ x: 120, y: 100 })).toBe(true);
    expect(controller.trackNodeDragPointer({ x: 100, y: 100 })).toBe(true);
    controller.endNodeDrag(nodes, true);
    expect(controller.getSelection().nodeIds).toEqual(["a", "b"]);

    // A drag ended by leave or cancel is never a click.
    controller.beginNodeDrag(drag);
    controller.endNodeDrag(nodes);
    expect(controller.getSelection().nodeIds).toEqual(["a", "b"]);
    expect(onSelectionCommit).not.toHaveBeenCalled();
  });

  test("an empty-surface press released without moving clears the selection", () => {
    const onSelectionCommit = vi.fn();
    const controller = createGraphCanvasInteractionController(
      { defaultSelection: { nodeIds: ["a"], edgeIds: [] } },
      { onSelectionCommit },
    );

    // A pan that moved keeps the selection, even when released at its start.
    controller.beginPan({ x: 10, y: 10 });
    controller.updatePan({ x: 60, y: 10 });
    controller.endSurfaceGesture({ x: 10, y: 10 });
    expect(controller.getSelection().nodeIds).toEqual(["a"]);

    // A pan ended without a release (leave, cancel) keeps it.
    controller.beginPan({ x: 10, y: 10 });
    controller.endSurfaceGesture();
    expect(controller.getSelection().nodeIds).toEqual(["a"]);

    // A marquee owns its own outcome.
    controller.beginMarquee({
      startPoint: { x: 0, y: 0 },
      pointerPoint: { x: 0, y: 0 },
      selectionBefore: controller.getSelection(),
      mode: "extend",
    });
    expect(controller.endSurfaceGesture({ x: 10, y: 10 })).not.toBeNull();
    expect(controller.getSelection().nodeIds).toEqual(["a"]);
    expect(onSelectionCommit).not.toHaveBeenCalled();

    // A click: a pan press (or a gesture-free press) released within the tolerance.
    controller.beginPan({ x: 10, y: 10 });
    controller.updatePan({ x: 12, y: 11 });
    controller.endSurfaceGesture({ x: 12, y: 11 });
    expect(controller.getSelection()).toEqual({ nodeIds: [], edgeIds: [] });
    expect(onSelectionCommit).toHaveBeenCalledTimes(1);

    // Clicking an already empty selection commits nothing.
    controller.beginSurfacePress({ x: 10, y: 10 });
    controller.endSurfaceGesture({ x: 10, y: 10 });
    expect(onSelectionCommit).toHaveBeenCalledTimes(1);
  });

  test("tracks connection drags and reports the threshold start once", () => {
    const onStarted = vi.fn();
    const controller = createGraphCanvasInteractionController();
    const counts = recordNotifications(controller);

    controller.beginConnectionDrag({
      type: "new",
      sourceNodeId: "a",
      sourcePortId: "out",
      startPoint: { x: 0, y: 0 },
      pointerPoint: { x: 0, y: 0 },
      started: false,
    });
    controller.updateConnectionDrag({ x: 1, y: 1 }, {}, onStarted);
    expect(onStarted).not.toHaveBeenCalled();
    controller.updateConnectionDrag({ x: 10, y: 0 }, { targetNodeId: "b" }, onStarted);
    controller.updateConnectionDrag({ x: 20, y: 0 }, { targetNodeId: "b" }, onStarted);
    expect(onStarted).toHaveBeenCalledTimes(1);
    expect(onStarted).toHaveBeenCalledWith({ sourceNodeId: "a", sourcePortId: "out" });
    const drag = controller.getState().connection.drag;
    expect(drag).toMatchObject({ started: true, targetNodeId: "b", pointerPoint: { x: 20, y: 0 } });

    controller.clearConnection();
    expect(controller.getState().connection).toEqual({ pending: null, drag: null });
    expect(controller.updateConnectionDrag({ x: 0, y: 0 }, {})).toBe(false);
    expect(counts.connection).toBe(5);
    expect(counts.viewport + counts.surfaceGesture + counts.nodeDrag + counts.pins).toBe(0);
  });

  test("structural connection selection ignores pointer-only changes", () => {
    const base = {
      type: "new" as const,
      sourceNodeId: "a",
      sourcePortId: "out",
      startPoint: { x: 0, y: 0 },
      pointerPoint: { x: 0, y: 0 },
      started: true,
    };
    const first = getGraphCanvasConnectionDragStructure(base);
    const moved = getGraphCanvasConnectionDragStructure({
      ...base,
      pointerPoint: { x: 50, y: 50 },
      targetValid: false,
    });
    const retargeted = getGraphCanvasConnectionDragStructure({ ...base, targetNodeId: "b" });
    expect(graphCanvasConnectionDragStructuresEqual(first, moved)).toBe(true);
    expect(graphCanvasConnectionDragStructuresEqual(first, retargeted)).toBe(false);
    expect(graphCanvasConnectionDragStructuresEqual(first, null)).toBe(false);
  });

  test("marquee moves notify only the surface gesture domain", () => {
    const controller = createGraphCanvasInteractionController();
    const counts = recordNotifications(controller);
    const selectionBefore = { nodeIds: [], edgeIds: [] };

    controller.beginMarquee({
      startPoint: { x: 0, y: 0 },
      pointerPoint: { x: 0, y: 0 },
      selectionBefore,
      mode: "replace",
    });
    for (let step = 1; step <= 10; step += 1) controller.updateMarquee({ x: step * 10, y: step });
    controller.updateMarquee({ x: 100, y: 10 });
    const marquee = controller.endSurfaceGesture();

    expect(marquee).toMatchObject({ startPoint: { x: 0, y: 0 }, pointerPoint: { x: 100, y: 10 } });
    // Begin, ten distinct moves, and end; the repeated point is not a change.
    expect(counts.surfaceGesture).toBe(12);
    expect(counts.viewport + counts.selection + counts.connection + counts.nodeDrag).toBe(0);
    expect(controller.getStats().notifications.surfaceGesture).toBe(12);
  });

  test("escape drops transient gestures and the keyboard target", () => {
    const controller = createGraphCanvasInteractionController();
    controller.setKeyboardTarget("a");
    controller.setPendingConnection({ sourceNodeId: "a", sourcePortId: "out" });
    controller.beginPan({ x: 0, y: 0 });
    controller.setHoveredEdge("e1");
    controller.clearHoveredEdge("e2");

    controller.cancelGestures();
    const state = controller.getState();
    expect(state.connection).toEqual({ pending: null, drag: null });
    expect(state.surfaceGesture).toEqual({ marquee: null, pan: null });
    expect(state.pins).toEqual({
      focusedNodeId: null,
      keyboardTargetNodeId: null,
      hoveredEdgeId: "e1",
      focusedEdgeId: null,
    });
  });

  test("pins interaction targets for render planning", () => {
    expect(
      getGraphCanvasInteractionPinnedNodeIds({
        nodeDrag: {
          nodeId: "a",
          nodeIds: ["a", "b"],
          startX: 0,
          startY: 0,
          originalX: 0,
          originalY: 0,
          originalPositions: {},
        },
        focusedNodeId: "f",
        keyboardTargetNodeId: "k",
        pending: { sourceNodeId: "p", sourcePortId: "out" },
        drag: {
          type: "new",
          sourceNodeId: "s",
          sourcePortId: "out",
          started: true,
          targetNodeId: "t",
        },
      }),
    ).toEqual(["f", "k", "a", "b", "p", "s", "t"]);
    expect(
      getGraphCanvasInteractionPinnedEdgeIds(["e1"], "e2", {
        type: "rewire-target",
        edge: {
          id: "e3",
          sourceNodeId: "a",
          sourcePortId: "o",
          targetNodeId: "b",
          targetPortId: "i",
        },
      }),
    ).toEqual(["e1", "e2", "e3"]);
  });

  test("an Edge drop preview lives and ends with its node drag (#200)", () => {
    const frames = manualFrames();
    const onNodesChangeEnd = vi.fn();
    const controller = createGraphCanvasInteractionController(
      {},
      { onNodesChangeEnd, frameScheduler: frames.scheduler },
    );
    const counts = recordNotifications(controller);
    const drag = {
      nodeId: "a",
      nodeIds: ["a"],
      startX: 0,
      startY: 0,
      originalX: 0,
      originalY: 0,
      originalPositions: { a: { x: 0, y: 0 } },
    };
    const verdict = { valid: true };
    const candidate = (x: number) => ({
      edgeId: "e1",
      item: { type: "node" as const, nodeId: "a" },
      verdict,
      graphPoint: { x, y: 0 },
    });

    controller.beginNodeDrag(drag);
    expect(controller.setEdgeDropCandidate(candidate(10))).toBe(true);
    // An equal candidate (a fresh but equal item) notifies nothing; a moved pointer does.
    controller.setEdgeDropCandidate(candidate(10));
    controller.setEdgeDropCandidate(candidate(12));
    expect(counts.edgeDrop).toBe(2);

    // Escape clears it and keeps the rest of the drag an ordinary move.
    controller.cancelGestures();
    expect(controller.getState().edgeDrop.candidate).toBeNull();
    expect(controller.getState().nodeDrag).not.toBeNull();
    expect(controller.setEdgeDropCandidate(candidate(14))).toBe(false);
    expect(controller.getState().edgeDrop.candidate).toBeNull();
    controller.endNodeDrag(nodes, true);
    expect(onNodesChangeEnd).toHaveBeenCalledTimes(1);

    // The next drag is armed again. A drop the host took skips onNodesChangeEnd, and the latest
    // unreported frame is what the host receives.
    controller.beginNodeDrag(drag);
    controller.setEdgeDropCandidate(candidate(20));
    const moved = nodes.map((node) => (node.id === "a" ? { ...node, x: 20 } : node));
    controller.scheduleNodesChange(moved);
    expect(controller.getNodeDragNodes(nodes)).toBe(moved);
    controller.endNodeDrag(nodes, true, false);
    expect(onNodesChangeEnd).toHaveBeenCalledTimes(1);
    expect(controller.getState().edgeDrop.candidate).toBeNull();
    frames.flush();
    expect(controller.getNodeDragNodes(nodes)).toBe(nodes);
  });
});
