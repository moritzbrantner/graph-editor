"use client";

import * as React from "react";

import {
  isEditorEditableTarget,
  matchesEditorHotkey,
  type EditorCommandDefinition,
} from "@moenarch/editor-core/hotkeys";

type UseGraphWorkbenchHotkeysOptions<TId extends string> = {
  commands: readonly EditorCommandDefinition<TId>[];
  disabled?: boolean;
  allowEditableTargets?: boolean;
  scopeRef?: React.RefObject<HTMLElement | null>;
};

export function useGraphWorkbenchHotkeys<TId extends string>({
  commands,
  disabled = false,
  allowEditableTargets = false,
  scopeRef,
}: UseGraphWorkbenchHotkeysOptions<TId>) {
  React.useEffect(() => {
    if (disabled || typeof document === "undefined") {
      return;
    }

    const scope = scopeRef?.current ?? null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (scope && !isGraphWorkbenchHotkeyInScope(scope, event)) {
        return;
      }

      if (!allowEditableTargets && isEditorEditableTarget(event.target)) {
        return;
      }

      // The first enabled, runnable entry whose hotkey matches runs. Entries can share an id (a
      // host command next to a built-in one); a disabled entry never runs or shadows another.
      const command = commands.find(
        (candidate) =>
          !candidate.disabled &&
          candidate.run &&
          candidate.hotkeys?.some((hotkey) => matchesEditorHotkey(event, hotkey)),
      );
      if (!command?.run) {
        return;
      }

      event.preventDefault();
      void command.run(event);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [allowEditableTargets, commands, disabled, scopeRef]);
}

function isGraphWorkbenchHotkeyInScope(scope: HTMLElement, event: KeyboardEvent) {
  const target = event.target;
  if (target instanceof Node && scope.contains(target)) {
    return true;
  }

  const activeElement = document.activeElement;
  return activeElement === document.body || Boolean(activeElement && scope.contains(activeElement));
}
