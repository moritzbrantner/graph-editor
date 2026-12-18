"use client";

import type * as React from "react";

import {
  getGraphEditorNodeBodyHeight,
  getGraphEditorNodeHeaderHeight,
  getGraphEditorNodeGeometry,
  getGraphEditorNodePortCenterOffset,
  getGraphEditorNodePresentation,
  getGraphEditorNodeSize,
  type GraphEditorNodeGeometry,
  type GraphEditorNodeLayoutOptions,
  type GraphEditorNodePresentation,
  type GraphEditorNodeSize,
} from "../../node-metrics";

export type GraphNodeTypeScriptType<TypeScriptType = unknown> =
  | string
  | {
      label?: string;
      source?: string;
      kind?: string;
      description?: string;
      metadata?: Record<string, unknown>;
      readonly __type?: TypeScriptType;
    };

export type GraphNodePort<TypeScriptType = unknown> = {
  id: string;
  label: string;
  kind?: string;
  type?: GraphNodeTypeScriptType<TypeScriptType>;
  required?: boolean;
  description?: string;
  badge?: string;
  color?: string;
  metadata?: Record<string, unknown>;
};

export type GraphNodeData<
  Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
  Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
> = {
  id: string;
  label: string;
  description?: string;
  kind?: string;
  category?: string;
  eyebrow?: string;
  packageLabel?: string;
  status?: "idle" | "running" | "success" | "error" | "warning" | string;
  tone?: "neutral" | "info" | "success" | "warning" | "error" | string;
  variant?: "default" | "compact";
  minimized?: boolean;
  tags?: string[];
  inputs?: Inputs;
  outputs?: Outputs;
  metadata?: Record<string, unknown>;
};

export type GraphInputOnlyNodeData<
  Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
> = Omit<GraphNodeData<Inputs, []>, "outputs"> & {
  inputs: Inputs;
  outputs?: never;
};

export type GraphOutputOnlyNodeData<
  Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
> = Omit<GraphNodeData<[], Outputs>, "inputs"> & {
  inputs?: never;
  outputs: Outputs;
};

export type GraphNodeSize = GraphEditorNodeSize;

export type GraphNodeLayoutOptions = GraphEditorNodeLayoutOptions;

export type GraphNodeMenuItem = {
  id: string;
  label: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (node: GraphNodeData) => void;
};

/**
 * A port's role in the connection gesture in progress (#49):
 *
 * - `origin`: the fixed end of the gesture: the output a new connection starts from, or the
 *   endpoint an edge rewire keeps.
 * - `compatible`: the authoritative connection checker accepts a connection to this port.
 * - `incompatible`: the checker refuses it. The port stays a target, so activating it reports why.
 */
export type GraphNodePortConnectionState = "origin" | "compatible" | "incompatible";

export type GraphNodePortConnectionTarget = {
  state: GraphNodePortConnectionState;
  /**
   * Why an incompatible port refuses the connection, worded like the rejection the attempt would
   * report. It is the port's tooltip and part of its accessible description.
   */
  message?: string;
};

/**
 * Connection-gesture states of one node's ports by direction and port id. Ports without an entry
 * take no part in the gesture. `GraphCanvas` derives them from `isConnectionValid`.
 */
export type GraphNodeConnectionTargets = {
  input?: Readonly<Record<string, GraphNodePortConnectionTarget>>;
  output?: Readonly<Record<string, GraphNodePortConnectionTarget>>;
};

/**
 * How much of a node is drawn (#160). Semantic zoom picks it from the canvas zoom. It never changes
 * a node's geometry, so edges, hit testing and bounds stay put when it changes:
 *
 * - `overview`: structure and identity. The shell with its tone and selection, the label (scaled to
 *   stay legible) and the status icon. No port rows, body, chip, menu or controls; the select
 *   button describes the ports and status to assistive technology instead.
 * - `labels`: header, labels and ports. Inline settings (body, port content and minimized content)
 *   are left out; the body keeps its reserved space as an empty placeholder.
 * - `full`: everything, including inline settings.
 */
export type GraphNodeDetailLevel = "overview" | "labels" | "full";

/** Detail levels from least to most detail. */
export const graphNodeDetailLevels: readonly GraphNodeDetailLevel[] = [
  "overview",
  "labels",
  "full",
];

