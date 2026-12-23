"use client";

import { isEditorEditableTarget, matchesEditorHotkey } from "@moenarch/editor-core/hotkeys";
import * as React from "react";

import {
  validateGraphEditorConnection,
  type GraphEditorConnectionInput,
  type GraphEditorConnectionValidationOptions,
  type GraphEditorConnectionValidity,
  type GraphEditorDocument,
  type GraphEditorEdge,
  type GraphEditorGroup,
  type GraphEditorViewport,
  followGraphEditorAttachmentsToNodes,
} from "../../../core";
import {
  graphEditorDefaultHotkeys,
  type GraphEditorHotkeyId,
  type GraphEditorHotkeyMap,
} from "../../../hotkeys";
import {
  createGraphEditorAddEdgeOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorWireTieOperation,
} from "../../../operations";
import {
  GraphCanvas,
  type GraphCanvasConnection,
  type GraphCanvasConnectionDrop,
  type GraphCanvasConnectionRejection,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
} from "../../graph-canvas";
import { isGraphCanvasAnnotationKeyboardEvent } from "../../graph-canvas/annotations";
import {
  getGraphCanvasKeyboardNudgeDelta,
  nudgeGraphCanvasNodes,
} from "../../graph-canvas/keyboard";
import type { GraphCanvasKeyboardDirection } from "../../graph-canvas/types";
import { isGraphCanvasChromeTarget } from "../../graph-canvas/node-finder";
import { isGraphCanvasWireTieKeyboardEvent } from "../../graph-canvas/wire-ties";
import type {
  GraphWorkbenchCommitOptions,
  GraphWorkbenchController,
  GraphWorkbenchProps,
} from "../index-core";
import { createGraphWorkbenchConnectionValidationOptions } from "../index-core";
import { GraphWorkbenchContextPad } from "./GraphWorkbenchContextPad";

