import { detectGraphEditorCycles } from "./graph";
import type {
  GraphEditorDocument,
  GraphEditorDocumentDiagnostic,
  GraphEditorDocumentValidationOptions,
} from "./types";
import { isRecord } from "./utils";

export function validateGraphEditorDocument(
  value: unknown,
  options: GraphEditorDocumentValidationOptions = {},
): GraphEditorDocumentDiagnostic[] {
  const diagnostics: GraphEditorDocumentDiagnostic[] = [];
  if (!isRecord(value)) {
    return [
      {
        code: "invalid-document",
        message: "Graph document must be an object",
        path: "$",
      },
    ];
  }

  if (!Array.isArray(value.nodes)) {
    diagnostics.push({
      code: "invalid-document",
      message: "Graph document nodes must be an array",
      path: "$.nodes",
    });
  }
  if (!Array.isArray(value.edges)) {
    diagnostics.push({
      code: "invalid-document",
      message: "Graph document edges must be an array",
      path: "$.edges",
    });
  }
  if (value.groups !== undefined && !Array.isArray(value.groups)) {
    diagnostics.push({
      code: "invalid-group",
      message: "Graph document groups must be an array",
      path: "$.groups",
    });
  }
  validateGraphEditorViewport(value.viewport, diagnostics);
  if (!Array.isArray(value.nodes) || !Array.isArray(value.edges)) {
    return diagnostics;
  }

  const nodeIds = new Set<string>();
  const canonicalNodeIds = new Set<string>();
  const validInputPortIdsByNodeId = new Map<string, Set<string>>();
  const validOutputPortIdsByNodeId = new Map<string, Set<string>>();
  value.nodes.forEach((node, index) => {
    const path = `$.nodes[${index}]`;
    if (!isRecord(node)) {
      diagnostics.push({ code: "invalid-node", message: "Graph node must be an object", path });
      return;
    }
    const nodeId = typeof node.id === "string" ? node.id : undefined;
    const canonicalNodeId = nodeId?.trim();
    if (!canonicalNodeId) {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node id must be a non-empty string",
        path: `${path}.id`,
      });
    } else if (canonicalNodeIds.has(canonicalNodeId)) {
      diagnostics.push({
        code: "duplicate-node-id",
        message: `Duplicate graph node id: ${canonicalNodeId}`,
        path: `${path}.id`,
        nodeId: canonicalNodeId,
      });
    } else {
      canonicalNodeIds.add(canonicalNodeId);
    }
    if (nodeId?.trim()) {
      nodeIds.add(nodeId);
      const inputPortIds = validateGraphEditorPorts(
        node.inputs,
        `${path}.inputs`,
        nodeId,
        diagnostics,
      );
      const outputPortIds = validateGraphEditorPorts(
        node.outputs,
        `${path}.outputs`,
        nodeId,
        diagnostics,
      );
      if (inputPortIds) {
        validInputPortIdsByNodeId.set(nodeId, inputPortIds);
      }
      if (outputPortIds) {
        validOutputPortIdsByNodeId.set(nodeId, outputPortIds);
      }
    } else {
      validateGraphEditorPorts(node.inputs, `${path}.inputs`, nodeId, diagnostics);
      validateGraphEditorPorts(node.outputs, `${path}.outputs`, nodeId, diagnostics);
    }
    if (typeof node.label !== "string") {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node label must be a string",
        path: `${path}.label`,
        nodeId,
      });
    }
    if (!Number.isFinite(node.x)) {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node x must be a finite number",
        path: `${path}.x`,
        nodeId,
      });
    }
    if (!Number.isFinite(node.y)) {
      diagnostics.push({
        code: "invalid-node",
        message: "Graph node y must be a finite number",
        path: `${path}.y`,
        nodeId,
      });
    }
  });

  const edgeIds = new Set<string>();
  value.edges.forEach((edge, index) => {
    const path = `$.edges[${index}]`;
    if (!isRecord(edge)) {
      diagnostics.push({ code: "invalid-edge", message: "Graph edge must be an object", path });
      return;
    }
    const edgeId = typeof edge.id === "string" ? edge.id : undefined;
    const canonicalEdgeId = edgeId?.trim();
    const sourceNodeId = typeof edge.sourceNodeId === "string" ? edge.sourceNodeId : undefined;
    const targetNodeId = typeof edge.targetNodeId === "string" ? edge.targetNodeId : undefined;
    const sourcePortId = typeof edge.sourcePortId === "string" ? edge.sourcePortId : undefined;
    const targetPortId = typeof edge.targetPortId === "string" ? edge.targetPortId : undefined;
    if (!canonicalEdgeId) {
      diagnostics.push({
        code: "invalid-edge",
        message: "Graph edge id must be a non-empty string",
        path: `${path}.id`,
      });
    } else if (edgeIds.has(canonicalEdgeId)) {
      diagnostics.push({
        code: "duplicate-edge-id",
        message: `Duplicate graph edge id: ${canonicalEdgeId}`,
        path: `${path}.id`,
        edgeId: canonicalEdgeId,
      });
    } else {
      edgeIds.add(canonicalEdgeId);
    }
    if (!sourceNodeId || !nodeIds.has(sourceNodeId)) {
      diagnostics.push({
        code: "missing-edge-node",
        message: `Graph edge source node is missing: ${sourceNodeId ?? ""}`,
        path: `${path}.sourceNodeId`,
        edgeId,
        sourceNodeId,
      });
    }
    if (!targetNodeId || !nodeIds.has(targetNodeId)) {
      diagnostics.push({
        code: "missing-edge-node",
        message: `Graph edge target node is missing: ${targetNodeId ?? ""}`,
        path: `${path}.targetNodeId`,
        edgeId,
        targetNodeId,
      });
    }
    if (!sourcePortId?.trim()) {
      diagnostics.push({
        code: "invalid-edge",
        message: "Graph edge source port id must be a non-empty string",
        path: `${path}.sourcePortId`,
        edgeId,
        sourceNodeId,
        sourcePortId,
      });
    }
    if (!targetPortId?.trim()) {
      diagnostics.push({
        code: "invalid-edge",
        message: "Graph edge target port id must be a non-empty string",
        path: `${path}.targetPortId`,
        edgeId,
        targetNodeId,
        targetPortId,
      });
    }
    if (!options.allowMissingDeclaredPorts && sourceNodeId && nodeIds.has(sourceNodeId)) {
      const validOutputPortIds = validOutputPortIdsByNodeId.get(sourceNodeId);
      if (validOutputPortIds && (!sourcePortId || !validOutputPortIds.has(sourcePortId))) {
        diagnostics.push({
          code: "missing-edge-port",
          message: `Graph edge source port is missing: ${sourcePortId ?? ""}`,
          path: `${path}.sourcePortId`,
          edgeId,
          sourceNodeId,
          sourcePortId,
        });
      }
    }
    if (!options.allowMissingDeclaredPorts && targetNodeId && nodeIds.has(targetNodeId)) {
      const validInputPortIds = validInputPortIdsByNodeId.get(targetNodeId);
      if (validInputPortIds && (!targetPortId || !validInputPortIds.has(targetPortId))) {
        diagnostics.push({
          code: "missing-edge-port",
          message: `Graph edge target port is missing: ${targetPortId ?? ""}`,
          path: `${path}.targetPortId`,
          edgeId,
          targetNodeId,
          targetPortId,
        });
      }
    }
    if (!options.allowSelfEdges && sourceNodeId && targetNodeId && sourceNodeId === targetNodeId) {
      diagnostics.push({
        code: "self-edge",
        message: `Graph edge cannot connect node to itself: ${sourceNodeId}`,
        path,
        edgeId,
        sourceNodeId,
        targetNodeId,
      });
    }
  });

  const groupIds = new Set<string>();
  (Array.isArray(value.groups) ? value.groups : []).forEach((group, index) => {
    const path = `$.groups[${index}]`;
    if (!isRecord(group)) {
      diagnostics.push({ code: "invalid-group", message: "Graph group must be an object", path });
      return;
    }
    const groupId = typeof group.id === "string" ? group.id : undefined;
    const canonicalGroupId = groupId?.trim();
    if (!canonicalGroupId) {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group id must be a non-empty string",
        path: `${path}.id`,
      });
    } else if (groupIds.has(canonicalGroupId)) {
      diagnostics.push({
        code: "duplicate-group-id",
        message: `Duplicate graph group id: ${canonicalGroupId}`,
        path: `${path}.id`,
        groupId: canonicalGroupId,
      });
    } else {
      groupIds.add(canonicalGroupId);
    }
    if (typeof group.label !== "string") {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group label must be a string",
        path: `${path}.label`,
      });
    }
    if (group.minimized !== undefined && typeof group.minimized !== "boolean") {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group minimized (collapse state) must be a boolean",
        path: `${path}.minimized`,
      });
    }
    if (!Array.isArray(group.nodeIds)) {
      diagnostics.push({
        code: "invalid-group",
        message: "Graph group nodeIds must be an array",
        path: `${path}.nodeIds`,
      });
      return;
    }
    const groupNodeIds = new Set<string>();
    group.nodeIds.forEach((nodeId, nodeIndex) => {
      if (typeof nodeId !== "string" || !nodeIds.has(nodeId)) {
        diagnostics.push({
          code: "missing-group-node",
          message: `Graph group node is missing: ${String(nodeId)}`,
          path: `${path}.nodeIds[${nodeIndex}]`,
          groupId,
          nodeId: typeof nodeId === "string" ? nodeId : undefined,
        });
        return;
      }
      const canonicalNodeId = nodeId.trim();
      if (groupNodeIds.has(canonicalNodeId)) {
        diagnostics.push({
          code: "duplicate-group-node",
          message: `Graph group contains duplicate node: ${canonicalNodeId}`,
          path: `${path}.nodeIds[${nodeIndex}]`,
          groupId,
          nodeId: canonicalNodeId,
        });
        return;
      }
      groupNodeIds.add(canonicalNodeId);
    });
  });

  validateGraphEditorWireTies(value.wireTies, edgeIds, diagnostics);
  validateGraphEditorAnnotations(value.annotations, canonicalNodeIds, groupIds, diagnostics);

  if (!options.allowCycles) {
    const cycleDocument = createGraphEditorCycleValidationDocument(value.nodes, value.edges);
    for (const cycle of detectGraphEditorCycles(cycleDocument)) {
      diagnostics.push({
        code: "cycle",
        message: `Graph contains a cycle: ${cycle.join(" -> ")}`,
        path: "$.edges",
        nodeId: cycle[0],
      });
    }
  }

  return diagnostics;
}

