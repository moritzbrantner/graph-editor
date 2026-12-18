import type * as React from "react";

import {
  type GraphEditorAnnotationChange,
  type GraphEditorClipboardPayload,
  type GraphEditorConnectionInput,
  type GraphEditorConnectionValidationOptions,
  type GraphEditorConnectionValidity,
  type GraphEditorDependencyDirection,
  type GraphEditorDocument,
  type GraphEditorDocumentDiagnostic,
  type GraphEditorEdge,
  type GraphEditorGroup,
  type GraphEditorNode,
  type GraphEditorNodeTemplate,
  type GraphEditorSelectionState,
  type GraphEditorViewport,
} from "../../core";
import { type GraphEditorLayoutOptions } from "../../layout";
import { type GraphEditorOperation } from "../../operations";
import { type GraphEditorRuntimeState } from "../../runtime";
import { type GraphEditorAlignMode } from "../../spatial";
import {
  type GraphCanvasConnectionDrop,
  type GraphCanvasDependencyTrace,
  type GraphCanvasNodeFinderOptions,
  type GraphCanvasConnectionRejection,
  type GraphCanvasEdge,
  type GraphCanvasEdgeDrop,
  type GraphCanvasEdgeDropInput,
  type GraphCanvasEdgeDropVerdict,
  type GraphCanvasEdgeMenuItem,
  type GraphCanvasGroupMenuItem,
  type GraphCanvasGroupTitleContext,
} from "../graph-canvas/index-core";
import { type GraphCanvasSemanticZoom } from "../graph-canvas/semantic-zoom";
import { type GraphCanvasSurfaceGestures } from "../graph-canvas/surface-gestures";
import { type GraphCanvasViewportControl } from "../graph-canvas/viewport";
import { type InspectorFieldValue, type InspectorPanelSectionData } from "../inspector-panel";
import {
  type GraphWorkbenchPaletteCategoryGroup,
  type GraphWorkbenchPaletteItem,
} from "../palette-model";
import { type GraphWorkbenchAction, type GraphWorkbenchCommandId } from "../workbench-commands";

export type GraphWorkbenchInspectorSchema<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  getNodeSections?: (node: GraphEditorNode<TNodeData, TPortType>) => InspectorPanelSectionData[];
  getEdgeSections?: (edge: GraphEditorEdge<TEdgeData>) => InspectorPanelSectionData[];
  getGroupSections?: (group: GraphEditorGroup) => InspectorPanelSectionData[];
  applyNodeValues?: (
    node: GraphEditorNode<TNodeData, TPortType>,
    values: Record<string, InspectorFieldValue>,
  ) => Partial<GraphEditorNode<TNodeData, TPortType>>;
  applyEdgeValues?: (
    edge: GraphEditorEdge<TEdgeData>,
    values: Record<string, InspectorFieldValue>,
  ) => Partial<GraphEditorEdge<TEdgeData>>;
  applyGroupValues?: (
    group: GraphEditorGroup,
    values: Record<string, InspectorFieldValue>,
  ) => Partial<GraphEditorGroup>;
};

export type GraphWorkbenchActionErrorCode =
  | "import-json"
  | "copy-selection"
  | "paste-selection"
  | "command";

export type GraphWorkbenchActionError = {
  id: string;
  code: GraphWorkbenchActionErrorCode;
  message: string;
  detail?: string;
};

