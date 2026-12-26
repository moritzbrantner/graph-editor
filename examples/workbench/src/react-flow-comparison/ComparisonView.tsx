import { formatEditorShortcutLabel } from "@moenarch/editor-core/hotkeys";

import { Comparison } from "./ComparisonPage";

const docsUrl =
  "https://github.com/moritzbrantner/graph-editor/blob/main/docs/react-flow-comparison.md";

/** The gestures that differ on purpose; `docs/react-flow-comparison.md` has the full record. */
const differences = [
  ["Mouse wheel", `Scrolls. ${formatEditorShortcutLabel("Mod")} + wheel zooms`, "Zooms"],
  ["Shift + click a node", "Adds it to the selection", "Does nothing"],
  ["Shift + drag a box", "Selects every node it touches", "Selects nodes it covers fully"],
  ["Drop a node near a matching port", "Snaps next to it", "Stays where you drop it"],
  ["Drop a connection's end on the background", "Removes the connection", "Keeps it"],
  ["Escape while connecting", "Cancels", "The drag goes on"],
  ["Escape with a selection", "Clears it", "Clears only the focused item"],
  ["Delete key", "Deletes, like Backspace", "Nothing; only Backspace deletes"],
  ["Tab", "Focuses the canvas", "Steps through connections and nodes"],
  ["Arrow keys", "Select the next node", "Move the selected node"],
] as const;

/** The comparison as a page of the examples site: the result first, then both canvases. */
export default function ComparisonView() {
  const narrow = window.matchMedia("(max-width: 639px)").matches;
  return (
    <div className="grid gap-5 p-4">
      <div className="grid max-w-prose gap-2 text-sm leading-6">
        <h2 className="text-base font-semibold">GraphCanvas and React Flow</h2>
        <p>
          GraphCanvas is the canvas of this package, React Flow a widely used alternative.
          Selecting, dragging, panning and connecting work the same way in both; the table below
          lists what differs. In a test with 1,000 nodes, GraphCanvas drew only the 25 nodes in view
          and React Flow, with its default settings, all 1,000. The same scripted drag took about
          0.4 s and 1.2 s.
        </p>
        <p className="text-muted-foreground">
          Try a gesture in both canvases: they show the same graph.{" "}
          <a className="underline underline-offset-2" href={docsUrl}>
            How it was tested
          </a>
        </p>
      </div>
      <Comparison initialZoom={narrow ? 0.6 : 0.85} canvasHeight={narrow ? "20rem" : "26rem"} />
      <table className="w-full max-w-4xl border-collapse text-left text-sm">
        <caption className="pb-2 text-left font-semibold">What differs</caption>
        <thead className="text-xs text-muted-foreground max-sm:sr-only">
          <tr className="border-b">
            <th scope="col" className="py-2 pr-4 font-medium">
              Gesture
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              GraphCanvas
            </th>
            <th scope="col" className="py-2 font-medium">
              React Flow
            </th>
          </tr>
        </thead>
        <tbody>
          {differences.map(([gesture, graphCanvas, reactFlow]) => (
            <tr key={gesture} className="border-b align-top max-sm:grid max-sm:gap-0.5 max-sm:py-2">
              <th scope="row" className="font-medium sm:py-2 sm:pr-4">
                {gesture}
              </th>
              <td className="sm:py-2 sm:pr-4">
                <span className="text-muted-foreground sm:hidden">GraphCanvas: </span>
                {graphCanvas}
              </td>
              <td className="sm:py-2">
                <span className="text-muted-foreground sm:hidden">React Flow: </span>
                {reactFlow}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