/** Wire ties reference existing Edges; an Edge belongs to at most one tie (#83). */
function validateGraphEditorWireTies(
  wireTies: unknown,
  edgeIds: ReadonlySet<string>,
  diagnostics: GraphEditorDocumentDiagnostic[],
) {
  if (wireTies === undefined) {
    return;
  }
  if (!Array.isArray(wireTies)) {
    diagnostics.push({
      code: "invalid-wire-tie",
      message: "Graph document wireTies must be an array",
      path: "$.wireTies",
    });
    return;
  }
  const tieIds = new Set<string>();
  const tiedEdgeIds = new Set<string>();
  wireTies.forEach((tie, index) => {
    const path = `$.wireTies[${index}]`;
    if (!isRecord(tie)) {
      diagnostics.push({ code: "invalid-wire-tie", message: "Wire tie must be an object", path });
      return;
    }
    const tieId = typeof tie.id === "string" ? tie.id.trim() : "";
    if (!tieId) {
      diagnostics.push({
        code: "invalid-wire-tie",
        message: "Wire tie id must be a non-empty string",
        path: `${path}.id`,
      });
    } else if (tieIds.has(tieId)) {
      diagnostics.push({
        code: "duplicate-wire-tie-id",
        message: `Duplicate wire tie id: ${tieId}`,
        path: `${path}.id`,
        wireTieId: tieId,
      });
    } else {
      tieIds.add(tieId);
    }
    for (const axis of ["x", "y"] as const) {
      if (typeof tie[axis] !== "number" || !Number.isFinite(tie[axis])) {
        diagnostics.push({
          code: "invalid-wire-tie",
          message: `Wire tie ${axis} must be a finite number`,
          path: `${path}.${axis}`,
          wireTieId: tieId || undefined,
        });
      }
    }
    if (!Array.isArray(tie.edgeIds) || tie.edgeIds.length === 0) {
      diagnostics.push({
        code: "invalid-wire-tie",
        message: "Wire tie edgeIds must be a non-empty array",
        path: `${path}.edgeIds`,
        wireTieId: tieId || undefined,
      });
      return;
    }
    tie.edgeIds.forEach((edgeId: unknown, edgeIndex: number) => {
      const memberPath = `${path}.edgeIds[${edgeIndex}]`;
      const canonicalEdgeId = typeof edgeId === "string" ? edgeId.trim() : "";
      if (!canonicalEdgeId || !edgeIds.has(canonicalEdgeId)) {
        diagnostics.push({
          code: "missing-wire-tie-edge",
          message: `Wire tie edge is missing: ${String(edgeId)}`,
          path: memberPath,
          wireTieId: tieId || undefined,
          edgeId: canonicalEdgeId || undefined,
        });
        return;
      }
      if (tiedEdgeIds.has(canonicalEdgeId)) {
        diagnostics.push({
          code: "duplicate-wire-tie-edge",
          message: `Edge belongs to more than one wire tie slot: ${canonicalEdgeId}`,
          path: memberPath,
          wireTieId: tieId || undefined,
          edgeId: canonicalEdgeId,
        });
        return;
      }
      tiedEdgeIds.add(canonicalEdgeId);
    });
  });
}

