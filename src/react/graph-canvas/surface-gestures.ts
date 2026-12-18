/**
 * Surface gesture bindings (#191): which physical input on the empty canvas starts which generic
 * gesture. `GraphCanvas` owns every gesture; a host only chooses the inputs, as plain serializable
 * data it can store in an input profile or derive from shared input bindings
 * (`getGraphCanvasSurfaceGesturesFromBindings`). Touch and keyboard input are not mapped here.
 */

/** A modifier key a rule can require or forbid. */
export type GraphCanvasModifierKey = "ctrl" | "shift" | "alt" | "meta";

/** Per key: `true` must be held, `false` must not be held, omitted matches either. */
export type GraphCanvasModifierMatch = Partial<Record<GraphCanvasModifierKey, boolean>>;

/** The modifier keys held during an input event. */
export type GraphCanvasModifierState = Record<GraphCanvasModifierKey, boolean>;

/**
 * What a wheel turn over the canvas does. `none` leaves the event to the browser (native scrolling
 * of the surface); `pan-x` and `pan-y` pan along one axis, taking the other axis's delta when the
 * device reports only that one (a vertical wheel pans horizontally); `pan` pans along both axes
 * (trackpads); `zoom` zooms around the pointer.
 */
export type GraphCanvasWheelAction = "none" | "pan-x" | "pan-y" | "pan" | "zoom";

/**
 * What a primary-button drag that starts on the empty canvas does. `none` starts no gesture: the
 * press can still be a click that clears the selection. `wire-tie` draws a tie stroke when the
 * canvas edits wire ties.
 */
export type GraphCanvasSurfaceDragAction = "none" | "pan" | "marquee" | "wire-tie";

export type GraphCanvasSurfaceGestureRule<TAction extends string> = {
  /** Omitted: any modifiers. */
  modifiers?: GraphCanvasModifierMatch;
  action: TAction;
};

/**
 * How a wheel delta zooms. `step` zooms by a fixed 10% per wheel event, whatever its size;
 * `continuous` zooms in proportion to the delta (`exp(-deltaY * 0.002)` per pixel), which suits
 * high-resolution wheels and trackpad pinches.
 */
export type GraphCanvasWheelZoom = "step" | "continuous";

/**
 * Inputs of the empty-canvas gestures. Rules are checked in order and the first whose modifiers
 * match and whose action the canvas currently allows wins: `pan` needs `enablePan`, `marquee`
 * needs `enableMarqueeSelection`, `zoom` needs `enableWheelZoom`, wheel pans need `enablePan`, and
 * `wire-tie` needs editable wire ties. No match means `none`. An omitted field keeps its default
 * from `graphCanvasDefaultSurfaceGestures`.
 */
export type GraphCanvasSurfaceGestures = {
  wheel?: readonly GraphCanvasSurfaceGestureRule<GraphCanvasWheelAction>[];
  drag?: readonly GraphCanvasSurfaceGestureRule<GraphCanvasSurfaceDragAction>[];
  wheelZoom?: GraphCanvasWheelZoom;
};

/**
 * The built-in mapping: Ctrl or Cmd + wheel zooms in steps and a plain wheel scrolls natively;
 * Alt + drag draws a tie stroke, Shift, Ctrl or Cmd + drag draws a marquee, and a plain drag pans
 * (or draws a marquee when panning is off).
 */
export const graphCanvasDefaultSurfaceGestures = {
  wheel: [
    { modifiers: { ctrl: true }, action: "zoom" },
    { modifiers: { meta: true }, action: "zoom" },
  ],
  drag: [
    { modifiers: { alt: true }, action: "wire-tie" },
    { modifiers: { shift: true }, action: "marquee" },
    { modifiers: { ctrl: true }, action: "marquee" },
    { modifiers: { meta: true }, action: "marquee" },
    { action: "pan" },
    { action: "marquee" },
  ],
  wheelZoom: "step",
} as const satisfies Required<GraphCanvasSurfaceGestures>;

