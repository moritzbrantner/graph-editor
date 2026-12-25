import * as React from "react";

import { diagramKinds, type DiagramKind } from "./diagram-kinds";
import { defaultWorkbenchExample, workbenchExamples } from "./workbench-examples";

export type PlaygroundView = "workflow" | "diagrams" | "comparison";

export type PlaygroundRoute = {
  view: PlaygroundView;
  /** The graph of the workflow view. */
  exampleId: string;
  /** The diagram of the diagrams view. */
  diagram: DiagramKind;
};

/** `?example=<id>`, `?view=diagrams&diagram=<kind>` or `?view=comparison`; anything else is the default. */
export function readPlaygroundRoute(search: string): PlaygroundRoute {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  return {
    view: view === "diagrams" || view === "comparison" ? view : "workflow",
    exampleId:
      workbenchExamples.find((example) => example.id === params.get("example"))?.id ??
      defaultWorkbenchExample.id,
    diagram: diagramKinds.find((kind) => kind === params.get("diagram")) ?? "relationship",
  };
}

export function playgroundSearch(route: PlaygroundRoute) {
  if (route.view === "comparison") {
    return "?view=comparison";
  }
  return route.view === "diagrams"
    ? `?view=diagrams&diagram=${route.diagram}`
    : `?example=${route.exampleId}`;
}

/**
 * The open view, kept in the address so that it can be linked and survives a reload. Changing the
 * view adds a history entry; changing the graph or diagram within one does not. Going back only
 * changes the view: the open graph may hold edits, so the address follows it instead.
 */
export function usePlaygroundRoute() {
  const [route, setRoute] = React.useState(() => readPlaygroundRoute(window.location.search));
  const latest = React.useRef(route);

  const navigate = React.useCallback((change: Partial<PlaygroundRoute>) => {
    const current = latest.current;
    const next = { ...current, ...change };
    latest.current = next;
    setRoute(next);
    if (next.view === current.view) {
      window.history.replaceState(null, "", playgroundSearch(next));
    } else {
      window.history.pushState(null, "", playgroundSearch(next));
    }
  }, []);

  React.useEffect(() => {
    const onPopState = () => {
      const { view, diagram } = readPlaygroundRoute(window.location.search);
      const next = { ...latest.current, view, ...(view === "diagrams" ? { diagram } : {}) };
      latest.current = next;
      setRoute(next);
      window.history.replaceState(null, "", playgroundSearch(next));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return { route, navigate };
}
