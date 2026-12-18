import {
  removeGraphEditorSelection,
  ungroupGraphEditorGroup,
  type GraphCanvasGroupMenuItem,
  type GraphEditorGroup,
  type GraphWorkbenchController,
  type GraphWorkbenchProps,
} from "@moritzbrantner/graph-editor";
import { Input } from "@moritzbrantner/ui";
import * as React from "react";

/**
 * Group actions for any workbench (#221), through GraphCanvas's group seam: a group menu (Rename,
 * Collapse/Expand, Ungroup, Delete contents) on the frame's or card's "…" trigger, right-click,
 * long-press and ContextMenu/Shift+F10, and an inline rename field drawn as the group's title.
 * Every edit is one `controller.actions` commit, so it is one undo step. Read-only workbenches get
 * no actions. Adding an action is one more item; nothing here positions anything.
 */
export function useWorkbenchGroupActions<TNodeData, TEdgeData, TPortType>(): Pick<
  GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>,
  "getGroupMenuItems" | "renderGroupTitle"
> {
  const [renamingGroupId, setRenamingGroupId] = React.useState<string | null>(null);

  const getGroupMenuItems = React.useCallback(
    (
      group: GraphEditorGroup,
      controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>,
    ): GraphCanvasGroupMenuItem[] => {
      if (controller.readOnly) {
        return [];
      }
      const { actions } = controller;
      return [
        { id: "rename", label: "Rename", onSelect: () => setRenamingGroupId(group.id) },
        {
          id: group.minimized ? "expand" : "collapse",
          label: group.minimized ? "Expand" : "Collapse",
          onSelect: () => actions.setGroupsCollapsed([group.id], !group.minimized),
        },
        {
          id: "ungroup",
          label: "Ungroup",
          onSelect: () =>
            actions.updateDocument(ungroupGraphEditorGroup(controller.document, group.id)),
        },
        {
          id: "delete-contents",
          label: "Delete contents",
          destructive: true,
          onSelect: () =>
            actions.updateDocument(
              removeGraphEditorSelection(controller.document, {
                nodeIds: group.nodeIds,
                edgeIds: [],
                groupIds: [group.id],
              }),
              { selectionAfter: { nodeIds: [], edgeIds: [], groupIds: [] } },
            ),
        },
      ];
    },
    [],
  );

  const renderGroupTitle = React.useCallback<
    NonNullable<GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>["renderGroupTitle"]>
  >(
    ({ group, collapsed, readOnly }, controller) =>
      renamingGroupId === group.id && !readOnly ? (
        <GroupRenameField
          label={group.label}
          compact={!collapsed}
          onClose={(label) => {
            setRenamingGroupId(null);
            if (label === null) {
              return;
            }
            const { document } = controller;
            controller.actions.updateDocument({
              ...document,
              groups: (document.groups ?? []).map((candidate) =>
                candidate.id === group.id ? { ...candidate, label } : candidate,
              ),
            });
          }}
        />
      ) : undefined,
    [renamingGroupId],
  );

  return { getGroupMenuItems, renderGroupTitle };
}

/** Inline group name: Enter or leaving the field saves, Escape keeps the old name. */
function GroupRenameField({
  label,
  compact,
  onClose,
}: {
  label: string;
  compact: boolean;
  onClose: (label: string | null) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const closedRef = React.useRef(false);
  const [draft, setDraft] = React.useState(label);
  React.useEffect(() => {
    // After the menu that opened it has closed and returned focus.
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const close = (next: string | null) => {
    if (closedRef.current) {
      return;
    }
    closedRef.current = true;
    const trimmed = next?.trim();
    onClose(trimmed && trimmed !== label ? trimmed : null);
  };
  return (
    <Input
      ref={inputRef}
      data-slot="workbench-group-rename"
      aria-label={`${label} group name`}
      className={compact ? "h-5 w-40 px-1.5 text-xs" : "h-7 w-full px-2 text-sm font-medium"}
      value={draft}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={() => close(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          close(draft);
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close(null);
        }
      }}
    />
  );
}
