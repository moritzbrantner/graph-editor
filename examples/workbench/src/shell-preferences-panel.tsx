import "@moritzbrantner/input-bindings-react/styles.css";
import type { Profile } from "@moritzbrantner/input-bindings";
import { KeybindingEditor } from "@moritzbrantner/input-bindings-react";
import { InputRuntimeController } from "@moritzbrantner/input-bindings-runtime";
import { attachKeyboardRuntime } from "@moritzbrantner/input-bindings-web";
import {
  createSettingsSession,
  type BrowserSettingsSession,
  type SettingValue,
} from "@moritzbrantner/settings-browser";
import { SettingsBooleanField } from "@moritzbrantner/settings-browser/react";
import { ToggleGroup, ToggleGroupItem } from "@moritzbrantner/ui";
import * as React from "react";

import {
  colorSchemeFrom,
  colorSchemes,
  colorSchemeSettingId,
  emptyBindingsProfile,
  loadBindingsProfile,
  localizePlaygroundSetting,
  playgroundSettings,
  playgroundSettingsPresentation,
  playgroundShellContext,
  playgroundShellRegistry,
  readOnlyFrom,
  readOnlySettingId,
  restoreUserSettings,
  saveBindingsProfile,
  SETTINGS_STORAGE_KEY,
  type PlaygroundColorScheme,
} from "./shell-preferences";

const defaultValues = Object.fromEntries(
  playgroundSettings.map((setting) => [setting.id, setting.default]),
) as Record<string, SettingValue>;

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** One shared settings session for the playground, persisted in the user scope. */
export function usePlaygroundSharedSettings(onStatus: (message: string) => void) {
  const [session, setSession] = React.useState<BrowserSettingsSession | null>(null);
  const [values, setValues] = React.useState<Record<string, SettingValue>>(defaultValues);
  const statusRef = React.useRef(onStatus);
  statusRef.current = onStatus;

  React.useEffect(() => {
    let cancelled = false;
    let created: BrowserSettingsSession | null = null;
    void createSettingsSession(playgroundSettings, playgroundSettingsPresentation).then(
      (next) => {
        created = next;
        if (cancelled) {
          next.dispose();
          return;
        }
        const store = storage();
        if (store && restoreUserSettings(next, store).recovered) {
          statusRef.current("Stored preferences could not be restored; using defaults.");
        }
        setSession(next);
        setValues(next.effectiveValues());
      },
      (error: unknown) => statusRef.current(`Preferences unavailable: ${String(error)}`),
    );
    return () => {
      cancelled = true;
      created?.dispose();
    };
  }, []);

  const persist = React.useCallback((next: BrowserSettingsSession) => {
    setValues(next.effectiveValues());
    try {
      storage()?.setItem(SETTINGS_STORAGE_KEY, next.exportScope("user"));
    } catch {
      statusRef.current("Preference applies to this session but could not be saved.");
    }
  }, []);

  const set = React.useCallback(
    (id: string, value: SettingValue) => {
      if (!session) {
        return;
      }
      session.set(id, value);
      persist(session);
    },
    [persist, session],
  );

  const resetAll = React.useCallback(() => {
    if (!session) {
      return;
    }
    session.resetAll();
    persist(session);
  }, [persist, session]);

  return {
    session,
    values,
    readOnly: readOnlyFrom(values),
    colorScheme: colorSchemeFrom(values),
    set,
    resetAll,
  };
}

/**
 * The shared keyboard runtime for the playground's shell commands. It is detached while
 * `suspended` (the bindings editor is open and may be recording keys), so recording never runs a
 * command. While attached it listens on `window`, after `GraphCanvas` and `GraphWorkbench`
 * handled the key, and ignores keys they already consumed (`respectDefaultPrevented`): a shell
 * binding remapped onto a canvas key never fires together with the canvas command.
 */
export function usePlaygroundShellBindings({
  suspended,
  handlers,
  onStatus,
}: {
  suspended: boolean;
  handlers: Readonly<Record<string, () => void>>;
  onStatus: (message: string) => void;
}) {
  const [initial] = React.useState(() => {
    const store = storage();
    return store
      ? loadBindingsProfile(store)
      : { profile: emptyBindingsProfile(), recovered: true };
  });
  const [profile, setProfile] = React.useState<Profile>(initial.profile);
  const handlersRef = React.useRef(handlers);
  handlersRef.current = handlers;

  React.useEffect(() => {
    if (initial.recovered) {
      onStatus("Stored shortcuts could not be restored; using defaults.");
    }
  }, [initial, onStatus]);

  React.useEffect(() => {
    if (suspended) {
      return;
    }
    const runtime = new InputRuntimeController({
      registry: playgroundShellRegistry,
      profile,
      getActiveContexts: () => new Set([playgroundShellContext]),
      onDispatch: (event) => {
        if (event.phase === "press") {
          handlersRef.current[event.action]?.();
        }
      },
    });
    return attachKeyboardRuntime(runtime, {
      mode: "logical",
      ignoreTextEntry: true,
      keyboardOptions: { respectDefaultPrevented: true },
    });
  }, [profile, suspended]);

  const changeProfile = React.useCallback(
    (next: Profile) => {
      setProfile(next);
      try {
        const store = storage();
        if (!store) {
          throw new Error("no storage");
        }
        saveBindingsProfile(store, next);
      } catch {
        onStatus("Shortcuts apply to this session but could not be saved.");
      }
    },
    [onStatus],
  );

  return { profile, changeProfile };
}

