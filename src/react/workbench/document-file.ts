"use client";

import { downloadEditorJson, readEditorJsonFile } from "@moenarch/editor-core/browser";
import * as React from "react";

import type { GraphEditorDocument } from "../../core";
import type { useGraphWorkbenchActionError } from "./action-error";
import {
  emptySelection,
  graphWorkbenchJsonFileAccept,
  normalizeGraphWorkbenchDocument,
} from "./document-helpers";
import type { GraphWorkbenchEditContext } from "./runtime-state";
import type { GraphWorkbenchProps } from "./types";

/** Importing and exporting the document as a JSON file, or through the host's own handlers. */
export function useGraphWorkbenchDocumentFile<TNodeData, TEdgeData, TPortType>({
  readLatest,
  commitDocument,
  readOnly,
  onImportDocument,
  onExportDocument,
  normalizeDocument,
  clearActionError,
  reportActionError,
}: Pick<
  GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>,
  "onImportDocument" | "onExportDocument" | "normalizeDocument"
> &
  Omit<GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType>, "dispatch"> &
  Pick<ReturnType<typeof useGraphWorkbenchActionError>, "clearActionError" | "reportActionError">) {
  const exportJson = React.useCallback(() => {
    const { document } = readLatest();
    onExportDocument?.(document);

    if (onExportDocument || typeof document === "undefined" || typeof window === "undefined") {
      return;
    }

    downloadEditorJson(document, { filename: "graph-editor-document.json" });
  }, [onExportDocument, readLatest]);

  const latestImportJsonRef = React.useRef<((file?: File) => Promise<void>) | null>(null);
  const importJson = React.useCallback(
    async (file?: File) => {
      if (readOnly) {
        return;
      }
      if (!file) {
        // The built-in command carries no file: ask for one (synchronously, while the user
        // activation lasts), then import it against the state current at that point.
        const picked = await pickGraphWorkbenchJsonFile();
        if (picked) {
          await latestImportJsonRef.current?.(picked);
        }
        return;
      }

      try {
        const imported = onImportDocument
          ? await onImportDocument(file)
          : await readEditorJsonFile<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>(file);
        const normalized = normalizeGraphWorkbenchDocument(imported, normalizeDocument);
        commitDocument(normalized, { selectionAfter: emptySelection });
        clearActionError();
      } catch (error) {
        reportActionError("import-json", error, "Import failed");
      }
    },
    [
      clearActionError,
      commitDocument,
      normalizeDocument,
      onImportDocument,
      readOnly,
      reportActionError,
    ],
  );
  React.useLayoutEffect(() => {
    latestImportJsonRef.current = importJson;
  }, [importJson]);

  return { exportJson, importJson };
}

/** Opens the browser's file picker for one JSON file; resolves `undefined` when cancelled. */
function pickGraphWorkbenchJsonFile(): Promise<File | undefined> {
  const ownerDocument = globalThis.document;
  if (!ownerDocument) {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    const input = ownerDocument.createElement("input");
    input.type = "file";
    input.accept = graphWorkbenchJsonFileAccept;
    input.addEventListener("change", () => resolve(input.files?.[0] ?? undefined), { once: true });
    input.addEventListener("cancel", () => resolve(undefined), { once: true });
    input.click();
  });
}
