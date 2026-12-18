"use client";

import {
  ArrowLeftFromLineIcon,
  ArrowRightFromLineIcon,
  ChevronsDownUpIcon,
  CopyIcon,
  GroupIcon,
  PlusIcon,
  Rows3Icon,
  StickyNoteIcon,
  Trash2Icon,
} from "lucide-react";
import * as React from "react";

import { updateGraphEditorNode } from "../../../core";
import { getGraphEditorNodeSize } from "../../../node-metrics";
import { clampGraphOverlayPosition } from "../../overlay-position";
import type { GraphWorkbenchController } from "../index-core";
import {
  getGraphWorkbenchContextPadPosition,
  getInitialGraphWorkbenchContextPadContainerSize,
  graphWorkbenchContextPadFallbackSize,
  updateGraphWorkbenchMeasuredSize,
} from "../index-core";
import { GraphWorkbenchCommandButton } from "./GraphWorkbenchCommandButton";
import { GraphWorkbenchAlignMenu } from "./GraphWorkbenchAlignMenu";
import { GraphWorkbenchIconButton } from "./GraphWorkbenchIconButton";

export function GraphWorkbenchContextPad<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>({ controller }: { controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType> }) {
  const padRef = React.useRef<HTMLDivElement>(null);
  const [padSize, setPadSize] = React.useState(graphWorkbenchContextPadFallbackSize);
  const [containerSize, setContainerSize] = React.useState(() =>
    getInitialGraphWorkbenchContextPadContainerSize(),
  );
  const node = controller.selectedNode;

  React.useLayoutEffect(() => {
    const pad = padRef.current;
    if (!pad) {
      return;
    }

    const container = pad.offsetParent instanceof HTMLElement ? pad.offsetParent : null;
    const measure = () => {
      const padRect = pad.getBoundingClientRect();
      const containerRect = container?.getBoundingClientRect();
      setPadSize((current) =>
        updateGraphWorkbenchMeasuredSize(current, {
          width: padRect.width || graphWorkbenchContextPadFallbackSize.width,
          height: padRect.height || graphWorkbenchContextPadFallbackSize.height,
        }),
      );
      if (containerRect) {
        setContainerSize((current) =>
          updateGraphWorkbenchMeasuredSize(current, {
            width: containerRect.width,
            height: containerRect.height,
          }),
        );
      }
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(pad);
    if (container) {
      resizeObserver.observe(container);
    }

    return () => resizeObserver.disconnect();
  }, [node?.id]);

  if (!node) {
    return null;
  }
  // The pad offers alignment only while the selection has something to align (#217).
  const canAlign = controller.commands.some(
    (command) => command.id === "align-left" && !command.disabled,
  );

  const viewport = controller.document.viewport ?? { x: 0, y: 0, zoom: 1 };
  const nodeSize = getGraphEditorNodeSize(node);
  const parent = padRef.current?.offsetParent;
  const position = getGraphWorkbenchContextPadPosition({
    node: { x: node.x, y: node.y },
    nodeSize,
    viewport,
    padSize,
    containerSize,
  });
  const clampedPosition = clampGraphOverlayPosition(
    { x: position.left, y: position.top },
    parent instanceof HTMLElement ? parent : null,
    padRef.current,
    padSize,
  );
  const style: React.CSSProperties = { left: clampedPosition.x, top: clampedPosition.y };

  return (
    <div
      ref={padRef}
      data-slot="graph-workbench-context-pad"
      className="absolute z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1 rounded-md border bg-popover p-1 text-popover-foreground shadow-sm"
      style={style}
    >
      <GraphWorkbenchIconButton
        label="Append node"
        disabled={controller.readOnly || controller.palette.filteredItems.length === 0}
        onClick={() => controller.actions.appendTemplateNode(undefined, node.id)}
      >
        <PlusIcon />
      </GraphWorkbenchIconButton>
      <GraphWorkbenchCommandButton controller={controller} commandId="duplicate">
        <CopyIcon />
      </GraphWorkbenchCommandButton>
      <GraphWorkbenchIconButton
        label={node.minimized ? "Expand node" : "Minimize node"}
        disabled={controller.readOnly}
        onClick={() =>
          controller.actions.updateDocument(
            updateGraphEditorNode(controller.document, node.id, { minimized: !node.minimized }),
          )
        }
      >
        <Rows3Icon />
      </GraphWorkbenchIconButton>
      <GraphWorkbenchCommandButton controller={controller} commandId="group-selection">
        <GroupIcon />
      </GraphWorkbenchCommandButton>
      {controller.view.annotationsEnabled ? (
        // A note added from the pad is attached to this node (#218).
        <GraphWorkbenchCommandButton controller={controller} commandId="add-note">
          <StickyNoteIcon />
        </GraphWorkbenchCommandButton>
      ) : null}
      <GraphWorkbenchCommandButton controller={controller} commandId="trace-upstream">
        <ArrowLeftFromLineIcon />
      </GraphWorkbenchCommandButton>
      <GraphWorkbenchCommandButton controller={controller} commandId="trace-downstream">
        <ArrowRightFromLineIcon />
      </GraphWorkbenchCommandButton>
      <GraphWorkbenchCommandButton controller={controller} commandId="collapse-groups">
        <ChevronsDownUpIcon />
      </GraphWorkbenchCommandButton>
      {canAlign ? <GraphWorkbenchAlignMenu controller={controller} variant="pad" /> : null}
      <GraphWorkbenchCommandButton controller={controller} commandId="delete">
        <Trash2Icon />
      </GraphWorkbenchCommandButton>
    </div>
  );
}
