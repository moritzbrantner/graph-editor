# @moritzbrantner/graph-editor

Generic graph document utilities and React primitives for node graph editors.

## Hosted playground

The [Graph Editor playground](https://moritzbrantner.github.io/graph-editor/)
offers an interactive workflow-graph workbench and diagram builders. Its existing
test fixtures can also be explored directly: `?fixture=large-graph` exercises a
5,000-node graph (add `&virtualization=off` for comparison, or `&ties=200` for wire ties),
`?example=wire-tie-bundle` opens four crossing edges to bundle with wire ties,
`?example=canvas-notes` shows free-standing and attached canvas notes,
`?fixture=canvas-connection-validation` exercises connection validation, and
`?fixture=composed-node-body` exercises custom controls in graph nodes.
`?fixture=react-flow-comparison` renders one small graph in `GraphCanvas` and in a pinned,
development-only React Flow reference side by side; see
[docs/react-flow-comparison.md](docs/react-flow-comparison.md) for the gesture journey, the
classified divergences and timings.

The playground dogfoods the same commit-pinned shared settings and input-bindings packages
as its sibling editors. Its header's **Preferences** panel stores a **Read-only canvas**
preference through a `@moritzbrantner/settings-browser` session (user scope). The preference
feeds `GraphWorkbench`'s `readOnly` prop, and the workflow toolbar's **Read only** button
toggles the same preference. The panel also rebinds three playground shortcuts with the
`@moritzbrantner/input-bindings-react` editor: **Show workflow example** (`F8`), **Show
diagram examples** (`F9`) and **Toggle read-only canvas** (`F10`). The
`@moritzbrantner/input-bindings-web` runtime dispatches them while the panel is closed and
pauses while it is open. It listens on `window` and skips any key the canvas or workbench
already handled, so a shortcut remapped onto a canvas key such as `Delete` never fires
together with the canvas command. Bindings persist in the portable input-bindings format
with an explicit registry version, and corrupt stored preferences fall back to defaults.
`GraphCanvas` keeps selection, dragging, marquee, panning, zooming, rewiring and its own
shortcuts. Fixtures such as `?fixture=large-graph` run without the shell.

Validation builds and checks the playground artifact (`bun run verify:pages`) on
every pull request and `main` push. After `main` validation succeeds, the shared
GitHub Pages workflow deploys that same artifact without rebuilding it. The generic graph
canvas retains authority over selection, dragging, panning and connections.
For related hosted editors, see [Workflow Editor](https://moritzbrantner.github.io/workflow-editor/)
and [Timeline Editor](https://moritzbrantner.github.io/timeline-editor/).

Locally, run `bun run dev:examples`. The deployment build is `bun run build:pages`, and
`bun run verify:pages` also checks that the built page loads only assets in the artifact.

Built on `@moenarch/editor-core` for shared document serialization, history, hotkeys,
viewport math, indexing, and entity selection primitives. Graph adapters and graph semantics
remain owned by this package.

## Graph vocabulary

**Graph Document**:
A Graph Editor specialization of an Editor Core Document: portable persisted graph content containing nodes, edges, optional groups, and optional persisted viewport state.
_Avoid_: Runtime state, canvas state, core document schema

**Node**:
An addressable graph entity with a stable identity, label, position, and optional ports.
_Avoid_: Vertex, block

**Port**:
A named input or output endpoint on a node that an edge may attach to. Ports may carry kind or type constraints.
_Avoid_: Socket, handle

**Edge**:
A persistent directed graph entity from a source node port to a target node port.
_Avoid_: Link, wire, connection

**Connection**:
A proposed or transient endpoint pair used while validating, creating, or rewiring an edge.
_Avoid_: Edge, link

**Group**:
A lightweight visual and organizational graph entity that contains nodes in a graph document. A group is flat and does not contain its own graph document. A group can be collapsed (`minimized: true`): a presentation state that draws it as one card and never changes nodes, edges or ports.
_Avoid_: Folder, nested graph, subgraph (for a collapsed group)

**Wire Tie**:
Persisted layout metadata that routes existing edges through one movable point in graph coordinates, so a dense bundle reads as one cable. A wire tie references stable edge ids; it is not a node, port, edge or connection, never changes connectivity, and each member edge stays independently selectable, rewirable and removable. An edge belongs to at most one wire tie.
_Avoid_: Reroute node, bus, junction, multi-edge

**Note** (annotation):
Persisted presentation metadata holding plain text in a box on the canvas, optionally attached to a node or group that it follows. A note is not a node, port or edge and never changes connectivity; deleting its target detaches it.
_Avoid_: Comment node, sticky node, label

**Graph Selection**:
A graph-specific selection projection containing selected nodes, edges, and optional groups.
_Avoid_: Highlight, focus, core selection model

**Primary Graph Selection**:
The selected graph entity treated as the anchor for inspection or follow-up actions when multiple graph entities are selected.
_Avoid_: Active item, focused item

**Viewport**:
Optional persisted view state for the visible graph coordinate space, including pan position and zoom.
_Avoid_: Camera, runtime state, screen state

## Install

The npm registry still serves `0.2.0`, the last published release. It predates everything listed
under "Unreleased" in [RELEASE_NOTES.md](RELEASE_NOTES.md), and this README describes the
current source.

### Installing from git

Pin an exact commit of the `dist/graph-editor` branch, which holds the built package:

```sh
bun add "@moritzbrantner/graph-editor@github:moritzbrantner/graph-editor#<dist commit>"
```

A distribution commit installs without building anything: it carries the packed `dist/` output
and an install-inert manifest (no lifecycle scripts, no devDependencies), so no
`trustedDependencies` entry is needed. Its own dependencies are distribution pins too
(`@moenarch/editor-core` on `dist/editor-core`, `@moritzbrantner/ui` on `dist/ui`), so one pin
gets a fully built, fully pinned graph. Provide the `react` and `react-dom` peers.

Disable Renovate digest updates for dist-pinned packages; a digest update would follow the
unbuilt default branch instead of the dist branch:

```json
{
  "packageRules": [
    {
      "matchPackageNames": ["@moritzbrantner/graph-editor"],
      "matchUpdateTypes": ["digest"],
      "enabled": false
    }
  ]
}
```

To bump a dist pin, read the latest distribution commit and pin it:

```sh
gh api repos/moritzbrantner/graph-editor/branches/dist/graph-editor --jq .commit.sha
```

The same works for this repository's own pins (`gh api repos/moritzbrantner/editor-core/branches/dist/editor-core …`,
`gh api repos/moritzbrantner/ui/branches/dist/ui …`). Distribution branches only fast-forward,
so a pinned commit stays reachable.

The `Package distribution` workflow (`.github/workflows/package-dist.yml`) publishes a new
distribution commit after every push to `main`, once it installs into a scratch consumer with
scripts disabled and every export resolves and imports. Pull requests run the same steps without
pushing. To prepare and verify the distribution commit locally without pushing, run
`bun run dist:git`; the result is in `target/npm/git-dist.json`. The scripts
(`scripts/pack-packages.ts`, `scripts/publish-git-dist.ts`, `scripts/verify-git-dist-install.ts`)
are copied unchanged from `moritzbrantner/ui`; only `git-dist.config.json` is repository-specific.

Legacy source-commit pins (`git+https://github.com/moritzbrantner/graph-editor.git#<main commit>`
plus `trustedDependencies`) still build through `prepare` (`scripts/prepare-git-install.ts`), and
`bun run verify:git-install` checks that path, but they need a toolchain at install time and fail
as transitive dependencies; new pins use `dist/graph-editor`.

## Local Development

```sh
bun install --frozen-lockfile
bun run verify
bun run dev:examples
```

Use `bun run verify:full` before larger releases. It runs the fast checks, coverage, the checked
Pages build, and the Playwright e2e suite.

`bun run verify` also runs two governance checks. `check:conventions` checks that the installed
coding-agent-conventions snapshot (`conventions.json`, `conventions.lock.json`, `.conventions/`)
is intact. `check:package` checks that package and release metadata, the export map, the build
entries and the export smoke test agree. Repository-local convention exceptions live in
[AGENTS.md](AGENTS.md).

## Main APIs

- `GraphCanvas` and `GraphNode` for controlled React graph editing primitives.
- `GraphWorkbench` for a compact generic graph editor shell with multi-select, groups, panning,
  wheel zoom, clipboard, import/export, and inspectable node/edge/group properties.
- `normalizeGraphEditorDocument(...)`, `validateGraphEditorDocument(...)`, and mutation helpers.
- `createGraphEditorAddNodeOperation(...)` and other semantic graph operation factories.
- `createGraphEditorRuntime(...)` and `applyGraphEditorOperation(...)` for headless editing,
  undo/redo, normalized selection, diagnostics, and dirty state.
- `createGraphEditorCommands(...)` and shortcut helpers for generic graph editor command menus.
- `serializeGraphEditorDocument(...)`, patch helpers, plugin registries, interaction sessions, and
  deterministic operation-log helpers for headless integrations.
- `copyGraphEditorSelection(...)`, `pasteGraphEditorClipboardPayload(...)`, and selection helpers.
- `layoutGraphEditorDocument(...)` for deterministic Dagre-powered layout.
- `getGraphEditorNodeSize(...)` for headless deterministic node measurement.

## Layers

- `@moritzbrantner/graph-editor/core`: document types, validation, normalization, mutation
  helpers, graph adapters, indexes, and selection conversion.
- `@moritzbrantner/graph-editor/operations`: semantic graph edits that can be used without React.
- `@moritzbrantner/graph-editor/runtime`: operation runtime integration with undo/redo,
  normalized selection, validation diagnostics, and saved/dirty tracking.
- `@moritzbrantner/graph-editor/commands`: command definitions, shortcut matching, and command
  resolution helpers.
- `@moritzbrantner/graph-editor/serialization`: graph document envelopes, JSON parsing, and
  migration-aware reads.
- `@moritzbrantner/graph-editor/persistence`: adapter-level runtime load/save helpers plus browser
  local storage and memory storage adapters.
- `@moritzbrantner/graph-editor/patches`: graph document diff/apply/invert helpers.
- `@moritzbrantner/graph-editor/plugins`: plugin registry, validator, preflight, and command
  composition helpers.
- `@moritzbrantner/graph-editor/interaction`: headless preview/cancel/commit interaction sessions.
- `@moritzbrantner/graph-editor/operation-log`: deterministic serialized operation-log helpers.
- `@moritzbrantner/graph-editor/react`: React canvas, node, inspector, palette, and workbench UI.

```ts
import {
  applyGraphEditorOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorRuntime,
} from "@moritzbrantner/graph-editor";

const runtime = createGraphEditorRuntime({
  initialDocument: { nodes: [], edges: [] },
});

const next = applyGraphEditorOperation(
  runtime,
  createGraphEditorAddNodeOperation({
    node: { id: "node-1", label: "Node 1", x: 0, y: 0 },
  }),
);
```

## Quickstarts

### Core

```ts
import {
  normalizeGraphEditorDocument,
  validateGraphEditorDocument,
} from "@moritzbrantner/graph-editor/core";

const document = normalizeGraphEditorDocument({
  nodes: [{ id: "source", label: "Source", x: 0, y: 0 }],
  edges: [],
});

const diagnostics = validateGraphEditorDocument(document);
```

Use `isGraphEditorDirectedAcyclicGraph(document)` for a yes/no check. It stops walking
at the first cycle after indexing the graph. Use `detectGraphEditorCycles(document)` for
diagnostics, which include one path per back edge in document traversal order. Parallel
edges can produce repeated paths. For a DAG, `topologicallySortGraphEditorNodes(document)`
visits dependencies in incoming edge order and returns the original nodes, dependencies
first. Sorting alone does not reject cycles.

These operations use explicit stacks. Work is linear in nodes and edges plus the length
of any paths returned. For repeated reachability queries against the same document, reuse
`createGraphEditorDocumentContext(document)` and call `context.canReach(fromId, toId)`.

### Operations

```ts
import { createGraphEditorAddNodeOperation } from "@moritzbrantner/graph-editor/operations";

const operation = createGraphEditorAddNodeOperation({
  node: { id: "node-1", label: "Node 1", x: 0, y: 0 },
});
```

### Runtime

```ts
import { createGraphEditorAddNodeOperation } from "@moritzbrantner/graph-editor/operations";
import {
  applyGraphEditorOperation,
  createGraphEditorRuntime,
} from "@moritzbrantner/graph-editor/runtime";

let runtime = createGraphEditorRuntime({ initialDocument: { nodes: [], edges: [] } });
runtime = applyGraphEditorOperation(
  runtime,
  createGraphEditorAddNodeOperation({
    node: { id: "node-1", label: "Node 1", x: 0, y: 0 },
  }),
);
```

### Commands

```ts
import { createGraphEditorCommands } from "@moritzbrantner/graph-editor/commands";

const commands = createGraphEditorCommands({
  context: {
    document: { nodes: [], edges: [] },
    selection: { nodeIds: [], edgeIds: [] },
    readOnly: false,
  },
  actions: {
    undo() {},
    redo() {},
    copy() {},
    paste() {},
    duplicate() {},
    delete() {},
    "select-all"() {},
    "fit-view"() {},
    "auto-layout"() {},
    "export-json"() {},
    "import-json"() {},
    "group-selection"() {},
    "ungroup-selection"() {},
  },
});
```

### Layout

```ts
import {
  getGraphEditorNodeSize,
  layoutGraphEditorDocument,
} from "@moritzbrantner/graph-editor/layout";

const result = layoutGraphEditorDocument(document, { direction: "right" });
const size = getGraphEditorNodeSize(result.document.nodes[0]);

// Arrange only a selection; pinned nodes and every node outside `nodeIds` keep their position.
const arranged = layoutGraphEditorDocument(document, {
  nodeIds: ["validate", "enrich", "route"],
  pinnedNodeIds: ["validate"],
});
arranged.diagnostics; // cycles, unknown ids, displaced nodes, unseparable pinned overlaps, …
```

Layout is deterministic, and ties are broken by document order. Group members stay together
(`groups: "cluster"`, the default), and other arranged nodes keep clear of groups whose members
all stay fixed. Arranged nodes move along the cross axis to keep clear of fixed nodes. Set
`avoidOverlaps: false` to turn this off. `GraphWorkbench` arranges only the selection when two or
more nodes, or a group, are selected. Its `layoutOptions` prop passes options such as
`pinnedNodeIds` to the built-in layout.

Expanded nodes use 24px port rows when column captions are hidden and 30px rows otherwise,
`graphEditorNodePortRowGap` (2px) apart. `getGraphEditorNodeSize` and
`getGraphEditorNodePortCenterOffset` use the same values as the rendered rows, so edges, snapping
and bounds match the anchors drawn on the node edge.

Every node has one of three presentations (`getGraphEditorNodePresentation`), and
`getGraphEditorNodeGeometry(node, options)` returns its complete deterministic geometry: size,
header and body heights, and an anchor (`x`, `y` from the node's top-left) for every port.
Rendering, edges, snapping, hit testing, selection bounds and the minimap all read it.

- `default`: header, optional composed body and one row per port.
- `compact` (`variant: "compact"`): an intrinsically small node, one fixed 240×48 line with its
  label and a one-line port summary. It has no description, body, category chip, menu or
  minimize control. Every port is an edge anchor, and each side spreads its anchors evenly over
  the line. `minimized` has no effect on a compact node.
- `minimized` (`minimized: true`): a temporary collapsed form of a normal node, one stable
  230×36 line (`nodeWidth` can widen it) with the label, optional minimized content and the
  controls. Each side routes wires to its midpoint. A single port stays directly usable.
  Multiple ports share a count button. Hover, tap or press Enter to inspect the named ports,
  then choose one by click, keyboard or dragging a wire into the list. Escape dismisses it.
  Edges keep their original port IDs and expanding restores each endpoint.

### Serialization

```ts
import {
  parseGraphEditorDocumentJson,
  readSerializedGraphEditorDocument,
  serializeGraphEditorDocument,
} from "@moritzbrantner/graph-editor/serialization";

const serialized = serializeGraphEditorDocument(document, {
  exportedAt: false,
  metadata: { source: "importer" },
});

const fromEnvelope = readSerializedGraphEditorDocument(serialized);
const fromJson = parseGraphEditorDocumentJson(JSON.stringify(serialized));
```

### Persistence

```ts
import {
  createGraphEditorLocalStorage,
  loadGraphEditorRuntimePersistence,
  saveGraphEditorRuntimePersistence,
} from "@moritzbrantner/graph-editor/persistence";
import { createGraphEditorRuntime } from "@moritzbrantner/graph-editor/runtime";

const storage = createGraphEditorLocalStorage({ key: "graph-editor:document" });

let runtime = createGraphEditorRuntime({ initialDocument: { nodes: [], edges: [] } });
runtime = (await loadGraphEditorRuntimePersistence(runtime, storage)).runtime;
runtime = (await saveGraphEditorRuntimePersistence(runtime, storage, { force: true })).runtime;
```

`loadGraphEditorRuntimePersistence` clears operation history after replacing the committed document
snapshot. `createGraphEditorMemoryStorage(document)` is available for tests and examples without a
browser storage dependency.

### Patches

```ts
import {
  applyGraphEditorDocumentPatch,
  diffGraphEditorDocuments,
} from "@moritzbrantner/graph-editor/patches";

const patch = diffGraphEditorDocuments(beforeDocument, afterDocument);
const nextDocument = applyGraphEditorDocumentPatch(beforeDocument, patch);
```

### Plugins

```ts
import { applyGraphEditorOperation, createGraphEditorRuntime } from "@moritzbrantner/graph-editor";
import { createGraphEditorAddNodeOperation } from "@moritzbrantner/graph-editor/operations";
import { createGraphEditorPluginRegistry } from "@moritzbrantner/graph-editor/plugins";

const qualityPlugin = {
  id: "quality",
  validators: [
    (document) =>
      document.nodes.some((node) => node.label === "Blocked")
        ? [{ path: "$.nodes", message: "Blocked label" }]
        : [],
  ],
  commands: [{ id: "quality.inspect", label: "Inspect" }],
};

createGraphEditorPluginRegistry([qualityPlugin]);

let runtime = createGraphEditorRuntime({
  initialDocument: { nodes: [], edges: [] },
  plugins: [qualityPlugin],
});
runtime = applyGraphEditorOperation(
  runtime,
  createGraphEditorAddNodeOperation({
    node: { id: "node-1", label: "Node 1", x: 0, y: 0 },
  }),
);
```

### Operation Logs

```ts
import { applyGraphEditorOperation, createGraphEditorRuntime } from "@moritzbrantner/graph-editor";
import {
  graphEditorOperationFromSerializedOperation,
  readGraphEditorOperationLog,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
} from "@moritzbrantner/graph-editor/operation-log";

const addNode = serializeGraphEditorOperation("graph.add-node", {
  type: "graph.add-node",
  node: { id: "node-1", label: "Node 1", x: 0, y: 0 },
});
const log = serializeGraphEditorOperationLog([addNode], { exportedAt: false });

const runtime = readGraphEditorOperationLog(log).reduce(
  (currentRuntime, operation) =>
    applyGraphEditorOperation(
      currentRuntime,
      graphEditorOperationFromSerializedOperation(operation),
    ),
  createGraphEditorRuntime({ initialDocument: { nodes: [], edges: [] } }),
);
```

Operation logs intentionally reject `graph.paste` and `graph.duplicate-selection` payloads unless a
consumer materializes their generated ids into deterministic patches or replacement documents.

### React

```tsx
import { GraphWorkbench } from "@moritzbrantner/graph-editor/react";

export function Editor() {
  return (
    <GraphWorkbench
      document={{ nodes: [], edges: [] }}
      nodeTemplates={[{ id: "task", label: "Task", inputs: [], outputs: [] }]}
      onDocumentChange={(nextDocument) => console.log(nextDocument)}
    />
  );
}
```

`GraphCanvas` supports controlled multi-selection through `selectedNodeIds`, `selectedEdgeIds`,
`selectedGroupIds`, and `onSelectionStateChange`. Use modifier-clicks to extend/toggle selection
and modifier-drag on the canvas to marquee-select nodes, edges, and groups. Dragging a node of a
multi-selection moves the whole selection; a click without movement selects only that node.
Empty-canvas drag pans the viewport, an empty-canvas click clears the selection, and modifier wheel
zooms around the pointer.

`GraphCanvas`'s toolbar (`showToolbar`, default `true`) is always one row, so the canvas below it
never moves when the width or the selection changes (#224). The title and the zoom controls always
show; the selection badge takes the free width and truncates. When the row runs out of width, the
detail level text hides from view (its status region still announces it) and then the other
actions (**Find node**, **Trace upstream**/**downstream**, **Add note**, **Delete selected**)
collapse, last first, into a **More actions** menu (`data-slot="workflow-builder-toolbar-menu"`)
that works with the keyboard and touch. What fits never depends on the selection. A row that is too
wide even with every action collapsed scrolls horizontally.

#### Surface gesture bindings

`surfaceGestures` chooses which modifier-and-wheel or modifier-and-drag input starts which
empty-canvas gesture. `GraphCanvas` still owns every gesture; the host only picks the inputs, as
plain serializable data (`GraphCanvasSurfaceGestures`):

- `wheel`: ordered rules `{ modifiers?, action }` with `action` one of `none` (the browser
  scrolls natively), `pan-x`, `pan-y`, `pan` (both axes, for trackpads) or `zoom` (around the
  pointer). `pan-x` takes the vertical delta when the device reports no horizontal one, so a
  plain wheel can pan sideways; `pan-y` does the reverse for Shift+wheel.
- `drag`: ordered rules for a primary-button drag on the empty canvas, `action` one of `pan`,
  `marquee`, `wire-tie` or `none` (no gesture; a click still clears the selection).
- `wheelZoom`: `step` (10% per wheel event) or `continuous` (`exp(-deltaY * 0.002)` per pixel).
  Line deltas count 16 pixels per line and page deltas one visible surface size per page.

`modifiers` maps `ctrl`, `shift`, `alt` and `meta` to `true` (held), `false` (not held) or
nothing (either). The first rule that matches and whose gesture is enabled wins: `pan` and wheel
pans need `enablePan`, `marquee` needs `enableMarqueeSelection`, `zoom` needs `enableWheelZoom`,
and `wire-tie` needs editable wire ties. No match is `none`. An omitted field keeps
`graphCanvasDefaultSurfaceGestures`, today's mapping: Ctrl/Cmd+wheel zooms in steps, a plain wheel
scrolls natively, Alt+drag draws a tie stroke, Shift/Ctrl/Cmd+drag draws a marquee and a plain drag
pans. Touch and keyboard input do not use the mapping: one finger always pans (or draws a marquee
when panning is off), and wheel over a popover inside the canvas scrolls the popover.
`resolveGraphCanvasWheelAction` and `resolveGraphCanvasSurfaceDragAction` resolve a mapping
outside the canvas, for example for hints. `GraphWorkbench` passes `surfaceGestures` through.

A host with an input profile keeps these inputs as shared input bindings and derives the mapping,
so profile edits and conflict checks stay in `@moritzbrantner/input-bindings`. `GraphCanvas` does
not depend on that package; the adapter reads `Binding` values structurally:

```tsx
const surfaceGestures = {
  ...getGraphCanvasSurfaceGesturesFromBindings(profileBindings, {
    "canvas.zoom": "zoom", // WheelStroke + ctrl
    "canvas.pan-horizontal": "pan-x", // WheelStroke, no modifiers
    "canvas.pan-vertical": "pan-y", // WheelStroke + shift
    "canvas.marquee": "marquee", // MouseButtonStroke button 0 + shift/ctrl/meta
    "canvas.pan": "pan", // MouseButtonStroke button 0
  }),
  wheelZoom: "continuous",
};

<GraphCanvas nodes={nodes} edges={edges} surfaceGestures={surfaceGestures} />;
```

Single-stroke `WheelStroke` (any direction) and primary `MouseButtonStroke` bindings become rules
for their exact modifiers; other strokes, `when` contexts and priorities are ignored, and on a
conflict the earlier binding wins. The playground's `?fixture=surface-gestures` shows Workflow
Editor's mapping built this way (`&mapping=default` shows the built-in one). To add a gesture
input, add a rule (or a binding and an `actions` entry); a new gesture kind is a new action value
handled by the canvas.

Connection lifecycle callbacks are split by intent:

```tsx
<GraphCanvas
  nodes={nodes}
  edges={edges}
  groups={groups}
  onConnectionCreate={(connection) => {
    // add one edge
    return true;
  }}
  onConnectionRewire={(edge, connection) => {
    // update edge in place; preserve edge.id
    return true;
  }}
  onConnectionDelete={(edge, reason) => {
    // remove one edge
  }}
/>
```

`isConnectionValid` is the only connection authority. When it refuses a pointer drop or a
keyboard attempt, the canvas shows the reason in a polite status region
(`data-slot="workflow-builder-connection-status"`), previews it next to the pointer while a drag
hovers the refusing port, and calls `onConnectionReject`. Each built-in reason (`cycle`,
`duplicate`, `input-occupied`, `kind-mismatch`, `missing-node`, `missing-port`,
`self-connection`, `type-mismatch`) has its own sentence. A checker can return a `message` with
domain details, which the canvas shows verbatim:

```tsx
<GraphCanvas
  nodes={nodes}
  edges={edges}
  isConnectionValid={(input) => {
    const validity = getGraphCanvasConnectionValidity(input);
    return validity.reason === "type-mismatch"
      ? { ...validity, message: "Expected an image, received a number" }
      : validity;
  }}
  onConnectionReject={(rejection) => console.log(rejection.input, rejection.message)}
/>
```

#### Contextual create from a released wire

A connection drag released away from any port it could connect to calls `onConnectionDrop`
before the preview clears. Hosts use it for the "drag a port into empty space, pick a node,
auto-connect" loop without tracking the gesture themselves. The drop carries:

- `operation`: `create` for a new drag, `rewire` for a dragged endpoint of an existing edge (then
  also `edge`);
- `endpoint`: `{ nodeId, portId, direction }`, the port the drag is still attached to. A new drag
  and a dragged edge target report the source `output`; a dragged edge source reports the target
  `input`;
- `target`: `canvas` for the empty workspace (edges and group frames included, with `groupId`
  inside a group frame), or `node` with `nodeId` for a release on a node body;
- `clientPoint` (to place a menu) and `graphPoint` (graph coordinates at the current pan and zoom,
  to place the new node), and the `pointerType`.

Return `true` to take the drop. The canvas then does nothing else: a new drag does not call
`onConnectionCancel`, and a rewired edge stays attached, so the host can replace it in the same
edit. Otherwise the release behaves as before (cancel, or detach the rewired endpoint). No drop is
reported for a tap (click-to-connect), a release on a port of the needed direction (accepted or
refused, see `onConnectionReject`), a release outside the canvas or over the minimap, Escape, or a
cancelled pointer. `GraphWorkbench` passes the same drop with its controller as
`onConnectionDrop(drop, controller)`.

```tsx
<GraphCanvas
  nodes={nodes}
  edges={edges}
  onConnectionDrop={(drop) => {
    if (drop.target !== "canvas" || drop.operation !== "create") return;
    // The host owns candidates, validation and the atomic create-and-connect edit.
    openNodeSearch({ at: drop.clientPoint, place: drop.graphPoint, from: drop.endpoint });
    return true;
  }}
/>
```

The canvas never offers candidates or creates nodes. Drags start from outputs or from existing
edge endpoints; a drag from an unconnected input (a reverse, "find me a source" drag) and a
keyboard equivalent are not part of this callback. Keyboard and touch users can reach the same
host search from a port command.

#### Inserting a node into a connection

Dragging one node, or an HTML drag-and-drop payload such as a palette template, onto an edge can
split that edge through the node. The canvas owns the gesture: it hit-tests the edge under the
pointer on the drawn path (wire-tie detours included, within 8 screen pixels and never less than
the 16px hit stroke) through the edge spatial index on large graphs and the edge render plan
otherwise, and it draws the preview. The host owns the meaning: which ports, whether it is
allowed, and the edit.

- `getNodeDropOnEdge(input)` is called when the hovered edge changes. `input` has the `edge`, the
  `item` (`{ type: "node", nodeId }` or `{ type: "external", dataTransfer }`), `graphPoint`,
  `clientPoint` and `pointerType`. Return `{ valid, label?, preview? }` to preview it, or `null`
  to ignore that edge. `preview: { inputPortId, outputPortId }` names the dragged node's ports, so
  the ghost wires end on them. Omit it when the node has several matching port pairs: the
  canvas then draws the wires to the node's sides, and the host asks at the drop.
- A valid verdict outlines the edge with a wide band and draws two dashed ghost wires (source to
  node, node to target). A refused one draws the edge dotted. The `label`, or a default sentence,
  is shown beside the pointer and announced in a polite status region
  (`data-slot="workflow-builder-edge-drop-status"`). The state does not depend on color alone.
- `onNodeDropOnEdge(drop)` is called on release over a valid verdict. `drop` has the same fields,
  plus `verdict` and, for a dragged node, `nodes` with the dragged positions. Return `true` to
  take the drop. A taken node drop skips `onNodesChangeEnd`, so the host commits the positions
  and the split as one edit. A taken payload drop stops the `drop` event, so the host's own
  canvas drop handler does not add the payload again.

Escape keeps the rest of a node drag an ordinary move. A cancelled pointer, a refused verdict, or
a drop the host does not take ends as an ordinary move or payload drop, and the edge is untouched.
Only a single dragged node is offered. Multi-node and group drags, and the dragged node's own
edges, are never candidates. Without these callbacks nothing changes. With only
`onNodeDropOnEdge`, every edge under a dragged node previews as valid. Payloads always need
`getNodeDropOnEdge`. During `dragover`, browsers expose only `dataTransfer.types`, so a palette
remembers the template it started dragging (see `?fixture=edge-insert`).

```tsx
<GraphCanvas
  nodes={nodes}
  edges={edges}
  getNodeDropOnEdge={({ edge, item }) => {
    if (item.type !== "node") return null;
    const pairs = findBridgePorts(edge, item.nodeId); // host-owned validation
    if (pairs.length === 0) return { valid: false, label: "No matching ports" };
    return pairs.length === 1 ? { valid: true, preview: pairs[0] } : { valid: true };
  }}
  onNodeDropOnEdge={(drop) => {
    const pairs = findBridgePorts(drop.edge, drop.item.nodeId);
    if (pairs.length > 1) openPortChoice(drop.clientPoint, drop); // ambiguity stays host-owned
    else commit(splitEdge(drop.nodes, drop.edge, pairs[0])); // one undoable edit
    return true;
  }}
/>
```

`GraphWorkbench` passes all three Edge callbacks with its controller (`getNodeDropOnEdge(input,
controller)`, `onNodeDropOnEdge(drop, controller)`, `getEdgeMenuItems(edge, controller)`). A
recorded `controller.actions.updateDocument` during a node drag ends the drag, so the move and
the split are one undo step.

#### Edge context actions

`getEdgeMenuItems(edge)` gives an edge a context menu. It uses the node menu's primitive and the
same item shape (`id`, `label`, `disabled`, `destructive`), and `onSelect(edge, context)`.
A right-click or a touch long-press on the edge opens it at the press point. ContextMenu or
Shift+F10 on a focused edge opens it at the middle of the edge, or at its wire tie. Opening
selects the edge. `context` has `input` (`pointer` or `keyboard`) and the `graphPoint` and
`clientPoint` of that anchor, so an "Insert node…" action can open the host's node search there.
Closing returns focus to the edge, unless the action moved focus elsewhere. An empty list opens
nothing. `edgeMenuLabel` replaces the default heading, "Source · port → Target · port".

#### Composing node content

Domain editors put their own controls inside nodes through `renderNodeBody`. They don't need
portals, DOM queries or CSS overrides. GraphCanvas keeps owning selection, dragging, connections
and geometry:

```tsx
<GraphCanvas
  nodes={nodes}
  edges={edges}
  getNodeBodyHeight={(node) => (node.kind === "threshold" ? 48 : 0)}
  renderNodeBody={({ node, readOnly, height }) => (
    <ThresholdField nodeId={node.id} disabled={readOnly} />
  )}
/>
```

- The body sits between the header and the ports of expanded nodes. Minimized and compact nodes
  have none.
- `getNodeBodyHeight` feeds the one geometry model (`GraphNodeLayoutOptions.nodeBodyHeight`), so
  port anchors, edges, snapping, bounds and `alignGraphEditorNodes` / `distributeGraphEditorNodes`
  (via their `layoutOptions` argument) stay consistent.
- Pointer interaction inside the body never starts a node drag (see "Node drag ownership" below).
  Graph shortcuts such as Delete and Shift+Arrow ignore keys pressed on body content.
- `renderMinimizedNodeContent` shows compact content, such as one value field, inline in a
  minimized node's header. It fits the fixed minimized geometry and also never starts a drag.
  `GraphNode` takes it as `minimizedContent`.
- `renderPortContent({ node, port, direction })` puts compact content, such as an inline port
  name editor, on an expanded node's port row. It covers the row's label and type but not the
  anchor at the outer edge, so the socket stays a connection target. The port row keeps its fixed
  height (`graphEditorNodePortRowHeight`), the port button keeps its role and label, and the
  content never starts a drag.
- `getNodeMenuItems(node)` fills the node's action menu (the "⋯" trigger), so a consumer does
  not need its own action overlay. `nodeMenuLabel` names the menu.
- `renderNodeTitle({ node, selected, readOnly })` replaces the header's select button and label,
  for example with an inline rename field. Return `undefined` to keep the default title. The
  title area never starts a drag. `GraphNode` takes it as `titleContent`.
- `GraphNode` accepts the same content as `body` + `nodeBodyHeight`. `GraphNodeBody` is the
  exported slot component, alongside `GraphNodeMenu`, `GraphNodeMinimizeButton`,
  `GraphNodePortColumn` and `GraphNodeMinimizedPorts`.

#### Node chrome, focus and connection targets

- A node's face keeps only what changes the next action: its label, category chip, and a status
  icon for a non-idle status (a distinct shape per success, warning, error, running and info). Secondary actions live in one action surface
  (`GraphNodeActions`, `data-slot="graph-node-actions"`): `renderNodeActions(context)` content
  (`GraphNode` `actions`), and the menu. The collapse chevron stays visible beside the title. The surface shows while the node is
  hovered, keyboard-focused or selected, or its menu is open, and always on touch screens. It
  stays in the tab order otherwise, so Tab from the title reaches every action and reveals it. A
  node without menu items renders no menu trigger.
- Selection is the node's primary-accent border and halo (`data-selected`). Keyboard focus
  anywhere in the node is a separate, offset foreground outline, so either state is visible
  without the other. An unselected warning or error node also tints its whole border.
- During a connection gesture (a pointer drag, an output activated by keyboard, or an edge
  rewire), `GraphCanvas` classifies every candidate port with `isConnectionValid`, the same
  checker a drop uses. Ports and node shells carry `data-connection-target`: `origin` for the fixed
  end, `compatible` (emphasized dot and row) and `incompatible` (dimmed dot). An incompatible
  port stays a target: its tooltip and accessible description carry the exact rejection sentence,
  and activating or hovering it reports the same rejection. `getGraphCanvasConnectionTargets`
  computes the states headlessly, `GraphNode` renders them from `connectionTargets`, and
  `renderPortContent` receives the port's `connectionTarget`.

#### Semantic zoom

`GraphCanvas` draws each node at a detail level chosen from the zoom (`semanticZoom`, also on
`GraphWorkbench`). At low zoom it keeps graph structure and node identity; zooming in reveals
labels and ports, then inline settings:

| Level      | Zoom (default)           | A node draws                                                                                        |
| ---------- | ------------------------ | --------------------------------------------------------------------------------------------------- |
| `overview` | below `labelsZoom` (0.6) | shell, tone, selection, status icon, and a label that stays about 12 screen pixels tall             |
| `labels`   | from `labelsZoom`        | header, description, chip, menu, labels and ports; the body keeps its space as an empty placeholder |
| `full`     | from `fullZoom` (0.75)   | everything, including `renderNodeBody`, `renderPortContent` and `renderMinimizedNodeContent`        |

- Geometry never depends on the level. Every node keeps the size and port anchors of
  `getGraphEditorNodeGeometry`, so edges, hit testing, snapping, bounds and the minimap are the
  same at every level and a level change moves nothing. Manual minimize/restore is a separate,
  persisted presentation that applies at every level.
- Transitions are stable: once the zoom crosses a threshold, it must move back past it by
  `hysteresis` (0.03) before the level returns, so a resting or jittery zoom never flips the
  level. Wheel and pinch zoom stay anchored at the pointer, and toolbar zoom at the middle of the
  view, so **Fit view** and zooming back in return to the same place. `GraphWorkbench`'s toolbar
  runs the canvas's own zoom and Fit view through `GraphCanvas` `viewportControlRef`
  (`zoomTo(zoom)`, `fitView()`), which other host chrome can use the same way.
- Interaction reveals detail where it is needed. The focused node is drawn in full, so Tab
  into an overview node reaches its ports and settings and its focus outline stays at least 2
  screen pixels wide. The nodes of a connection gesture, and the node a connection drag hovers,
  are drawn with their ports, so a connection can be targeted at any level. A level change keeps
  focus, selection and the viewport, and never edits the document.
- Nothing is only visual: an overview node's select button keeps the label as its name and
  describes its ports and status (`describeGraphNodeOverview`, as `aria-description`). The
  toolbar shows the level next to the zoom in a polite status region. At overview, edges keep a
  stroke of at least 2 screen pixels.
- Hosts choose per node type with `getNodeDetailLevel(node, level)`, for example `full` for a
  preview node that stays useful when small; focus and connection gestures can still raise it.
  `onDetailLevelChange(level)` reports changes, `semanticZoom={{ labelsZoom, fullZoom,
  hysteresis }}` moves the thresholds, and `semanticZoom={false}` draws full detail at every
  zoom. Surfaces and nodes carry `data-detail-level`. `GraphNode` takes the same `detailLevel`
  outside a canvas; `getGraphCanvasDetailLevel` and `resolveGraphCanvasSemanticZoom` compute
  levels headlessly.
- Less detail is less work. Overview nodes mount no port rows or host content: on the 5,000-node
  fixture at zoom 0.1 (`?fixture=large-graph&zoom=0.1`, compare `&semanticZoom=off`), the same
  1,015 rendered nodes mount 17,478 instead of 41,838 viewport elements and no ports. Work
  counters `nodeDetailPlans` and `portsRendered` record it. `?fixture=semantic-zoom` shows a mixed
  graph at every level.

#### Finding nodes and tracing dependencies

Large graphs are navigated without hunting: find an existing node, bring it into view, and
trace what it depends on or what depends on it. Neither edits the document, adds history or
changes execution; both work read-only.

- **Find** (`nodeFinder`, on by default, also on `GraphWorkbench`). Ctrl/Cmd+F on the canvas, or
  the toolbar's **Find node**, opens a search field over the existing node instances (a palette
  search finds templates to create instead). Results match the label, id, category and group,
  ranked exact label, label prefix, word prefix, then any other match, and each shows a
  disambiguating line (detail, `in <group>`, id) so repeated labels stay apart. Arrow keys move,
  Enter chooses (the best match by default), Escape closes and returns focus without changing
  anything. Choosing selects the node and, unless it already sits in view, centers its full
  bounds at `focusZoom` (1) or the current closer zoom, zooming out as far as it needs to fit,
  within `minZoom` and `maxZoom`. Focus then moves to the node, so it draws in full detail and
  the keyboard continues from it. Hidden nodes are never results.
- **Host text** (`nodeFinder={{ getNodeSearchText(node) }}`) returns a result title, a detail
  line and extra keywords. A host that collapses nested content into one visible node lists the
  hidden nodes' text as that node's keywords, so finding a nested node reveals its container:
  no second graph index is involved. `limit` (50) caps the listed results; the status says how
  many more match.
- **Trace** (`dependencyTrace` and `onDependencyTraceChange`, controlled, or
  `defaultDependencyTrace`). A trace is root node ids and a direction: `upstream` (what the
  roots depend on), `downstream` (what depends on them) or `both`. Nodes and edges on its paths
  keep full strength, traced edges draw heavier, and everything else fades. Shape tells the trace
  from selection: roots get a double outline and path nodes a dashed one, while selection keeps
  its solid border. Every branch and parallel edge stays on the path, edges through wire ties
  keep their trace (a tie with no traced member fades), and cycles end. A bar announces the
  trace politely ("Upstream of Merge: 4 nodes, 5 connections"), switches the direction and
  clears it; Escape clears the trace before it clears the selection. The canvas toolbar's
  **Trace upstream**/**Trace downstream** trace the selection.
- **GraphWorkbench** adds the commands `find-node` (`Mod+F`), `trace-upstream` and
  `trace-downstream` (rebindable, unbound by default) to its toolbar's Navigate group, the
  selected node's context pad and the hotkey settings, with `controller.view.nodeFinderOpen`,
  `controller.view.dependencyTrace` and `controller.actions.findNode`, `traceSelection` and
  `clearDependencyTrace` for custom chrome.
- **Headless.** `createGraphEditorNodeSearch(nodes, { groups, getNodeSearchText,
  excludeNodeIds })` and `traceGraphEditorDependencies(context, rootNodeIds, direction)` (over a
  `createGraphEditorDocumentContext`) are the same logic without React, and
  `getGraphCanvasViewportForBounds` is the placement that Fit view and focusing share.
- **Bounded work.** The finder builds its entries only while open and tests each node once per
  query (`nodeSearches`, `nodeSearchCandidates`). A trace walks only the edges of the traced
  nodes (`dependencyTraces`, `dependencyTraceVisits`), and moving nodes never retraces. The
  playground fixture `?fixture=find-and-trace` is a dense branching pipeline with repeated
  labels and an off-screen node.

#### Theme tokens

The React layer draws its nodes, ports, edges and canvas chrome only from the semantic tokens of
the shared `@moritzbrantner/ui` theme, so a host inherits whichever theme it imports, in light
and dark, without local CSS overrides. Import exactly one ui theme stylesheet (the playground uses
Studio, the editor reference theme), ui's `component-sources.css`, and let Tailwind scan
graph-editor's output:

```css
@import "@moritzbrantner/ui/studio/styles.css";
@import "@moritzbrantner/ui/component-sources.css";
@source "../node_modules/@moritzbrantner/graph-editor/dist/**/*.js";
```

Dark mode is the theme's `.dark` class on an ancestor (usually `<html>`). The tokens used:

| Surface                                                 | Tokens                                                                     |
| ------------------------------------------------------- | -------------------------------------------------------------------------- |
| Canvas background and dot grid                          | `--editor-canvas`, `--editor-canvas-grid` (`showGrid={false}` hides it)    |
| Node shell, header, labels                              | `--card`, `--card-foreground`, `--border`, `--muted`, `--muted-foreground` |
| Selection (node border and halo, edge, compatible port) | `--primary`                                                                |
| Keyboard focus                                          | `--foreground` (node outline), `--ring` (controls and ports)               |
| Status (header, border, icon, edge)                     | `--success`, `--warning`, `--destructive`, `--info`                        |
| Edges                                                   | `--muted-foreground`                                                       |
| Minimap, context pad, overlay panels                    | `--popover`, `--popover-foreground`                                        |
| Port types                                              | `--graph-editor-port-<type>`, else `--chart-1` … `--chart-8`               |

Port colors stay host-configurable and graph-editor ships no domain-specific type palette. An
explicit `port.color` wins. Otherwise a port draws `var(--graph-editor-port-<type>)`, where
`<type>` is the port's kind or type label lowercased with other characters as `-` (for example
`--graph-editor-port-geometry-set`), falling back to one of the theme's categorical `--chart-1` …
`--chart-8` tokens chosen by a stable hash of the type; value-less types (`any`, `unknown`,
`void`, `null`, …) use `--muted-foreground`. Define the variables once in the host stylesheet,
per theme mode if needed:

```css
:root {
  --graph-editor-port-geometry: oklch(0.6 0.15 150);
}
.dark {
  --graph-editor-port-geometry: oklch(0.75 0.15 150);
}
```

Color is never the only signal: port rows name their type, connection-target states also scale
or dim the anchor and carry an accessible description, and node statuses use distinct icons. The
legacy node `tone` hue names `emerald`, `amber`, `rose` and `sky` resolve to the success,
warning, error and info tones; `violet`, `cyan`, `indigo`, `fuchsia` and `slate` stay that hue,
drawn translucently.

#### Node drag ownership

Only declared drag surfaces move a node, so consumers compose ordinary controls without stopping
pointer or mouse events:

- The node shell, header (including the default title button) and port area are drag surfaces.
  They accept mouse, pen and touch drags, and never start text selection.
- Consumer slots (body, title, port content, minimized content) are not. Pressing, typing,
  toggling, choosing or selecting text there selects the node and focuses the control, but never
  moves it.
- Interactive elements never start a drag, even inside a surface: native form controls, buttons,
  links, labels, editable content and ARIA widget roles.
- `GraphNodeDragHandle` declares an extra surface inside consumer content, such as a grip in a
  body:

```tsx
renderNodeBody={({ node }) => (
  <div className="flex items-center gap-2">
    <ThresholdField nodeId={node.id} />
    <GraphNodeDragHandle aria-label={`Move ${node.label}`}>⠿</GraphNodeDragHandle>
  </div>
)}
```

The contract is the `data-graph-node-drag` attribute (`graphNodeDragAttribute`): the nearest
`"handle"` or `"none"` marker wins, and interactive elements count as `"none"` unless they carry
`"handle"` themselves. `getGraphNodeDragOwnership(target)` and `isGraphNodeDragTarget(target)`
resolve a pointer target the same way the canvas does.

Canvas gestures hold pointer capture until release, so a drag keeps its pointer when it leaves
the canvas or when an overlay appears under it. While it does, the browser sends no
`pointerenter`/`pointerleave` to what the pointer passes over. Node content that has to react
while a connection is dragged across it, as a collapsed port bundle opens its sockets, carries the
`data-graph-connection-drag-hover` attribute (`graphConnectionDragHoverAttribute`) and listens for
`graphConnectionDragEnterEvent` and `graphConnectionDragLeaveEvent`. The canvas dispatches them by
hit test as the drag moves, and a leave when the drag ends.

#### Wire ties

Wire ties (`document.wireTies`, `GraphCanvas` `wireTies`) gather existing edges into a visual
bundle. Each tie is `{ id, edgeIds, x, y }` in graph coordinates; members are routed from their
source port through their own slot in the tie to their target port, so every member keeps a
distinct, selectable path and its rewire handles. Try it in the playground with
`?example=wire-tie-bundle`.

- Create: the **Tie tool** (`wireTieMode`, also for touch) or Alt+drag draws a stroke across
  edges; the crossed edges become one tie at the crossing point. The `tie-edges` command ("Tie
  connections") ties the selected edges, or adds them to the one tie already holding some.
- Move: drag the tie, or focus it and use the arrow keys (Alt for 1px steps). Escape cancels a
  tie drag or stroke preview; a completed gesture or key press is one undoable change.
- Remove: the tie's remove control, Delete on a focused tie, or the `untie-edges` command
  ("Untie connections") for the selected edges. Edges are never removed or rewired.
- Inspect: hovering, focusing or selecting a tied edge reveals its whole route with "From"/"To"
  labels naming both ports; the other members of its tie dim. A tie prints its member count,
  so it never relies on color.

`onWireTiesChange(nextTies, change)` reports every edit as one `GraphEditorWireTieChange`
(`create`, `extend`, `move`, `remove`, `untie`); `GraphWorkbench` dispatches it as one
`graph.wire-tie` operation (`createGraphEditorWireTieOperation`), which is also replayable from
operation logs. `GraphCanvas` owns the gestures through its interaction controller, so a tie
gesture never runs beside a marquee, pan or node drag. Ties render through the same culling as
edges: a tie in view keeps its members rendered even when their endpoints are far away.

Ties stay attached to graph coordinates. Removing an edge drops it from its tie (an empty tie
disappears), rewiring keeps it in its tie, and moving a whole bundle (a group drag or a selection
that holds every endpoint, via `followGraphEditorWireTiesToNodes`) moves the tie with it; auto
layout moves a tie by its endpoints' mean offset. Hosts that drive `GraphCanvas` without the
workbench should apply the same helpers (`applyGraphEditorWireTieChange`,
`normalizeGraphEditorWireTies`).

#### Collapsed groups

A group collapses into a compact card and expands back in place (#162). The collapse state is the
group's `minimized` flag: presentation metadata saved with the document, like positions or wire
ties. Collapsing never adds, removes or rewires a node, port or Edge and never turns the group into
a subgraph, so validation, layout and anything compiled from the document are the same either way.
Try it with `?example=collapsible-groups`.

- Collapse and expand: the chevron on the group frame or card (`onGroupCollapsedChange(groupId,
  collapsed)`), the `collapse-groups` and `expand-groups` commands ("Collapse group", "Expand
  group", on the toolbar and the context pad; default hotkeys `Mod+ArrowUp` and `Mod+ArrowDown`,
  rebindable), or the inspector's Collapsed field. The commands act on selected groups and the groups
  of selected nodes. Every change is one undoable `graph.collapse-groups` operation
  (`createGraphEditorCollapseGroupsOperation`), also replayable from operation logs. Expanding
  removes the flag, so a collapsed-then-expanded document saves identically to the original.
- The card sits at the top-left corner of the expanded frame. It shows the title, the member count
  and one row per boundary port (a member port with Edges crossing the boundary): inputs on the
  left, outputs on the right, labelled "Node · Port" with a count when several Edges share it.
  Crossing Edges keep their identity and attach to their row; Edges between two collapsed groups
  attach to a row of each; internal Edges and members are not drawn (or mounted). Crossing Edges
  stay selectable, inspectable and deletable; their rewire handle on the card side is hidden, so
  nothing invisible is edited.
- Dragging the card moves every member by the same delta (members' positions are kept, so expand
  restores them exactly), and `Shift`+arrows move a selected group, collapsed or not. Nothing
  snaps to or from hidden ports.
- Selection, bounds and hit geometry read the card: marquee selects it as the group, fit view and
  the minimap use it instead of the members, and edge culling uses its anchors. A selected hidden
  member folds into its group (`foldGraphEditorSelectionIntoCollapsedGroups`), so Delete and
  nudges never act on hidden nodes; deleting a selected collapsed group removes the group entity,
  like an expanded one. Keyboard focus inside a member that collapses moves to the card.
- Accessibility: the card is a focusable button named by its visible title and described as, for
  example, "Collapsed group: 3 nodes; 2 incoming and 1 outgoing connection; 4 internal connections
  hidden" (the count and port rows are drawn beside it, so its name matches what is shown). The
  toggle is a separate button with `aria-expanded`. A crossing Edge is described as "Into collapsed
  group <title>" or "From collapsed group <title>". The toggle keeps a larger hit area than drawn
  for touch.
- Find and trace (#161): the node finder still lists members of a collapsed group ("in <group>").
  Choosing one expands its group through `onGroupCollapsedChange` (one undoable step in
  `GraphWorkbench`) and then selects and focuses the node; read-only, or without the callback, it
  selects and focuses the card. A dependency trace runs through hidden members: crossing Edges on
  the path stay highlighted and the card stays at full strength (`data-dependency-trace="path"`),
  or fades when no traced node is inside.
- Read-only canvases draw the saved state without a toggle. An empty group, or one whose members
  the host hides, draws no card.
- Headless: `getGraphEditorGroupCollapseProjection(document, { getNodeBounds })` returns the cards,
  hidden ids and boundary ports with their anchors; `getGraphEditorCollapsedGroupMembership`,
  `getGraphEditorGroupCollapseTargets`, `getGraphEditorCollapsedGroupIdsForNodes`,
  `setGraphEditorGroupsCollapsed` and `describeGraphEditorCollapsedGroup` cover commands, reveal
  and announcements. `GraphWorkbench`'s controller adds `collapseSelection`, `expandSelection`,
  `setGroupsCollapsed(groupIds, collapsed)` and `revealNodes(nodeIds)`, which expands the groups
  hiding those nodes in one undoable step and selects them, for find or "go to" features.

#### Group actions

Groups get the same host seam as nodes (#221), so a host offers rename, ungroup or any other group
action without drawing its own controls over the canvas. `GraphCanvas` keeps owning the frame, the
card, their geometry, selection, drag and collapse; the host only supplies the actions and,
optionally, a title.

- `getGroupMenuItems(group)` returns `GraphCanvasGroupMenuItem`s: the node and Edge menus' item
  shape (`id`, `label`, `disabled`, `destructive`) with `onSelect(group, context)`. A non-empty list
  adds a "…" trigger (`data-slot="workflow-builder-group-menu-trigger"`, `aria-haspopup="menu"`) at
  the right of the expanded frame's title chip and of the collapsed card's header. The menu also
  opens from a right-click or a touch long-press anywhere on the frame or card (at the press point,
  so a group wider than the screen keeps its menu reachable), and from ContextMenu or Shift+F10 on
  a focused frame or card (at the trigger when it is in view, else at the visible part of the
  header). Opening selects the group. A menu opened by a key focuses its first action. Closing
  returns focus to the trigger or the frame, unless an action moved it elsewhere, such as into a
  rename field. `context` has `input` (`pointer` or `keyboard`), `graphPoint` and `clientPoint`.
  `groupMenuLabel` replaces the default heading, the group's label. An empty list shows no trigger
  and opens nothing; the function runs while frames render, so keep it cheap.
- `renderGroupTitle({ group, collapsed, selected, readOnly })` replaces the title in the frame's
  chip or the card's header, for example with an inline rename field; return `undefined` for the
  default title. It is drawn beside the frame as an in-place overlay (`graphCanvasOverlayAttribute`):
  presses there never select or drag the group and keys there are no canvas shortcuts. The frame
  keeps the label as its accessible name.
- Like the Edge menu, the group menu is the node menu's primitive, portaled outside the canvas, so
  its presses and keys never become canvas gestures or shortcuts (#214). Both also work read-only;
  return `[]` to offer nothing.
- `GraphWorkbench` passes `getGroupMenuItems(group, controller)`, `groupMenuLabel` and
  `renderGroupTitle(context, controller)` through with the document's own group. Commit edits
  through `controller.actions` so each is one undo step.

```tsx
const [renamingId, setRenamingId] = React.useState<string | null>(null);

<GraphWorkbench
  runtime={runtime}
  onRuntimeChange={setRuntime}
  getGroupMenuItems={(group, controller) => [
    { id: "rename", label: "Rename", onSelect: () => setRenamingId(group.id) },
    {
      id: "ungroup",
      label: "Ungroup",
      onSelect: () =>
        controller.actions.updateDocument(ungroupGraphEditorGroup(controller.document, group.id)),
    },
  ]}
  renderGroupTitle={({ group }, controller) =>
    renamingId === group.id ? (
      <RenameField label={group.label} onDone={(label) => commitRename(controller, group, label)} />
    ) : undefined
  }
/>;
```

The playground passes Rename, Collapse/Expand, Ungroup and Delete contents to every example
(`examples/workbench/src/group-actions.tsx`); try it with `?example=collapsible-groups`. Another
action is one more item; nothing in the host positions anything.

#### Align and distribute

Select two or more items and line them up, or three or more and space them evenly (#217). Try it
with `?example=align-distribute`.

```ts
import { alignGraphEditorItems } from "@moritzbrantner/graph-editor";
import { createGraphEditorAlignOperation } from "@moritzbrantner/graph-editor/operations";

const { document: aligned, changedNodeIds } = alignGraphEditorItems(document, "align-left", {
  nodeIds: ["intake", "classify"],
  groupIds: ["notify"],
  pinnedNodeIds: ["publish"],
  layoutOptions: { showPortColumnHeaders: false },
});
runtime = applyGraphEditorOperation(
  runtime,
  createGraphEditorAlignOperation("distribute-horizontal", { nodeIds, groupIds }),
);
```

- Modes (`GraphEditorAlignMode`, all in `graphEditorAlignModes`): `align-left`,
  `align-center-x`, `align-right`, `align-top`, `align-center-y` and `align-bottom` move each item
  onto that line of the items' combined bounds. `distribute-horizontal` and `distribute-vertical`
  keep the first and last item (by leading edge) and leave equal gaps between all items, so items
  of different sizes end up evenly spaced.
- Items: a node, or a group in `groupIds`, whose members all move by the same offset, so the group
  keeps its shape. An expanded group is measured by its frame and a collapsed group by its card. A
  node listed by a selected group moves with the group. `getGraphEditorAlignItems` resolves the
  items, and `getGraphEditorAlignMinimumItems(mode)` says how many a mode needs.
- Sizes come from the node geometry model (`getGraphEditorNodeSize` with `layoutOptions`), so pass
  the options the canvas draws with.
- Pinned nodes never move. The first item in document order that holds a pinned node is the line
  the others align to; when distributing, every pinned item stays and the items between two fixed
  items are spaced evenly.
- Only node positions change: Edges, ports, groups and semantics never do. The result is
  deterministic and ties are broken by document order. Too few items, or nothing to move, return
  the same document.
- `createGraphEditorAlignOperation(mode, options)` is one undoable `graph.align` step that wire ties
  follow as they follow a drag. It replays from operation logs (`{ type: "graph.align", mode,
  nodeIds, groupIds?, pinnedNodeIds?, layoutOptions? }`, also on `metadata.graphEditor.align`). Logs
  keep only `showPortColumnHeaders` of the geometry options; node sizes that depend on
  `nodeBodyHeight` or `nodeWidth` functions are not replayed.
- `GraphWorkbench`: an "Align and distribute" menu on the toolbar and, while two or more items are
  selected, on the context pad. Each mode is also a command with the same id (`align-left`, …),
  unbound by default and rebindable in the hotkey settings or with `hotkeys`.
  `controller.actions.alignSelection(mode)` aligns the selection with `layoutOptions.pinnedNodeIds`
  pinned. Read-only workbenches show no menu and run no align command. A host with its own toolbar
  renders the same menu with `<GraphWorkbenchAlignMenu controller={controller} variant="toolbar" />`
  (`variant="pad"` for a compact icon button; #222).
- `alignGraphEditorNodes(document, nodeIds, alignment, layoutOptions, { groupIds, pinnedNodeIds })`
  and `distributeGraphEditorNodes(document, nodeIds, axis, layoutOptions, …)` are the same
  operation for callers that only align nodes.

To add a mode, extend `GraphEditorAlignMode` and handle it in `alignGraphEditorItems`; the command,
the hotkey settings row, the menu item, the operation and the operation-log validation all read
`graphEditorAlignModes` and `graphEditorAlignModeLabels`.

#### Canvas notes

Notes are free-standing plain-text boxes on the canvas (#218), saved in `document.annotations`:
`{ id, text, x, y, width, height, attachedTo?, data? }` in graph units. Like wire ties and the
collapse state they are presentation metadata: never a node, port or Edge, so validation of the
graph, layout semantics and anything compiled from the document are the same with or without them.
Try it with `?example=canvas-notes`.

- Create: "Add note" (`add-note` command, default `Shift+N`, on the toolbar and the selected
  node's context pad; `GraphCanvas` has its own toolbar button). With a node or group selected the
  note is attached to it and placed beside it; otherwise it is centered in the view. Its editor
  opens at once. All entry points share `createGraphEditorAnnotation`.
- Edit: double-click, Enter or F2 on a focused note, or its pencil control, opens an in-place
  plain-text editor. Ctrl/Cmd+Enter or leaving the field saves, Escape discards.
- Move and resize: drag the note, or its bottom-right corner; on a focused note the arrow keys move
  it (Alt: 1 unit) and Shift+arrows resize it. Escape cancels a drag preview.
- Attach: the note's link control lists the nearest nodes and groups, and "Detach". An attached note
  follows its target's drags, nudges, align and auto layout. Deleting the target (or ungrouping a
  group) keeps the note in place, detached.
- Delete: the note's delete control, or Delete/Backspace on a focused note.
- Every completed gesture, key press or menu choice is one `GraphEditorAnnotationChange` and one
  undoable `graph.annotation` operation (`createGraphEditorAnnotationOperation`), replayable from
  operation logs.
- Semantic zoom: at the `overview` level a note is drawn as an icon at its corner. Culling: notes
  outside the rendered area are not mounted, except the focused, edited or dragged note. A note
  attached to a hidden node is hidden with it.
- Find: the node finder also finds notes by any line of their text (`createGraphEditorNodeSearch`
  `annotations`; results have `kind: "annotation"`). Choosing one brings it into view and focuses
  it.
- Gestures belong to the canvas's interaction controller (`annotation` domain), so a note drag never
  runs beside a pan, marquee or node drag. The editor marks itself with `graphCanvasOverlayAttribute`,
  so presses, wheels and keys inside it are overlay input (#214) and never reach canvas gestures or
  shortcuts. A focused note owns its arrows, Enter and Delete (`isGraphCanvasAnnotationKeyboardEvent`
  for hosts that capture hotkeys above the canvas).
- Turn notes off with `enableAnnotations={false}` on `GraphCanvas` or `GraphWorkbench` (existing
  notes stay in the document, undrawn), or disable `add-note` in `createGraphEditorCommands`.

`GraphCanvas` reports edits through `onAnnotationsChange(next, change)`; without it notes are
read-only. The editor's open state is controllable (`editingAnnotationId`,
`onEditingAnnotationIdChange`), so a host that creates a note can open its editor. Hosts that move
nodes themselves keep notes and ties attached with `followGraphEditorAttachmentsToNodes(document,
previousNodes)`; removals detach notes in `removeGraphEditorNode`, `removeGraphEditorSelection` and
`ungroupGraphEditorGroup` (`detachGraphEditorAnnotationsFromMissingTargets` for other removals).
To support another kind of target, extend `GraphEditorAnnotationTarget` and its delta rule in
`followGraphEditorAnnotationsToNodes`; changes, validation, the operation and the canvas read it.

`GraphWorkbench` exposes the same selection state through its controller and default UI. Consumers
can add host-specific commands with the `commands` prop and can customize group inspection with
`inspectorSchema.getGroupSections` and `inspectorSchema.applyGroupValues`.

### Controlled Workbench

```tsx
import {
  GraphWorkbench,
  createGraphEditorRuntime,
  type GraphEditorRuntimeState,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

export function ControlledEditor() {
  const [runtime, setRuntime] = React.useState<GraphEditorRuntimeState>(() =>
    createGraphEditorRuntime({ initialDocument: { nodes: [], edges: [] } }),
  );

  return <GraphWorkbench runtime={runtime} onRuntimeChange={setRuntime} />;
}
```

### Advanced Workbench Integration

`GraphWorkbench` can stay generic while host applications provide domain behavior at the edges.
Use `createEdge` when a connection only needs custom edge data:

```tsx
<GraphWorkbench
  document={document}
  createEdge={(connection) => ({
    id: `${connection.sourceNodeId}-${connection.targetNodeId}`,
    ...connection,
    data: { label: "domain edge" },
  })}
/>
```

Use `connectDocument` when the host owns the full connection transaction, including validation
side effects, edge replacement, or related document updates:

```tsx
<GraphWorkbench
  document={document}
  connectDocument={(currentDocument, connection, validity) => {
    if (!validity.valid) {
      return { document: currentDocument, connected: false };
    }

    return {
      document: connectGraphEditorNodes(currentDocument, connection),
      connected: true,
    };
  }}
/>
```

Import/export and clipboard formats can also be host-owned:

```tsx
<GraphWorkbench
  document={document}
  onImportDocument={async (file) => loadGraphFromFile(file)}
  onExportDocument={(currentDocument) => saveGraph(currentDocument)}
  copySelection={(currentDocument, selection) => toDomainClipboard(currentDocument, selection)}
  pasteClipboardPayload={(currentDocument, payload) =>
    pasteDomainClipboard(currentDocument, payload)
  }
/>
```

Customize inspector fields with `inspectorSchema`, and replace workbench regions with render
overrides when the default UI is too generic:

```tsx
<GraphWorkbench
  document={document}
  inspectorSchema={{
    getNodeSections: (node) => getDomainNodeSections(node),
    applyNodeValues: (node, values) => applyDomainNodeValues(node, values),
  }}
  renderToolbar={(controller) => <DomainToolbar controller={controller} />}
  renderPalette={(controller) => <DomainPalette controller={controller} />}
  renderInspector={(controller) => <DomainInspector controller={controller} />}
  renderContextPad={(controller) => <DomainContextPad controller={controller} />}
  renderCanvasOverlay={(controller, { containerRef }) => (
    <DomainOverlay controller={controller} containerRef={containerRef} />
  )}
/>
```

The inspector follows the selected item's document data. When it changes without a new selection
(undo, redo, a host or collaborator update), every field whose value changed shows the new value;
unapplied edits of the other fields stay, including an unfinished draft in the focused field. A
standalone uncontrolled `InspectorPanel` follows changed `field.value`s and `defaultValues` the
same way.

Built-in import, copy, paste, and command failures are exposed through
`controller.status.actionError` and `onActionError`. The default toolbar renders a dismissible
`role="alert"` message.

```tsx
<GraphWorkbench
  document={document}
  onActionError={(error) => {
    console.warn(error.code, error.detail ?? error.message);
  }}
/>
```

Keyboard editing is available in the canvas by default. Arrow keys move selection between visible
nodes. `Shift+Arrow` nudges selected nodes by 10 graph units, and `Alt+Shift+Arrow` nudges by 1
graph unit. Keyboard movement is disabled in `readOnly` mode.

## Document Invariants

- Node IDs, edge IDs, and group IDs must be non-empty strings and unique within their collection.
- Edges must reference existing source and target nodes.
- If a source node declares `outputs`, the edge `sourcePortId` must exist in those outputs.
- If a target node declares `inputs`, the edge `targetPortId` must exist in those inputs.
- Nodes without declared port arrays remain valid for loose graph models.
- Self edges and cycles are invalid by default; use `allowSelfEdges` or `allowCycles` when the
  host graph model intentionally permits them.
  A runtime passes its `validationOptions` to every operation; direct calls to the document
  mutation helpers take them as an optional last argument.
- Groups may only contain existing node IDs, and each node may appear at most once in a group.
- Wire ties must have unique non-empty ids, finite `x`/`y`, and at least one member; members must
  be existing edge IDs, and an edge may belong to at most one tie. Normalization drops members
  that no longer exist and ties left without members.
- Notes (`annotations`) must have unique non-empty ids, string `text`, finite `x`/`y` and positive
  `width`/`height`; an `attachedTo` must name an existing node or group. Normalization clamps sizes
  and drops a dangling attachment while keeping the note.
- `normalizeGraphEditorDocument(document, { mode: "repair" })` drops recoverably invalid edges and
  groups while preserving valid nodes.
- Clipboard payloads use `@moritzbrantner/graph-editor/clipboard` with version `1`; consumers should
  treat other formats or versions as unsupported.

This package intentionally does not include workflow templates, typed workflow semantics,
persistence backends or persistence UI, sharing UI, collaboration transport, sync, presence, or a
document-library editor shell. It does provide headless adapter-level persistence helpers over
`editor-core`; consumers still own storage backends, sharing flows, and product-specific document
management.

### Dense node faces

Set `showPortColumnHeaders={false}` on the canvas and pass the same option to layout helpers.
This removes the column captions and reserves 38 px for a simple title, with additional space
for package labels and descriptions. Composed rows get more of the available width.
Idle headers derive a stable tint from `kind` or, if absent, `category`. An explicit tone
or an active status takes precedence. Tints never add a status icon.
