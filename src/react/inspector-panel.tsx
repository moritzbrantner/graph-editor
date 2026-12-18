"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon, RotateCcwIcon } from "lucide-react";

import {
  Badge,
  Button,
  Checkbox,
  EditorInspector,
  EditorInspectorContent,
  EditorInspectorFooter,
  EditorInspectorHeader,
  Input,
  SelectDropdown,
  Separator,
  Slider,
  Textarea,
  cn,
} from "@moritzbrantner/ui";

import { ExactNumberInput } from "./exact-number-input";

type InspectorFieldValue = string | number | boolean | string[] | null | undefined;

type InspectorFieldOption = {
  label: string;
  value: string | number | boolean;
};

type InspectorFieldDefinition = {
  id: string;
  label: string;
  type:
    | "text"
    | "number"
    | "slider"
    | "boolean"
    | "select"
    | "textarea"
    | "code"
    | "color"
    | "className"
    | "custom";
  description?: string;
  min?: number;
  max?: number;
  step?: number;
  /** Number and slider fields: an explicit whole-number domain; fractional values are never committed. */
  integer?: boolean;
  /** Number fields: an optional value; clearing the field commits an empty draft (""). */
  clearable?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  options?: InspectorFieldOption[];
  value?: InspectorFieldValue;
  render?: (
    value: InspectorFieldValue,
    onChange: (value: InspectorFieldValue) => void,
  ) => React.ReactNode;
};

type InspectorPanelSectionData = {
  id: string;
  title: string;
  description?: string;
  defaultOpen?: boolean;
  fields: InspectorFieldDefinition[];
};

type InspectorPanelProps = Omit<React.ComponentProps<"aside">, "onChange"> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  sections?: InspectorPanelSectionData[];
  fields?: InspectorFieldDefinition[];
  values?: Record<string, InspectorFieldValue>;
  defaultValues?: Record<string, InspectorFieldValue>;
  readOnly?: boolean;
  validationMessages?: Record<string, React.ReactNode>;
  onValuesChange?: (values: Record<string, InspectorFieldValue>, dirty: boolean) => void;
  onApply?: (values: Record<string, InspectorFieldValue>) => void;
  onReset?: () => void;
};

export type InspectorPanelHeaderProps = React.ComponentProps<"div"> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  dirty?: boolean;
};

export type InspectorPanelSectionProps = React.ComponentProps<"section"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  defaultOpen?: boolean;
};

export type InspectorFieldProps = React.ComponentProps<"div"> & {
  field: InspectorFieldDefinition;
  value?: InspectorFieldValue;
  readOnly?: boolean;
  validationMessage?: React.ReactNode;
  onValueChange?: (value: InspectorFieldValue) => void;
};

export type InspectorFieldGroupProps = React.ComponentProps<"div">;

export type InspectorActionsProps = React.ComponentProps<"div"> & {
  dirty?: boolean;
  readOnly?: boolean;
  onApply?: () => void;
  onReset?: () => void;
};

function InspectorPanel({
  title = "Inspector",
  description,
  sections,
  fields,
  values,
  defaultValues,
  readOnly = false,
  validationMessages,
  onValuesChange,
  onApply,
  onReset,
  className,
  ...props
}: InspectorPanelProps) {
  const normalizedSections = React.useMemo(
    () =>
      sections?.length
        ? sections
        : [
            {
              id: "properties",
              title: "Properties",
              defaultOpen: true,
              fields: fields ?? [],
            },
          ],
    [fields, sections],
  );
  const initialValues = React.useMemo(
    () => ({
      ...collectInspectorFieldValues(normalizedSections),
      ...defaultValues,
    }),
    [defaultValues, normalizedSections],
  );
  // The edited values remember the authoritative values they were edited from, so a change to the
  // selected item underneath the panel (undo, redo, an external document update) re-syncs every
  // field whose authoritative value changed, while unapplied edits of unchanged fields, including
  // the focused field's draft, are kept (#189). Derived during render: no stale frame.
  const [edited, setEdited] = React.useState<InspectorEditedValues>(() => ({
    base: initialValues,
    values: initialValues,
  }));
  let internalValues = edited.values;
  if (!areInspectorValuesEqual(edited.base, initialValues)) {
    internalValues = rebaseInspectorValues(edited.values, edited.base, initialValues);
    setEdited({ base: initialValues, values: internalValues });
  }
  const currentValues = values ?? internalValues;
  const dirty = !areInspectorValuesEqual(currentValues, initialValues);

  const commitValue = (fieldId: string, value: InspectorFieldValue) => {
    const nextValues = { ...currentValues, [fieldId]: value };
    setEdited({ base: initialValues, values: nextValues });
    onValuesChange?.(nextValues, !areInspectorValuesEqual(nextValues, initialValues));
  };

  const resetValues = () => {
    setEdited({ base: initialValues, values: initialValues });
    onValuesChange?.(initialValues, false);
    onReset?.();
  };

  return (
    <EditorInspector
      data-slot="inspector-panel"
      data-read-only={readOnly ? "true" : undefined}
      className={cn("min-h-[32rem] rounded-md border bg-card", className)}
      {...props}
    >
      <EditorInspectorHeader
        title={title}
        description={description}
        actions={dirty ? <Badge variant="secondary">Unsaved</Badge> : null}
      />
      <EditorInspectorContent className="gap-3 py-3">
        {normalizedSections.map((section) => (
          <InspectorPanelSection
            key={section.id}
            title={section.title}
            description={section.description}
            defaultOpen={section.defaultOpen ?? true}
          >
            <InspectorFieldGroup>
              {section.fields.map((field) => (
                <InspectorField
                  key={field.id}
                  field={field}
                  value={currentValues[field.id]}
                  readOnly={readOnly}
                  validationMessage={validationMessages?.[field.id]}
                  onValueChange={(value) => commitValue(field.id, value)}
                />
              ))}
            </InspectorFieldGroup>
          </InspectorPanelSection>
        ))}
      </EditorInspectorContent>
      <EditorInspectorFooter className="p-0">
        <InspectorActions
          className="border-t-0 px-[var(--ui-surface-padding-sm)] py-2"
          dirty={dirty}
          readOnly={readOnly}
          onApply={() => onApply?.(currentValues)}
          onReset={resetValues}
        />
      </EditorInspectorFooter>
    </EditorInspector>
  );
}

