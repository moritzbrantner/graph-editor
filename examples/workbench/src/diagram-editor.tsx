import {
  GitBranchIcon,
  ListChecksIcon,
  NetworkIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import * as React from "react";

import {
  FieldLabel,
  IconOnlyButton,
  IconTextButton,
  PanelTitle,
  SegmentedLinks,
  SelectField,
} from "./controls";
import {
  insertOrgChartNode,
  OrgChart,
  type OrgChartNodeData,
  ProcessMap,
  type ProcessMapStatus,
  type ProcessMapStepData,
  type ProcessMapTone,
  RelationshipMap,
  type RelationshipMapEdge,
  type RelationshipMapNode,
  type RelationshipMapTone,
  removeOrgChartNode,
} from "./diagram-examples";
import { diagramTitles, type DiagramKind } from "./diagram-kinds";

const relationshipTones: RelationshipMapTone[] = [
  "default",
  "accent",
  "success",
  "warning",
  "danger",
  "muted",
];

const processTones: ProcessMapTone[] = [
  "default",
  "accent",
  "success",
  "warning",
  "danger",
  "muted",
];

const processStatuses: ProcessMapStatus[] = ["pending", "active", "done", "blocked", "warning"];

const initialRelationshipNodes: RelationshipMapNode[] = [
  { id: "product", label: "Product", description: "Roadmap", x: 0, y: 90, tone: "accent" },
  { id: "design", label: "Design", description: "System", x: 280, y: 0, tone: "success" },
  { id: "platform", label: "Platform", description: "Package", x: 280, y: 180 },
];

const initialRelationshipEdges: RelationshipMapEdge[] = [
  { id: "product-design", source: "product", target: "design", label: "briefs" },
  { id: "product-platform", source: "product", target: "platform", label: "prioritizes" },
];

const initialProcessSteps: ProcessMapStepData[] = [
  {
    id: "scope",
    label: "Scope",
    description: "Choose the diagram goal.",
    status: "done",
    tone: "success",
  },
  {
    id: "model",
    label: "Model",
    description: "Add the important entities.",
    status: "active",
    tone: "accent",
  },
  {
    id: "share",
    label: "Share",
    description: "Publish the final view.",
    status: "pending",
  },
];

const initialOrgNodes: OrgChartNodeData[] = [
  {
    id: "lead",
    label: "Program lead",
    description: "Owns delivery",
    children: [
      { id: "design-systems", label: "Design systems", description: "Component model" },
      { id: "frontend", label: "Frontend platform", description: "Package quality" },
    ],
  },
];

/** The three diagrams and their edits, held by the page so that they outlive a look at another view. */
export function useDiagrams() {
  const [relationshipNodes, setRelationshipNodes] = React.useState(initialRelationshipNodes);
  const [relationshipEdges, setRelationshipEdges] = React.useState(initialRelationshipEdges);
  const [processSteps, setProcessSteps] = React.useState(initialProcessSteps);
  const [orgNodes, setOrgNodes] = React.useState(initialOrgNodes);
  return {
    relationshipNodes,
    setRelationshipNodes,
    relationshipEdges,
    setRelationshipEdges,
    processSteps,
    setProcessSteps,
    orgNodes,
    setOrgNodes,
  };
}

const diagramIntros: Readonly<Record<DiagramKind, string>> = {
  relationship: "Boxes joined by labelled arrows. Add boxes and arrows here; the map is redrawn.",
  process: "Steps in order. Change a step's status or color here; the map is redrawn.",
  org: "Who reports to whom. Add a person under a parent here; the chart is redrawn.",
};

export function DiagramEditor({
  diagrams,
  diagramKind,
  onDiagramKindChange,
  getDiagramHref,
}: {
  diagrams: ReturnType<typeof useDiagrams>;
  diagramKind: DiagramKind;
  onDiagramKindChange: (kind: DiagramKind) => void;
  getDiagramHref: (kind: DiagramKind) => string;
}) {
  const {
    relationshipNodes,
    setRelationshipNodes,
    relationshipEdges,
    setRelationshipEdges,
    processSteps,
    setProcessSteps,
    orgNodes,
    setOrgNodes,
  } = diagrams;
  const changed =
    diagramKind === "relationship"
      ? relationshipNodes !== initialRelationshipNodes ||
        relationshipEdges !== initialRelationshipEdges
      : diagramKind === "process"
        ? processSteps !== initialProcessSteps
        : orgNodes !== initialOrgNodes;
  const reset = () => {
    if (diagramKind === "relationship") {
      setRelationshipNodes(initialRelationshipNodes);
      setRelationshipEdges(initialRelationshipEdges);
    } else if (diagramKind === "process") {
      setProcessSteps(initialProcessSteps);
    } else {
      setOrgNodes(initialOrgNodes);
    }
  };

  const diagramJson = React.useMemo(() => {
    if (diagramKind === "relationship") {
      return JSON.stringify(
        { type: "relationship-map", nodes: relationshipNodes, edges: relationshipEdges },
        null,
        2,
      );
    }
    if (diagramKind === "process") {
      return JSON.stringify({ type: "process-map", steps: processSteps }, null, 2);
    }
    return JSON.stringify({ type: "org-chart", nodes: orgNodes }, null, 2);
  }, [diagramKind, orgNodes, processSteps, relationshipEdges, relationshipNodes]);

  return (
    <section className="grid flex-1 content-start gap-4 p-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)]">
      <div className="grid content-start justify-items-start gap-3">
        <SegmentedLinks
          label="Diagram types"
          current={diagramKind}
          onSelect={onDiagramKindChange}
          items={[
            {
              id: "relationship",
              href: getDiagramHref("relationship"),
              icon: NetworkIcon,
              label: "Map",
            },
            {
              id: "process",
              href: getDiagramHref("process"),
              icon: ListChecksIcon,
              label: "Process",
            },
            { id: "org", href: getDiagramHref("org"), icon: GitBranchIcon, label: "Org" },
          ]}
        />
        <div className="flex w-full items-start justify-between gap-3">
          <PanelTitle title={diagramTitles[diagramKind]} detail={diagramIntros[diagramKind]} />
          <IconTextButton type="button" disabled={!changed} onClick={reset}>
            <RefreshCwIcon className="size-4" aria-hidden="true" />
            Reset
          </IconTextButton>
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-4 max-lg:contents lg:row-span-2">
        {diagramKind === "relationship" ? (
          <RelationshipMap
            ariaLabel="Relationship map preview"
            nodes={relationshipNodes}
            edges={relationshipEdges}
          />
        ) : diagramKind === "process" ? (
          <ProcessMap steps={processSteps} />
        ) : (
          <OrgChart nodes={orgNodes} />
        )}
        <label className="grid gap-1 text-xs font-medium text-muted-foreground max-lg:order-last">
          Diagram data (JSON), updated with every change
          <textarea
            className="h-56 resize-y rounded-md border bg-muted/30 p-3 font-mono text-xs leading-5 font-normal text-muted-foreground"
            value={diagramJson}
            readOnly
          />
        </label>
      </div>
      <div className="lg:border-r lg:pr-4">
        {diagramKind === "relationship" ? (
          <RelationshipEditor
            nodes={relationshipNodes}
            edges={relationshipEdges}
            onNodesChange={setRelationshipNodes}
            onEdgesChange={setRelationshipEdges}
          />
        ) : diagramKind === "process" ? (
          <ProcessEditor steps={processSteps} onStepsChange={setProcessSteps} />
        ) : (
          <OrgEditor nodes={orgNodes} onNodesChange={setOrgNodes} />
        )}
      </div>
    </section>
  );
}

function RelationshipEditor({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
}: {
  nodes: RelationshipMapNode[];
  edges: RelationshipMapEdge[];
  onNodesChange: (nodes: RelationshipMapNode[]) => void;
  onEdgesChange: (edges: RelationshipMapEdge[]) => void;
}) {
  const [label, setLabel] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [tone, setTone] = React.useState<RelationshipMapTone>("default");
  const [edgeSource, setEdgeSource] = React.useState(nodes[0]?.id ?? "");
  const [edgeTarget, setEdgeTarget] = React.useState(nodes[1]?.id ?? "");
  const [edgeLabel, setEdgeLabel] = React.useState("");

  React.useEffect(() => {
    if (!nodes.some((node) => node.id === edgeSource)) {
      setEdgeSource(nodes[0]?.id ?? "");
    }
    if (!nodes.some((node) => node.id === edgeTarget)) {
      setEdgeTarget(nodes[1]?.id ?? nodes[0]?.id ?? "");
    }
  }, [edgeSource, edgeTarget, nodes]);

  const addNode = () => {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }
    const id = createId(
      trimmedLabel,
      nodes.map((node) => node.id),
    );
    const index = nodes.length;
    onNodesChange([
      ...nodes,
      {
        id,
        label: trimmedLabel,
        description: description.trim() || undefined,
        tone,
        x: (index % 3) * 280,
        y: Math.floor(index / 3) * 170,
      },
    ]);
    setLabel("");
    setDescription("");
  };
  const nodeLabels = Object.fromEntries(nodes.map((node) => [node.id, String(node.label)]));
  const addEdge = () => {
    if (!edgeSource || !edgeTarget || edgeSource === edgeTarget) {
      return;
    }
    onEdgesChange([
      ...edges,
      {
        id: createId(
          `${edgeSource}-${edgeTarget}`,
          edges.map((edge) => edge.id),
        ),
        source: edgeSource,
        target: edgeTarget,
        label: edgeLabel.trim() || undefined,
      },
    ]);
    setEdgeLabel("");
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <FieldLabel label="Box label" value={label} onChange={setLabel} />
        <FieldLabel label="Description" value={description} onChange={setDescription} />
        <SelectField
          label="Color"
          value={tone}
          values={relationshipTones}
          onChange={(value) => setTone(value as RelationshipMapTone)}
        />
        <IconTextButton type="button" disabled={!label.trim()} onClick={addNode}>
          <PlusIcon className="size-4" aria-hidden="true" />
          Add box
        </IconTextButton>
      </div>
      <div className="grid gap-2">
        <SelectField
          label="From"
          value={edgeSource}
          values={nodes.map((node) => node.id)}
          labels={nodeLabels}
          onChange={setEdgeSource}
        />
        <SelectField
          label="To"
          value={edgeTarget}
          values={nodes.map((node) => node.id)}
          labels={nodeLabels}
          onChange={setEdgeTarget}
        />
        <FieldLabel label="Arrow label" value={edgeLabel} onChange={setEdgeLabel} />
        <IconTextButton type="button" disabled={edgeSource === edgeTarget} onClick={addEdge}>
          <PlusIcon className="size-4" aria-hidden="true" />
          Add arrow
        </IconTextButton>
      </div>
      <ItemList
        items={nodes.map((node) => ({ id: node.id, label: String(node.label) }))}
        onRemove={(id) => {
          onNodesChange(nodes.filter((node) => node.id !== id));
          onEdgesChange(edges.filter((edge) => edge.source !== id && edge.target !== id));
        }}
      />
    </div>
  );
}