export type GraphWorkbenchController<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
  dispatch: (
    operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>,
    options?: { merge?: boolean },
  ) => void;
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  readOnly: boolean;
  selection: GraphEditorSelectionState;
  selectedNode?: GraphEditorNode<TNodeData, TPortType>;
  selectedEdge?: GraphEditorEdge<TEdgeData>;
  selectedGroup?: GraphEditorGroup;
  diagnostics: GraphEditorDocumentDiagnostic[];
  selectedDiagnostics: GraphEditorDocumentDiagnostic[];
  history: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>["operationHistory"] & {
    canUndo: boolean;
    canRedo: boolean;
  };
  status: {
    actionError: GraphWorkbenchActionError | null;
    clearActionError: () => void;
  };
  palette: {
    groups: Array<GraphWorkbenchPaletteCategoryGroup<TNodeData>>;
    items: ReadonlyArray<GraphWorkbenchPaletteItem<TNodeData>>;
    filteredItems: ReadonlyArray<GraphWorkbenchPaletteItem<TNodeData>>;
    searchValue: string;
    setSearchValue: (value: string) => void;
  };
  view: {
    showPalette: boolean;
    showInspector: boolean;
    showMiniMap: boolean;
    setShowPalette: (show: boolean) => void;
    setShowInspector: (show: boolean) => void;
    setShowMiniMap: (show: boolean) => void;
    /** The canvas's zoom limits (`minZoom`/`maxZoom` props, default 0.5 and 1.75). */
    minZoom: number;
    maxZoom: number;
    /**
     * Zooms to `zoom` around the middle of the visible canvas (#206), through the canvas wired to
     * `viewportControlRef`. Without one, only the zoom changes.
     */
    setZoom: (zoom: number) => void;
    /**
     * Pass to the workbench canvas's `GraphCanvas` `viewportControlRef` (#206), so `setZoom` and
     * `actions.fitView` run the canvas's own zoom and Fit view. `GraphWorkbench` wires it; a host
     * rendering its own `GraphCanvas` for this controller passes it the same way.
     */
    viewportControlRef: React.RefObject<GraphCanvasViewportControl | null>;
    /** Tie tool (#83): the next surface drag draws a tie stroke across connections. */
    wireTieMode: boolean;
    setWireTieMode: (enabled: boolean) => void;
    /** Node finder open state (#161). */
    nodeFinderOpen: boolean;
    setNodeFinderOpen: (open: boolean) => void;
    /** The dependency trace shown on the canvas, or `null` (#161). */
    dependencyTrace: GraphCanvasDependencyTrace | null;
    setDependencyTrace: (trace: GraphCanvasDependencyTrace | null) => void;
    /** Whether canvas notes are on (#218): `enableAnnotations`, default true. */
    annotationsEnabled: boolean;
    /** The note whose text editor is open on the canvas (#218), or null. */
    editingAnnotationId: string | null;
    setEditingAnnotationId: (annotationId: string | null) => void;
  };
  actions: {
    addTemplateNode: (
      template: GraphWorkbenchPaletteItem<TNodeData>,
      position?: { x: number; y: number },
    ) => void;
    appendTemplateNode: (
      template?: GraphWorkbenchPaletteItem<TNodeData>,
      sourceNodeId?: string,
    ) => void;
    deleteSelection: () => void;
    setSelection: (selection: GraphEditorSelectionState) => void;
    updateDocument: (
      document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
      options?: GraphWorkbenchCommitOptions,
    ) => void;
    undo: () => void;
    redo: () => void;
    copySelection: () => Promise<void>;
    pasteSelection: () => Promise<void>;
    duplicateSelection: () => void;
    selectAll: () => void;
    /**
     * Fits the visible graph (nodes, groups and wire ties) into the canvas with padding, within
     * the canvas's zoom limits (#206), through the canvas wired to `view.viewportControlRef`.
     * Without one, moves the document's top-left corner into view at the default zoom.
     */
    fitView: () => void;
    autoLayout: () => void;
    groupSelection: () => void;
    ungroupSelection: () => void;
    /** Ties the selected connections (or adds them to the one tie already holding some). */
    tieSelection: () => void;
    /** Takes the selected connections out of their ties; the connections stay. */
    untieSelection: () => void;
    /** Opens the node finder (#161). */
    findNode: () => void;
    /**
     * Traces the selected nodes upstream or downstream (#161). Tracing the same nodes the same
     * way again clears the trace. Never edits the document.
     */
    traceSelection: (direction: GraphEditorDependencyDirection) => void;
    clearDependencyTrace: () => void;
    /**
     * Collapses the selected groups and the groups holding selected nodes (#162) as one undoable
     * step. Hidden members leave the selection for their group.
     */
    collapseSelection: () => void;
    /** Expands the selected collapsed groups as one undoable step (#162). */
    expandSelection: () => void;
    /** Collapses or expands `groupIds` as one undoable step, such as from a group's own toggle. */
    setGroupsCollapsed: (groupIds: readonly string[], collapsed: boolean) => void;
    /**
     * Selects `nodeIds`, first expanding the collapsed groups that hide any of them (one undoable
     * step), so a found or referenced node is never selected while invisible.
     */
    revealNodes: (nodeIds: readonly string[]) => void;
    /**
     * Aligns or distributes the selection (#217) as one undoable `graph.align` step: selected
     * nodes, and selected groups (collapsed or not) as whole items whose members keep their
     * shape. `layoutOptions.pinnedNodeIds` never move. Does nothing read-only, with too few items
     * (2 to align, 3 to distribute) or when nothing would move.
     */
    alignSelection: (mode: GraphEditorAlignMode) => void;
    /**
     * Adds a note (#218) as one undoable step and opens its editor: attached beside the primary
     * selected node or group, else in the middle of the visible canvas. Does nothing read-only or
     * when `enableAnnotations` is false.
     */
    addNote: () => void;
    /**
     * Applies one note change (#218) as one undoable step, such as a host's own note controls.
     * Does nothing read-only or when `enableAnnotations` is false.
     */
    changeAnnotations: (change: GraphEditorAnnotationChange) => void;
    /**
     * Imports `file`. Without a file (as the built-in "Import JSON" command runs it), opens the
     * browser's file picker for one JSON file first; cancelling the picker changes nothing.
     */
    importJson: (file?: File) => Promise<void>;
    exportJson: () => void;
    runCommand: (commandId: GraphWorkbenchCommandId | string) => void | Promise<void>;
  };
  commands: GraphWorkbenchAction[];
};

