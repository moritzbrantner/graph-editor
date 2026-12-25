# @moritzbrantner/graph-editor

Generic graph document utilities and React primitives for node graph editors.

## Hosted playground

The [Graph Editor playground](https://moritzbrantner.github.io/graph-editor/)
offers an interactive workflow-graph workbench, diagram builders and a comparison with React Flow.
Its address holds the open view: `?example=<id>`, `?view=diagrams&diagram=process` or
`?view=comparison`. Its existing test fixtures can also be explored directly: `?fixture=large-graph` exercises a
5,000-node graph (add `&virtualization=off` for comparison, or `&ties=200` for wire ties),
`?example=wire-tie-bundle` opens four crossing edges to bundle with wire ties,
`?example=canvas-notes` shows free-standing and attached canvas notes,
`?fixture=canvas-connection-validation` exercises connection validation, and
`?fixture=composed-node-body` exercises custom controls in graph nodes.
`?view=comparison` renders one small graph in `GraphCanvas` and in a pinned,
development-only React Flow reference side by side (`?fixture=react-flow-comparison` is the bare
page its browser journey uses); see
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

A distribution commit is already built and needs no `trustedDependencies` entry. Provide the `react`
and `react-dom` peers, and disable Renovate digest updates for the pin.
[docs/distribution.md](docs/distribution.md) has the Renovate rule, how to find the newest
commit, and how commits are published.

## Local Development

```sh
bun install --frozen-lockfile
bun run verify
bun run dev:examples
```

Use `bun run verify:full` before larger releases. It runs the fast checks, coverage, the checked
Pages build, and the Playwright e2e suite.
[docs/source-development.md](docs/source-development.md) covers work against a sibling `editor-core`
checkout and the ports and worker counts of the test runs.

`bun run verify` also runs a governance check. `check:package` checks that package and release metadata, the export map, the build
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

Layout is deterministic, and ties are broken by document order.
[docs/layout.md](docs/layout.md) describes groups, overlaps and pinned nodes, the measured node
geometry, and the `default`, `compact` and `minimized` node presentations.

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

`GraphWorkbench` is the complete editor: canvas, toolbar, palette, inspector and history. Use
`GraphCanvas` for the drawing surface alone.

- [docs/canvas.md](docs/canvas.md): selection, surface gestures, host seams for connections, menus
  and node content, semantic zoom, find and trace, wire ties, groups, notes, alignment and theming.
- [docs/workbench.md](docs/workbench.md): controlled runtimes, host-owned connections, clipboard and
  files, the inspector schema, render overrides and action errors.
- [docs/spatial-editing.md](docs/spatial-editing.md): the headless spatial helpers.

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
