"use client";

import { Input, cn } from "@moritzbrantner/ui";
import { SearchIcon } from "lucide-react";
import * as React from "react";

import type { GraphEditorNodeSearchResult, GraphEditorNodeSearchResults } from "../../../core";
import { graphCanvasChromeAttribute } from "../node-finder";

/**
 * The node finder (#161): a search field over the existing nodes with a results list. Arrow keys
 * move through the results, Enter chooses the active one (the best match by default), and Escape
 * closes without choosing. Choosing never edits the document; the canvas selects and focuses the
 * node. Opening moves focus into the field; `onClose` receives the element focused before, so
 * focus can return there.
 */
export function GraphCanvasNodeFinder({
  search,
  onChoose,
  onClose,
  className,
}: {
  search: (query: string) => GraphEditorNodeSearchResults;
  onChoose: (result: GraphEditorNodeSearchResult) => void;
  onClose: (returnFocusTo: Element | null) => void;
  className?: string;
}) {
  const id = React.useId();
  const listId = `${id}-results`;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const returnFocusRef = React.useRef<Element | null>(null);
  React.useLayoutEffect(() => {
    returnFocusRef.current = inputRef.current?.ownerDocument.activeElement ?? null;
    inputRef.current?.focus({ preventScroll: true });
  }, []);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const { results, total } = React.useMemo(() => search(query), [query, search]);
  const activePosition = Math.min(activeIndex, results.length - 1);
  const active = results[activePosition];
  const activeOptionId = active ? `${id}-option-${activePosition}` : undefined;

  // Keeps the active result visible by scrolling the list only, never the canvas around it.
  const listRef = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    const list = listRef.current;
    const option = activeOptionId ? globalThis.document?.getElementById(activeOptionId) : null;
    if (!list || !option) {
      return;
    }
    if (option.offsetTop < list.scrollTop) {
      list.scrollTop = option.offsetTop;
    } else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }, [activeOptionId]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose(returnFocusRef.current);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex(
          (Math.min(activeIndex, results.length - 1) + step + results.length) % results.length,
        );
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (active) {
        onChoose(active);
      }
    }
  };

  const status = !query.trim()
    ? "Type a name, type or id."
    : total === 0
      ? "No matching nodes."
      : total > results.length
        ? `Showing ${results.length} of ${total} matching nodes.`
        : `${total} matching ${total === 1 ? "node" : "nodes"}.`;

  return (
    <div
      role="search"
      aria-label="Find node"
      data-slot="workflow-builder-node-finder"
      {...{ [graphCanvasChromeAttribute]: "" }}
      className={cn(
        "flex w-[min(22rem,calc(100%-1.5rem))] flex-col gap-1.5 rounded-md border bg-popover p-2 text-popover-foreground shadow-md",
        className,
      )}
    >
      <div className="relative">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          data-slot="workflow-builder-node-finder-input"
          role="combobox"
          aria-label="Find node"
          aria-autocomplete="list"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          spellCheck={false}
          ref={inputRef}
          placeholder="Find node"
          className="pl-8"
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Matching nodes"
        data-slot="workflow-builder-node-finder-results"
        className={cn("relative max-h-64 overflow-y-auto", results.length === 0 && "hidden")}
      >
        {results.map((result, index) => {
          const selected = result === active;
          return (
            <li
              key={`${result.kind}:${result.nodeId}`}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={selected}
              data-slot="workflow-builder-node-finder-result"
              data-node-id={result.kind === "node" ? result.nodeId : undefined}
              data-annotation-id={result.kind === "annotation" ? result.nodeId : undefined}
              data-result-kind={result.kind}
              className={cn(
                "flex cursor-pointer flex-col rounded-sm px-2 py-1.5 text-sm",
                selected ? "bg-muted text-foreground" : "hover:bg-muted/60",
              )}
              // Keep focus in the field, so the keyboard keeps driving the list.
              onPointerDown={(event) => event.preventDefault()}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onChoose(result)}
            >
              <span className="truncate font-medium">{result.label}</span>
              <span className="truncate text-xs text-muted-foreground">
                {describeGraphCanvasNodeFinderResult(result)}
              </span>
            </li>
          );
        })}
      </ul>
      <p
        role="status"
        aria-live="polite"
        data-slot="workflow-builder-node-finder-status"
        className="px-1 text-xs text-muted-foreground"
      >
        {status}
      </p>
    </div>
  );
}

/**
 * The disambiguating line of a result: its detail, its group and its id, so equal labels stay
 * distinguishable.
 */
export function describeGraphCanvasNodeFinderResult(result: GraphEditorNodeSearchResult) {
  return [result.detail, result.groupLabel ? `in ${result.groupLabel}` : undefined, result.nodeId]
    .filter(Boolean)
    .join(" · ");
}
