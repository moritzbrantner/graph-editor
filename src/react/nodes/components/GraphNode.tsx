"use client";

import { cn } from "@moritzbrantner/ui";
import {
  CircleAlert,
  CircleCheck,
  CircleDot,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import * as React from "react";

import {
  describeGraphNodeOverview,
  getGraphNodeConnectionTargetState,
  getGraphNodeGeometry,
  getGraphNodeOverviewFontSize,
  getGraphNodePackageLabel,
  getGraphNodePortLayout,
  getGraphNodeShellBorderClass,
  getGraphNodeToneClasses,
  getGraphNodeToneIndicatorClass,
  getGraphNodeToneFromStatus,
  resolveGraphNodeTone,
  type GraphNodeData,
  type GraphNodeProps,
} from "../index-core";
import { getGraphEditorNodePortPadding } from "../../../node-metrics";
import { GraphNodeActions } from "./GraphNodeActions";
import { GraphNodeBody } from "./GraphNodeBody";
import { GraphNodeInline } from "./GraphNodeInline";
import { GraphNodeMenu } from "./GraphNodeMenu";
import { GraphNodeMinimizeButton } from "./GraphNodeMinimizeButton";
import { GraphNodeMinimizedPorts } from "./GraphNodeMinimizedPorts";
import { GraphNodePortColumn } from "./GraphNodePortColumn";

// A stable type tint is decoration, independent of status and its accessible icon.
function nodeTypeTint(type: string | undefined) {
  if (!type) return undefined;
  let hash = 0;
  for (const character of type) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  return `hsl(${hash % 360} 70% 50% / 22%)`;
}

/** Width in pixels of the node shell's border (`border`). */
const graphNodeBorderWidth = 1;

/**
 * Shared shell state styling (#49, #159). Selection is the theme's primary accent as an attached
 * border and halo; keyboard focus anywhere in the node is a separate, offset high-contrast
 * foreground outline, so either state reads without the other and neither relies on hue alone.
 * Warning and error tint the unselected border. The `group/graph-node` name lets the action
 * surface react to hover, focus and selection.
 */
const graphNodeShellStateClassName =
  // The focus outline keeps at least 2 screen pixels when a canvas zooms out (#160): the canvas
  // sets `--graph-canvas-zoom` on its viewport; elsewhere the outline is 2px.
  "group/graph-node has-[:focus-visible]:outline-solid has-[:focus-visible]:[outline-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground";
const graphNodeSelectedClassName = "border-primary ring-2 ring-primary/25";
/**
 * Selection at overview detail (#160): an attached primary halo of at least 3 screen pixels, so a
 * selected node still reads at a small zoom where a 2px ring would vanish.
 */
const graphNodeOverviewSelectedClassName =
  "border-primary [box-shadow:0_0_0_max(2px,calc(3px/var(--graph-canvas-zoom,1)))_var(--color-primary)]";

function getGraphNodeStatusIcon(tone: GraphNodeData["tone"], status: string | undefined) {
  const resolved = resolveGraphNodeTone(tone);
  if (resolved === "success") {
    return CircleCheck;
  }
  if (resolved === "warning") {
    return TriangleAlert;
  }
  if (resolved === "error") {
    return CircleAlert;
  }
  if (resolved === "info") {
    return status === "running" ? LoaderCircle : Info;
  }
  // A host-chosen hue carries no status meaning of its own.
  return CircleDot;
}

export function GraphNode({
  node,
  selected,
  readOnly = false,
  inputDisabled = false,
  outputDisabled = false,
  showPortColumnHeaders = true,
  showCategory = true,
  detailLevel = "full",
  body,
  minimizedContent,
  renderPortContent,
  titleContent,
  nodeBodyHeight,
  nodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedLayout: _minimizedLayout,
  menuItems = [],
  menuLabel = "Actions",
  actions,
  connectionTargets,
  onNodeSelect,
  onMinimizedChange,
  onMenuItemSelect,
  onInputClick,
  onOutputClick,
  onInputPointerUp,
  onOutputPointerDown,
  onOutputPointerUp,
  getInputAriaLabel,
  getOutputAriaLabel,
  className,
  style,
  ...props
}: GraphNodeProps) {
  const [uncontrolledMinimized, setUncontrolledMinimized] = React.useState(node.minimized ?? false);

  React.useEffect(() => {
    setUncontrolledMinimized(node.minimized ?? false);
  }, [node.id, node.minimized]);

  const minimized = node.minimized ?? uncontrolledMinimized;

  const resolvedNode = React.useMemo(
    () => (node.minimized === minimized ? node : { ...node, minimized }),
    [minimized, node],
  );
  const layoutOptions = React.useMemo(
    () => ({
      showPortColumnHeaders,
      ...(nodeBodyHeight ? { nodeBodyHeight } : {}),
      ...(nodeWidth ? { nodeWidth } : {}),
    }),
    [nodeBodyHeight, nodeWidth, showPortColumnHeaders],
  );
  // One deterministic geometry model drives the shell size, header, body and every anchor (#48).
  const geometry = getGraphNodeGeometry(resolvedNode, layoutOptions);
  const presentation = geometry.presentation;
  const compact = presentation === "compact";
  const collapsed = presentation === "minimized";
  // Semantic zoom (#160) leaves parts out but never changes `geometry`. Conditional parts keep
  // their place in the tree, so a focused select button survives a level change.
  const overview = detailLevel === "overview";
  const inlineSettings = detailLevel === "full";
  const bodyHeight = body ? geometry.bodyHeight : 0;
  const selectedClassName = overview
    ? graphNodeOverviewSelectedClassName
    : graphNodeSelectedClassName;
  // Overview text may grow up to most of a one-line node, or a share of a taller one.
  const overviewMaxFontSize = geometry.height * (presentation === "default" ? 0.4 : 0.65);
  // A controlled `minimized` without a handler cannot change, so it shows no control.
  const minimizable = node.minimized === undefined || onMinimizedChange !== undefined;
  // An idle status carries no information, so it draws no indicator (#49).
  const statusTone = resolvedNode.tone ?? getGraphNodeToneFromStatus(resolvedNode.status);
  const tint =
    statusTone === "neutral" && !resolvedNode.tone
      ? nodeTypeTint(resolvedNode.kind ?? resolvedNode.category)
      : undefined;
  const StatusIcon = getGraphNodeStatusIcon(statusTone, resolvedNode.status);
  const chip = showCategory
    ? (resolvedNode.eyebrow ?? resolvedNode.category ?? resolvedNode.kind)
    : resolvedNode.eyebrow;
  const portLayout = getGraphNodePortLayout(resolvedNode);
  const connectionTargetState = getGraphNodeConnectionTargetState(connectionTargets);
  // One action surface, rendered only when it has something to offer (#49).
  const hasActions =
    (actions !== undefined && actions !== null && actions !== false) ||
    menuItems.length > 0 ||
    onMenuItemSelect !== undefined;

  const changeMinimized = (nextMinimized: boolean) => {
    if (node.minimized === undefined) {
      setUncontrolledMinimized(nextMinimized);
    }
    onMinimizedChange?.(resolvedNode, nextMinimized);
  };

  if (compact) {
    return (
      <div
        data-slot="workflow-node"
        data-graph-node-drag="handle"
        data-compact="true"
        data-presentation="compact"
        data-detail-level={detailLevel}
        data-selected={selected ? "true" : undefined}
        data-connection-target={connectionTargetState}
        data-status={resolvedNode.status}
        className={cn(
          "relative overflow-visible rounded-lg border bg-card text-left text-card-foreground shadow-sm transition-colors",
          // Drag surfaces take touch drags and never start text selection (#46).
          !readOnly && "touch-none select-none",
          graphNodeShellStateClassName,
          selected ? selectedClassName : getGraphNodeShellBorderClass(statusTone),
          className,
        )}
        style={{ width: geometry.width, height: geometry.height, ...style }}
        {...props}
      >
        <GraphNodeInline
          node={resolvedNode}
          overview={overview}
          overviewMaxFontSize={overviewMaxFontSize}
          onNodeSelect={onNodeSelect}
        />
        {overview ? null : (
          <GraphNodeMinimizedPorts
            node={resolvedNode}
            geometry={geometry}
            slot="workflow-node-compact-ports"
            inputDisabled={inputDisabled}
            outputDisabled={outputDisabled || readOnly}
            onInputClick={onInputClick}
            onOutputClick={onOutputClick}
            onInputPointerUp={onInputPointerUp}
            onOutputPointerDown={onOutputPointerDown}
            onOutputPointerUp={onOutputPointerUp}
            getInputAriaLabel={getInputAriaLabel}
            getOutputAriaLabel={getOutputAriaLabel}
            connectionTargets={connectionTargets}
          />
        )}
      </div>
    );
  }

  return (
    <div
      data-slot="workflow-node"
      data-graph-node-drag="handle"
      data-minimized={collapsed ? "true" : undefined}
      data-presentation={presentation}
      data-detail-level={detailLevel}
      data-selected={selected ? "true" : undefined}
      data-connection-target={connectionTargetState}
      data-status={resolvedNode.status}
      // Kept for consumers that read it; minimized nodes have only the one-line layout (#48).
      data-minimized-layout={collapsed ? "inline" : undefined}
      className={cn(
        "relative flex overflow-visible rounded-lg border bg-card text-left text-card-foreground shadow-sm transition-colors",
        collapsed ? "flex-row items-stretch" : "flex-col",
        graphNodeShellStateClassName,
        selected ? selectedClassName : getGraphNodeShellBorderClass(statusTone),
        className,
      )}
      style={{ width: geometry.width, height: geometry.height, ...style }}
      {...props}
    >
      <div
        data-slot="workflow-node-header"
        data-graph-node-drag="handle"
        className={cn(
          "shrink-0 overflow-hidden",
          // Drag surfaces take touch drags and never start text selection (#46).
          !readOnly && "touch-none select-none",
          collapsed
            ? "relative z-10 flex min-w-0 flex-1 items-center rounded-lg px-2 py-1"
            : overview
              ? // The header fills the overview node, so its tone reads at any zoom.
                "flex min-h-0 flex-1 items-center rounded-lg px-2 py-1"
              : "rounded-t-lg border-b px-2 py-1",
          getGraphNodeToneClasses(statusTone),
        )}
        style={{
          backgroundColor: tint,
          // Include the shell border in the modelled header height.
          height: collapsed || overview ? undefined : geometry.headerHeight - graphNodeBorderWidth,
        }}
      >
        <div
          className={cn(
            "flex justify-between gap-1",
            collapsed || overview ? "w-full min-w-0 items-center" : "items-center",
          )}
        >
          {titleContent !== undefined && !overview ? (
            <div
              data-slot="graph-node-title"
              data-graph-node-drag="none"
              className="min-w-0 flex-1 select-text"
            >
              {titleContent}
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <button
                type="button"
                data-slot="workflow-node-select"
                data-graph-node-drag="handle"
                aria-label={resolvedNode.label}
                // At overview the ports and status are no longer drawn; they stay announced.
                aria-description={overview ? describeGraphNodeOverview(resolvedNode) : undefined}
                className="block w-full min-w-0 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                onClick={(event) => {
                  event.stopPropagation();
                  onNodeSelect?.(resolvedNode, event);
                }}
              >
                <div
                  className="truncate text-sm font-semibold text-card-foreground"
                  style={
                    overview
                      ? {
                          fontSize: getGraphNodeOverviewFontSize(overviewMaxFontSize),
                          lineHeight: 1.2,
                        }
                      : undefined
                  }
                >
                  {resolvedNode.label}
                </div>
              </button>
              {/* Outside the button, so its accessible name stays the node label. */}
              {getGraphNodePackageLabel(resolvedNode) && !collapsed && !overview ? (
                <div className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                  {getGraphNodePackageLabel(resolvedNode)}
                </div>
              ) : null}
            </div>
          )}
          {minimizable && !overview ? (
            <GraphNodeMinimizeButton
              node={resolvedNode}
              minimized={collapsed}
              onMinimizedChange={changeMinimized}
            />
          ) : null}
          {collapsed && minimizedContent && inlineSettings ? (
            <div
              data-slot="graph-node-minimized-content"
              data-graph-node-drag="none"
              className="min-w-0 shrink-0 select-text"
            >
              {minimizedContent}
            </div>
          ) : null}
          <div className="mt-0.5 flex shrink-0 items-center gap-1.5">
            {/* Contextual actions sit inward of the persistent category and status. */}
            {hasActions && !overview ? (
              <GraphNodeActions>
                {actions}
                <GraphNodeMenu
                  node={resolvedNode}
                  items={menuItems}
                  label={menuLabel}
                  onItemSelect={onMenuItemSelect}
                />
              </GraphNodeActions>
            ) : null}
            {chip && !collapsed && !overview ? (
              <span
                data-slot="graph-node-category"
                className="rounded bg-background/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground"
              >
                {chip}
              </span>
            ) : null}
            {statusTone !== "neutral" ? (
              <StatusIcon
                aria-hidden="true"
                data-slot="graph-node-status-dot"
                data-tone={statusTone}
                strokeWidth={2.5}
                className={cn(
                  "block size-3.5 shrink-0",
                  getGraphNodeToneIndicatorClass(statusTone),
                )}
                style={
                  overview
                    ? {
                        width: getGraphNodeOverviewFontSize(overviewMaxFontSize, 14),
                        height: getGraphNodeOverviewFontSize(overviewMaxFontSize, 14),
                      }
                    : undefined
                }
              />
            ) : null}
          </div>
        </div>
        {resolvedNode.description && !collapsed && !overview ? (
          <p className="mt-2 line-clamp-4 text-xs leading-5 text-muted-foreground">
            {resolvedNode.description}
          </p>
        ) : null}
      </div>
      {collapsed || overview ? null : inlineSettings ? (
        body && bodyHeight > 0 ? (
          <GraphNodeBody height={bodyHeight}>{body}</GraphNodeBody>
        ) : null
      ) : geometry.bodyHeight > 0 ? (
        // Inline settings are left out at `labels`; their reserved space keeps the ports in place.
        <GraphNodeBody
          height={geometry.bodyHeight}
          aria-hidden="true"
          data-detail-placeholder="true"
          className="bg-muted/30"
        />
      ) : null}
      {overview ? null : collapsed ? (
        <GraphNodeMinimizedPorts
          node={resolvedNode}
          geometry={geometry}
          inputDisabled={inputDisabled}
          outputDisabled={outputDisabled || readOnly}
          onInputClick={onInputClick}
          onOutputClick={onOutputClick}
          onInputPointerUp={onInputPointerUp}
          onOutputPointerDown={onOutputPointerDown}
          onOutputPointerUp={onOutputPointerUp}
          getInputAriaLabel={getInputAriaLabel}
          getOutputAriaLabel={getOutputAriaLabel}
          connectionTargets={connectionTargets}
        />
      ) : (
        <div
          data-slot="workflow-node-ports"
          data-graph-node-drag="handle"
          data-port-layout={portLayout}
          style={{ paddingBlock: getGraphEditorNodePortPadding(layoutOptions) / 2 }}
          className={cn(
            "grid min-h-0 flex-1 gap-2 px-0 text-xs",
            !readOnly && "touch-none select-none",
            portLayout === "duplex" ? "grid-cols-2" : "grid-cols-1",
            // Give composed controls room while keeping the sockets at the outer edges.
            portLayout === "duplex" &&
              !showPortColumnHeaders &&
              "has-[>div:first-child_[data-slot=graph-node-port-content]]:grid-cols-[3fr_2fr] has-[>div:last-child_[data-slot=graph-node-port-content]]:grid-cols-[2fr_3fr] has-[>div:first-child:has([data-slot=graph-node-port-content])+div:has([data-slot=graph-node-port-content])]:grid-cols-2",
          )}
        >
          {portLayout !== "output-only" ? (
            <GraphNodePortColumn
              title="Inputs"
              direction="input"
              node={resolvedNode}
              ports={resolvedNode.inputs ?? []}
              disabled={inputDisabled}
              showHeader={showPortColumnHeaders}
              renderPortContent={inlineSettings ? renderPortContent : undefined}
              onClick={onInputClick}
              onPointerUp={onInputPointerUp}
              getAriaLabel={getInputAriaLabel}
              connectionTargets={connectionTargets?.input}
            />
          ) : null}
          {portLayout !== "input-only" ? (
            <GraphNodePortColumn
              title="Outputs"
              direction="output"
              node={resolvedNode}
              ports={resolvedNode.outputs ?? []}
              disabled={outputDisabled || readOnly}
              showHeader={showPortColumnHeaders}
              renderPortContent={inlineSettings ? renderPortContent : undefined}
              onClick={onOutputClick}
              onPointerDown={onOutputPointerDown}
              onPointerUp={onOutputPointerUp}
              getAriaLabel={getOutputAriaLabel}
              connectionTargets={connectionTargets?.output}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
