"use client";

import {
  Badge,
  EditorToolbar,
  EditorToolbarButton,
  EditorToolbarGroup,
  Separator,
  cn,
} from "@moritzbrantner/ui";
import {
  ArrowLeftFromLineIcon,
  ArrowRightFromLineIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  ClipboardPasteIcon,
  CopyIcon,
  DownloadIcon,
  FileUpIcon,
  GroupIcon,
  MapIcon,
  Maximize2Icon,
  MinusIcon,
  NetworkIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PlusIcon,
  Redo2Icon,
  Rows3Icon,
  SearchIcon,
  StickyNoteIcon,
  Trash2Icon,
  Undo2Icon,
  WorkflowIcon,
  XIcon,
  CableIcon,
  SplineIcon,
  UnlinkIcon,
} from "lucide-react";
import * as React from "react";

import type { GraphWorkbenchCommandId } from "../../workbench-commands";
import { graphWorkbenchJsonFileAccept } from "../document-helpers";
import type { GraphWorkbenchController } from "../index-core";
import { GraphWorkbenchAlignMenu } from "./GraphWorkbenchAlignMenu";
import { GraphWorkbenchIconButton } from "./GraphWorkbenchIconButton";

/** Pane element ids supplied by `GraphWorkbench`, so pane toggles can name what they control. */
export const GraphWorkbenchPaneIdsContext = React.createContext<{
  palette: string;
  inspector: string;
  /** `overlay` while panes are drawers in a narrow container. */
  presentation: "docked" | "overlay";
} | null>(null);