/**
 * Applies the Studio theme's light or dark tokens to the whole document (#159), so portalled
 * menus and popovers follow the playground. `system` tracks `prefers-color-scheme` live.
 */
export function useStudioColorScheme(scheme: PlaygroundColorScheme) {
  React.useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = scheme === "dark" || (scheme === "system" && media.matches);
      root.classList.toggle("dark", dark);
      root.style.colorScheme = dark ? "dark" : "light";
    };
    apply();
    if (scheme !== "system") {
      return;
    }
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [scheme]);
}

const colorSchemeLabels: Readonly<Record<PlaygroundColorScheme, string>> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

export function ShellPreferencesPanel({
  session,
  values,
  onSettingChange,
  onResetSettings,
  profile,
  onProfileChange,
  onClose,
}: {
  session: BrowserSettingsSession | null;
  values: Readonly<Record<string, SettingValue>>;
  onSettingChange: (id: string, value: SettingValue) => void;
  onResetSettings: () => void;
  profile: Profile;
  onProfileChange: (profile: Profile) => void;
  onClose: () => void;
}) {
  const readOnlyDefinition = playgroundSettings.find(
    (setting) => setting.id === readOnlySettingId,
  )!;
  const readOnlyPresentation =
    session?.presentation().find((entry) => entry.id === readOnlySettingId) ??
    playgroundSettingsPresentation[0]!;
  const readOnlyValue = values[readOnlySettingId] ?? readOnlyDefinition.default;

  // Focus moves in on opening; the opener takes it back on closing.
  const panelRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => panelRef.current?.focus(), []);

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      onKeyDown={(event) => {
        // The shortcut recorder consumes the Escape it records.
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          onClose();
        }
      }}
      aria-label="Playground preferences"
      data-playground-preferences=""
      className="fixed top-3 right-3 z-[1000] grid max-h-[calc(100dvh-1.5rem)] w-[min(54rem,calc(100vw-1.5rem))] grid-cols-[minmax(0,1fr)] content-start gap-3 overflow-auto rounded-md border bg-background p-3 text-sm text-foreground shadow-lg outline-none"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold tracking-normal">Preferences</h2>
        <button
          type="button"
          className="inline-flex h-8 items-center rounded-md border bg-background px-2.5 text-sm font-medium hover:bg-muted"
          aria-label="Close preferences"
          onClick={onClose}
        >
          Close
        </button>
      </div>
      <section aria-label="Canvas settings" className="grid gap-2">
        {readOnlyValue.type === "bool" ? (
          <SettingsBooleanField
            definition={
              readOnlyDefinition as typeof readOnlyDefinition & { kind: { type: "bool" } }
            }
            presentation={readOnlyPresentation}
            value={readOnlyValue}
            localize={localizePlaygroundSetting}
            disabled={!session}
            onValueChange={(checked) =>
              onSettingChange(readOnlySettingId, { type: "bool", value: checked })
            }
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid gap-0.5">
            <span id="playground-appearance-label" className="font-medium">
              {localizePlaygroundSetting("graph.appearance.colorScheme.label")}
            </span>
            <span className="text-xs text-muted-foreground">
              {localizePlaygroundSetting("graph.appearance.colorScheme.description")}
            </span>
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-labelledby="playground-appearance-label"
            value={colorSchemeFrom(values)}
            disabled={!session}
            onValueChange={(next) => {
              // A single toggle group reports "" when the pressed item is clicked again.
              if (next) {
                onSettingChange(colorSchemeSettingId, { type: "choice", value: next });
              }
            }}
          >
            {colorSchemes.map((scheme) => (
              <ToggleGroupItem key={scheme} value={scheme}>
                {colorSchemeLabels[scheme]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <button
          type="button"
          className="inline-flex h-8 items-center justify-self-start rounded-md border bg-background px-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
          disabled={!session}
          onClick={onResetSettings}
        >
          Reset preferences
        </button>
      </section>
      <section
        aria-label="Playground shortcuts"
        className="grid grid-cols-[minmax(0,1fr)] gap-2 [&_.ib-editor]:overflow-x-auto"
      >
        <h3 className="text-sm font-semibold tracking-normal">Playground shortcuts</h3>
        <p className="text-xs leading-5 text-muted-foreground">
          Keys that work anywhere on this page, saved for you on this device. They pause while this
          panel is open, and the canvas keeps the keys it uses itself: see Keyboard shortcuts above
          the canvas.
        </p>
        <KeybindingEditor
          registry={playgroundShellRegistry}
          profile={profile}
          onProfileChange={onProfileChange}
          presentation="list"
        />
      </section>
      <p className="text-xs leading-5 text-muted-foreground">
        Compare the same shared preferences in the{" "}
        <a
          className="underline underline-offset-2"
          href="https://moritzbrantner.github.io/workflow-editor/"
        >
          Workflow Editor
        </a>{" "}
        and{" "}
        <a
          className="underline underline-offset-2"
          href="https://moritzbrantner.github.io/timeline-editor/"
        >
          Timeline Editor
        </a>{" "}
        playgrounds.
      </p>
    </section>
  );
}