function ProcessEditor({
  steps,
  onStepsChange,
}: {
  steps: ProcessMapStepData[];
  onStepsChange: (steps: ProcessMapStepData[]) => void;
}) {
  const [label, setLabel] = React.useState("");
  const [description, setDescription] = React.useState("");

  const addStep = () => {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }
    onStepsChange([
      ...steps,
      {
        id: createId(
          trimmedLabel,
          steps.map((step) => step.id),
        ),
        label: trimmedLabel,
        description: description.trim() || undefined,
        status: "pending",
      },
    ]);
    setLabel("");
    setDescription("");
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <FieldLabel label="Step label" value={label} onChange={setLabel} />
        <FieldLabel label="Description" value={description} onChange={setDescription} />
        <IconTextButton type="button" disabled={!label.trim()} onClick={addStep}>
          <PlusIcon className="size-4" aria-hidden="true" />
          Add step
        </IconTextButton>
      </div>
      <div className="grid gap-2">
        {steps.map((step) => (
          <div key={step.id} className="grid gap-2 rounded-md border bg-card p-3">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="truncate text-sm font-medium">{step.label}</div>
              <IconOnlyButton
                label={`Remove ${String(step.label)}`}
                onClick={() =>
                  onStepsChange(steps.filter((currentStep) => currentStep.id !== step.id))
                }
              >
                <Trash2Icon className="size-4" aria-hidden="true" />
              </IconOnlyButton>
            </div>
            <SelectField
              label="Status"
              value={step.status ?? "pending"}
              values={processStatuses}
              onChange={(status) =>
                onStepsChange(
                  steps.map((currentStep) =>
                    currentStep.id === step.id
                      ? { ...currentStep, status: status as ProcessMapStatus }
                      : currentStep,
                  ),
                )
              }
            />
            <SelectField
              label="Color"
              value={step.tone ?? "default"}
              values={processTones}
              onChange={(tone) =>
                onStepsChange(
                  steps.map((currentStep) =>
                    currentStep.id === step.id
                      ? { ...currentStep, tone: tone as ProcessMapTone }
                      : currentStep,
                  ),
                )
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function OrgEditor({
  nodes,
  onNodesChange,
}: {
  nodes: OrgChartNodeData[];
  onNodesChange: (nodes: OrgChartNodeData[]) => void;
}) {
  const flatNodes = React.useMemo(() => flattenOrgNodes(nodes), [nodes]);
  const [label, setLabel] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [parentId, setParentId] = React.useState("");

  const addNode = () => {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }
    onNodesChange(
      insertOrgChartNode(nodes, parentId || null, {
        id: createId(
          trimmedLabel,
          flatNodes.map((node) => node.id),
        ),
        label: trimmedLabel,
        description: description.trim() || undefined,
      }),
    );
    setLabel("");
    setDescription("");
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <FieldLabel label="Name" value={label} onChange={setLabel} />
        <FieldLabel label="Description" value={description} onChange={setDescription} />
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Parent
          <select
            className="h-9 rounded-md border bg-background px-2 text-sm text-foreground"
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
          >
            <option value="">Top level</option>
            {flatNodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.label}
              </option>
            ))}
          </select>
        </label>
        <IconTextButton type="button" disabled={!label.trim()} onClick={addNode}>
          <PlusIcon className="size-4" aria-hidden="true" />
          Add person
        </IconTextButton>
      </div>
      <ItemList
        items={flatNodes.map((node) => ({ id: node.id, label: String(node.label) }))}
        onRemove={(id) => onNodesChange(removeOrgChartNode(nodes, id))}
      />
    </div>
  );
}

function ItemList({
  items,
  onRemove,
}: {
  items: Array<{ id: string; label: string }>;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="grid gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex min-w-0 items-center justify-between gap-2 rounded-md border bg-card px-3 py-2"
        >
          <div className="min-w-0 truncate text-sm font-medium">{item.label}</div>
          <IconOnlyButton label={`Remove ${item.label}`} onClick={() => onRemove(item.id)}>
            <Trash2Icon className="size-4" aria-hidden="true" />
          </IconOnlyButton>
        </div>
      ))}
    </div>
  );
}

function flattenOrgNodes(nodes: readonly OrgChartNodeData[]): OrgChartNodeData[] {
  return nodes.flatMap((node) => [node, ...flattenOrgNodes(node.children ?? [])]);
}

function createId(label: string, existingIds: readonly string[]) {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "item";
  const existing = new Set(existingIds);
  let id = base;
  let index = 2;
  while (existing.has(id)) {
    id = `${base}-${index}`;
    index += 1;
  }
  return id;
}
