import { formatEditorShortcutLabel } from "@moenarch/editor-core/hotkeys";
import { XIcon } from "lucide-react";
import * as React from "react";

import { IconOnlyButton } from "./controls";

const storageKey = "moritzbrantner.graph-editor.examples.canvas-hint.v1";

function readClosed() {
  try {
    return window.localStorage.getItem(storageKey) === "closed";
  } catch {
    return false;
  }
}

/** How to use the canvas, until the visitor closes it; while the canvas is read-only, that. */
export function CanvasHint({
  readOnly,
  onAllowEditing,
}: {
  readOnly: boolean;
  onAllowEditing: () => void;
}) {
  const [closed, setClosed] = React.useState(readClosed);
  const [touch] = React.useState(() => window.matchMedia("(pointer: coarse)").matches);

  if (readOnly) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border bg-muted/50 px-3 py-1.5 text-xs leading-5">
        <p>Read only is on: you can look around and zoom, but not edit.</p>
        <button
          type="button"
          className="underline underline-offset-2 pointer-coarse:min-h-10"
          onClick={onAllowEditing}
        >
          Allow editing
        </button>
      </div>
    );
  }
  if (closed) {
    return null;
  }
  return (
    <div className="flex items-start justify-between gap-2 rounded-md border bg-muted/50 py-1 pr-1 pl-3 text-xs leading-5">
      <p className="py-0.5">
        {touch
          ? "Drag the background to move around. Drag a node to move it, or from one port to another to connect them."
          : `Drag a node to move it, or from one port to another to connect them. Drag the background to move around, ${formatEditorShortcutLabel("Mod")} + wheel to zoom, Shift + drag to select several nodes. A reload discards your edits; Export JSON keeps them.`}
      </p>
      <IconOnlyButton
        label="Close hint"
        className="size-6 shrink-0 border-0 bg-transparent pointer-coarse:size-10"
        onClick={() => {
          setClosed(true);
          try {
            window.localStorage.setItem(storageKey, "closed");
          } catch {
            // Without storage the hint comes back on the next visit.
          }
        }}
      >
        <XIcon className="size-4" aria-hidden="true" />
      </IconOnlyButton>
    </div>
  );
}
