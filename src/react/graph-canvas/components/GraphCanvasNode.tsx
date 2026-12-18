"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { GraphNode, getGraphNodeBodyHeight, getGraphNodeSize } from "../../nodes";
import { type GraphCanvasNodeProps, type GraphCanvasPort } from "../index-core";

export const GraphCanvasNode = React.memo(function GraphCanvasNode({
  node,
  selected,
  hidden,
  layer,
  readOnly,
  pendingConnection,
  inputsConnectable,
  showPortColumnHeaders = true,
  showNodeCategory = true,
  getNodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedNodeLayout: _minimizedNodeLayout,
  renderNodeBody,
  getNodeBodyHeight,
  renderMinimizedNodeContent,
  renderPortContent,
  getNodeMenuItems,
  nodeMenuLabel,
  renderNodeTitle,
  renderNodeActions,
  connectionTargets,
  detailLevel = "full",
  dependencyTrace,
  onNodeSelect,
  onNodeMinimizedChange,
  onStartConnection,
  onCompleteConnection,
  onInputPointerUp,
  onOutputPointerDown,
  onOutputPointerUp,
  onNodePointerDown,
  className,
  ...props
}: GraphCanvasNodeProps) {
  const nodeBodyHeight =
    renderNodeBody && getNodeBodyHeight
      ? (getNodeBodyHeight as (node: unknown) => number)
      : undefined;
  const nodeWidth = getNodeWidth as ((node: unknown) => number | undefined) | undefined;
  const layoutOptions = React.useMemo(
    () => ({
      showPortColumnHeaders,
      ...(nodeBodyHeight ? { nodeBodyHeight } : {}),
      ...(nodeWidth ? { nodeWidth } : {}),
    }),
    [nodeBodyHeight, nodeWidth, showPortColumnHeaders],
  );
  const nodeSize = getGraphNodeSize(node, layoutOptions);
  const bodyHeight = getGraphNodeBodyHeight(node, layoutOptions);
  // The canvas computes every geometry consumer from `node.minimized`, so the rendered node is
  // controlled by it too: GraphNode never collapses on its own state while edges, snapping and
  // bounds still assume the expanded geometry (#48).
  const renderedNode = React.useMemo(
    () => (node.minimized === undefined ? { ...node, minimized: false } : node),
    [node],
  );
  // Semantic zoom (#160): host content a level leaves out is not rendered at all.
  const inlineSettings = detailLevel === "full";
  const headerContent = detailLevel !== "overview";

  return (
    <div
      data-slot="workflow-builder-node"
      data-graph-node-drag="handle"
      data-node-id={node.id}
      data-detail-level={detailLevel}
      data-selected={selected ? "true" : undefined}
      data-hidden={hidden ? "true" : undefined}
      data-status={node.status}
      data-dependency-trace={dependencyTrace}
      aria-hidden={hidden ? true : undefined}
      className={cn(
        "absolute",
        !readOnly &&
          onOutputPointerDown &&
          "[&_[data-slot=workflow-node-port][data-port-direction=output]]:touch-none",
        // Dependency trace (#161): off-path nodes fade; on-path nodes get an outline whose shape
        // (dashed, or double for a root) tells them from the solid selection border, and which
        // keeps at least 2 screen pixels at any zoom.
        dependencyTrace === "dimmed" && "opacity-30",
        dependencyTrace &&
          dependencyTrace !== "dimmed" &&
          "rounded-xl outline-info [outline-offset:max(4px,calc(4px/var(--graph-canvas-zoom,1)))]",
        dependencyTrace === "root"
          ? "outline-double [outline-width:max(5px,calc(5px/var(--graph-canvas-zoom,1)))]"
          : dependencyTrace &&
              dependencyTrace !== "dimmed" &&
              "outline-dashed [outline-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))]",
        className,
      )}
      style={{
        left: node.x,
        pointerEvents: hidden ? "none" : undefined,
        top: node.y,
        visibility: hidden ? "hidden" : undefined,
        width: nodeSize.width,
        height: nodeSize.height,
        zIndex: layer,
      }}
      // The press handler receives both; it keeps one per physical press (pointer events, or
      // mouse events where pointer events never arrive).
      onPointerDown={(event) => onNodePointerDown?.(event, node)}
      onMouseDown={(event) => onNodePointerDown?.(event, node)}
      {...props}
    >
      <GraphNode
        node={renderedNode}
        selected={selected}
        readOnly={readOnly}
        inputDisabled={readOnly || !(pendingConnection || inputsConnectable)}
        outputDisabled={readOnly}
        showPortColumnHeaders={showPortColumnHeaders}
        showCategory={showNodeCategory}
        detailLevel={detailLevel}
        nodeBodyHeight={nodeBodyHeight}
        nodeWidth={nodeWidth}
        body={
          inlineSettings && renderNodeBody && bodyHeight > 0
            ? renderNodeBody({
                node,
                selected: !!selected,
                readOnly: !!readOnly,
                height: bodyHeight,
              })
            : undefined
        }
        minimizedContent={
          inlineSettings && renderMinimizedNodeContent && node.minimized
            ? renderMinimizedNodeContent({
                node,
                selected: !!selected,
                readOnly: !!readOnly,
                height: 0,
              })
            : undefined
        }
        menuItems={headerContent ? getNodeMenuItems?.(node) : undefined}
        actions={
          headerContent
            ? renderNodeActions?.({
                node,
                selected: !!selected,
                readOnly: !!readOnly,
                height: 0,
              })
            : undefined
        }
        connectionTargets={connectionTargets}
        {...(nodeMenuLabel === undefined ? {} : { menuLabel: nodeMenuLabel })}
        titleContent={
          headerContent
            ? renderNodeTitle?.({
                node,
                selected: !!selected,
                readOnly: !!readOnly,
                height: 0,
              })
            : undefined
        }
        renderPortContent={
          inlineSettings && renderPortContent
            ? (port, direction) =>
                renderPortContent({
                  node,
                  selected: !!selected,
                  readOnly: !!readOnly,
                  height: 0,
                  port: port as GraphCanvasPort,
                  direction,
                  connectionTarget: connectionTargets?.[direction]?.[port.id],
                })
            : undefined
        }
        onNodeSelect={(_, event) => {
          // With a press handler, the pointer press already owns selection; a pointer click on
          // the select button would apply it a second time (#176). Keyboard activation
          // (`detail` 0) still selects.
          if (onNodePointerDown && event.detail > 0) {
            return;
          }
          onNodeSelect?.(node);
        }}
        onMinimizedChange={
          onNodeMinimizedChange
            ? (_, minimized) => onNodeMinimizedChange(node.id, minimized)
            : undefined
        }
        onInputClick={(port) => onCompleteConnection?.(node.id, port.id)}
        onOutputClick={(port) => onStartConnection?.(node.id, port.id)}
        onInputPointerUp={(port, _, event) => onInputPointerUp?.(event, node.id, port.id)}
        onOutputPointerDown={(port, _, event) => onOutputPointerDown?.(event, node.id, port.id)}
        onOutputPointerUp={(port, _, event) => onOutputPointerUp?.(event, node.id, port.id)}
        getInputAriaLabel={(port) => `Connect to ${node.label} ${port.label}`}
        getOutputAriaLabel={(port) => `Start ${node.label} ${port.label}`}
      />
    </div>
  );
});
