"use client";

import * as React from "react";

import type { GraphCanvasAnnouncement } from "../hooks/useGraphCanvasAnnouncement";
import type { GraphCanvasConnections } from "../hooks/useGraphCanvasConnections";

/** The last refused connection attempt (#49), announced and shown until the next attempt. */
export function GraphCanvasConnectionStatus({
  connectionRejection,
}: Pick<GraphCanvasConnections, "connectionRejection">) {
  return (
    <div
      data-slot="workflow-builder-connection-status"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none sticky top-3 left-3 z-20 h-0 w-0 overflow-visible"
    >
      {connectionRejection ? (
        <p
          key={connectionRejection.id}
          data-slot="workflow-builder-connection-rejection"
          data-reason={connectionRejection.rejection.validity.reason ?? "rejected"}
          data-operation={connectionRejection.rejection.operation}
          data-input={connectionRejection.rejection.input}
          className="absolute top-0 left-0 m-0 w-max max-w-[min(36rem,80vw)] rounded-md border border-l-4 border-destructive bg-background px-3 py-1.5 text-xs text-foreground shadow-sm"
        >
          {connectionRejection.rejection.message}
        </p>
      ) : null}
    </div>
  );
}

/** A polite announcement for outcomes that nothing near the focus shows. */
export function GraphCanvasAnnouncementStatus({
  announcement,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  announcement: GraphCanvasAnnouncement | null;
}) {
  return (
    <div {...props} role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement ? <span key={announcement.id}>{announcement.message}</span> : null}
    </div>
  );
}