/** The more detailed of two levels. */
export function maxGraphNodeDetailLevel(
  left: GraphNodeDetailLevel,
  right: GraphNodeDetailLevel,
): GraphNodeDetailLevel {
  return graphNodeDetailLevels.indexOf(left) >= graphNodeDetailLevels.indexOf(right) ? left : right;
}

/**
 * What an `overview` node no longer draws, as text: its ports and its status. It is the accessible
 * description of the overview node's select button, so reduced detail is never only visual.
 */
export function describeGraphNodeOverview(node: GraphNodeData) {
  const portList = (ports: readonly GraphNodePort[]) => ports.map((port) => port.label).join(", ");
  const parts: string[] = [];
  if (node.inputs?.length) parts.push(`Inputs: ${portList(node.inputs)}`);
  if (node.outputs?.length) parts.push(`Outputs: ${portList(node.outputs)}`);
  if (node.status && node.status !== "idle") parts.push(`Status: ${node.status}`);
  return parts.length > 0 ? parts.join(". ") : "No ports";
}

/**
 * Font size of overview text: about `screenSize` pixels on screen at the canvas zoom, read from the
 * `--graph-canvas-zoom` variable `GraphCanvas` sets on its viewport, so zooming restyles it without
 * rerendering. It never exceeds `maxSize` graph pixels, so it stays inside the node. Outside a
 * canvas it is `screenSize` pixels.
 */
export function getGraphNodeOverviewFontSize(maxSize: number, screenSize = 12) {
  return `min(calc(${screenSize}px / var(--graph-canvas-zoom, 1)), ${Math.max(screenSize, Math.floor(maxSize))}px)`;
}

export type GraphNodeProps<
  Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
  Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
