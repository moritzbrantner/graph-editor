import * as React from "react";

/** `useLayoutEffect` in the browser; server rendering has no layout and would warn. */
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
