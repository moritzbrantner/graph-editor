import { document, edge, node, port } from "./workbench-builders";
import type { WorkbenchExampleDefinition } from "./workbench-example-types";
import { workflowNodeTemplates } from "./workbench-node-templates";

const payloadIn = [port("input", "Payload", "payload")];
const payloadOut = [port("output", "Payload", "payload")];
const metricOut = [port("metric", "Metric", "metric")];

/**
 * A dense pipeline with two visual groups (#162). Collapse "Enrichment" or "Reporting" with the
 * chevron on its frame, the "Collapse group" command or Mod+ArrowUp: members fold into a card
 * that lists the ports where connections cross the boundary, and every crossing connection stays
 * its own selectable Edge. Expand restores the exact layout.
 */
export const workbenchGroupExamples: WorkbenchExampleDefinition[] = [
  {
    id: "collapsible-groups",
    label: "Collapsible groups",
    category: "Canvas features",
    description:
      "A dense pipeline with two groups: collapse a group into a card that summarizes its boundary connections, and expand it back in place.",
    tags: ["groups", "collapse", "layout"],
    nodeTemplates: workflowNodeTemplates,
    document: {
      ...document(
        [
          node("orders", "Orders", "Order events", "trigger", 40, 120, {
            outputs: payloadOut,
            data: { owner: "Commerce" },
          }),
          node("returns", "Returns", "Return events", "trigger", 40, 360, {
            outputs: payloadOut,
            data: { owner: "Commerce" },
          }),
          node("parse", "Parse", "Decode payloads", "transform", 380, 40, {
            inputs: payloadIn,
            outputs: payloadOut,
            data: { owner: "Data" },
          }),
          node("validate", "Validate", "Schema checks", "transform", 380, 220, {
            inputs: payloadIn,
            outputs: payloadOut,
            data: { owner: "Data" },
          }),
          node("geo", "Geo lookup", "Region from address", "transform", 380, 400, {
            inputs: payloadIn,
            outputs: payloadOut,
            data: { owner: "Data" },
          }),
          node("merge", "Merge", "Join signals", "transform", 700, 220, {
            inputs: payloadIn,
            outputs: payloadOut,
            data: { owner: "Data" },
          }),
          node("aggregate", "Aggregate", "Daily totals", "transform", 1040, 120, {
            inputs: payloadIn,
            outputs: metricOut,
            data: { owner: "Analytics" },
          }),
          node("chart", "Chart", "Revenue dashboard", "output", 1340, 60, {
            inputs: [port("input", "Metric", "metric")],
            data: { owner: "Analytics" },
          }),
          node("alerts", "Alerts", "Anomaly paging", "output", 1340, 260, {
            inputs: [port("input", "Metric", "metric")],
            data: { owner: "SRE" },
          }),
          node("warehouse", "Warehouse", "Raw archive", "output", 1040, 420, {
            inputs: payloadIn,
            data: { owner: "Data" },
          }),
        ],
        [
          edge("orders", "output", "parse", "input"),
          edge("returns", "output", "validate", "input"),
          edge("returns", "output", "geo", "input"),
          edge("parse", "output", "merge", "input"),
          edge("validate", "output", "merge", "input"),
          edge("geo", "output", "merge", "input"),
          edge("merge", "output", "aggregate", "input"),
          edge("merge", "output", "warehouse", "input"),
          edge("aggregate", "metric", "chart", "input"),
          edge("aggregate", "metric", "alerts", "input"),
        ],
      ),
      groups: [
        {
          id: "enrichment",
          label: "Enrichment",
          nodeIds: ["parse", "validate", "geo", "merge"],
        },
        { id: "reporting", label: "Reporting", nodeIds: ["aggregate", "chart", "alerts"] },
      ],
      viewport: { x: 24, y: 48, zoom: 0.62 },
    },
  },
];
