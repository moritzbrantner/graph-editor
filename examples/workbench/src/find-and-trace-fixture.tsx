import {
  GraphWorkbench,
  type GraphCanvasNodeFinderOptions,
  type GraphEditorDocument,
  type GraphEditorEdge,
  type GraphEditorNode,
  type GraphEditorSelectionState,
  type GraphEditorViewport,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/**
 * Find and focus, and dependency tracing (#161), in a dense branching pipeline: six stages of six
 * nodes, each feeding two nodes of the next stage, with repeated labels ("Merge" in every stage)
 * and a report far off-screen. The host supplies search text: each node's stage and owner as its
 * detail line, and its owner team as a keyword. The state line is read by browser tests.
 */

type StepData = { stage: string; owner: string };

const stages = ["Ingest", "Clean", "Enrich", "Merge", "Score", "Publish"] as const;
const lanes = ["orders", "users", "events", "prices", "stock", "returns"] as const;
const owners = ["data", "platform", "growth"] as const;
const spacing = { x: 380, y: 230 };

function createFixtureDocument(): GraphEditorDocument<StepData> {
  const nodes: Array<GraphEditorNode<StepData>> = [];
  const edges: GraphEditorEdge[] = [];
  stages.forEach((stage, column) => {
    lanes.forEach((lane, row) => {
      const id = `${stage.toLowerCase()}-${lane}`;
      nodes.push({
        id,
        // Every stage repeats one label, so results need their identity context.
        label: row === 2 ? "Merge" : `${stage} ${lane}`,
        kind: stage.toLowerCase(),
        x: column * spacing.x,
        y: row * spacing.y,
        data: { stage, owner: owners[(column + row) % owners.length]! },
        ...(column > 0 ? { inputs: [{ id: "in", label: "In", type: "rows" }] } : {}),
        outputs: [{ id: "out", label: "Out", type: "rows" }],
      });
      if (column > 0) {
        const previous = stages[column - 1]!.toLowerCase();
        // Two branches into each node: from the same lane and from the lane above.
        for (const sourceRow of new Set([row, (row + lanes.length - 1) % lanes.length])) {
          edges.push({
            id: `${previous}-${lanes[sourceRow]}->${id}`,
            sourceNodeId: `${previous}-${lanes[sourceRow]}`,
            sourcePortId: "out",
            targetNodeId: id,
            targetPortId: "in",
          });
        }
      }
    });
  });
  nodes.push({
    id: "archive-report",
    label: "Archive report",
    kind: "sink",
    x: 5200,
    y: 3200,
    data: { stage: "Archive", owner: "compliance" },
    inputs: [{ id: "in", label: "In", type: "rows" }],
  });
  edges.push({
    id: "publish-orders->archive-report",
    sourceNodeId: "publish-orders",
    sourcePortId: "out",
    targetNodeId: "archive-report",
    targetPortId: "in",
  });
  return {
    nodes,
    edges,
    groups: [
      { id: "group-intake", label: "Intake", nodeIds: nodes.slice(0, 12).map((node) => node.id) },
      {
        id: "group-scoring",
        label: "Scoring",
        nodeIds: nodes.slice(24, 30).map((node) => node.id),
      },
    ],
    viewport: { x: 24, y: 24, zoom: 0.75 },
  };
}

/** Host search text: the stage and owner as the detail line, the owner as a keyword. */
const nodeFinder: GraphCanvasNodeFinderOptions = {
  getNodeSearchText: (node) => {
    const data = (node as unknown as GraphEditorNode<StepData>).data;
    return data ? { detail: `${data.stage} · ${data.owner}`, keywords: [data.owner] } : undefined;
  },
};

function getFixtureContent({ nodes, edges, groups }: GraphEditorDocument<StepData>) {
  return JSON.stringify({ nodes, edges, groups });
}

/**
 * `?applyLater=microtask` makes the host apply every change in a later microtask, like hosts that
 * store changes asynchronously (#208); by default it applies them at once.
 */
function useHostState<T>(initial: T | (() => T), applyLater: boolean) {
  const [value, setValue] = React.useState(initial);
  const apply = React.useCallback(
    (next: T) => (applyLater ? queueMicrotask(() => setValue(() => next)) : setValue(() => next)),
    [applyLater],
  );
  return [value, apply] as const;
}

export function FindAndTraceFixture() {
  const params = new URLSearchParams(window.location.search);
  const readOnly = params.get("readOnly") === "true";
  const applyLater = params.get("applyLater") === "microtask";
  const [document, setDocument] = useHostState(createFixtureDocument, applyLater);
  const [selection, setSelection] = useHostState<GraphEditorSelectionState>(
    { nodeIds: [], edgeIds: [] },
    applyLater,
  );
  const [viewport, setViewport] = useHostState<GraphEditorViewport | undefined>(
    document.viewport,
    applyLater,
  );
  // Emitted documents whose nodes, edges or groups differ from the initial ones (the viewport
  // aside). Finding and tracing must leave this at 0.
  const [initialContent] = React.useState(() => getFixtureContent(document));
  const [documentEdits, setDocumentEdits] = React.useState(0);

  return (
    <main className="flex h-screen flex-col gap-2 bg-background p-2 text-foreground">
      <output aria-label="Find and trace state" className="block text-xs">
        {JSON.stringify({ selection: selection.nodeIds, viewport, documentEdits })}
      </output>
      <GraphWorkbench<StepData>
        className="min-h-0 flex-1"
        document={document}
        readOnly={readOnly}
        onDocumentChange={(next) => {
          if (getFixtureContent(next) !== initialContent) {
            setDocumentEdits((count) => count + 1);
          }
          setDocument(next);
        }}
        onViewportChange={setViewport}
        onSelectionStateChange={setSelection}
        nodeFinder={nodeFinder}
      />
    </main>
  );
}
