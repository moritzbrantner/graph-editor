import {
  createGraphEditorRuntime,
  type GraphEditorRuntimeState,
  GraphWorkbench,
  normalizeGraphEditorDocument,
  validateGraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { RefreshCwIcon } from "lucide-react";
import * as React from "react";

import { IconTextButton, MetricBadge, SelectField } from "./controls";
import { useWorkbenchGroupActions } from "./group-actions";
import {
  cloneWorkbenchExampleDocument,
  defaultWorkbenchExample,
  workbenchExamples,
  type WorkflowEdgeData,
  type WorkflowNodeData,
  type WorkflowPortType,
} from "./workbench-examples";
import { workflowInspectorSchema } from "./workflow-inspector";

export function WorkflowExample({
  readOnly,
  readOnlyReady,
  onReadOnlyChange,
}: {
  /** The shared read-only preference (#100): the canvas reads it, the toolbar toggles it. */
  readOnly: boolean;
  readOnlyReady: boolean;
  onReadOnlyChange: (readOnly: boolean) => void;
}) {
  // `?example=<id>` opens a specific graph, e.g. `?example=wire-tie-bundle`.
  const [exampleId, setExampleId] = React.useState(() => {
    const requested =
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search).get("example");
    return (
      workbenchExamples.find((example) => example.id === requested)?.id ??
      defaultWorkbenchExample.id
    );
  });
  const selectedExample =
    workbenchExamples.find((example) => example.id === exampleId) ?? defaultWorkbenchExample;
  const groupActions = useWorkbenchGroupActions<
    WorkflowNodeData,
    WorkflowEdgeData,
    WorkflowPortType
  >();
  const [runtime, setRuntime] = React.useState(() =>
    createGraphEditorRuntime<WorkflowNodeData, WorkflowEdgeData, WorkflowPortType>({
      initialDocument: normalizeGraphEditorDocument(cloneWorkbenchExampleDocument(selectedExample)),
    }),
  );
  const document = runtime.document;
  const categories = React.useMemo(
    () => Array.from(new Set(workbenchExamples.map((example) => example.category))),
    [],
  );
  const pristineDocument = React.useMemo(
    () => normalizeGraphEditorDocument(cloneWorkbenchExampleDocument(selectedExample)),
    [selectedExample],
  );
  const diagnostics = React.useMemo(() => validateGraphEditorDocument(document), [document]);
  const dirty = !areDocumentsEqual(document, pristineDocument);

  const selectExample = (nextExampleId: string) => {
    const nextExample = workbenchExamples.find((example) => example.id === nextExampleId);
    if (!nextExample || nextExample.id === selectedExample.id) {
      return;
    }
    if (
      dirty &&
      typeof window !== "undefined" &&
      !window.confirm("Replace the current graph with the selected example?")
    ) {
      return;
    }
    setExampleId(nextExample.id);
    setRuntime(
      createGraphEditorRuntime<WorkflowNodeData, WorkflowEdgeData, WorkflowPortType>({
        initialDocument: normalizeGraphEditorDocument(cloneWorkbenchExampleDocument(nextExample)),
      }),
    );
  };

  const selectCategory = (category: string) => {
    const nextExample = workbenchExamples.find((example) => example.category === category);
    if (nextExample) {
      selectExample(nextExample.id);
    }
  };

  const resetExample = () => {
    setRuntime(
      createGraphEditorRuntime<WorkflowNodeData, WorkflowEdgeData, WorkflowPortType>({
        initialDocument: normalizeGraphEditorDocument(
          cloneWorkbenchExampleDocument(selectedExample),
        ),
      }),
    );
  };
  const commitWorkbenchRuntime = React.useCallback(
    (
      nextRuntime: GraphEditorRuntimeState<WorkflowNodeData, WorkflowEdgeData, WorkflowPortType>,
    ) => {
      if (typeof window === "undefined" || typeof window.queueMicrotask !== "function") {
        setRuntime(nextRuntime);
        return;
      }
      window.queueMicrotask(() => setRuntime(nextRuntime));
    },
    [],
  );

  return (
    <section className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="grid min-w-64 gap-1">
          <div className="text-sm font-semibold">{selectedExample.label}</div>
          <div className="text-xs leading-5 text-muted-foreground">
            {selectedExample.description}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SelectField
            label="Category"
            value={selectedExample.category}
            values={categories}
            onChange={selectCategory}
          />
          <SelectField
            label="Graph"
            value={selectedExample.id}
            values={workbenchExamples.map((example) => example.id)}
            labels={Object.fromEntries(
              workbenchExamples.map((example) => [example.id, example.label]),
            )}
            onChange={selectExample}
          />
          <IconTextButton type="button" disabled={!dirty} onClick={resetExample}>
            <RefreshCwIcon className="size-4" aria-hidden="true" />
            Reset
          </IconTextButton>
          <IconTextButton
            type="button"
            aria-pressed={readOnly}
            disabled={!readOnlyReady}
            onClick={() => onReadOnlyChange(!readOnly)}
          >
            Read only
          </IconTextButton>
          <MetricBadge label={`${document.nodes.length} nodes`} />
          <MetricBadge label={`${document.edges.length} edges`} />
          {diagnostics.length > 0 ? (
            <MetricBadge tone="error" label={`${diagnostics.length} issues`} />
          ) : (
            <MetricBadge tone="success" label="Valid" />
          )}
        </div>
      </div>
      <GraphWorkbench
        runtime={runtime}
        nodeTemplates={selectedExample.nodeTemplates}
        layoutOptions={selectedExample.layoutOptions}
        inspectorSchema={workflowInspectorSchema}
        readOnly={readOnly}
        className="h-[calc(100dvh-13rem)] min-h-[34rem]"
        onRuntimeChange={commitWorkbenchRuntime}
        {...groupActions}
      />
    </section>
  );
}

function areDocumentsEqual(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}
