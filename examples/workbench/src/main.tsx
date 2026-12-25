import * as React from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { CanvasConnectionValidationFixture } from "./canvas-connection-validation-fixture";
import { CanvasToolbarFixture } from "./canvas-toolbar-fixture";
import { CompactPortsFixture } from "./compact-ports-fixture";
import { ComposedNodeBodyFixture } from "./composed-node-body-fixture";
import { ConnectionDropFixture } from "./connection-drop-fixture";
import { CrashScreen } from "./crash-screen";
import { EdgeInsertFixture } from "./edge-insert-fixture";
import { FindAndTraceFixture } from "./find-and-trace-fixture";
import { LargeGraphFixture } from "./large-graph-fixture";
import { NodeChromeFixture } from "./node-chrome-fixture";
import { NodePresentationsFixture } from "./node-presentations-fixture";
import { OverlayPressFixture } from "./overlay-press-fixture";
import { Playground } from "./playground";
import { SemanticZoomFixture } from "./semantic-zoom-fixture";
import { SurfaceGesturesFixture } from "./surface-gestures-fixture";
import { WorkbenchViewportFixture } from "./workbench-viewport-fixture";

import "./styles.css";

// Loaded on demand, so React Flow (a development reference, #56) stays out of the main bundle.
const ReactFlowComparisonPage = React.lazy(() => import("./react-flow-comparison/ComparisonPage"));

/** The scenes the browser specs and the comparison notes open with `?fixture=<name>`. */
const fixtures = new Map<string, React.ComponentType>([
  ["canvas-connection-validation", CanvasConnectionValidationFixture],
  ["connection-drop", ConnectionDropFixture],
  ["surface-gestures", SurfaceGesturesFixture],
  ["edge-insert", EdgeInsertFixture],
  ["compact-ports", CompactPortsFixture],
  ["node-presentations", NodePresentationsFixture],
  ["node-chrome", NodeChromeFixture],
  ["composed-node-body", ComposedNodeBodyFixture],
  ["overlay-press", OverlayPressFixture],
  ["canvas-toolbar", CanvasToolbarFixture],
  ["find-and-trace", FindAndTraceFixture],
  ["semantic-zoom", SemanticZoomFixture],
  ["workbench-viewport", WorkbenchViewportFixture],
  ["large-graph", LargeGraphFixture],
  ["react-flow-comparison", ReactFlowComparisonPage],
]);

function App() {
  const Fixture = fixtures.get(new URLSearchParams(window.location.search).get("fixture") ?? "");
  return Fixture ? (
    <React.Suspense fallback={null}>
      <Fixture />
    </React.Suspense>
  ) : (
    <Playground />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CrashScreen>
      <App />
    </CrashScreen>
  </StrictMode>,
);
