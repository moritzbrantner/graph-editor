// src/node-metrics.ts
var graphEditorNodeCompactWidth = 240;
var graphEditorNodeCompactHeight = 48;
var graphEditorNodeMinimizedWidth = 230;
var graphEditorNodeMinimizedHeight = 36;
var graphEditorNodeDefaultWidth = 310;
var graphEditorNodePortRowHeight = 30;
function getGraphEditorNodePortRowHeight(options) {
  return options.showPortColumnHeaders === false ? 24 : graphEditorNodePortRowHeight;
}
var graphEditorNodePortRowGap = 2;
var graphEditorNodePortColumnsPaddingY = 24;
function getGraphEditorNodePortPadding(options) {
  return options.showPortColumnHeaders === false ? 12 : graphEditorNodePortColumnsPaddingY;
}
var graphEditorNodePortColumnLabelHeight = 21;
var graphEditorNodeHeaderBaseHeight = 38;
var graphEditorNodeDescriptionLineHeight = 20;
var graphEditorNodeDescriptionMaxRows = 4;
function getGraphEditorNodePresentation(node) {
  if (node.variant === "compact") {
    return "compact";
  }
  return node.minimized === true ? "minimized" : "default";
}
function getGraphEditorNodeSize(node, options = {}) {
  const presentation = getGraphEditorNodePresentation(node);
  const width = options.nodeWidth?.(node);
  return {
    width: typeof width === "number" && Number.isFinite(width) && width > 0 ? Math.ceil(width) : presentation === "compact" ? graphEditorNodeCompactWidth : presentation === "minimized" ? graphEditorNodeMinimizedWidth : graphEditorNodeDefaultWidth,
    height: getGraphEditorNodeHeight(node, presentation, options)
  };
}
function getGraphEditorNodeHeight(node, presentation, options) {
  if (presentation === "compact") {
    return graphEditorNodeCompactHeight;
  }
  if (presentation === "minimized") {
    return graphEditorNodeMinimizedHeight;
  }
  const rows = Math.max(node.inputs?.length ?? 0, node.outputs?.length ?? 0, 1);
  const portsHeight = getGraphEditorNodePortPadding(options) + getGraphEditorNodePortColumnLabelHeight(options) + rows * getGraphEditorNodePortRowHeight(options) + Math.max(rows - 1, 0) * graphEditorNodePortRowGap;
  return getGraphEditorNodeHeaderHeight(node, options) + getGraphEditorNodeBodyHeight(node, options) + portsHeight;
}
function getGraphEditorNodePortCenterOffset(node, portIndex, options = {}, direction) {
  const presentation = getGraphEditorNodePresentation(node);
  if (presentation === "minimized") return graphEditorNodeMinimizedHeight / 2;
  if (presentation === "compact") {
    const ports = Math.max(
      direction === "input" ? node.inputs?.length ?? 0 : direction === "output" ? node.outputs?.length ?? 0 : Math.max(node.inputs?.length ?? 0, node.outputs?.length ?? 0),
      1
    );
    const height = graphEditorNodeCompactHeight;
    return (portIndex + 1) / (ports + 1) * height;
  }
  return getGraphEditorNodeHeaderHeight(node, options) + getGraphEditorNodeBodyHeight(node, options) + getGraphEditorNodePortPadding(options) / 2 + getGraphEditorNodePortColumnLabelHeight(options) + portIndex * (getGraphEditorNodePortRowHeight(options) + graphEditorNodePortRowGap) + getGraphEditorNodePortRowHeight(options) / 2;
}
function getGraphEditorNodeGeometry(node, options = {}) {
  const presentation = getGraphEditorNodePresentation(node);
  const { width, height } = getGraphEditorNodeSize(node, options);
  const anchors = (direction) => (direction === "input" ? node.inputs ?? [] : node.outputs ?? []).map((port, index) => ({
    portId: port.id,
    direction,
    index,
    x: direction === "input" ? 0 : width,
    y: getGraphEditorNodePortCenterOffset(node, index, options, direction)
  }));
  return {
    presentation,
    width,
    height,
    headerHeight: presentation === "default" ? getGraphEditorNodeHeaderHeight(node, options) : height,
    bodyHeight: getGraphEditorNodeBodyHeight(node, options),
    inputs: anchors("input"),
    outputs: anchors("output")
  };
}
function getGraphEditorNodeBodyHeight(node, options = {}) {
  if (!options.nodeBodyHeight || getGraphEditorNodePresentation(node) !== "default") {
    return 0;
  }
  const height = options.nodeBodyHeight(node);
  return Number.isFinite(height) && height > 0 ? Math.ceil(height) : 0;
}
function getGraphEditorNodePortColumnLabelHeight(options) {
  return options.showPortColumnHeaders === false ? 0 : graphEditorNodePortColumnLabelHeight;
}
function getGraphEditorNodeDescriptionRows(node) {
  if (!node.description) {
    return 0;
  }
  return Math.max(
    1,
    Math.min(graphEditorNodeDescriptionMaxRows, Math.ceil(node.description.length / 58))
  );
}
function getGraphEditorNodeHeaderHeight(node, options = {}) {
  if (options.showPortColumnHeaders !== false)
    return 72 + getGraphEditorNodeDescriptionRows(node) * graphEditorNodeDescriptionLineHeight;
  return graphEditorNodeHeaderBaseHeight + (node.packageLabel ? 18 : 0) + (node.description ? 8 : 0) + getGraphEditorNodeDescriptionRows(node) * graphEditorNodeDescriptionLineHeight;
}

export {
  graphEditorNodeCompactWidth,
  graphEditorNodeCompactHeight,
  graphEditorNodeMinimizedWidth,
  graphEditorNodeMinimizedHeight,
  graphEditorNodePortRowHeight,
  getGraphEditorNodePortRowHeight,
  graphEditorNodePortRowGap,
  getGraphEditorNodePortPadding,
  graphEditorNodePortColumnLabelHeight,
  getGraphEditorNodePresentation,
  getGraphEditorNodeSize,
  getGraphEditorNodePortCenterOffset,
  getGraphEditorNodeGeometry,
  getGraphEditorNodeBodyHeight
};