function InspectorPanelHeader({
  title,
  description,
  dirty,
  className,
  ...props
}: InspectorPanelHeaderProps) {
  return (
    <div
      data-slot="inspector-panel-header"
      className={cn("space-y-1 border-b p-3", className)}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {dirty ? <Badge variant="secondary">Unsaved</Badge> : null}
      </div>
      {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
    </div>
  );
}

function InspectorPanelSection({
  title,
  description,
  defaultOpen = true,
  children,
  className,
  ...props
}: InspectorPanelSectionProps) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <section
      data-slot="inspector-panel-section"
      data-open={open ? "true" : undefined}
      className={cn("rounded-md border bg-background", className)}
      {...props}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 p-3 text-left outline-none hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>
          <span className="block text-sm font-medium">{title}</span>
          {description ? (
            <span className="block text-xs text-muted-foreground">{description}</span>
          ) : null}
        </span>
        <ChevronDownIcon className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <>
          <Separator />
          <div className="p-3">{children}</div>
        </>
      ) : null}
    </section>
  );
}

function InspectorFieldGroup({ className, ...props }: InspectorFieldGroupProps) {
  return (
    <div data-slot="inspector-field-group" className={cn("space-y-3", className)} {...props} />
  );
}

function InspectorField({
  field,
  value,
  readOnly,
  validationMessage,
  onValueChange,
  className,
  ...props
}: InspectorFieldProps) {
  const disabled = readOnly || field.readOnly;

  return (
    <div data-slot="inspector-field" className={cn("space-y-1.5", className)} {...props}>
      <label
        className="block text-xs font-medium text-muted-foreground"
        htmlFor={`inspector-${field.id}`}
      >
        {field.label}
      </label>
      <InspectorFieldEditor
        field={field}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
      />
      {field.description ? (
        <div className="text-xs text-muted-foreground">{field.description}</div>
      ) : null}
      {validationMessage ? (
        <div className="text-xs text-destructive">{validationMessage}</div>
      ) : null}
    </div>
  );
}

