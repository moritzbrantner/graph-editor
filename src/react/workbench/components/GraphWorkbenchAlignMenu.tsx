"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  EditorToolbarButton,
} from "@moritzbrantner/ui";
import {
  AlignCenterHorizontalIcon,
  AlignCenterVerticalIcon,
  AlignEndHorizontalIcon,
  AlignEndVerticalIcon,
  AlignHorizontalSpaceAroundIcon,
  AlignStartHorizontalIcon,
  AlignStartVerticalIcon,
  AlignVerticalSpaceAroundIcon,
} from "lucide-react";
import type * as React from "react";

import { graphEditorAlignModes, type GraphEditorAlignMode } from "../../../spatial";
import type { GraphWorkbenchController } from "../index-core";

const alignModeIcons: Record<GraphEditorAlignMode, React.ComponentType<{ className?: string }>> = {
  "align-left": AlignStartVerticalIcon,
  "align-center-x": AlignCenterVerticalIcon,
  "align-right": AlignEndVerticalIcon,
  "align-top": AlignStartHorizontalIcon,
  "align-center-y": AlignCenterHorizontalIcon,
  "align-bottom": AlignEndHorizontalIcon,
  "distribute-horizontal": AlignHorizontalSpaceAroundIcon,
  "distribute-vertical": AlignVerticalSpaceAroundIcon,
};

export type GraphWorkbenchAlignMenuProps<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
  /** `toolbar`: an `EditorToolbarButton` trigger; `pad`: a compact icon button. */
  variant: "toolbar" | "pad";
};

/**
 * "Align and distribute" (#217): one menu of the eight align commands, on the workbench toolbar
 * and the context pad, and exported for hosts with their own toolbar (#222). Items are the
 * controller's commands, so labels, shortcuts and enabled state follow the command registry.
 * Read-only workbenches show no menu.
 */
export function GraphWorkbenchAlignMenu<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>({ controller, variant }: GraphWorkbenchAlignMenuProps<TNodeData, TEdgeData, TPortType>) {
  if (controller.readOnly) {
    return null;
  }
  const commands = graphEditorAlignModes.flatMap((mode) => {
    const command = controller.commands.find((candidate) => candidate.id === mode);
    return command ? [{ mode, command }] : [];
  });
  const label = "Align and distribute";
  const disabled = commands.every(({ command }) => command.disabled);
  const icon = <AlignStartVerticalIcon />;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        {variant === "toolbar" ? (
          <EditorToolbarButton
            label={label}
            icon={icon}
            disabled={disabled}
            data-slot="graph-workbench-align-menu-trigger"
          />
        ) : (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={label}
            title={label}
            disabled={disabled}
            data-slot="graph-workbench-align-menu-trigger"
          >
            {icon}
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        data-slot="graph-workbench-align-menu"
        align="start"
        sideOffset={6}
        className="min-w-56"
        aria-label={label}
        // Keys stay in the menu: Escape closes it without clearing the selection, and arrows move
        // between items instead of reaching workbench or canvas navigation.
        onKeyDown={(event) => event.stopPropagation()}
      >
        {commands.map(({ mode, command }) => {
          const Icon = alignModeIcons[mode];
          return (
            <MenuItemGroup key={mode} separated={mode === "distribute-horizontal"}>
              <DropdownMenuItem
                data-align-mode={mode}
                aria-keyshortcuts={command.keyShortcuts}
                disabled={command.disabled}
                onSelect={() => void command.run()}
              >
                <Icon className="size-4" aria-hidden="true" />
                {command.label}
                {command.shortcut ? (
                  <DropdownMenuShortcut aria-hidden="true">{command.shortcut}</DropdownMenuShortcut>
                ) : null}
              </DropdownMenuItem>
            </MenuItemGroup>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MenuItemGroup({ separated, children }: { separated: boolean; children: React.ReactNode }) {
  return (
    <>
      {separated ? <DropdownMenuSeparator /> : null}
      {children}
    </>
  );
}
