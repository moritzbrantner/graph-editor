/**
 * Finding existing nodes by label, identity and host-supplied text (#161).
 *
 * Node search finds node instances already in a document, unlike a palette search, which finds
 * templates to create. Entries are built once per node list; each query then tests every entry's
 * normalized text once, ranks the matches deterministically and returns the best ones with the
 * identity and group context a host needs to tell equal labels apart.
 */

/** Text a host supplies for a node's search entry, such as a type name or nested content. */
export type GraphEditorNodeSearchText = {
  /** The result's title. Defaults to the node's label. */
  label?: string;
  /** The result's secondary line, such as a type or a path. Defaults to the node's category. */
  detail?: string;
  /**
   * More searchable words that are not shown, such as setting values, or the labels of nodes a
   * collapsed node stands for, so searching a nested node finds its visible container.
   */
  keywords?: readonly string[];
};

/** The node fields node search reads by default. Document and canvas nodes both satisfy it. */
export type GraphEditorSearchableNode = {
  id: string;
  label: string;
  kind?: string;
  category?: string;
  categoryPath?: readonly string[];
  tags?: readonly string[];
};

/** The group shape node search reads for group context. */
export type GraphEditorSearchableGroup = {
  id: string;
  label: string;
  nodeIds: readonly string[];
};

/** Which text of an entry matched a query, best first. */
export type GraphEditorNodeSearchField = "label" | "id" | "detail" | "group" | "keyword";

export type GraphEditorNodeSearchResult = {
  /**
   * What the result finds: a node, or a canvas note (#218) when the search was given
   * `annotations`. For a note, `nodeId` is the note's id.
   */
  kind: "node" | "annotation";
  nodeId: string;
  label: string;
  detail?: string;
  groupId?: string;
  groupLabel?: string;
  /** The best field the query matched. */
  field: GraphEditorNodeSearchField;
  /** Lower ranks first: an exact label, a label prefix, word prefixes, then any other match. */
  rank: number;
};

export type GraphEditorNodeSearchResults = {
  /** The best matches, at most `limit`, ordered by rank, then label, then node id. */
  results: GraphEditorNodeSearchResult[];
  /** All matches, including those past `limit`. */
  total: number;
  /** Entries tested: every searchable node once. A work counter. */
  candidates: number;
};

export type GraphEditorNodeSearchOptions<TNode extends GraphEditorSearchableNode> = {
  groups?: readonly GraphEditorSearchableGroup[];
  /** Host text for a node; returned fields replace or extend the defaults. */
  getNodeSearchText?: (node: TNode) => GraphEditorNodeSearchText | undefined;
  /** Nodes left out of the results, such as hidden nodes. */
  excludeNodeIds?: ReadonlySet<string>;
  /**
   * Canvas notes (#218) to search by their text. A note's first line is its label and the rest
   * of its text is searchable without being shown; a note attached to a node or group names it
   * in the detail line.
   */
  annotations?: readonly GraphEditorSearchableAnnotation[];
};

/** The note shape node search reads (#218). */
export type GraphEditorSearchableAnnotation = {
  id: string;
  text: string;
  attachedTo?: { type: "node" | "group"; id: string };
};

export type GraphEditorNodeSearch = {
  /** Searchable nodes. */
  size: number;
  search(query: string, options?: { limit?: number }): GraphEditorNodeSearchResults;
};

type GraphEditorNodeSearchEntry = {
  result: Omit<GraphEditorNodeSearchResult, "field" | "rank">;
  label: string;
  /** Word starts in the normalized label, for word-prefix matches. */
  labelWords: readonly string[];
  id: string;
  detail: string;
  group: string;
  keywords: string;
};

/** The default result limit. */
export const graphEditorNodeSearchDefaultLimit = 50;

/**
 * Builds a node search over `nodes`. Building is one pass over the nodes and groups; call it again
 * when they change.
 */
