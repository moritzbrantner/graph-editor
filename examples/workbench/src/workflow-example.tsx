import {
  createGraphEditorRuntime,
  type GraphEditorRuntimeState,
  GraphWorkbench,
  normalizeGraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { LockIcon, RefreshCwIcon } from "lucide-react";
import * as React from "react";

import { CanvasHint } from "./canvas-hint";
import { IconTextButton } from "./controls";
import { useWorkbenchGroupActions } from "./group-actions";
import {
  cloneWorkbenchExampleDocument,
  defaultWorkbenchExample,
  workbenchExamples,
  type WorkbenchExampleDefinition,
  type WorkflowEdgeData,
  type WorkflowNodeData,
  type WorkflowPortType,
} from "./workbench-examples";
import { workflowInspectorSchema } from "./workflow-inspector";

type WorkflowRuntime = GraphEditorRuntimeState<
  WorkflowNodeData,
  WorkflowEdgeData,
  WorkflowPortType
>;

const getPristineDocument = (example: WorkbenchExampleDefinition) =>
  normalizeGraphEditorDocument(cloneWorkbenchExampleDocument(example));

const createExampleRuntime = (example: WorkbenchExampleDefinition): WorkflowRuntime =>
  createGraphEditorRuntime<WorkflowNodeData, WorkflowEdgeData, WorkflowPortType>({
    initialDocument: getPristineDocument(example),
  });

/** The example graphs by category, in the order they are declared. */
const exampleGroups = Array.from(
  workbenchExamples.reduce((groups, example) => {
    groups.set(example.category, [...(groups.get(example.category) ?? []), example]);
    return groups;
  }, new Map<string, WorkbenchExampleDefinition[]>()),
);

/** The open example graph and its edits. The caller owns which example is open. */
export function useWorkflowGraph(exampleId: string, onExampleChange: (exampleId: string) => void) {
  const example =
    workbenchExamples.find((candidate) => candidate.id === exampleId) ?? defaultWorkbenchExample;
  const [runtime, setRuntime] = React.useState(() => createExampleRuntime(example));
  const pristineDocument = React.useMemo(() => getPristineDocument(example), [example]);
  const dirty = !areDocumentsEqual(runtime.document, pristineDocument);

  const selectExample = (nextExampleId: string) => {
    const nextExample = workbenchExamples.find((candidate) => candidate.id === nextExampleId);
    if (!nextExample || nextExample.id === example.id) {
      return;
    }
    if (dirty && !window.confirm("Replace the current graph? Your edits to it will be lost.")) {
      return;
    }
    onExampleChange(nextExample.id);
    setRuntime(createExampleRuntime(nextExample));
  };
  const resetExample = () => setRuntime(createExampleRuntime(example));
  const commitRuntime = React.useCallback((nextRuntime: WorkflowRuntime) => {
    window.queueMicrotask(() => setRuntime(nextRuntime));
  }, []);

  return { example, runtime, dirty, selectExample, resetExample, commitRuntime };
}

export function WorkflowExample({
  graph,
  readOnly,
  readOnlyReady,
  onReadOnlyChange,
}: {
  graph: ReturnType<typeof useWorkflowGraph>;
  /** The shared read-only preference (#100): the canvas reads it, the toolbar toggles it. */
  readOnly: boolean;
  readOnlyReady: boolean;
  onReadOnlyChange: (readOnly: boolean) => void;
}) {
  const { example, runtime, dirty } = graph;
  const groupActions = useWorkbenchGroupActions<
    WorkflowNodeData,
    WorkflowEdgeData,
    WorkflowPortType
  >();

  return (
    <section className="flex flex-1 flex-col gap-2 px-4 pt-2.5 pb-4 max-sm:px-2 max-sm:pb-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2 text-sm font-medium max-sm:flex-1">
          <label htmlFor="example-graph">Graph</label>
          <select
            id="example-graph"
            className="h-9 min-w-0 rounded-md border bg-background px-2 text-sm max-sm:h-10 max-sm:flex-1"
            value={example.id}
            onChange={(event) => graph.selectExample(event.target.value)}
          >
            {exampleGroups.map(([category, examples]) => (
              <optgroup key={category} label={`${category} (${examples.length})`}>
                {examples.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <p className="min-w-0 flex-1 text-xs leading-5 text-muted-foreground max-sm:order-last max-sm:basis-full">
          {example.description} {/* The workbench toolbar counts the nodes. */}
          <span className="font-medium whitespace-nowrap">
            {runtime.document.edges.length === 1
              ? "1 edge"
              : `${runtime.document.edges.length} edges`}
          </span>
        </p>
        <div className="flex items-center gap-2">
          <IconTextButton
            type="button"
            className="max-sm:h-10 max-sm:w-10 max-sm:px-0"
            title="Undo every edit to this graph"
            disabled={!dirty}
            onClick={graph.resetExample}
          >
            <RefreshCwIcon className="size-4" aria-hidden="true" />
            <span className="max-sm:sr-only">Reset</span>
          </IconTextButton>
          <IconTextButton
            type="button"
            className="max-sm:h-10 max-sm:w-10 max-sm:px-0"
            title="Look at the graph without changing it"
            aria-pressed={readOnly}
            disabled={!readOnlyReady}
            onClick={() => onReadOnlyChange(!readOnly)}
          >
            <LockIcon className="size-4" aria-hidden="true" />
            <span className="max-sm:sr-only">Read only</span>
          </IconTextButton>
        </div>
      </div>
      <CanvasHint readOnly={readOnly} onAllowEditing={() => onReadOnlyChange(false)} />
      <GraphWorkbench
        runtime={runtime}
        nodeTemplates={example.nodeTemplates}
        layoutOptions={example.layoutOptions}
        inspectorSchema={workflowInspectorSchema}
        readOnly={readOnly}
        // Low enough for Fit view to show the widest example on a phone.
        minZoom={0.15}
        className="min-h-[34rem] shrink-0 grow basis-px max-sm:min-h-[26rem]"
        onRuntimeChange={graph.commitRuntime}
        {...groupActions}
      />
    </section>
  );
}

/** Whether both hold the same graph; where the visitor looks at it (the viewport) is no edit. */
function areDocumentsEqual(left: WorkflowRuntime["document"], right: WorkflowRuntime["document"]) {
  const withoutViewport = (document: WorkflowRuntime["document"]) =>
    JSON.stringify({ ...document, viewport: undefined });
  return withoutViewport(left) === withoutViewport(right);
}
