import type {
  GraphEditorDocument,
  GraphEditorNodeTemplate,
  GraphWorkbenchProps,
} from "@moritzbrantner/graph-editor";

export type WorkflowExampleId =
  | "lead-routing"
  | "support-escalation"
  | "data-pipeline"
  | "incident-response"
  | "service-topology"
  | "checkout-state-machine"
  | "risk-decision-tree"
  | "pinned-group-layout"
  | "wire-tie-bundle"
  | "collapsible-groups"
  | "align-distribute"
  | "canvas-notes";

export type WorkflowPortType =
  | "event"
  | "payload"
  | "decision"
  | "text"
  | "metric"
  | "service"
  | "state"
  | "artifact";

export type WorkflowNodeData = {
  owner: string;
  setting?: string;
  /** A score threshold (0–100) edited through the inspector's exact numeric field. */
  threshold?: number;
};

export type WorkflowEdgeData = {
  label?: string;
};

export type WorkbenchExampleDefinition = {
  id: WorkflowExampleId;
  label: string;
  category: string;
  description: string;
  tags: string[];
  document: GraphEditorDocument<WorkflowNodeData, WorkflowEdgeData, WorkflowPortType>;
  nodeTemplates: Array<GraphEditorNodeTemplate<WorkflowNodeData, WorkflowPortType>>;
  /** Options for the built-in auto layout, e.g. pinned nodes. */
  layoutOptions?: GraphWorkbenchProps<WorkflowNodeData>["layoutOptions"];
};
