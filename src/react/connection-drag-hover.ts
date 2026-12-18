/**
 * Hover for connection drags. A canvas gesture holds pointer capture until release (#178, #185),
 * and while it does the browser sends no `pointerenter`/`pointerleave` (and no `:hover`) to the
 * elements under the pointer. A connection drag still has to reveal targets on the way, such as a
 * collapsed port bundle that opens its socket list. So the canvas hit-tests the pointer on each
 * move of a connection drag and dispatches these events to the nearest element marked with
 * {@link graphConnectionDragHoverAttribute}: `enter` when the pointer reaches it, `leave` when the
 * pointer moves elsewhere or the drag ends. They do not bubble.
 *
 * To make another element react, mark it with the attribute and listen for both events, the same
 * way it would handle `pointerenter`/`pointerleave` from a mouse.
 */
export const graphConnectionDragHoverAttribute = "data-graph-connection-drag-hover";
export const graphConnectionDragEnterEvent = "graphconnectiondragenter";
export const graphConnectionDragLeaveEvent = "graphconnectiondragleave";

/** The marked element under a client point, if any. */
export function getGraphConnectionDragHoverTarget(clientX: number, clientY: number) {
  return (
    document
      .elementFromPoint?.(clientX, clientY)
      ?.closest(`[${graphConnectionDragHoverAttribute}]`) ?? null
  );
}

/**
 * Moves the connection-drag hover from `current` to `next`, dispatching `leave` and `enter` as
 * needed, and returns `next`.
 */
export function moveGraphConnectionDragHover(current: Element | null, next: Element | null) {
  if (current === next) {
    return current;
  }
  current?.dispatchEvent(new Event(graphConnectionDragLeaveEvent));
  next?.dispatchEvent(new Event(graphConnectionDragEnterEvent));
  return next;
}
