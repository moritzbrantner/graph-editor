import type { GraphWorkbenchInspectorSchema } from "@moritzbrantner/graph-editor";

import type { WorkflowEdgeData, WorkflowNodeData, WorkflowPortType } from "./workbench-examples";

const workflowTones = ["", "neutral", "info", "success", "warning", "error"];

const workflowStatuses = ["", "idle", "running", "success", "warning", "error"];

export const workflowInspectorSchema: GraphWorkbenchInspectorSchema<
  WorkflowNodeData,
  WorkflowEdgeData,
  WorkflowPortType
> = {
  getNodeSections(node) {
    return [
      {
        id: "general",
        title: "General",
        defaultOpen: true,
        fields: [
          { id: "label", label: "Label", type: "text", value: node.label },
          {
            id: "description",
            label: "Description",
            type: "textarea",
            value: node.description ?? "",
          },
          { id: "owner", label: "Owner", type: "text", value: node.data?.owner ?? "" },
          { id: "setting", label: "Setting", type: "text", value: node.data?.setting ?? "" },
          // An exact numeric field paired with a coarse slider (#156): drafts stay local
          // until a complete value commits, and Apply records exactly that value.
          ...(typeof node.data?.threshold === "number"
            ? [
                {
                  id: "threshold",
                  label: "Threshold",
                  type: "slider" as const,
                  min: 0,
                  max: 100,
                  step: 5,
                  value: node.data.threshold,
                },
              ]
            : []),
        ],
      },
      {
        id: "presentation",
        title: "Presentation",
        fields: [
          {
            id: "tone",
            label: "Tone",
            type: "select",
            value: node.tone ?? "",
            options: workflowTones.map((value) => ({
              label: value || "Default",
              value,
            })),
          },
          {
            id: "status",
            label: "Status",
            type: "select",
            value: node.status ?? "",
            options: workflowStatuses.map((value) => ({
              label: value || "Default",
              value,
            })),
          },
          { id: "minimized", label: "Minimized", type: "boolean", value: Boolean(node.minimized) },
        ],
      },
      {
        id: "data",
        title: "Data",
        defaultOpen: false,
        fields: [
          {
            id: "data",
            label: "Data",
            type: "code",
            readOnly: true,
            value: JSON.stringify(node.data ?? {}, null, 2),
          },
          {
            id: "metadata",
            label: "Metadata",
            type: "code",
            readOnly: true,
            value: JSON.stringify(node.metadata ?? {}, null, 2),
          },
        ],
      },
    ];
  },
  getEdgeSections(edge) {
    return [
      {
        id: "general",
        title: "Connection",
        defaultOpen: true,
        fields: [
          { id: "label", label: "Label", type: "text", value: edge.data?.label ?? "" },
          {
            id: "status",
            label: "Status",
            type: "select",
            value: edge.status ?? "",
            options: workflowStatuses.map((value) => ({
              label: value || "Default",
              value,
            })),
          },
          { id: "color", label: "Color", type: "color", value: edge.color ?? "#000000" },
        ],
      },
      {
        id: "data",
        title: "Data",
        defaultOpen: false,
        fields: [
          {
            id: "data",
            label: "Data",
            type: "code",
            readOnly: true,
            value: JSON.stringify(edge.data ?? {}, null, 2),
          },
          {
            id: "metadata",
            label: "Metadata",
            type: "code",
            readOnly: true,
            value: JSON.stringify(edge.metadata ?? {}, null, 2),
          },
        ],
      },
    ];
  },
  applyNodeValues(node, values) {
    return {
      label: String(values.label ?? ""),
      description: optionalText(values.description),
      tone: optionalText(values.tone),
      status: optionalText(values.status),
      minimized: Boolean(values.minimized),
      data: {
        ...(node.data ?? { owner: "" }),
        owner: String(values.owner ?? ""),
        setting: optionalText(values.setting),
        ...(typeof values.threshold === "number" ? { threshold: values.threshold } : {}),
      },
    };
  },
  applyEdgeValues(edge, values) {
    return {
      status: optionalText(values.status),
      color: optionalText(values.color),
      data: {
        ...(edge.data ?? {}),
        label: optionalText(values.label),
      },
    };
  },
};

function optionalText(value: unknown) {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text : undefined;
}
