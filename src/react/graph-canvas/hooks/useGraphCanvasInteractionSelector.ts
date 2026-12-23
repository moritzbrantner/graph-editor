"use client";

import * as React from "react";

import type {
  GraphCanvasInteractionController,
  GraphCanvasInteractionDomain,
} from "../interaction-controller";

/**
 * Subscribes to `domains` of an interaction controller and rerenders only when `select` returns a
 * value that `isEqual` rejects. Reading through a selector keeps unrelated fast updates, such as a
 * marquee pointer move, from rerendering a component that only needs, say, the zoom.
 */
export function useGraphCanvasInteractionSelector<T>(
  controller: GraphCanvasInteractionController,
  domains: GraphCanvasInteractionDomain | readonly GraphCanvasInteractionDomain[],
  select: (controller: GraphCanvasInteractionController) => T,
  isEqual: (left: T, right: T) => boolean = Object.is,
): T {
  const domainKey = typeof domains === "string" ? domains : domains.join(",");
  const subscribe = React.useCallback(
    (listener: () => void) =>
      controller.subscribe(domainKey.split(",") as GraphCanvasInteractionDomain[], listener),
    [controller, domainKey],
  );
  const [cache] = React.useState(() => ({ current: null as { value: T } | null }));
  const getSnapshot = () => {
    const next = select(controller);
    if (cache.current && isEqual(cache.current.value, next)) {
      return cache.current.value;
    }
    cache.current = { value: next };
    return next;
  };
  return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