export type GraphWorkbenchProps<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  /**
   * Controlled document (when `runtime` is not given). Edits are emitted through
   * `onDocumentChange` and stay only once the host passes them back: after each edit, a `document`
   * that still differs (a rejected edit) or a new `document` resets the workbench to it.
   */
  document?: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  runtime?: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
  nodeTemplates?: ReadonlyArray<GraphEditorNodeTemplate<TNodeData, TPortType>>;
  /**
   * Controlled selection: with any of `selectedNodeIds`, `selectedEdgeIds` or `selectedGroupIds`
   * given, the workbench shows these ids, and edits and undo history start from them. Changes are
   * emitted through `onSelectionStateChange`; fresh arrays with the same ids are not a change.
   */
  selectedNodeIds?: readonly string[] | null;
  selectedEdgeIds?: readonly string[] | null;
  selectedGroupIds?: readonly string[] | null;
  readOnly?: boolean;
  className?: string;
  showMiniMap?: boolean;
  /**
   * `GraphCanvas` `surfaceGestures` (#191): which modifier-and-wheel or modifier-and-drag input
   * pans, zooms or draws a marquee on the empty canvas. Omitted fields keep the defaults.
   */
  surfaceGestures?: GraphCanvasSurfaceGestures;
  /**
   * `GraphCanvas` `semanticZoom` (#160): how much of each node is drawn at the current zoom
   * (overview, labels and ports, full). On by default; `false` always draws full detail.
   */
  semanticZoom?: GraphCanvasSemanticZoom;
  /**
   * `GraphCanvas` `minZoom` and `maxZoom` (#206): the zoom limits of the canvas, the toolbar's
   * zoom buttons and Fit view. Default 0.5 and 1.75.
   */
  minZoom?: number;
  maxZoom?: number;
  /**
   * `GraphCanvas` `nodeFinder` (#161): finding existing nodes (Ctrl/Cmd+F, the toolbar) and the
   * host text they are found by, such as `getNodeSearchText`. On by default; `false` turns it off.
   */
  nodeFinder?: boolean | GraphCanvasNodeFinderOptions;
  /**
   * Canvas notes (#218). On by default: the canvas draws `document.annotations` and the "Add note"
   * command, toolbar button and note controls edit them. `false` hides notes and disables the
   * command; notes already in the document are kept unchanged.
   */
  enableAnnotations?: boolean;
  disableHistory?: boolean;
  initialSelection?: GraphEditorSelectionState | null;
  historyLimit?: number;
  operationHistoryLimit?: number;
  maxHistory?: number;
  inspectorSchema?: GraphWorkbenchInspectorSchema<TNodeData, TEdgeData, TPortType>;
  onDocumentChange?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => void;
  onSelectionStateChange?: (selection: GraphEditorSelectionState) => void;
  onViewportChange?: (viewport: GraphEditorViewport) => void;
  onImportDocument?: (file: File) => Promise<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>;
  onExportDocument?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => void;
  onRuntimeChange?: (runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>) => void;
  onActionError?: (error: GraphWorkbenchActionError) => void;
  onCommand?: (commandId: string) => void;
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
  /**
   * Called when the canvas refuses a pointer or keyboard connection attempt. The rejection carries
   * the validity from `connectionValidationOptions` unchanged, including any host `message`.
   */
  onConnectionReject?: (rejection: GraphCanvasConnectionRejection) => void;
  /** Replaces the rejection sentence the canvas shows and announces. */
  getConnectionRejectionMessage?: (
    rejection: Omit<GraphCanvasConnectionRejection, "message">,
  ) => string;
  /**
   * Normalizes the controlled `document` and documents the workbench commits or imports. Pass a
   * stable function: a new one normalizes the controlled `document` again.
   */
  normalizeDocument?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  ) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  /**
   * Replaces the built-in layout. When two or more nodes are selected, `options.nodeIds` lists the
   * selection to arrange; nodes outside it must keep their positions.
   */
  layoutDocument?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    options?: { nodeIds?: readonly string[] },
  ) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  /**
   * Options for the built-in layout, such as `pinnedNodeIds` or the group mode. The selection to
   * arrange is supplied by the workbench.
   */
  layoutOptions?: Omit<GraphEditorLayoutOptions<TNodeData>, "nodeIds">;
  copySelection?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    selection: GraphEditorSelectionState,
  ) => GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType> | unknown;
  pasteClipboardPayload?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    payload: unknown,
  ) => {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    nodeIds: string[];
    edgeIds: string[];
    groupIds?: string[];
  };
  duplicateSelection?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    selection: GraphEditorSelectionState,
  ) => {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    nodeIds: string[];
    edgeIds: string[];
    groupIds?: string[];
  };
  removeSelection?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    selection: GraphEditorSelectionState,
  ) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  createGroup?: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    nodeIds: readonly string[],
  ) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  renderToolbar?: (
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => React.ReactNode;
  renderPalette?: (
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => React.ReactNode;
  renderInspector?: (
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => React.ReactNode;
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
  /**
   * `GraphCanvas` `onConnectionDrop` (#193): a connection or rewire drag released over the empty
   * canvas or a node body. The controller lets the host create and connect in one edit. Return
   * `true` to take the drop; otherwise the canvas cancels the drag or detaches the rewired Edge.
   */
  onConnectionDrop?: (
    drop: GraphCanvasConnectionDrop,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => boolean | void;
  /** `GraphCanvas` `getNodeDropOnEdge` (#200): the host's verdict on a node or payload over an Edge. */
  getNodeDropOnEdge?: (
    input: GraphCanvasEdgeDropInput,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => GraphCanvasEdgeDropVerdict | null;
  /**
   * `GraphCanvas` `onNodeDropOnEdge` (#200). Return `true` to take the drop. Commit the split with
   * `controller.actions.updateDocument` (with `drop.nodes` for a dragged node): a recorded commit
   * ends the node drag, so the move and the split are one undo step.
   */
  onNodeDropOnEdge?: (
    drop: GraphCanvasEdgeDrop,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => boolean | void;
  /** `GraphCanvas` `getEdgeMenuItems` (#200): context actions of an Edge. */
  getEdgeMenuItems?: (
    edge: GraphCanvasEdge,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => GraphCanvasEdgeMenuItem[];
  /**
   * `GraphCanvas` `getGroupMenuItems` (#221): context actions of a group, from the "…" trigger on
   * its frame or card, a right-click, a touch long-press, or ContextMenu/Shift+F10. Commit edits
   * through `controller.actions`, for example `ungroupSelection` (opening selects the group).
   */
  getGroupMenuItems?: (
    group: GraphEditorGroup,
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => GraphCanvasGroupMenuItem[];
  /** `GraphCanvas` `groupMenuLabel` (#221): heading of the group menu (default: its label). */
  groupMenuLabel?: React.ReactNode;
  /**
   * `GraphCanvas` `renderGroupTitle` (#221): replaces a group's title, for example with an inline
   * rename field. Return undefined for the default title.
   */
  renderGroupTitle?: (
    context: Omit<GraphCanvasGroupTitleContext, "group"> & { group: GraphEditorGroup },
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
  ) => React.ReactNode | undefined;
  commands?:
    | GraphWorkbenchAction[]
    | ((
        controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
      ) => GraphWorkbenchAction[]);
};

export type GraphWorkbenchCommitOptions = {
  history?: boolean;
  drag?: "move" | "end";
  selectionAfter?: GraphEditorSelectionState;
};