function InspectorFieldEditor({
  field,
  value,
  disabled,
  onValueChange,
}: {
  field: InspectorFieldDefinition;
  value?: InspectorFieldValue;
  disabled?: boolean;
  onValueChange?: (value: InspectorFieldValue) => void;
}) {
  const id = `inspector-${field.id}`;

  if (field.type === "custom") {
    return <>{field.render?.(value, (nextValue) => !disabled && onValueChange?.(nextValue))}</>;
  }

  if (field.type === "boolean") {
    return (
      <label className="flex h-8 items-center gap-2 rounded-md border px-2 text-sm">
        <Checkbox
          id={id}
          checked={Boolean(value)}
          disabled={disabled}
          onCheckedChange={(checked) => onValueChange?.(checked === true)}
        />
        Enabled
      </label>
    );
  }

  if (field.type === "select") {
    return (
      <SelectDropdown
        id={id}
        aria-label={field.label}
        value={String(value ?? "")}
        disabled={disabled}
        onValueChange={(nextValue) => onValueChange?.(nextValue)}
        options={(field.options ?? []).map((option) => ({
          label: option.label,
          value: String(option.value),
        }))}
      />
    );
  }

  if (field.type === "slider") {
    const numericValue = readInspectorNumber(value);
    const min = field.min ?? 0;
    const max = field.max ?? 100;

    // The slider is the coarse control and the exact field owns drafts: both show one accepted
    // value, and a typed value is never quantized to the slider step (UI-008).
    return (
      <div className="flex items-center gap-3">
        <Slider
          id={`${id}-slider`}
          aria-label={field.label}
          value={[numericValue ?? min]}
          min={min}
          max={max}
          step={field.step ?? 1}
          disabled={disabled}
          onValueChange={(values) => {
            const nextValue = values[0];
            if (nextValue !== undefined && Number.isFinite(nextValue)) {
              onValueChange?.(nextValue);
            }
          }}
        />
        <ExactNumberInput
          id={id}
          aria-label={`${field.label} value`}
          value={numericValue}
          min={min}
          max={max}
          step={field.step}
          integer={field.integer}
          disabled={disabled}
          className="w-24 shrink-0"
          onValueChange={(nextValue) => onValueChange?.(nextValue ?? "")}
        />
      </div>
    );
  }

  if (field.type === "number") {
    return (
      <ExactNumberInput
        id={id}
        aria-label={field.label}
        value={readInspectorNumber(value)}
        min={field.min}
        max={field.max}
        step={field.step}
        integer={field.integer}
        clearable={field.clearable}
        disabled={disabled}
        placeholder={field.placeholder}
        onValueChange={(nextValue) => onValueChange?.(nextValue ?? "")}
      />
    );
  }

  if (field.type === "color") {
    return (
      <div className="flex items-center gap-2">
        <Input
          id={id}
          aria-label={field.label}
          type="color"
          value={String(value || "#000000")}
          disabled={disabled}
          className="h-8 w-12 shrink-0 p-1"
          onChange={(event) => onValueChange?.(event.currentTarget.value)}
        />
        <Input
          aria-label={`${field.label} color value`}
          value={String(value ?? "")}
          disabled={disabled}
          placeholder={field.placeholder ?? "#000000"}
          className="font-mono text-xs"
          onChange={(event) => onValueChange?.(event.currentTarget.value)}
        />
      </div>
    );
  }

  if (field.type === "textarea" || field.type === "code") {
    return (
      <Textarea
        id={id}
        aria-label={field.label}
        value={String(value ?? "")}
        disabled={disabled}
        placeholder={field.placeholder}
        className={cn(field.type === "code" && "font-mono text-xs")}
        onChange={(event) => onValueChange?.(event.currentTarget.value)}
      />
    );
  }

  if (field.type === "className") {
    return (
      <Textarea
        id={id}
        aria-label={field.label}
        value={String(value ?? "")}
        disabled={disabled}
        placeholder={field.placeholder ?? "rounded-md border-border/60"}
        className="min-h-20 font-mono text-xs"
        onChange={(event) => onValueChange?.(event.currentTarget.value)}
      />
    );
  }

  return (
    <Input
      id={id}
      aria-label={field.label}
      value={String(value ?? "")}
      disabled={disabled}
      placeholder={field.placeholder}
      onChange={(event) => onValueChange?.(event.currentTarget.value)}
    />
  );
}

function InspectorActions({
  dirty,
  readOnly,
  onApply,
  onReset,
  className,
  ...props
}: InspectorActionsProps) {
  return (
    <div
      data-slot="inspector-actions"
      className={cn("flex items-center justify-end gap-2 border-t p-3", className)}
      {...props}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={readOnly || !dirty}
        onClick={onReset}
      >
        <RotateCcwIcon />
        Reset
      </Button>
      <Button type="button" size="sm" disabled={readOnly || !dirty} onClick={onApply}>
        <CheckIcon />
        Apply
      </Button>
    </div>
  );
}

/** A finite number from a field value; empty drafts and anything else read as no value. */
function readInspectorNumber(value: InspectorFieldValue) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function collectInspectorFieldValues(sections: InspectorPanelSectionData[]) {
  return sections.reduce<Record<string, InspectorFieldValue>>((values, section) => {
    for (const field of section.fields) {
      values[field.id] = field.value;
    }
    return values;
  }, {});
}

function areInspectorValuesEqual(
  left: Record<string, InspectorFieldValue>,
  right: Record<string, InspectorFieldValue>,
) {
  return JSON.stringify(left) === JSON.stringify(right);
}

type InspectorEditedValues = {
  /** The authoritative values the edits were made against. */
  base: Record<string, InspectorFieldValue>;
  values: Record<string, InspectorFieldValue>;
};

/**
 * Moves edited values onto new authoritative values: a field whose authoritative value changed
 * takes the new value, superseding a stale edit (the external-value rule of the exact numeric
 * fields, #156); every other field keeps its edit. Fields that no longer exist are dropped.
 */
function rebaseInspectorValues(
  values: Record<string, InspectorFieldValue>,
  previousBase: Record<string, InspectorFieldValue>,
  nextBase: Record<string, InspectorFieldValue>,
) {
  const rebased = { ...values };
  for (const fieldId of new Set([...Object.keys(previousBase), ...Object.keys(nextBase)])) {
    if (!(fieldId in nextBase)) {
      delete rebased[fieldId];
    } else if (
      !(fieldId in previousBase) ||
      JSON.stringify(previousBase[fieldId]) !== JSON.stringify(nextBase[fieldId])
    ) {
      rebased[fieldId] = nextBase[fieldId];
    }
  }
  return rebased;
}

export {
  InspectorActions,
  InspectorField,
  InspectorFieldGroup,
  InspectorPanel,
  InspectorPanelHeader,
  InspectorPanelSection,
};
export type {
  InspectorFieldDefinition,
  InspectorFieldOption,
  InspectorFieldValue,
  InspectorPanelProps,
  InspectorPanelSectionData,
};
