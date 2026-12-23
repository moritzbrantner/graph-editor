/** What a DOM input event on the canvas is about: its target, and its point in graph space. */

import * as React from "react";

import { isGraphCanvasChromeTarget } from "./node-finder";
import type {
  GraphCanvasConnectionDrop,
  GraphCanvasPoint,
  GraphCanvasPortDirection,
} from "./types";

export function isGraphCanvasEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const editable = target.closest("input, textarea, select, [contenteditable='true']");
  return editable instanceof HTMLElement;
}

export function isGraphCanvasInteractiveTarget(target: EventTarget) {
  return (
    // `Element`, not `HTMLElement`: edge hit paths and rewire handles are SVG elements.
    target instanceof Element &&
    Boolean(
      target.closest(
        [
          "[data-slot='workflow-builder-node']",
          "[data-slot='workflow-builder-edge-hit']",
          "[data-slot='workflow-builder-edge-handle']",
          "[data-slot='workflow-builder-group']",
          "[data-slot='workflow-builder-group-toggle']",
          "[data-slot='workflow-builder-group-menu-trigger']",
          "[data-slot='workflow-node-port']",
          "[data-slot='workflow-node-minimize']",
          "[data-slot='workflow-node-menu-trigger']",
          "[data-slot='workflow-builder-wire-tie']",
          "[data-slot='workflow-builder-wire-tie-remove']",
          "[data-slot='workflow-builder-annotation']",
        ].join(", "),
      ),
    )
  );
}

/**
 * Whether an input event's target is an overlay above the canvas rather than the canvas (#214):
 * content a canvas descendant portals out of `container` (the node and Edge menus, a host popover
 * in a node body), whose React events still bubble through the canvas's handlers, or a popover
 * inside it (a port bundle list). Input there is the overlay's: a press starts no pan, marquee or
 * drag, takes no capture, selects nothing and is no empty-canvas click, and keys there are no
 * canvas shortcuts. Any overlay that portals or uses the `popover` attribute is covered without
 * marking it. An editor drawn in place on the canvas, such as a note's text editor (#218), marks
 * itself with `graphCanvasOverlayAttribute`.
 */
export function isGraphCanvasOverlayTarget(target: EventTarget | null, container: Node | null) {
  if (!(target instanceof Node)) {
    return false;
  }
  if (container && !container.contains(target)) {
    return true;
  }
  const element = target instanceof Element ? target : target.parentElement;
  return Boolean(element?.closest(`[popover], [${graphCanvasOverlayAttribute}]`));
}

/**
 * Marks an in-place overlay inside the canvas (#218), such as a note's text editor: input there
 * follows the overlay rule of `isGraphCanvasOverlayTarget`.
 */
export const graphCanvasOverlayAttribute = "data-graph-canvas-overlay";

export function getWorkflowPointer(event: React.PointerEvent<Element> | React.MouseEvent<Element>) {
  const nativeEvent = event.nativeEvent as (PointerEvent | MouseEvent) & {
    pageX?: number;
    pageY?: number;
    x?: number;
    y?: number;
  };
  const x = [nativeEvent.clientX, nativeEvent.pageX, nativeEvent.x, event.clientX].find(
    (value) => typeof value === "number" && Number.isFinite(value),
  );
  const y = [nativeEvent.clientY, nativeEvent.pageY, nativeEvent.y, event.clientY].find(
    (value) => typeof value === "number" && Number.isFinite(value),
  );

  return {
    x: x ?? 0,
    y: y ?? 0,
  };
}

export function getGraphCanvasPointerPoint(
  event: React.PointerEvent<Element> | React.MouseEvent<Element>,
  viewport: HTMLElement | null,
  zoom: number,
) {
  const pointer = getWorkflowPointer(event);
  const viewportRect = viewport?.getBoundingClientRect();

  if (!viewportRect || zoom <= 0) {
    return pointer;
  }

  return {
    x: (pointer.x - viewportRect.left) / zoom,
    y: (pointer.y - viewportRect.top) / zoom,
  };
}

export function getGraphCanvasPortElementFromPoint(
  clientX: number,
  clientY: number,
  direction: GraphCanvasPortDirection,
) {
  const elementFromPoint = document.elementFromPoint?.(clientX, clientY);
  const portElement = elementFromPoint?.closest<HTMLElement>(
    `[data-slot='workflow-node-port'][data-port-direction='${direction}'][data-port-id]`,
  );

  return portElement ?? null;
}

/** Whether a client point is on the surface's own scrollbars, outside its content box. */
function isOverSurfaceScrollbar(surface: HTMLElement, clientPoint: GraphCanvasPoint) {
  if (surface.clientWidth === 0 || surface.clientHeight === 0) {
    return false;
  }
  const rect = surface.getBoundingClientRect();
  return (
    clientPoint.x - rect.left - surface.clientLeft >= surface.clientWidth ||
    clientPoint.y - rect.top - surface.clientTop >= surface.clientHeight
  );
}

/**
 * Where a connection drag was released, for `onConnectionDrop`: a node body, or the empty canvas
 * (edges and group frames included). Null outside `surface`, over the minimap, or over the
 * surface's own scrollbars, where a release is no drop.
 */
export function getGraphCanvasConnectionDropTarget(
  element: Element | null | undefined,
  surface: HTMLElement | null,
  clientPoint: GraphCanvasPoint,
): Pick<GraphCanvasConnectionDrop, "target" | "nodeId" | "groupId"> | null {
  if (!element || !surface?.contains(element)) {
    return null;
  }
  if (element.closest("[data-slot='workflow-builder-minimap']")) {
    return null;
  }
  if (element === surface && isOverSurfaceScrollbar(surface, clientPoint)) {
    return null;
  }
  const nodeId = element.closest<HTMLElement>("[data-slot='workflow-builder-node']")?.dataset
    .nodeId;
  if (nodeId) {
    return { target: "node", nodeId };
  }
  const groupId = element.closest<HTMLElement>("[data-slot='workflow-builder-group']")?.dataset
    .groupId;
  return groupId ? { target: "canvas", groupId } : { target: "canvas" };
}

/**
 * A press on surface chrome rather than on the empty canvas: the surface's own scrollbars and the
 * minimap overview, the node finder and the dependency trace bar (#161). Such a press starts no
 * pan or marquee and is never an empty-canvas click.
 */
export function isGraphCanvasSurfaceChromePress(
  event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
) {
  if (
    (event.target instanceof Element &&
      event.target.closest("[data-slot='workflow-builder-minimap']")) ||
    isGraphCanvasChromeTarget(event.target)
  ) {
    return true;
  }
  const surface = event.currentTarget;
  return (
    event.target === surface &&
    isOverSurfaceScrollbar(surface, { x: event.clientX, y: event.clientY })
  );
}

export type GraphCanvasInputEvent = React.PointerEvent<Element> | React.MouseEvent<Element>;

export const isGraphCanvasPointerEvent = (
  event: GraphCanvasInputEvent,
): event is React.PointerEvent<Element> =>
  "pointerId" in event && typeof event.pointerId === "number";

/** `mouse`, `pen` or `touch`; mouse events without pointer events count as `mouse`. */
export const getGraphCanvasPointerType = (event: GraphCanvasInputEvent) =>
  (isGraphCanvasPointerEvent(event) && event.pointerType) || "mouse";
