import * as React from "react";

import { IconTextButton } from "./controls";

/** Says so when the page cannot render, instead of leaving it empty. */
export class CrashScreen extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  override render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    return (
      <main className="grid min-h-dvh place-content-center gap-3 bg-background p-6 text-foreground">
        <h1 className="text-lg font-semibold">The graph editor stopped working</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Reload the page to start again. Your preferences are kept, edits to the graph are lost.
        </p>
        <p className="max-w-prose font-mono text-xs [overflow-wrap:anywhere]">{error.message}</p>
        <IconTextButton
          type="button"
          className="justify-self-start"
          onClick={() => window.location.reload()}
        >
          Reload
        </IconTextButton>
      </main>
    );
  }
}