export function GraphWorkbenchCanvas<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>({
  controller,
  hotkeys = graphEditorDefaultHotkeys,
  showMiniMap = true,
  onViewportChange,
  connectionValidationOptions,
  createEdge,
  connectDocument,
  onConnectionReject,
  getConnectionRejectionMessage,
  renderContextPad,
  renderCanvasOverlay,
  onCanvasContextMenuCapture,
  onCanvasDoubleClickCapture,
  onConnectionDrop,
  getNodeDropOnEdge,
  onNodeDropOnEdge,
  getEdgeMenuItems,
  getGroupMenuItems,
  groupMenuLabel,
  renderGroupTitle,
  surfaceGestures,
  semanticZoom,
  nodeFinder,
}: {
  controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
  hotkeys?: GraphEditorHotkeyMap;
  showMiniMap?: boolean;
  onViewportChange?: (viewport: GraphEditorViewport) => void;
  connectionValidationOptions?: GraphEditorConnectionValidationOptions<
    TNodeData,
    TEdgeData,
    TPortType
  >;
  createEdge?: (
    connection: GraphEditorConnectionInput,
    context: {
      document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
      validity: GraphEditorConnectionValidity;
    },
  ) => GraphEditorEdge<TEdgeData>;
  connectDocument?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    connection: GraphEditorConnectionInput,
    validity: GraphEditorConnectionValidity,
  ) => {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    edge?: GraphEditorEdge<TEdgeData>;
    connected: boolean;
  };
  onConnectionReject?: (rejection: GraphCanvasConnectionRejection) => void;
  getConnectionRejectionMessage?: (
    rejection: Omit<GraphCanvasConnectionRejection, "message">,
  ) => string;
  renderContextPad?: (
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => React.ReactNode;
  renderCanvasOverlay?: (
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
    context: { containerRef: React.RefObject<HTMLDivElement | null> },
  ) => React.ReactNode;
  onCanvasContextMenuCapture?: (
    event: React.MouseEvent<HTMLDivElement>,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => void;
  onCanvasDoubleClickCapture?: (
    event: React.MouseEvent<HTMLDivElement>,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => void;
  onConnectionDrop?: (
    drop: GraphCanvasConnectionDrop,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => boolean | void;
} & Pick<
  GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>,
  | "getNodeDropOnEdge"
  | "onNodeDropOnEdge"
  | "getEdgeMenuItems"
  | "getGroupMenuItems"
  | "groupMenuLabel"
  | "renderGroupTitle"
  | "surfaceGestures"
  | "semanticZoom"
  | "nodeFinder"
>) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasNodes = controller.document.nodes as unknown as GraphCanvasNodeData[];
  const canvasEdges = controller.document.edges as unknown as GraphCanvasEdge[];
  const canvasGroups = (controller.document.groups ?? []) as unknown as React.ComponentProps<
    typeof GraphCanvas
  >["groups"];

  const updateCanvasNodes = (
    nodes: GraphCanvasNodeData[],
    options: GraphWorkbenchCommitOptions,
  ) => {
    const nextNodes = nodes as unknown as GraphEditorDocument<
      TNodeData,
      TEdgeData,
      TPortType
    >["nodes"];
    // A wire tie whose whole bundle moves together (a group or multi-node drag) moves with it, and
    // a note attached to a moved node or group follows it (#218).
    controller.actions.updateDocument(
      followGraphEditorAttachmentsToNodes(
        { ...controller.document, nodes: nextNodes },
        controller.document.nodes,
      ),
      options,
    );
  };
  const updateCanvasEdges = (edges: GraphCanvasEdge[]) => {
    controller.actions.updateDocument({
      ...controller.document,
      edges: edges as unknown as GraphEditorDocument<TNodeData, TEdgeData, TPortType>["edges"],
    });
  };

  const handleConfiguredKeyDownCapture = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      isEditorEditableTarget(event.target) ||
      isGraphCanvasWireTieKeyboardEvent(event) ||
      // A focused note owns its arrows, Enter and Delete (#218).
      isGraphCanvasAnnotationKeyboardEvent(event) ||
      // The node finder and the trace bar (#161) own their keys.
      isGraphCanvasChromeTarget(event.target) ||
      // A portaled menu (node or Edge actions) owns its keys; Delete there deletes nothing.
      !(event.target instanceof Node && event.currentTarget.contains(event.target))
    ) {
      // A focused wire tie owns its arrows and Delete (#83); the selection is not moved or deleted.
      return;
    }

    const nativeEvent = event.nativeEvent;
    if (matchesConfiguredHotkey(nativeEvent, "selection.clear", hotkeys)) {
      return;
    }

    const fineMoveDirection = getConfiguredDirection(nativeEvent, "move-fine", hotkeys);
    if (fineMoveDirection) {
      consumeKeyboardEvent(event);
      if (!controller.readOnly) {
        moveSelection(fineMoveDirection, 1);
      }
      return;
    }

    const moveDirection = getConfiguredDirection(nativeEvent, "move", hotkeys);
    if (moveDirection) {
      consumeKeyboardEvent(event);
      if (!controller.readOnly) {
        moveSelection(moveDirection, 10);
      }
      return;
    }

    if (getConfiguredDirection(nativeEvent, "navigate", hotkeys)) {
      // GraphCanvas owns directional navigation through its spatial index; it receives the
      // configured bindings via `getKeyboardNavigationDirection`.
      return;
    }

    if (matchesConfiguredHotkey(nativeEvent, "delete", hotkeys)) {
      consumeKeyboardEvent(event);
      controller.actions.deleteSelection();
      return;
    }

    const command = controller.commands.find((candidate) => {
      if (candidate.disabled) {
        return false;
      }
      const commandHotkeys = hotkeys[candidate.id as GraphEditorHotkeyId];
      return commandHotkeys?.some((hotkey) => matchesEditorHotkey(nativeEvent, hotkey)) ?? false;
    });
    if (command) {
      consumeKeyboardEvent(event);
      void controller.actions.runCommand(command.id);
      return;
    }

    if (isLegacyGraphCanvasKeyboardEvent(nativeEvent)) {
      consumeKeyboardEvent(event);
    }
  };

  const moveSelection = (direction: GraphCanvasKeyboardDirection, distance: number) => {
    const delta = getGraphCanvasKeyboardNudgeDelta(direction, distance);
    // A selected group, collapsed or not (#162), moves with all its members.
    const groupIds = new Set(controller.selection.groupIds ?? []);
    const nodeIds = new Set(controller.selection.nodeIds);
    for (const group of controller.document.groups ?? []) {
      if (groupIds.has(group.id)) {
        group.nodeIds.forEach((nodeId) => nodeIds.add(nodeId));
      }
    }
    const nextNodes = nudgeGraphCanvasNodes(canvasNodes, [...nodeIds], delta, new Set());
    if (nextNodes !== canvasNodes) {
      updateCanvasNodes(nextNodes, {});
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-0"
      onKeyDownCapture={handleConfiguredKeyDownCapture}
      onContextMenuCapture={(event) => onCanvasContextMenuCapture?.(event, controller)}
      onDoubleClickCapture={(event) => onCanvasDoubleClickCapture?.(event, controller)}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("application/x-graph-workbench-template")) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }
      }}
      onDrop={(event) => {
        const templateId = event.dataTransfer.getData("application/x-graph-workbench-template");
        const template = controller.palette.items.find((item) => item.id === templateId);
        if (!template) {
          return;
        }

        event.preventDefault();
        const surface = (event.target as HTMLElement | null)?.closest<HTMLElement>(
          "[data-slot='workflow-builder-surface']",
        );
        const surfaceRect = surface?.getBoundingClientRect();
        const viewport = controller.document.viewport ?? { x: 0, y: 0, zoom: 1 };
        const fallback = { x: 80, y: 80 };
        const position = surfaceRect
          ? {
              x: Math.round((event.clientX - surfaceRect.left - viewport.x) / viewport.zoom),
              y: Math.round((event.clientY - surfaceRect.top - viewport.y) / viewport.zoom),
            }
          : fallback;

        controller.actions.addTemplateNode(template, position);
      }}
    >
      <GraphCanvas
        className="h-full"
        surfaceHeight="100%"
        nodes={canvasNodes}
        edges={canvasEdges}
        groups={canvasGroups}
        onGroupCollapsedChange={(groupId, collapsed) =>
          controller.actions.setGroupsCollapsed([groupId], collapsed)
        }
        wireTies={controller.document.wireTies}
        onWireTiesChange={(_wireTies, change) =>
          controller.dispatch(
            createGraphEditorWireTieOperation<TNodeData, TEdgeData, TPortType>(change),
          )
        }
        wireTieMode={controller.view.wireTieMode}
        onWireTieModeChange={controller.view.setWireTieMode}
        annotations={controller.document.annotations}
        enableAnnotations={controller.view.annotationsEnabled}
        onAnnotationsChange={(_annotations, change) => controller.actions.changeAnnotations(change)}
        editingAnnotationId={controller.view.editingAnnotationId}
        onEditingAnnotationIdChange={controller.view.setEditingAnnotationId}
        readOnly={controller.readOnly}
        selectedNodeIds={controller.selection.nodeIds}
        selectedEdgeIds={controller.selection.edgeIds}
        selectedGroupIds={controller.selection.groupIds ?? []}
        getNodeDragGroupIds={(nodeId) => {
          const group = (controller.document.groups ?? []).find((candidate) =>
            candidate.nodeIds.includes(nodeId),
          );
          return group?.nodeIds ?? [nodeId];
        }}
        onNodePointerSelect={(nodeId) => {
          const group = (controller.document.groups ?? []).find((candidate) =>
            candidate.nodeIds.includes(nodeId),
          );
          return group ? { type: "group", id: group.id } : undefined;
        }}
        isCancelKeyboardEvent={(event) =>
          matchesConfiguredHotkey(event.nativeEvent, "selection.clear", hotkeys)
        }
        getKeyboardNavigationDirection={(event) =>
          getConfiguredDirection(event.nativeEvent, "navigate", hotkeys)
        }
        showMiniMap={showMiniMap}
        surfaceGestures={surfaceGestures}
        semanticZoom={semanticZoom}
        nodeFinder={nodeFinder}
        nodeFinderOpen={controller.view.nodeFinderOpen}
        onNodeFinderOpenChange={controller.view.setNodeFinderOpen}
        dependencyTrace={controller.view.dependencyTrace}
        onDependencyTraceChange={controller.view.setDependencyTrace}
        showToolbar={false}
        showPortColumnHeaders={false}
        viewport={controller.document.viewport}
        viewportControlRef={controller.view.viewportControlRef}
        minZoom={controller.view.minZoom}
        maxZoom={controller.view.maxZoom}
        onViewportChange={(viewport) => {
          // Only the viewport changes, so a selection or edit made earlier in the same event, such
          // as selecting a found node before bringing it into view, is kept (#208).
          controller.dispatch(
            createGraphEditorUpdateViewportOperation<TNodeData, TEdgeData, TPortType>(viewport, {
              history: false,
            }),
          );
          onViewportChange?.(viewport);
        }}
        onNodesChange={(nodes) => updateCanvasNodes(nodes, { history: false, drag: "move" })}
        onNodesChangeEnd={(nodes) => updateCanvasNodes(nodes, { drag: "end" })}
        onEdgesChange={updateCanvasEdges}
        isConnectionValid={(connection) =>
          validateGraphEditorConnection(
            controller.document,
            connection,
            createGraphWorkbenchConnectionValidationOptions(connectionValidationOptions, {
              ignoreEdgeId: connection.ignoreEdgeId,
            }),
          )
        }
        onConnectionCreate={(connection: GraphCanvasConnection) => {
          if (connectDocument) {
            const validity = validateGraphEditorConnection(
              controller.document,
              connection,
              createGraphWorkbenchConnectionValidationOptions(connectionValidationOptions),
            );
            const result = connectDocument(controller.document, connection, validity);
            if (!result.connected) {
              return false;
            }
            controller.actions.updateDocument(result.document, {
              selectionAfter: result.edge
                ? {
                    nodeIds: [],
                    edgeIds: [result.edge.id],
                    primary: { type: "edge", id: result.edge.id },
                  }
                : { nodeIds: [], edgeIds: [] },
            });
            return true;
          }

          controller.dispatch(
            createGraphEditorAddEdgeOperation<TNodeData, TEdgeData, TPortType>({
              connection,
              validationOptions: createGraphWorkbenchConnectionValidationOptions(
                connectionValidationOptions,
              ),
              createEdge: createEdge
                ? (nextConnection, context) =>
                    createEdge(nextConnection, {
                      document: context.document,
                      validity: context.validity,
                    })
                : undefined,
              selectionAfter: { nodeIds: [], edgeIds: [] },
            }),
          );
          return true;
        }}
        onConnectionRewire={(edge, connection) => {
          controller.dispatch(
            createGraphEditorUpdateEdgeOperation<TNodeData, TEdgeData, TPortType>(
              edge.id,
              connection,
              {
                selectionAfter: {
                  nodeIds: [],
                  edgeIds: [edge.id],
                  primary: { type: "edge", id: edge.id },
                },
              },
            ),
          );
          return true;
        }}
        onConnectionReject={onConnectionReject}
        onConnectionDrop={onConnectionDrop && ((drop) => onConnectionDrop(drop, controller))}
        getNodeDropOnEdge={getNodeDropOnEdge && ((input) => getNodeDropOnEdge(input, controller))}
        onNodeDropOnEdge={onNodeDropOnEdge && ((drop) => onNodeDropOnEdge(drop, controller))}
        getEdgeMenuItems={getEdgeMenuItems && ((edge) => getEdgeMenuItems(edge, controller))}
        // The canvas groups are the document's own group objects (`canvasGroups`).
        getGroupMenuItems={
          getGroupMenuItems && ((group) => getGroupMenuItems(group as GraphEditorGroup, controller))
        }
        groupMenuLabel={groupMenuLabel}
        renderGroupTitle={
          renderGroupTitle &&
          ((context) =>
            renderGroupTitle({ ...context, group: context.group as GraphEditorGroup }, controller))
        }
        getConnectionRejectionMessage={getConnectionRejectionMessage}
        onConnectionDelete={(edge) => {
          controller.dispatch(
            createGraphEditorRemoveSelectionOperation<TNodeData, TEdgeData, TPortType>({
              nodeIds: [],
              edgeIds: [edge.id],
              primary: { type: "edge", id: edge.id },
            }),
          );
        }}
        onSelectionStateChange={controller.actions.setSelection}
      />
      {renderContextPad ? (
        renderContextPad(controller)
      ) : (
        <GraphWorkbenchContextPad controller={controller} />
      )}
      {renderCanvasOverlay?.(controller, { containerRef })}
    </div>
  );
}