/**
 * Notes (#218) need a unique id, string text, finite coordinates and a positive size; an
 * attachment names an existing node or group.
 */
function validateGraphEditorAnnotations(
  annotations: unknown,
  nodeIds: ReadonlySet<string>,
  groupIds: ReadonlySet<string>,
  diagnostics: GraphEditorDocumentDiagnostic[],
) {
  if (annotations === undefined) {
    return;
  }
  if (!Array.isArray(annotations)) {
    diagnostics.push({
      code: "invalid-annotation",
      message: "Graph document annotations must be an array",
      path: "$.annotations",
    });
    return;
  }
  const annotationIds = new Set<string>();
  annotations.forEach((annotation, index) => {
    const path = `$.annotations[${index}]`;
    if (!isRecord(annotation)) {
      diagnostics.push({ code: "invalid-annotation", message: "Note must be an object", path });
      return;
    }
    const annotationId = typeof annotation.id === "string" ? annotation.id.trim() : "";
    if (!annotationId) {
      diagnostics.push({
        code: "invalid-annotation",
        message: "Note id must be a non-empty string",
        path: `${path}.id`,
      });
    } else if (annotationIds.has(annotationId)) {
      diagnostics.push({
        code: "duplicate-annotation-id",
        message: `Duplicate note id: ${annotationId}`,
        path: `${path}.id`,
        annotationId,
      });
    } else {
      annotationIds.add(annotationId);
    }
    if (typeof annotation.text !== "string") {
      diagnostics.push({
        code: "invalid-annotation",
        message: "Note text must be a string",
        path: `${path}.text`,
        annotationId: annotationId || undefined,
      });
    }
    for (const key of ["x", "y", "width", "height"] as const) {
      const number = annotation[key];
      if (
        typeof number !== "number" ||
        !Number.isFinite(number) ||
        ((key === "width" || key === "height") && number <= 0)
      ) {
        diagnostics.push({
          code: "invalid-annotation",
          message: `Note ${key} must be a ${key === "x" || key === "y" ? "finite" : "positive finite"} number`,
          path: `${path}.${key}`,
          annotationId: annotationId || undefined,
        });
      }
    }
    const target = annotation.attachedTo;
    if (target === undefined) {
      return;
    }
    if (
      !isRecord(target) ||
      (target.type !== "node" && target.type !== "group") ||
      typeof target.id !== "string" ||
      !target.id.trim()
    ) {
      diagnostics.push({
        code: "invalid-annotation",
        message: "Note attachedTo must be { type: 'node' | 'group', id }",
        path: `${path}.attachedTo`,
        annotationId: annotationId || undefined,
      });
      return;
    }
    const targetId = target.id.trim();
    if (!(target.type === "node" ? nodeIds : groupIds).has(targetId)) {
      diagnostics.push({
        code: "missing-annotation-target",
        message: `Note ${target.type} is missing: ${targetId}`,
        path: `${path}.attachedTo.id`,
        annotationId: annotationId || undefined,
        ...(target.type === "node" ? { nodeId: targetId } : { groupId: targetId }),
      });
    }
  });
}

