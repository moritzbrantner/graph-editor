import { document, edge, node, port } from "./workbench-builders";
import type { WorkbenchExampleDefinition } from "./workbench-example-types";
import { workflowNodeTemplates } from "./workbench-node-templates";

const payloadIn = [port("input", "Payload", "payload")];
const payloadOut = [port("output", "Payload", "payload")];

/**
 * Canvas notes (#218): a free-standing note, one attached to a node and one attached to a group.
 * Add a note with "Add note" (Shift+N; beside the selected node or group), edit it in place,
 * drag or resize it, attach it from its link button, and drag the node or group it is attached
 * to: the note follows. Notes are presentation metadata only.
 */
export const workbenchAnnotationExamples: WorkbenchExampleDefinition[] = [
  {
    id: "canvas-notes",
    label: "Canvas notes",
    category: "Canvas features",
    description:
      "Plain-text notes on the canvas: free-standing or attached to a node or group, which they follow.",
    tags: ["notes", "annotations", "documentation"],
    nodeTemplates: workflowNodeTemplates,
    document: {
      ...document(
        [
          node("orders", "Orders", "Incoming orders", "trigger", 40, 80, {
            outputs: payloadOut,
            data: { owner: "Commerce" },
          }),
          node("validate", "Validate", "Schema and totals", "transform", 380, 40, {
            inputs: payloadIn,
            outputs: payloadOut,
            data: { owner: "Commerce" },
          }),
          node("enrich", "Enrich", "Customer profile", "transform", 380, 260, {
            inputs: payloadIn,
            outputs: payloadOut,
            data: { owner: "Data" },
          }),
          node("warehouse", "Warehouse", "Daily load", "output", 740, 140, {
            inputs: payloadIn,
            data: { owner: "Data" },
          }),
        ],
        [
          edge("orders", "output", "validate", "input"),
          edge("orders", "output", "enrich", "input"),
          edge("validate", "output", "warehouse", "input"),
          edge("enrich", "output", "warehouse", "input"),
        ],
      ),
      groups: [{ id: "processing", label: "Processing", nodeIds: ["validate", "enrich"] }],
      annotations: [
        {
          id: "note-overview",
          text: "Order pipeline\nRuns every night at 02:00. Ask #data-platform before changing the schedule.",
          x: 40,
          y: 400,
          width: 280,
          height: 120,
        },
        {
          id: "note-warehouse",
          text: "Loads into the analytics schema; late rows go to the retry queue.",
          x: 740,
          y: 320,
          width: 240,
          height: 110,
          attachedTo: { type: "node", id: "warehouse" },
        },
        {
          id: "note-processing",
          text: "Processing is owned by Commerce and Data together.",
          x: 360,
          y: -120,
          width: 260,
          height: 80,
          attachedTo: { type: "group", id: "processing" },
        },
      ],
      viewport: { x: 24, y: 150, zoom: 0.8 },
    },
  },
];