type GraphCanvasPoint = { x: number; y: number };

/** Which gesture actions the canvas allows right now; `none` is always allowed. */
export type GraphCanvasSurfaceGestureAvailability = {
  pan: boolean;
  marquee: boolean;
  zoom: boolean;
  wireTie: boolean;
};

const modifierKeys: readonly GraphCanvasModifierKey[] = ["ctrl", "shift", "alt", "meta"];

/** The modifier state of a DOM or React input event. */
export function getGraphCanvasModifierState(event: {
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}): GraphCanvasModifierState {
  return { ctrl: event.ctrlKey, shift: event.shiftKey, alt: event.altKey, meta: event.metaKey };
}

export function matchesGraphCanvasModifiers(
  match: GraphCanvasModifierMatch | undefined,
  state: GraphCanvasModifierState,
) {
  return modifierKeys.every((key) => match?.[key] === undefined || match[key] === state[key]);
}

function isAvailable(
  action: GraphCanvasWheelAction | GraphCanvasSurfaceDragAction,
  available: GraphCanvasSurfaceGestureAvailability,
) {
  switch (action) {
    case "none":
      return true;
    case "zoom":
      return available.zoom;
    case "marquee":
      return available.marquee;
    case "wire-tie":
      return available.wireTie;
    default:
      return available.pan;
  }
}

function resolveRule<TAction extends GraphCanvasWheelAction | GraphCanvasSurfaceDragAction>(
  rules: readonly GraphCanvasSurfaceGestureRule<TAction>[],
  state: GraphCanvasModifierState,
  available: GraphCanvasSurfaceGestureAvailability,
): TAction | "none" {
  for (const rule of rules) {
    if (matchesGraphCanvasModifiers(rule.modifiers, state) && isAvailable(rule.action, available)) {
      return rule.action;
    }
  }
  return "none";
}

/** The wheel action for the held modifiers. */
export function resolveGraphCanvasWheelAction(
  gestures: GraphCanvasSurfaceGestures | undefined,
  state: GraphCanvasModifierState,
  available: GraphCanvasSurfaceGestureAvailability,
): GraphCanvasWheelAction {
  return resolveRule(gestures?.wheel ?? graphCanvasDefaultSurfaceGestures.wheel, state, available);
}

/** The empty-canvas primary-drag action for the held modifiers. */
export function resolveGraphCanvasSurfaceDragAction(
  gestures: GraphCanvasSurfaceGestures | undefined,
  state: GraphCanvasModifierState,
  available: GraphCanvasSurfaceGestureAvailability,
): GraphCanvasSurfaceDragAction {
  return resolveRule(gestures?.drag ?? graphCanvasDefaultSurfaceGestures.drag, state, available);
}

/** Pixels per wheel line (`deltaMode` 1). */
export const graphCanvasWheelLineHeight = 16;
const graphCanvasWheelZoomRate = 0.002;

/**
 * A wheel delta in pixels. Line deltas count `graphCanvasWheelLineHeight` pixels per line; page
 * deltas count one `page` (the surface's visible size) per page.
 */
export function getGraphCanvasWheelDelta(
  event: { deltaX: number; deltaY: number; deltaMode: number },
  page: { width: number; height: number },
): GraphCanvasPoint {
  if (event.deltaMode === 1) {
    return {
      x: event.deltaX * graphCanvasWheelLineHeight,
      y: event.deltaY * graphCanvasWheelLineHeight,
    };
  }
  if (event.deltaMode === 2) {
    return { x: event.deltaX * page.width, y: event.deltaY * page.height };
  }
  return { x: event.deltaX, y: event.deltaY };
}

/** The viewport offset a wheel pan applies for a pixel delta; zero for non-pan actions. */
export function getGraphCanvasWheelPan(
  action: GraphCanvasWheelAction,
  delta: GraphCanvasPoint,
): GraphCanvasPoint {
  switch (action) {
    case "pan-x":
      return { x: -(delta.x || delta.y), y: 0 };
    case "pan-y":
      return { x: 0, y: -(delta.y || delta.x) };
    case "pan":
      return { x: -delta.x, y: -delta.y };
    default:
      return { x: 0, y: 0 };
  }
}