function createGraphEditorCycleValidationDocument(
  nodes: unknown[],
  edges: unknown[],
): GraphEditorDocument {
  const projectedNodes: GraphEditorDocument["nodes"] = [];
  const nodeIds = new Set<string>();
  for (const node of nodes) {
    if (!isRecord(node) || typeof node.id !== "string" || !node.id.trim() || nodeIds.has(node.id)) {
      continue;
    }
    nodeIds.add(node.id);
    projectedNodes.push({
      id: node.id,
      label: typeof node.label === "string" ? node.label : "",
      x: Number.isFinite(node.x) ? Number(node.x) : 0,
      y: Number.isFinite(node.y) ? Number(node.y) : 0,
    });
  }

  const projectedEdges: GraphEditorDocument["edges"] = [];
  for (const edge of edges) {
    if (!isRecord(edge)) {
      continue;
    }
    const sourceNodeId = typeof edge.sourceNodeId === "string" ? edge.sourceNodeId : undefined;
    const targetNodeId = typeof edge.targetNodeId === "string" ? edge.targetNodeId : undefined;
    if (
      !sourceNodeId ||
      !targetNodeId ||
      !nodeIds.has(sourceNodeId) ||
      !nodeIds.has(targetNodeId)
    ) {
      continue;
    }
    projectedEdges.push({
      id: typeof edge.id === "string" ? edge.id : "",
      sourceNodeId,
      sourcePortId: typeof edge.sourcePortId === "string" ? edge.sourcePortId : "",
      targetNodeId,
      targetPortId: typeof edge.targetPortId === "string" ? edge.targetPortId : "",
    });
  }
  return { nodes: projectedNodes, edges: projectedEdges };
}