> = React.ComponentProps<"div"> & {
  node: GraphNodeData<Inputs, Outputs>;
  selected?: boolean;
  readOnly?: boolean;
  inputDisabled?: boolean;
  outputDisabled?: boolean;
  showPortColumnHeaders?: boolean;
  /** Shows the category/kind chip (default true); when false only an explicit eyebrow shows. */
  showCategory?: boolean;
  /** Node width override (see `GraphEditorNodeLayoutOptions.nodeWidth`). */
  nodeWidth?: GraphNodeLayoutOptions["nodeWidth"];
  /** @deprecated Minimized nodes are always one line since #48. Accepted and ignored. */
  minimizedLayout?: GraphNodeLayoutOptions["minimizedLayout"];
  /**
   * How much of the node to draw (default `full`, #160); see `GraphNodeDetailLevel`. Geometry is
   * the same at every level. `GraphCanvas` sets it from its semantic zoom.
   */
  detailLevel?: GraphNodeDetailLevel;
  /** Composed content between the header and the ports of an expanded node. */
  body?: React.ReactNode;
  /** Compact content inline in a minimized node's header, after its label. */
  minimizedContent?: React.ReactNode;
  /**
   * Compact single-line content on an expanded node's port row, for example an inline editor for
   * the port's name. It covers the row's label and metadata but not the anchor at the outer edge.
   * Return null for none.
   */
  renderPortContent?: (port: GraphNodePort, direction: "input" | "output") => React.ReactNode;
  /**
   * Replaces the header's select button and label, for example with an inline rename field.
   * Leave undefined for the default title.
   */
  titleContent?: React.ReactNode;
  /** Body height for the geometry model (see `GraphNodeLayoutOptions.nodeBodyHeight`). */
  nodeBodyHeight?: GraphNodeLayoutOptions["nodeBodyHeight"];
  menuItems?: GraphNodeMenuItem[];
  menuLabel?: React.ReactNode;
  /**
   * Extra secondary controls in the node's one action surface (`GraphNodeActions`), before the
   * minimize control and the menu. Like them, they show while the node is hovered, focused or
   * selected, and stay in the tab order otherwise. Compact nodes have no action surface.
   */
  actions?: React.ReactNode;
  /**
   * Connection-gesture states of the node's ports (`GraphCanvas` passes them while a connection
   * or rewire is in progress). Compatible ports are emphasized; incompatible ports are dimmed but
   * keep their rejection message discoverable.
   */
  connectionTargets?: GraphNodeConnectionTargets;
  /**
   * Called when the node's select button is activated. `event.detail` is 0 for keyboard
   * activation; a host that already selects on pointer press can ignore pointer clicks by it.
   */
  onNodeSelect?: (node: GraphNodeData, event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Called when the minimize control toggles. With a controlled `node.minimized` the control only
   * renders when this handler is given, so the rendered node never diverges from the geometry its
   * owner computes from `node.minimized`.
   */
  onMinimizedChange?: (node: GraphNodeData, minimized: boolean) => void;
  onMenuItemSelect?: (item: GraphNodeMenuItem, node: GraphNodeData) => void;
  onInputClick?: (port: GraphNodePort, node: GraphNodeData) => void;
  onOutputClick?: (port: GraphNodePort, node: GraphNodeData) => void;
  onInputPointerUp?: (
    port: GraphNodePort,
    node: GraphNodeData,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
  onOutputPointerDown?: (
    port: GraphNodePort,
    node: GraphNodeData,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
  onOutputPointerUp?: (
    port: GraphNodePort,
    node: GraphNodeData,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
  getInputAriaLabel?: (port: GraphNodePort, node: GraphNodeData) => string;
  getOutputAriaLabel?: (port: GraphNodePort, node: GraphNodeData) => string;
};

export type GraphInputOnlyNodeProps<
  Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
> = Omit<
  GraphNodeProps<Inputs, []>,
  "node" | "outputDisabled" | "onOutputClick" | "getOutputAriaLabel"
> & {
  node: GraphInputOnlyNodeData<Inputs>;
};

export type GraphOutputOnlyNodeProps<
  Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[],
> = Omit<
  GraphNodeProps<[], Outputs>,
  "node" | "inputDisabled" | "onInputClick" | "getInputAriaLabel"
> & {
  node: GraphOutputOnlyNodeData<Outputs>;
};

/**
 * The node-level summary of its ports' connection states: `origin` when the gesture is anchored
 * on the node, otherwise `compatible` when any port accepts the connection, otherwise
 * `incompatible` when its candidate ports all refuse it, and undefined outside a gesture.
 */
export function getGraphNodeConnectionTargetState(
  targets: GraphNodeConnectionTargets | undefined,
): GraphNodePortConnectionState | undefined {
  if (!targets) {
    return undefined;
  }
  const states = new Set(
    [...Object.values(targets.input ?? {}), ...Object.values(targets.output ?? {})].map(
      (target) => target.state,
    ),
  );
  if (states.has("origin")) {
    return "origin";
  }
  if (states.has("compatible")) {
    return "compatible";
  }
  return states.has("incompatible") ? "incompatible" : undefined;
}

/** Classes of a port's connection dot for its connection-gesture state. */
export function getGraphNodePortConnectionDotClassName(
  state: GraphNodePortConnectionState | undefined,
) {
  if (state === "compatible") {
    return "scale-125 ring-2 ring-primary ring-offset-1 ring-offset-card";
  }
  if (state === "origin") {
    return "ring-2 ring-foreground ring-offset-1 ring-offset-card";
  }
  // Dimming the dot rather than the row keeps label text contrast intact.
  return state === "incompatible" ? "opacity-30 grayscale" : undefined;
}

/** The accessible description of a port's connection-gesture state. */
export function getGraphNodePortConnectionDescription(
  target: GraphNodePortConnectionTarget | undefined,
) {
  if (target?.state === "compatible") {
    return "compatible connection target";
  }
  if (target?.state === "incompatible") {
    return target.message ?? "incompatible connection target";
  }
  return undefined;
}

export const graphNodeControlButtonClassName =
  "inline-flex h-6 w-6 items-center justify-center rounded-md border border-border bg-background/80 text-muted-foreground outline-none transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card";

export function graphNodeCompactPortSummary(node: GraphNodeData) {
  const input = node.inputs?.[0];
  const output = node.outputs?.[0];

  if (input && output) {
    return `${graphNodePortSummaryLabel(input)} -> ${graphNodePortSummaryLabel(output)}`;
  }

  if (input || output) {
    return graphNodePortSummaryLabel(input ?? output);
  }

  return "No ports";
}

export function graphNodePortSummaryLabel(port: GraphNodePort | undefined) {
  if (!port) {
    return "port";
  }

  return formatGraphNodePortKind(getGraphNodePortTypeLabel(port) ?? port.badge ?? port.label);
}

export function getGraphNodePortTypeLabel(port: GraphNodePort) {
  if (!port.type) {
    return port.kind;
  }

  if (typeof port.type === "string") {
    return port.type.trim();
  }

  const label = port.type.label ?? port.type.source ?? port.type.kind;
  return typeof label === "string" ? label.trim() : port.kind;
}

export function getGraphNodePortTypeSource(port: GraphNodePort) {
  if (!port.type) {
    return undefined;
  }

  const source = typeof port.type === "string" ? port.type : (port.type.source ?? port.type.kind);
  return typeof source === "string" ? source.trim() : undefined;
}

export function getGraphNodePortLayout(node: GraphNodeData) {
  const hasInputs = (node.inputs?.length ?? 0) > 0;
  const hasOutputs = (node.outputs?.length ?? 0) > 0;

  if (hasInputs && !hasOutputs) {
    return "input-only";
  }

  if (!hasInputs && hasOutputs) {
    return "output-only";
  }

  return "duplex";
}

export function graphNodeUsesCompactVariant(node: GraphNodeData) {
  return getGraphEditorNodePresentation(node) === "compact";
}

export function getGraphNodePresentation(node: GraphNodeData): GraphEditorNodePresentation {
  return getGraphEditorNodePresentation(node);
}

export function getGraphNodeGeometry(
  node: GraphNodeData,
  options: GraphNodeLayoutOptions = {},
): GraphEditorNodeGeometry {
  return getGraphEditorNodeGeometry(node, options);
}

export function getGraphNodeSize(
  node: GraphNodeData,
  options: GraphNodeLayoutOptions = {},
): GraphNodeSize {
  return getGraphEditorNodeSize(node, options);
}

export function getGraphNodeBodyHeight(node: GraphNodeData, options: GraphNodeLayoutOptions = {}) {
  return getGraphEditorNodeBodyHeight(node, options);
}

export function getGraphNodePortCenterOffset(
  node: GraphNodeData,
  portIndex: number,
  options: GraphNodeLayoutOptions = {},
  direction?: "input" | "output",
) {
  return getGraphEditorNodePortCenterOffset(node, portIndex, options, direction);
}

export function getGraphNodeToneFromStatus(status?: string): GraphNodeData["tone"] {
  if (status === "success") {
    return "success";
  }
  if (status === "warning") {
    return "warning";
  }
  if (status === "error") {
    return "error";
  }
  if (status === "running") {
    return "info";
  }
  return "neutral";
}

type GraphNodeResolvedTone =
  | "neutral"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "violet"
  | "cyan"
  | "indigo"
  | "fuchsia"
  | "slate";

/**
 * The tone a node `tone` value draws as (#159). Status tones use the shared theme's `success`,
 * `warning`, `destructive` and `info` tokens; the hue aliases `emerald`, `amber`, `rose` and `sky`
 * resolve to those status tones. The other named hues are an explicit host choice and stay that
 * hue, drawn translucently so they read on light and dark surfaces alike.
 */
export function resolveGraphNodeTone(tone?: GraphNodeData["tone"]): GraphNodeResolvedTone {
  if (tone === "success" || tone === "emerald") {
    return "success";
  }
  if (tone === "warning" || tone === "amber") {
    return "warning";
  }
  if (tone === "error" || tone === "rose") {
    return "error";
  }
  if (tone === "info" || tone === "sky") {
    return "info";
  }
  if (
    tone === "violet" ||
    tone === "cyan" ||
    tone === "indigo" ||
    tone === "fuchsia" ||
    tone === "slate"
  ) {
    return tone;
  }
  return "neutral";
}

const graphNodeToneClasses: Record<GraphNodeResolvedTone, string> = {
  neutral: "border-border bg-muted/50",
  success: "border-success/25 bg-success/10",
  warning: "border-warning/30 bg-warning/10",
  error: "border-destructive/30 bg-destructive/10",
  info: "border-info/25 bg-info/10",
  violet: "border-violet-500/25 bg-violet-500/10",
  cyan: "border-cyan-500/25 bg-cyan-500/10",
  indigo: "border-indigo-500/25 bg-indigo-500/10",
  fuchsia: "border-fuchsia-500/25 bg-fuchsia-500/10",
  slate: "border-slate-500/25 bg-slate-500/10",
};

const graphNodeToneIndicatorClasses: Record<GraphNodeResolvedTone, string> = {
  neutral: "text-muted-foreground",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
  info: "text-info",
  violet: "text-violet-500",
  cyan: "text-cyan-500",
  indigo: "text-indigo-500",
  fuchsia: "text-fuchsia-500",
  slate: "text-slate-500",
};

/** Header surface classes of a node tone, from shared theme tokens (#159). */
export function getGraphNodeToneClasses(tone?: GraphNodeData["tone"]) {
  return graphNodeToneClasses[resolveGraphNodeTone(tone)];
}

/**
 * Color classes of a node tone's status indicator (#159). The indicator is an icon drawn in
 * `currentColor`, so its shape, not only its color, tells the states apart.
 */
export function getGraphNodeToneIndicatorClass(tone?: GraphNodeData["tone"]) {
  return graphNodeToneIndicatorClasses[resolveGraphNodeTone(tone)];
}

/**
 * The node shell's border classes when it is not selected (#159). Warning and error tint the whole
 * shell, so the state reads beyond the header; selection replaces it with the selection accent.
 */
export function getGraphNodeShellBorderClass(tone?: GraphNodeData["tone"]) {
  const resolved = resolveGraphNodeTone(tone);
  if (resolved === "error") {
    return "border-destructive/70";
  }
  if (resolved === "warning") {
    return "border-warning/80";
  }
  return "border-border";
}

export function getGraphNodeHeaderHeight(node: GraphNodeData) {
  return getGraphEditorNodeHeaderHeight(node);
}

export function getGraphNodePackageLabel(node: GraphNodeData) {
  return node.packageLabel;
}

export function graphNodeInlineTitle(node: GraphNodeData) {
  const input = node.inputs?.[0];
  const output = node.outputs?.[0];

  if (input && output) {
    return `${node.label} - ${input.label} to ${output.label}`;
  }

  return `${node.label} - ${(input ?? output)?.label ?? "port"}`;
}

/** Port types that carry no value draw in the neutral muted tone instead of a categorical color. */
const graphNodeNeutralPortTypes = new Set(["any", "never", "null", "undefined", "unknown", "void"]);

/**
 * The categorical `--chart-N` tokens port types draw from. The shared themes order their chart
 * palette by distinctness, and `--chart-9`/`--chart-10` repeat the hues of 4 and 3.
 */
const graphNodePortChartTokenCount = 8;

/**
 * The CSS color of a port's anchor (#159). An explicit `port.color` wins. Otherwise the color is a
 * CSS variable a host may define per port type, `--graph-editor-port-<type>` (the type lowercased,
 * other characters as `-`), falling back to one of the active theme's categorical `--chart-1` ..
 * `--chart-8` tokens, chosen by a stable hash of the type. Value-less types use the theme's muted
 * foreground. Graph Editor ships no domain-specific type palette, and color is never the only
 * signal: the port row also names its type.
 */
export function getGraphNodePortColor(port: GraphNodePort) {
  if (port.color) {
    return port.color;
  }

  const key = (port.kind ?? getGraphNodePortTypeLabel(port) ?? port.badge ?? port.label)
    .toLowerCase()
    .trim();
  const slug = key.replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  const fallback = graphNodeNeutralPortTypes.has(key)
    ? "var(--muted-foreground)"
    : `var(--chart-${(hashGraphNodePortType(key) % graphNodePortChartTokenCount) + 1})`;

  return slug ? `var(--graph-editor-port-${slug}, ${fallback})` : fallback;
}

/** djb2: stable across sessions, and it keeps common primitive types on distinct tokens. */
function hashGraphNodePortType(value: string) {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = (Math.imul(hash, 33) + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function formatGraphNodePortKind(value: string) {
  return value.replace(/[_-]/g, " ");
}
