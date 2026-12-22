import type { EditorOperation } from "@moenarch/editor-core/operations";

import type {
  GraphEditorAnnotationChange,
  GraphEditorConnectionInput,
  GraphEditorConnectionValidationOptions,
  GraphEditorConnectionValidity,
  GraphEditorDocument,
  GraphEditorDocumentValidationOptions,
  GraphEditorEdge,
  GraphEditorNode,
  GraphEditorNodeTemplate,
  GraphEditorSelectionState,
  GraphEditorWireTieChange,
} from "../core";
import type { GraphEditorLayoutResult } from "../layout";
import type { GraphEditorAlignOperationPayload } from "./align";
import type { GraphEditorDocumentPatch } from "../patches";

export type GraphEditorOperationId =
  | "graph.select"
  | "graph.add-node"
  | "graph.update-node"
  | "graph.move-nodes"
  | "graph.remove-selection"
  | "graph.add-edge"
  | "graph.update-edge"
  | "graph.remove-edge"
  | "graph.duplicate-selection"
  | "graph.paste"
  | "graph.create-group"
  | "graph.ungroup"
  | "graph.collapse-groups"
  | "graph.layout"
  | "graph.align"
  | "graph.update-viewport"
  | "graph.replace-document"
  | "graph.patch"
  | "graph.wire-tie"
  | "graph.annotation";

export type GraphEditorOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = Omit<
  EditorOperation<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState>,
  "apply"
> & {
  id: GraphEditorOperationId;
  /**
   * Returns the next document. The runtime passes its `validationOptions`, so an operation accepts
   * the cycles, self edges or undeclared ports the host permits; without them every rule applies.
   */
  apply: (
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    validationOptions?: GraphEditorDocumentValidationOptions,
  ) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  getSelectionAfter?: (
    before: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    after: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  ) => GraphEditorSelectionState | null | undefined;
  metadata?: Record<string, unknown> & {
    graphEditor?: {
      history?: boolean;
      layoutResult?: GraphEditorLayoutResult<TNodeData, TEdgeData, TPortType>;
      patch?: GraphEditorDocumentPatch;
      wireTieChange?: GraphEditorWireTieChange;
      annotationChange?: GraphEditorAnnotationChange;
      collapseGroups?: { groupIds: string[]; collapsed: boolean };
      align?: GraphEditorAlignOperationPayload;
    };
  };
};

export type CreateGraphEditorAddNodeOperationOptions<
  TNodeData = Record<string, unknown>,
  TPortType = unknown,
> =
  | {
      node: GraphEditorNode<TNodeData, TPortType>;
      selectionBefore?: GraphEditorSelectionState;
      selectionAfter?: GraphEditorSelectionState;
    }
  | {
      template: GraphEditorNodeTemplate<TNodeData, TPortType>;
      id: string;
      position: { x: number; y: number };
      selectionBefore?: GraphEditorSelectionState;
      selectionAfter?: GraphEditorSelectionState;
    };

export type CreateGraphEditorAddEdgeOperationOptions<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> =
  | {
      edge: GraphEditorEdge<TEdgeData>;
      selectionBefore?: GraphEditorSelectionState;
      selectionAfter?: GraphEditorSelectionState;
    }
  | {
      connection: GraphEditorConnectionInput;
      validationOptions?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>;
      createEdge?: (
        connection: GraphEditorConnectionInput,
        context: {
          document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
          validity: GraphEditorConnectionValidity;
        },
      ) => GraphEditorEdge<TEdgeData>;
      selectionBefore?: GraphEditorSelectionState;
      selectionAfter?: GraphEditorSelectionState;
    };
