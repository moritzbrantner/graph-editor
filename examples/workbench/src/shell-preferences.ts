import {
  portableConfigurationFromProfile,
  profileFromPortableConfiguration,
  resolvePortableConfiguration,
  serializePortableConfiguration,
  type ActionRegistry,
  type Binding,
  type PortableConfigurationV1,
  type Profile,
} from "@moritzbrantner/input-bindings";
import type {
  BrowserSettingsSession,
  PresentationEntry,
  SettingDefinition,
  SettingValue,
} from "@moritzbrantner/settings-browser";

/**
 * Playground dogfooding of the shared settings and input-bindings foundations (#100), following
 * the Timeline Editor (#83) and Workflow Editor (#278) playgrounds.
 *
 * The playground shell owns the meaning of a few commands and one preference; the shared packages
 * own how a preference is stored and how a command is assigned to a key. `GraphCanvas` keeps
 * selection, drag, marquee, pan/zoom, rewiring and its own shortcuts: every default below is an
 * unmodified function key the canvas never uses, and the runtime listens on `window` after the
 * canvas and workbench handlers, skipping any key they already handled (`defaultPrevented`).
 */
export const playgroundShellContext = "graph-playground-shell";

export const playgroundShellActions = {
  showWorkflow: "graph.shell.showWorkflow",
  showDiagrams: "graph.shell.showDiagrams",
  toggleReadOnly: "graph.shell.toggleReadOnly",
} as const;

const shortcut = (action: string, key: string): Binding => ({
  id: `${action}.default`,
  action,
  sequence: [{ key: { kind: "logical", value: key } }],
  when: { op: "context", id: playgroundShellContext },
  priority: 0,
});

const shellAction = (
  id: string,
  title: string,
  description: string,
  key: string,
): ActionRegistry["actions"][number] => ({
  id,
  title,
  description,
  categoryPath: ["Graph playground"],
  repeatPolicy: "never",
  allowedDevices: ["keyboard"],
  defaults: [shortcut(id, key)],
});

export const playgroundShellRegistry: ActionRegistry = {
  actions: [
    shellAction(
      playgroundShellActions.showWorkflow,
      "Show workflow example",
      "Switch the playground to the workflow workbench.",
      "F8",
    ),
    shellAction(
      playgroundShellActions.showDiagrams,
      "Show diagram examples",
      "Switch the playground to the diagram builder examples.",
      "F9",
    ),
    shellAction(
      playgroundShellActions.toggleReadOnly,
      "Toggle read-only canvas",
      "Flip the shared read-only preference that locks canvas editing.",
      "F10",
    ),
  ],
};

export const readOnlySettingId = "graph.canvas.readOnly";
/**
 * The Studio theme's light or dark tokens; `system` follows `prefers-color-scheme` (#159). Light
 * is the default, as in the Workflow Editor playground.
 */
export const colorSchemeSettingId = "graph.appearance.colorScheme";
export const colorSchemes = ["system", "light", "dark"] as const;
export type PlaygroundColorScheme = (typeof colorSchemes)[number];

export const playgroundSettings: readonly SettingDefinition[] = [
  {
    id: readOnlySettingId,
    kind: { type: "bool" },
    default: { type: "bool", value: false },
    scope: "user",
    apply_mode: "immediate",
  },
  {
    id: colorSchemeSettingId,
    kind: { type: "choice", options: [...colorSchemes] },
    default: { type: "choice", value: "light" },
    scope: "user",
    apply_mode: "immediate",
  },
];

export const playgroundSettingsPresentation: readonly PresentationEntry[] = [
  {
    id: readOnlySettingId,
    metadata: {
      label_key: "graph.canvas.readOnly.label",
      description_key: "graph.canvas.readOnly.description",
      category_key: "graph.canvas",
      discoverability: "primary",
    },
  },
  {
    id: colorSchemeSettingId,
    metadata: {
      label_key: "graph.appearance.colorScheme.label",
      description_key: "graph.appearance.colorScheme.description",
      category_key: "graph.appearance",
      discoverability: "primary",
    },
  },
];

