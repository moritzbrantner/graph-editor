# Layout and node geometry

Automatic layout and node measurement run without React
(`@moritzbrantner/graph-editor/layout`) and use the geometry the canvas draws.

## Automatic layout

Layout is deterministic, and ties are broken by document order. Group members stay together
(`groups: "cluster"`, the default), and other arranged nodes keep clear of groups whose members
all stay fixed. Arranged nodes move along the cross axis to keep clear of fixed nodes. Set
`avoidOverlaps: false` to turn this off. `GraphWorkbench` arranges only the selection when two or
more nodes, or a group, are selected. Its `layoutOptions` prop passes options such as
`pinnedNodeIds` to the built-in layout.

## Node geometry

Expanded nodes use 24px port rows when column captions are hidden and 30px rows otherwise,
`graphEditorNodePortRowGap` (2px) apart. `getGraphEditorNodeSize` and
`getGraphEditorNodePortCenterOffset` use the same values as the rendered rows, so edges, snapping
and bounds match the anchors drawn on the node edge.

## Node presentations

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

## Dense node faces

Set `showPortColumnHeaders={false}` on the canvas and pass the same option to layout helpers.
This removes the column captions and reserves 38 px for a simple title, with additional space
for package labels and descriptions. Composed rows get more of the available width.
Idle headers derive a stable tint from `kind` or, if absent, `category`. An explicit tone
or an active status takes precedence. Tints never add a status icon.
