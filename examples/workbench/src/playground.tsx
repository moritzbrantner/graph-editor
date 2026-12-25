import { ArrowLeftRightIcon, LayoutDashboardIcon, SettingsIcon, WorkflowIcon } from "lucide-react";
import * as React from "react";

import { IconTextButton, SegmentedLinks } from "./controls";
import { DiagramEditor, useDiagrams } from "./diagram-editor";
import { diagramTitles } from "./diagram-kinds";
import { playgroundSearch, usePlaygroundRoute } from "./playground-route";
import { playgroundShellActions, readOnlySettingId } from "./shell-preferences";
import {
  ShellPreferencesPanel,
  usePlaygroundSharedSettings,
  usePlaygroundShellBindings,
  useStudioColorScheme,
} from "./shell-preferences-panel";
import { SiteLinks } from "./site-links";
import { useWorkflowGraph, WorkflowExample } from "./workflow-example";

// Loaded on demand, so React Flow (a development reference, #56) stays out of the main bundle.
const ComparisonView = React.lazy(() => import("./react-flow-comparison/ComparisonView"));

/**
 * The hosted playground shell. It dogfoods the shared settings and input-bindings packages (#100):
 * one user-scope preference (read-only canvas) and a few shell shortcuts. Fixtures stay without.
 */
export function Playground() {
  const { route, navigate } = usePlaygroundRoute();
  const { view } = route;
  // Held here, so edits are still there after a look at another view.
  const graph = useWorkflowGraph(route.exampleId, (exampleId) => navigate({ exampleId }));
  const diagrams = useDiagrams();
  const [preferencesOpen, setPreferencesOpen] = React.useState(false);
  const preferencesButtonRef = React.useRef<HTMLButtonElement>(null);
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
        navigate({ view: "workflow" });
        setShellStatus("Showing the workflow example.");
      },
      [playgroundShellActions.showDiagrams]: () => {
        setShellDispatches((count) => count + 1);
        navigate({ view: "diagrams" });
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

  const viewTitle =
    view === "workflow"
      ? graph.example.label
      : view === "diagrams"
        ? diagramTitles[route.diagram]
        : "Comparison with React Flow";
  React.useEffect(() => {
    document.title = `${viewTitle} · Graph Editor Examples`;
  }, [viewTitle]);

  return (
    <main
      // The workflow canvas fills the window; the other views are pages that scroll.
      className={`flex flex-col bg-background text-foreground ${view === "workflow" ? "h-dvh" : "min-h-dvh"}`}
      data-shell-dispatches={shellDispatches}
      data-canvas-read-only={sharedSettings.readOnly ? "true" : "false"}
      data-preferences-ready={sharedSettings.session ? "true" : "false"}
    >
      <header className="playground-header shrink-0 border-b px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 [grid-area:title] sm:justify-start">
          <h1 className="text-base font-semibold tracking-normal">Graph Editor</h1>
          <SiteLinks />
        </div>
        <p className="text-xs leading-5 text-muted-foreground [grid-area:about]">
          A React package for drawing and editing node graphs. The Workflow Editor is built on it.
        </p>
        <div className="min-w-0 [grid-area:views]">
          <SegmentedLinks
            label="Examples"
            current={view}
            onSelect={(next) => navigate({ view: next })}
            items={[
              {
                id: "workflow",
                href: playgroundSearch({ ...route, view: "workflow" }),
                icon: WorkflowIcon,
                label: "Workflow",
              },
              {
                id: "diagrams",
                href: playgroundSearch({ ...route, view: "diagrams" }),
                icon: LayoutDashboardIcon,
                label: "Diagrams",
              },
              {
                id: "comparison",
                href: playgroundSearch({ ...route, view: "comparison" }),
                icon: ArrowLeftRightIcon,
                label: (
                  <>
                    Comparison<span className="max-sm:sr-only"> with React Flow</span>
                  </>
                ),
              },
            ]}
          />
        </div>
        <IconTextButton
          ref={preferencesButtonRef}
          type="button"
          className="[grid-area:preferences] max-sm:h-10"
          aria-expanded={preferencesOpen}
          onClick={() => setPreferencesOpen((open) => !open)}
        >
          <SettingsIcon className="size-4" aria-hidden="true" />
          <span className="max-sm:sr-only">Preferences</span>
        </IconTextButton>
      </header>
      {view === "workflow" ? (
        <WorkflowExample
          graph={graph}
          readOnly={sharedSettings.readOnly}
          readOnlyReady={Boolean(sharedSettings.session)}
          onReadOnlyChange={setReadOnly}
        />
      ) : view === "diagrams" ? (
        <DiagramEditor
          diagrams={diagrams}
          diagramKind={route.diagram}
          onDiagramKindChange={(diagram) => navigate({ diagram })}
          getDiagramHref={(diagram) => playgroundSearch({ ...route, diagram })}
        />
      ) : (
        <React.Suspense
          fallback={
            <p role="status" className="p-4 text-sm text-muted-foreground">
              Loading the comparison…
            </p>
          }
        >
          <ComparisonView />
        </React.Suspense>
      )}
      {preferencesOpen ? (
        <ShellPreferencesPanel
          session={sharedSettings.session}
          values={sharedSettings.values}
          onSettingChange={sharedSettings.set}
          onResetSettings={sharedSettings.resetAll}
          profile={shellBindings.profile}
          onProfileChange={shellBindings.changeProfile}
          onClose={() => {
            setPreferencesOpen(false);
            preferencesButtonRef.current?.focus();
          }}
        />
      ) : null}
      <p role="status" className="sr-only" data-shell-status="">
        {shellStatus}
      </p>
    </main>
  );
}