function validateGraphEditorPorts(
  ports: unknown,
  path: string,
  nodeId: string | undefined,
  diagnostics: GraphEditorDocumentDiagnostic[],
): Set<string> | undefined {
  if (ports === undefined) {
    return undefined;
  }
  if (!Array.isArray(ports)) {
    diagnostics.push({
      code: "invalid-port",
      message: "Graph node ports must be an array",
      path,
      nodeId,
    });
    return new Set();
  }

  const portIds = new Set<string>();
  const canonicalPortIds = new Set<string>();
  ports.forEach((port, index) => {
    const portPath = `${path}[${index}]`;
    if (!isRecord(port)) {
      diagnostics.push({
        code: "invalid-port",
        message: "Graph port must be an object",
        path: portPath,
        nodeId,
      });
      return;
    }
    const portId = typeof port.id === "string" ? port.id : undefined;
    const canonicalPortId = portId?.trim();
    if (!canonicalPortId) {
      diagnostics.push({
        code: "invalid-port",
        message: "Graph port id must be a non-empty string",
        path: `${portPath}.id`,
        nodeId,
      });
    } else if (canonicalPortIds.has(canonicalPortId)) {
      diagnostics.push({
        code: "duplicate-port-id",
        message: `Duplicate graph port id: ${canonicalPortId}`,
        path: `${portPath}.id`,
        nodeId,
      });
    } else {
      canonicalPortIds.add(canonicalPortId);
      portIds.add(portId!);
    }
    if (typeof port.label !== "string") {
      diagnostics.push({
        code: "invalid-port",
        message: "Graph port label must be a string",
        path: `${portPath}.label`,
        nodeId,
      });
    }
  });
  return portIds;
}

function validateGraphEditorViewport(
  viewport: unknown,
  diagnostics: GraphEditorDocumentDiagnostic[],
) {
  if (viewport === undefined) {
    return;
  }
  if (!isRecord(viewport)) {
    diagnostics.push({
      code: "invalid-viewport",
      message: "Graph viewport must be an object",
      path: "$.viewport",
    });
    return;
  }

  for (const field of ["x", "y", "zoom"] as const) {
    if (!Number.isFinite(viewport[field])) {
      diagnostics.push({
        code: "invalid-viewport",
        message: `Graph viewport ${field} must be a finite number`,
        path: `$.viewport.${field}`,
      });
    }
  }
}