const graphCanvasDirections = ["up", "right", "down", "left"] as const;

function getConfiguredDirection(
  event: KeyboardEvent,
  action: "navigate" | "move" | "move-fine",
  hotkeys: GraphEditorHotkeyMap,
): GraphCanvasKeyboardDirection | null {
  return (
    graphCanvasDirections.find((direction) =>
      hotkeys[`${action}.${direction}`].some((hotkey) => matchesEditorHotkey(event, hotkey)),
    ) ?? null
  );
}

function matchesConfiguredHotkey(
  event: KeyboardEvent,
  id: GraphEditorHotkeyId,
  hotkeys: GraphEditorHotkeyMap,
) {
  return hotkeys[id].some((hotkey) => matchesEditorHotkey(event, hotkey));
}

function consumeKeyboardEvent(event: React.KeyboardEvent<HTMLDivElement>) {
  event.preventDefault();
  event.stopPropagation();
}

function isLegacyGraphCanvasKeyboardEvent(event: KeyboardEvent) {
  if (event.key === "Delete" || event.key === "Backspace" || event.key === "Escape") {
    return true;
  }
  if (!graphCanvasDirections.some((direction) => event.key === `Arrow${capitalize(direction)}`)) {
    return false;
  }

  if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
    return true;
  }

  return !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
