import * as React from "react";

/** A row of links to sibling views, the current one marked. A plain click stays on the page. */
export function SegmentedLinks<TId extends string>({
  label,
  items,
  current,
  onSelect,
}: {
  label: string;
  items: ReadonlyArray<{
    id: TId;
    href: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    label: React.ReactNode;
  }>;
  current: TId;
  onSelect: (id: TId) => void;
}) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full rounded-md border bg-card p-1">
      {items.map(({ id, href, icon: Icon, label: itemLabel }) => (
        <a
          key={id}
          href={href}
          aria-current={id === current ? "page" : undefined}
          className={cx(
            "inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-sm whitespace-nowrap transition-colors max-sm:h-10",
            id === current
              ? "bg-primary/10 font-medium text-foreground ring-1 ring-primary/40 ring-inset"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
              return;
            }
            event.preventDefault();
            onSelect(id);
          }}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          <span>{itemLabel}</span>
        </a>
      ))}
    </nav>
  );
}

export function IconTextButton(props: React.ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border bg-background px-3 text-sm font-medium whitespace-nowrap transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50 aria-pressed:border-primary/50 aria-pressed:bg-primary/10",
        props.className,
      )}
    />
  );
}

export function IconOnlyButton({
  label,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-8 items-center justify-center rounded-md border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
        props.className,
      )}
    />
  );
}

export function PanelTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="grid gap-1">
      <h2 className="text-sm font-semibold tracking-normal">{title}</h2>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

export function FieldLabel({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <input
        className="h-9 rounded-md border bg-background px-2 text-sm text-foreground"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function SelectField({
  label,
  value,
  values,
  labels,
  onChange,
}: {
  label: string;
  value: string;
  values: readonly string[];
  labels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <select
        className="h-9 rounded-md border bg-background px-2 text-sm text-foreground"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {values.map((item) => (
          <option key={item} value={item}>
            {labels?.[item] ?? item}
          </option>
        ))}
      </select>
    </label>
  );
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