export function createGraphEditorNodeSearch<TNode extends GraphEditorSearchableNode>(
  nodes: readonly TNode[],
  options: GraphEditorNodeSearchOptions<TNode> = {},
): GraphEditorNodeSearch {
  const groupByNodeId = new Map<string, GraphEditorSearchableGroup>();
  for (const group of options.groups ?? []) {
    for (const nodeId of group.nodeIds) {
      if (!groupByNodeId.has(nodeId)) {
        groupByNodeId.set(nodeId, group);
      }
    }
  }
  const entries: GraphEditorNodeSearchEntry[] = [];
  const annotations = options.annotations ?? [];
  const nodeLabelById = annotations.length > 0 ? new Map<string, string>() : null;
  for (const node of nodes) {
    nodeLabelById?.set(node.id, node.label);
    if (options.excludeNodeIds?.has(node.id)) {
      continue;
    }
    const text = options.getNodeSearchText?.(node);
    const label = text?.label ?? node.label;
    const detail = text?.detail ?? getDefaultNodeSearchDetail(node);
    const group = groupByNodeId.get(node.id);
    const normalizedLabel = normalizeGraphEditorSearchText(label);
    entries.push({
      result: {
        kind: "node",
        nodeId: node.id,
        label,
        ...(detail ? { detail } : {}),
        ...(group ? { groupId: group.id, groupLabel: group.label } : {}),
      },
      label: normalizedLabel,
      labelWords: normalizedLabel.split(/[^\p{L}\p{N}]+/u).filter(Boolean),
      id: normalizeGraphEditorSearchText(node.id),
      detail: normalizeGraphEditorSearchText(
        [detail, ...(node.tags ?? [])].filter(Boolean).join(" "),
      ),
      group: group ? normalizeGraphEditorSearchText(group.label) : "",
      keywords: normalizeGraphEditorSearchText((text?.keywords ?? []).join(" ")),
    });
  }
  // Notes (#218): the first line is the label, the whole text is searchable.
  for (const annotation of annotations) {
    const lines = annotation.text.split(/\r?\n/).map((line) => line.trim());
    const firstLine = lines.find(Boolean) ?? "";
    const label = firstLine || "Empty note";
    const target = annotation.attachedTo;
    const targetLabel = target
      ? target.type === "node"
        ? nodeLabelById?.get(target.id) || target.id
        : options.groups?.find((group) => group.id === target.id)?.label || target.id
      : undefined;
    const detail = targetLabel ? `Note on ${targetLabel}` : "Note";
    const normalizedLabel = normalizeGraphEditorSearchText(firstLine);
    entries.push({
      result: { kind: "annotation", nodeId: annotation.id, label, detail },
      label: normalizedLabel,
      labelWords: normalizedLabel.split(/[^\p{L}\p{N}]+/u).filter(Boolean),
      id: normalizeGraphEditorSearchText(annotation.id),
      detail: normalizeGraphEditorSearchText(detail),
      group: "",
      keywords: normalizeGraphEditorSearchText(annotation.text),
    });
  }

  return {
    size: entries.length,
    search(query, { limit = graphEditorNodeSearchDefaultLimit } = {}) {
      const normalizedQuery = normalizeGraphEditorSearchText(query);
      if (!normalizedQuery) {
        return { results: [], total: 0, candidates: 0 };
      }
      const tokens = normalizedQuery.split(" ");
      const matches: GraphEditorNodeSearchMatch[] = [];
      for (const entry of entries) {
        const match = matchGraphEditorNodeSearchEntry(entry, normalizedQuery, tokens);
        if (match) {
          matches.push({ result: { ...entry.result, ...match }, label: entry.label });
        }
      }
      matches.sort(compareGraphEditorNodeSearchMatches);
      return {
        results: matches.slice(0, Math.max(0, limit)).map((match) => match.result),
        total: matches.length,
        candidates: entries.length,
      };
    },
  };
}

/**
 * Search text normalization: Unicode NFKC, lower case, and runs of whitespace collapsed, so
 * canonically equal text matches and the comparison never depends on the locale.
 */
export function normalizeGraphEditorSearchText(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function getDefaultNodeSearchDetail(node: GraphEditorSearchableNode) {
  if (node.categoryPath && node.categoryPath.length > 0) {
    return node.categoryPath.join(" / ");
  }
  return node.category ?? node.kind;
}

function matchGraphEditorNodeSearchEntry(
  entry: GraphEditorNodeSearchEntry,
  query: string,
  tokens: readonly string[],
): Pick<GraphEditorNodeSearchResult, "field" | "rank"> | null {
  if (entry.label === query) {
    return { field: "label", rank: 0 };
  }
  if (entry.id === query) {
    return { field: "id", rank: 1 };
  }
  if (entry.label.startsWith(query)) {
    return { field: "label", rank: 2 };
  }
  if (tokens.every((token) => entry.labelWords.some((word) => word.startsWith(token)))) {
    return { field: "label", rank: 3 };
  }
  if (tokens.every((token) => entry.label.includes(token))) {
    return { field: "label", rank: 4 };
  }
  if (entry.id.includes(query)) {
    return { field: "id", rank: 5 };
  }
  // Tokens may match across fields ("merge reports" finds Merge in group Reports); the best
  // field that holds a token names the match.
  let field: GraphEditorNodeSearchField | null = null;
  for (const token of tokens) {
    const tokenField = entry.label.includes(token)
      ? "label"
      : entry.id.includes(token)
        ? "id"
        : entry.detail.includes(token)
          ? "detail"
          : entry.group.includes(token)
            ? "group"
            : entry.keywords.includes(token)
              ? "keyword"
              : null;
    if (!tokenField) {
      return null;
    }
    if (
      !field ||
      graphEditorNodeSearchFieldOrder[tokenField] < graphEditorNodeSearchFieldOrder[field]
    ) {
      field = tokenField;
    }
  }
  return field ? { field, rank: 6 + graphEditorNodeSearchFieldOrder[field] } : null;
}

const graphEditorNodeSearchFieldOrder: Record<GraphEditorNodeSearchField, number> = {
  label: 0,
  id: 1,
  detail: 2,
  group: 3,
  keyword: 4,
};

type GraphEditorNodeSearchMatch = { result: GraphEditorNodeSearchResult; label: string };

/**
 * Rank, then normalized label, then node id, in code-unit order, so results never depend on the
 * locale.
 */
function compareGraphEditorNodeSearchMatches(
  left: GraphEditorNodeSearchMatch,
  right: GraphEditorNodeSearchMatch,
) {
  return (
    left.result.rank - right.result.rank ||
    compareText(left.label, right.label) ||
    compareText(left.result.nodeId, right.result.nodeId)
  );
}

function compareText(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0;
}