export function GraphWorkbenchToolbar<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>({ controller }: { controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType> }) {
  const importInputRef = React.useRef<HTMLInputElement>(null);
  const paneIds = React.useContext(GraphWorkbenchPaneIdsContext);
  // The one scrollable row of a narrow container starts with what shows without scrolling: the
  // panes, which have no rail there, and Fit view and zoom, which touch has no gesture for.
  const narrow = paneIds?.presentation === "overlay";
  const zoom = controller.document.viewport?.zoom ?? 1;
  const actionError = controller.status.actionError;
  const commandButton = (commandId: GraphWorkbenchCommandId, icon: React.ReactNode) => {
    const command = controller.commands.find((candidate) => candidate.id === commandId);
    return (
      <EditorToolbarButton
        label={String(command?.label ?? commandId)}
        icon={icon}
        shortcut={command?.shortcut}
        aria-keyshortcuts={command?.keyShortcuts}
        disabled={command?.disabled}
        onClick={() => void command?.run()}
      />
    );
  };
  // A pressed trace button clears its trace even after the selection moved on (#161).
  const traceButton = (direction: "upstream" | "downstream", icon: React.ReactNode) => {
    const commandId = direction === "upstream" ? "trace-upstream" : "trace-downstream";
    const command = controller.commands.find((candidate) => candidate.id === commandId);
    const pressed = controller.view.dependencyTrace?.direction === direction;
    return (
      <EditorToolbarButton
        label={String(command?.label ?? commandId)}
        icon={icon}
        shortcut={command?.shortcut}
        aria-keyshortcuts={command?.keyShortcuts}
        pressed={pressed}
        disabled={!pressed && command?.disabled}
        onClick={() => (pressed ? controller.actions.clearDependencyTrace() : void command?.run())}
      />
    );
  };

  const miniMapButton = (
    <EditorToolbarButton
      label={controller.view.showMiniMap ? "Hide minimap" : "Show minimap"}
      icon={<MapIcon />}
      onClick={() => controller.view.setShowMiniMap(!controller.view.showMiniMap)}
    />
  );
  const viewGroup = (
    <EditorToolbarGroup aria-label="View">
      {commandButton("auto-layout", <NetworkIcon />)}
      {commandButton("fit-view", <Maximize2Icon />)}
      <EditorToolbarButton
        label="Zoom out"
        icon={<MinusIcon />}
        disabled={zoom <= controller.view.minZoom}
        onClick={() => controller.view.setZoom(zoom - 0.1)}
      />
      <span className="min-w-10 text-center text-xs text-muted-foreground [font-variant-numeric:tabular-nums]">
        {Math.round(zoom * 100)}%
      </span>
      <EditorToolbarButton
        label="Zoom in"
        icon={<PlusIcon />}
        disabled={zoom >= controller.view.maxZoom}
        onClick={() => controller.view.setZoom(zoom + 0.1)}
      />
      {narrow ? miniMapButton : null}
    </EditorToolbarGroup>
  );
  const panelsGroup = (
    <EditorToolbarGroup aria-label="Panels">
      <EditorToolbarButton
        label={controller.view.showPalette ? "Hide palette" : "Show palette"}
        icon={<PanelLeftIcon />}
        aria-controls={paneIds?.palette}
        aria-expanded={paneIds ? controller.view.showPalette : undefined}
        onClick={() => controller.view.setShowPalette(!controller.view.showPalette)}
      />
      <EditorToolbarButton
        label={controller.view.showInspector ? "Hide inspector" : "Show inspector"}
        icon={<PanelRightIcon />}
        aria-controls={paneIds?.inspector}
        aria-expanded={paneIds ? controller.view.showInspector : undefined}
        onClick={() => controller.view.setShowInspector(!controller.view.showInspector)}
      />
      {narrow ? null : miniMapButton}
    </EditorToolbarGroup>
  );

  return (
    <div data-slot="graph-workbench-toolbar" className="flex flex-wrap items-center gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
        <WorkflowIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>Graph</span>
        <Badge variant="secondary">{controller.document.nodes.length} nodes</Badge>
        {controller.diagnostics.length > 0 ? (
          <Badge variant="destructive">{controller.diagnostics.length} issues</Badge>
        ) : null}
        {actionError ? (
          <div
            role="alert"
            className="flex min-w-0 max-w-[18rem] items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive"
          >
            <span className="truncate" title={actionError.detail}>
              {actionError.message}
            </span>
            <GraphWorkbenchIconButton
              label="Dismiss error"
              onClick={controller.status.clearActionError}
            >
              <XIcon />
            </GraphWorkbenchIconButton>
          </div>
        ) : null}
      </div>
      <input
        ref={importInputRef}
        type="file"
        accept={graphWorkbenchJsonFileAccept}
        className="hidden"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          void controller.actions.importJson(file);
          event.currentTarget.value = "";
        }}
      />
      <EditorToolbar
        aria-label="Workbench commands"
        density="compact"
        // Narrow containers keep one scrollable command row so the canvas keeps its height.
        overflow={narrow ? "scroll" : "wrap"}
        className={cn(
          "min-w-0 border-0 bg-transparent p-0 shadow-none",
          narrow ? "w-full" : "w-auto",
        )}
      >
        {narrow ? (
          <>
            {panelsGroup}
            <Separator orientation="vertical" className="h-6" />
            {viewGroup}
            <Separator orientation="vertical" className="h-6" />
          </>
        ) : null}
        <EditorToolbarGroup aria-label="File">
          <EditorToolbarButton
            label="Import JSON"
            icon={<FileUpIcon />}
            disabled={controller.readOnly}
            onClick={() => importInputRef.current?.click()}
          />
          <EditorToolbarButton
            label="Export JSON"
            icon={<DownloadIcon />}
            onClick={controller.actions.exportJson}
          />
        </EditorToolbarGroup>
        <Separator orientation="vertical" className="h-6" />
        <EditorToolbarGroup aria-label="Edit">
          {commandButton("undo", <Undo2Icon />)}
          {commandButton("redo", <Redo2Icon />)}
          {commandButton("copy", <CopyIcon />)}
          {commandButton("paste", <ClipboardPasteIcon />)}
          {commandButton("delete", <Trash2Icon />)}
          {commandButton("group-selection", <GroupIcon />)}
          {commandButton("ungroup-selection", <Rows3Icon />)}
          {commandButton("collapse-groups", <ChevronsDownUpIcon />)}
          {commandButton("expand-groups", <ChevronsUpDownIcon />)}
        </EditorToolbarGroup>
        <Separator orientation="vertical" className="h-6" />
        {controller.readOnly ? null : (
          <>
            <EditorToolbarGroup aria-label="Arrange">
              <GraphWorkbenchAlignMenu controller={controller} variant="toolbar" />
            </EditorToolbarGroup>
            <Separator orientation="vertical" className="h-6" />
          </>
        )}
        <EditorToolbarGroup aria-label="Wire ties">
          <EditorToolbarButton
            label="Tie tool"
            icon={<SplineIcon />}
            pressed={controller.view.wireTieMode}
            disabled={controller.readOnly}
            onClick={() => controller.view.setWireTieMode(!controller.view.wireTieMode)}
          />
          {commandButton("tie-edges", <CableIcon />)}
          {commandButton("untie-edges", <UnlinkIcon />)}
        </EditorToolbarGroup>
        <Separator orientation="vertical" className="h-6" />
        {controller.view.annotationsEnabled ? (
          <>
            <EditorToolbarGroup aria-label="Notes">
              {commandButton("add-note", <StickyNoteIcon />)}
            </EditorToolbarGroup>
            <Separator orientation="vertical" className="h-6" />
          </>
        ) : null}
        <EditorToolbarGroup aria-label="Navigate">
          {commandButton("find-node", <SearchIcon />)}
          {traceButton("upstream", <ArrowLeftFromLineIcon />)}
          {traceButton("downstream", <ArrowRightFromLineIcon />)}
        </EditorToolbarGroup>
        <Separator orientation="vertical" className="h-6" />
        {narrow ? null : (
          <>
            {viewGroup}
            <Separator orientation="vertical" className="h-6" />
            {panelsGroup}
          </>
        )}
      </EditorToolbar>
    </div>
  );
}
