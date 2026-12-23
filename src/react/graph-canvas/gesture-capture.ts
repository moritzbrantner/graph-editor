import * as React from "react";

import {
  getWorkflowPointer,
  type GraphCanvasInputEvent,
  isGraphCanvasPointerEvent,
} from "./input-targets";
import { isBeyondClickTolerance } from "./interaction-controller";
import type { GraphCanvasPoint } from "./types";

/**
 * Pointer capture of the active gesture: who holds it, and when it passes to the surface.
 */

export type GraphCanvasGestureCapture = {
  element: Element;
  pointerId: number;
  handOffFrom?: GraphCanvasPoint;
};

/**
 * Pointer capture keeps a gesture's moves, release and cancel on the canvas until the gesture
 * ends (#178, #185). They keep arriving when the pointer leaves the surface, and when something
 * renders under it, such as a host's context pad over a newly selected node. Gestures that start
 * on the empty surface or on a handle capture on the surface. A press on a node, group or port
 * captures on the pressed element and sets `handOff`: a tap then still clicks that element (the
 * title button, click-to-connect on a port), and once the pointer leaves the click tolerance the
 * surface takes over (see `handOffGraphCanvasGestureCapture`). Mouse events without pointer events
 * have nothing to capture. Returns whether the capture was taken.
 */
export function captureGraphCanvasGesturePointer(
  captureRef: React.RefObject<GraphCanvasGestureCapture | null>,
  event: GraphCanvasInputEvent,
  element: Element | null,
  handOff = false,
) {
  if (
    !element ||
    !isGraphCanvasPointerEvent(event) ||
    typeof element.setPointerCapture !== "function"
  ) {
    return false;
  }
  try {
    element.setPointerCapture(event.pointerId);
  } catch {
    // Not an active pointer, such as a synthetic event: the gesture runs without capture.
    return false;
  }
  captureRef.current = {
    element,
    pointerId: event.pointerId,
    handOffFrom: handOff ? getWorkflowPointer(event) : undefined,
  };
  return true;
}

/**
 * Moves a pressed element's capture to the surface once the pointer leaves the click tolerance.
 * The surface outlives anything the gesture rerenders, and a drag released there never clicks the
 * element it started on (a connection drag never starts click-to-connect on its source port).
 */
export function handOffGraphCanvasGestureCapture(
  captureRef: React.RefObject<GraphCanvasGestureCapture | null>,
  event: GraphCanvasInputEvent,
  surface: Element | null,
) {
  const capture = captureRef.current;
  if (
    !capture?.handOffFrom ||
    !isGraphCanvasPointerEvent(event) ||
    capture.pointerId !== event.pointerId ||
    !isBeyondClickTolerance(capture.handOffFrom, getWorkflowPointer(event))
  ) {
    return;
  }
  captureGraphCanvasGesturePointer(captureRef, event, surface);
}

/** Forgets the gesture's capture and, unless the pointer is already up, releases it. */
export function releaseGraphCanvasGestureCapture(
  captureRef: React.RefObject<GraphCanvasGestureCapture | null>,
) {
  const capture = captureRef.current;
  captureRef.current = null;
  if (capture?.element.hasPointerCapture?.(capture.pointerId)) {
    capture.element.releasePointerCapture(capture.pointerId);
  }
}