const settingsMessages: Readonly<Record<string, string>> = {
  "graph.canvas.readOnly.label": "Read-only canvas",
  "graph.canvas.readOnly.description":
    "Lock node dragging, wiring and edits in the workflow example. Saved for you on this device.",
  "graph.canvas": "Canvas",
  "graph.appearance.colorScheme.label": "Appearance",
  "graph.appearance.colorScheme.description":
    "Use the light or dark Studio theme, or follow the system. Saved for you on this device.",
  "graph.appearance": "Appearance",
};

export const localizePlaygroundSetting = (key: string): string => settingsMessages[key] ?? key;

export const SETTINGS_STORAGE_KEY = "moritzbrantner.graph-editor.examples.shared-settings.v1";
export const BINDINGS_STORAGE_KEY = "moritzbrantner.graph-editor.examples.input-bindings.v1";
/** Bump with a migration step whenever a shell action or default binding id changes. */
export const BINDINGS_REGISTRY_VERSION = 1;
const PROFILE_ID = "graph-playground-user";

const defaultBindings = playgroundShellRegistry.actions.flatMap((action) => action.defaults ?? []);

export const emptyBindingsProfile = (): Profile => ({ id: PROFILE_ID, patches: [] });

type ReadStorage = Pick<Storage, "getItem">;
type WriteStorage = Pick<Storage, "setItem">;

function isPortableConfiguration(value: unknown): value is PortableConfigurationV1 {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Partial<PortableConfigurationV1>;
  return (
    typeof candidate.schemaVersion === "number" &&
    typeof candidate.registryVersion === "number" &&
    typeof candidate.profileId === "string" &&
    Array.isArray(candidate.patches)
  );
}

export type LoadedBindingsProfile = { profile: Profile; recovered: boolean };

/**
 * Restores the user's bindings through the portable format. A missing entry yields defaults; a
 * corrupt, foreign or future-registry entry also yields defaults and reports `recovered`, so the
 * shell can say so instead of silently losing a binding or breaking the playground.
 */
export function loadBindingsProfile(storage: ReadStorage): LoadedBindingsProfile {
  let raw: string | null;
  try {
    raw = storage.getItem(BINDINGS_STORAGE_KEY);
  } catch {
    return { profile: emptyBindingsProfile(), recovered: true };
  }
  if (!raw) {
    return { profile: emptyBindingsProfile(), recovered: false };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isPortableConfiguration(parsed)) {
      const report = resolvePortableConfiguration(parsed, {
        registry: playgroundShellRegistry,
        currentRegistryVersion: BINDINGS_REGISTRY_VERSION,
      });
      if (report.valid && report.configuration) {
        return {
          profile: profileFromPortableConfiguration(report.configuration),
          recovered: false,
        };
      }
    }
  } catch {
    // Fall through: a stored profile must never break the playground.
  }
  return { profile: emptyBindingsProfile(), recovered: true };
}

export function saveBindingsProfile(storage: WriteStorage, profile: Profile): void {
  const { configuration } = portableConfigurationFromProfile(
    profile,
    defaultBindings,
    BINDINGS_REGISTRY_VERSION,
  );
  storage.setItem(BINDINGS_STORAGE_KEY, serializePortableConfiguration(configuration));
}

type SettingsScopeSession = Pick<BrowserSettingsSession, "importScopeReport">;

/**
 * Imports the persisted user scope. A malformed snapshot is rejected by the session itself (it
 * throws or reports diagnostics), in which case the shell keeps defaults and reports recovery.
 */
export function restoreUserSettings(
  session: SettingsScopeSession,
  storage: ReadStorage,
): { recovered: boolean } {
  try {
    const snapshot = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!snapshot) {
      return { recovered: false };
    }
    const report = session.importScopeReport("user", snapshot);
    return { recovered: report.diagnostics.length > 0 };
  } catch {
    return { recovered: true };
  }
}

export function readOnlyFrom(values: Readonly<Record<string, SettingValue>>): boolean {
  const value = values[readOnlySettingId];
  return value?.type === "bool" && value.value;
}

export function colorSchemeFrom(
  values: Readonly<Record<string, SettingValue>>,
): PlaygroundColorScheme {
  const value = values[colorSchemeSettingId];
  return value?.type === "choice" && (colorSchemes as readonly string[]).includes(value.value)
    ? (value.value as PlaygroundColorScheme)
    : "light";
}
