import { LayoutDashboardIcon, SettingsIcon, WorkflowIcon } from "lucide-react";
import * as React from "react";

import { IconTextButton, SegmentButton } from "./controls";
import { DiagramEditor } from "./diagram-editor";
import { playgroundShellActions, readOnlySettingId } from "./shell-preferences";
import {
  ShellPreferencesPanel,
  usePlaygroundSharedSettings,
  usePlaygroundShellBindings,
  useStudioColorScheme,
} from "./shell-preferences-panel";
import { WorkflowExample } from "./workflow-example";

type ExampleView = "workflow" | "diagrams";

/**
 * The hosted playground shell. It dogfoods the shared settings and input-bindings packages (#100):
 * one user-scope preference (read-only canvas) and a few shell shortcuts. Fixtures stay without.
 */
export function Playground() {
  const [view, setView] = React.useState<ExampleView>("workflow");
  const [preferencesOpen, setPreferencesOpen] = React.useState(false);
  const [shellStatus, setShellStatus] = React.useState("");
  const [shellDispatches, setShellDispatches] = React.useState(0);
  const sharedSettings = usePlaygroundSharedSettings(setShellStatus);
  useStudioColorScheme(sharedSettings.colorScheme);
  const setReadOnly = (readOnly: boolean) =>
    sharedSettings.set(readOnlySettingId, { type: "bool", value: readOnly });
  const shellBindings = usePlaygroundShellBindings({
    suspended: preferencesOpen,
    onStatus: setShellStatus,
    handlers: {
      [playgroundShellActions.showWorkflow]: () => {
        setShellDispatches((count) => count + 1);
        setView("workflow");
        setShellStatus("Showing the workflow example.");
      },
      [playgroundShellActions.showDiagrams]: () => {
        setShellDispatches((count) => count + 1);
        setView("diagrams");
        setShellStatus("Showing the diagram examples.");
      },
      [playgroundShellActions.toggleReadOnly]: () => {
        setShellDispatches((count) => count + 1);
        const next = !sharedSettings.readOnly;
        setReadOnly(next);
        setShellStatus(next ? "Canvas is read-only." : "Canvas is editable.");
      },
    },
  });

  return (
    <main
      className="min-h-screen bg-background text-foreground"
      data-shell-dispatches={shellDispatches}
      data-canvas-read-only={sharedSettings.readOnly ? "true" : "false"}
      data-preferences-ready={sharedSettings.session ? "true" : "false"}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-normal">Graph editor examples</h1>
          <p className="text-xs leading-5 text-muted-foreground">
            Workflow workbench and diagram builder examples
          </p>
          <nav aria-label="Related editors" className="mt-1 flex flex-wrap gap-3 text-xs">
            <a
              className="underline underline-offset-2"
              href="https://moritzbrantner.github.io/workflow-editor/"
            >
              Workflow Editor
            </a>
            <a
              className="underline underline-offset-2"
              href="https://moritzbrantner.github.io/timeline-editor/"
            >
              Timeline Editor
            </a>
            <a className="underline underline-offset-2" href="?fixture=react-flow-comparison">
              React Flow comparison
            </a>
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-md border bg-card p-1"
            role="tablist"
            aria-label="Examples"
          >
            <SegmentButton active={view === "workflow"} onClick={() => setView("workflow")}>
              <WorkflowIcon className="size-4" aria-hidden="true" />
              Workflow
            </SegmentButton>
            <SegmentButton active={view === "diagrams"} onClick={() => setView("diagrams")}>
              <LayoutDashboardIcon className="size-4" aria-hidden="true" />
              Diagrams
            </SegmentButton>
          </div>
          <IconTextButton
            type="button"
            aria-expanded={preferencesOpen}
            onClick={() => setPreferencesOpen((open) => !open)}
          >
            <SettingsIcon className="size-4" aria-hidden="true" />
            Preferences
          </IconTextButton>
        </div>
      </header>
      {view === "workflow" ? (
        <WorkflowExample
          readOnly={sharedSettings.readOnly}
          readOnlyReady={Boolean(sharedSettings.session)}
          onReadOnlyChange={setReadOnly}
        />
      ) : (
        <DiagramEditor />
      )}
      {preferencesOpen ? (
        <ShellPreferencesPanel
          session={sharedSettings.session}
          values={sharedSettings.values}
          onSettingChange={sharedSettings.set}
          onResetSettings={sharedSettings.resetAll}
          profile={shellBindings.profile}
          onProfileChange={shellBindings.changeProfile}
          onClose={() => setPreferencesOpen(false)}
        />
      ) : null}
      <p role="status" className="sr-only" data-shell-status="">
        {shellStatus}
      </p>
    </main>
  );
}
