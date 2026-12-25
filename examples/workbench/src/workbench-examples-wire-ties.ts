import { document, edge, node, port } from "./workbench-builders";
import type { WorkbenchExampleDefinition } from "./workbench-example-types";
import { workflowNodeTemplates } from "./workbench-node-templates";

const eventIn = [port("input", "Event", "event")];
const eventOut = [port("output", "Event", "event")];

/**
 * Four connections that all cross between two columns (#83): draw a tie across three of them
 * (Tie tool, or Alt+drag), drag the tie to route the bundle, and hover or select any member to
 * see its exact source and target ports.
 */
export const workbenchWireTieExamples: WorkbenchExampleDefinition[] = [
  {
    id: "wire-tie-bundle",
    label: "Wire tie bundle",
    category: "Canvas features",
    description:
      "Four crossing connections: tie some into a movable bundle with the Tie tool or Alt+drag; every connection stays individually selectable and rewirable.",
    tags: ["wire ties", "bundling", "layout"],
    nodeTemplates: workflowNodeTemplates,
    document: {
      ...document(
        [
          node("telemetry", "Telemetry", "Device events", "trigger", 40, 40, {
            outputs: eventOut,
            data: { owner: "Platform" },
          }),
          node("billing", "Billing", "Invoice events", "trigger", 40, 220, {
            outputs: eventOut,
            data: { owner: "Commerce" },
          }),
          node("search", "Search", "Query events", "trigger", 40, 400, {
            outputs: eventOut,
            data: { owner: "Discovery" },
          }),
          node("identity", "Identity", "Session events", "trigger", 40, 580, {
            outputs: eventOut,
            data: { owner: "Identity" },
          }),
          node("audit-log", "Audit log", "Compliance trail", "output", 760, 40, {
            inputs: eventIn,
            data: { owner: "Security" },
          }),
          node("alerting", "Alerting", "Paging rules", "output", 760, 220, {
            inputs: eventIn,
            data: { owner: "SRE" },
          }),
          node("analytics", "Analytics", "Warehouse load", "output", 760, 400, {
            inputs: eventIn,
            data: { owner: "Data" },
          }),
          node("archive", "Archive", "Cold storage", "output", 760, 580, {
            inputs: eventIn,
            data: { owner: "Platform" },
          }),
        ],
        [
          edge("telemetry", "output", "archive", "input", "device archive"),
          edge("billing", "output", "analytics", "input", "revenue"),
          edge("search", "output", "alerting", "input", "query errors"),
          edge("identity", "output", "audit-log", "input", "sign-ins"),
        ],
      ),
      // Small enough that both columns and the crossing fit a laptop-sized workbench.
      viewport: { x: 24, y: 24, zoom: 0.62 },
    },
  },
];