/** The zoom factor of a wheel zoom for a pixel delta. */
export function getGraphCanvasWheelZoomFactor(mode: GraphCanvasWheelZoom, delta: GraphCanvasPoint) {
  if (mode === "continuous") {
    return Math.exp(-delta.y * graphCanvasWheelZoomRate);
  }
  return delta.y > 0 ? 0.9 : 1.1;
}

/** A modifier set as stored by `@moritzbrantner/input-bindings` (omitted keys are not held). */
export type GraphCanvasBindingModifiers = {
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
  altGraph?: boolean;
};

/**
 * The part of an `@moritzbrantner/input-bindings` `Binding` the adapter reads. It is structural, so
 * input-bindings `Binding` values fit without this package depending on input-bindings.
 */
export type GraphCanvasSurfaceGestureBinding = {
  action: string;
  sequence: readonly {
    device?: string;
    button?: number;
    modifiers?: GraphCanvasBindingModifiers;
  }[];
};

/**
 * Derives the wheel and drag rules from input bindings. `actions` maps a host action id to the
 * gesture it means. A single-stroke binding of a mapped action becomes a rule for its exact
 * modifiers: a `WheelStroke` (any direction) for a wheel action, a primary `MouseButtonStroke`
 * (button 0) for a drag action. Other bindings, `when` contexts and priorities are ignored; detect
 * conflicts with input-bindings first, because on a conflict the earlier binding wins. Wheel zoom
 * stays a separate preference (`wheelZoom`).
 */
export function getGraphCanvasSurfaceGesturesFromBindings(
  bindings: readonly GraphCanvasSurfaceGestureBinding[],
  actions: Readonly<Record<string, GraphCanvasWheelAction | GraphCanvasSurfaceDragAction>>,
): {
  wheel: GraphCanvasSurfaceGestureRule<GraphCanvasWheelAction>[];
  drag: GraphCanvasSurfaceGestureRule<GraphCanvasSurfaceDragAction>[];
} {
  const wheel: GraphCanvasSurfaceGestureRule<GraphCanvasWheelAction>[] = [];
  const drag: GraphCanvasSurfaceGestureRule<GraphCanvasSurfaceDragAction>[] = [];
  const seen = new Set<string>();
  for (const binding of bindings) {
    const action = Object.hasOwn(actions, binding.action) ? actions[binding.action] : undefined;
    const stroke = binding.sequence.length === 1 ? binding.sequence[0] : undefined;
    if (!action || !stroke || stroke.modifiers?.altGraph) {
      continue;
    }
    const modifiers: GraphCanvasModifierState = {
      ctrl: Boolean(stroke.modifiers?.ctrl),
      shift: Boolean(stroke.modifiers?.shift),
      alt: Boolean(stroke.modifiers?.alt),
      meta: Boolean(stroke.modifiers?.meta),
    };
    const key = `${stroke.device}:${modifierKeys.map((name) => Number(modifiers[name])).join("")}`;
    if (stroke.device === "wheel" && isWheelAction(action)) {
      if (!seen.has(key)) {
        seen.add(key);
        wheel.push({ modifiers, action });
      }
    } else if (stroke.device === "mouseButton" && stroke.button === 0 && isDragAction(action)) {
      if (!seen.has(key)) {
        seen.add(key);
        drag.push({ modifiers, action });
      }
    }
  }
  return { wheel, drag };
}

function isWheelAction(action: string): action is GraphCanvasWheelAction {
  return ["none", "pan-x", "pan-y", "pan", "zoom"].includes(action);
}

function isDragAction(action: string): action is GraphCanvasSurfaceDragAction {
  return ["none", "pan", "marquee", "wire-tie"].includes(action);
}
