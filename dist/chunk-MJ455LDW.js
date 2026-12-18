// src/plugins.ts
import {
  createEditorPluginRegistry,
  getEditorPluginDiagnostics,
  resolveEditorPluginCommands,
  resolveEditorPluginRuntimeOptions
} from "@moenarch/editor-core/plugins";
function createGraphEditorPluginRegistry(plugins) {
  return createEditorPluginRegistry(plugins);
}
function getGraphEditorPluginDiagnostics(registry) {
  return getEditorPluginDiagnostics(registry);
}
function resolveGraphEditorPluginRuntimeOptions(registry, baseOptions) {
  return resolveEditorPluginRuntimeOptions(registry, baseOptions);
}
function resolveGraphEditorPluginCommands(registry, context) {
  return resolveEditorPluginCommands(registry, context);
}

export {
  createGraphEditorPluginRegistry,
  getGraphEditorPluginDiagnostics,
  resolveGraphEditorPluginRuntimeOptions,
  resolveGraphEditorPluginCommands
};
