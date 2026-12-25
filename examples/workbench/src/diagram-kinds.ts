export const diagramKinds = ["relationship", "process", "org"] as const;

export type DiagramKind = (typeof diagramKinds)[number];

export const diagramTitles: Readonly<Record<DiagramKind, string>> = {
  relationship: "Relationship map",
  process: "Process map",
  org: "Org chart",
};
