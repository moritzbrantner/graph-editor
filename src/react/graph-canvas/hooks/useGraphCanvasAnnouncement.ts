"use client";

import * as React from "react";

export type GraphCanvasAnnouncement = { id: number; message: string };

/**
 * The last outcome to announce in a polite status region. The id rekeys the message, so a repeated
 * identical outcome is announced again.
 */
export function useGraphCanvasAnnouncement() {
  const [announcement, setAnnouncement] = React.useState<GraphCanvasAnnouncement | null>(null);
  const announce = React.useCallback(
    (message: string) => setAnnouncement((current) => ({ id: (current?.id ?? 0) + 1, message })),
    [],
  );
  return [announcement, announce] as const;
}
