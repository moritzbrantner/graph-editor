import * as React from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { CanvasConnectionValidationFixture } from "./canvas-connection-validation-fixture";
import { CanvasToolbarFixture } from "./canvas-toolbar-fixture";
import { CompactPortsFixture } from "./compact-ports-fixture";
import { ComposedNodeBodyFixture } from "./composed-node-body-fixture";
import { ConnectionDropFixture } from "./connection-drop-fixture";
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

function App() {
  const fixture =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("fixture");

  if (fixture === "canvas-connection-validation") {
    return <CanvasConnectionValidationFixture />;
  }

  if (fixture === "connection-drop") {
    return <ConnectionDropFixture />;
  }

  if (fixture === "surface-gestures") {
    return <SurfaceGesturesFixture />;
  }

  if (fixture === "edge-insert") {
    return <EdgeInsertFixture />;
  }

  if (fixture === "compact-ports") {
    return <CompactPortsFixture />;
  }

  if (fixture === "node-presentations") {
    return <NodePresentationsFixture />;
  }

  if (fixture === "node-chrome") {
    return <NodeChromeFixture />;
  }

  if (fixture === "composed-node-body") {
    return <ComposedNodeBodyFixture />;
  }

  if (fixture === "overlay-press") {
    return <OverlayPressFixture />;
  }

  if (fixture === "canvas-toolbar") {
    return <CanvasToolbarFixture />;
  }

  if (fixture === "find-and-trace") {
    return <FindAndTraceFixture />;
  }

  if (fixture === "semantic-zoom") {
    return <SemanticZoomFixture />;
  }

  if (fixture === "workbench-viewport") {
    return <WorkbenchViewportFixture />;
  }

  if (fixture === "large-graph") {
    return <LargeGraphFixture />;
  }

  if (fixture === "react-flow-comparison") {
    return (
      <React.Suspense fallback={null}>
        <ReactFlowComparisonPage />
      </React.Suspense>
    );
  }

  return <Playground />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
