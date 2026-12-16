import type { DemoDoc } from "./types";
import type { ReplayStep } from "./replay";

export function documentSummary(doc: DemoDoc): string {
  const summary = {
    file: `${doc.name}.superglass.json`,
    note: "A Superglass diagram is one JSON file. A scripted replay applies the same operations the CLI, MCP server, and HTTP API send. This page plays a fixed script. No agent is connected.",
    layers: doc.layers.map((layer) => layer.name),
    shapes: Object.keys(doc.nodes).length,
    connectors: Object.keys(doc.edges).length,
  };
  return JSON.stringify(summary, null, 2);
}

export function patchJson(step: ReplayStep, index: number, total: number): string {
  return JSON.stringify(
    {
      replay: true,
      liveAgent: false,
      step: index + 1,
      of: total,
      title: step.title,
      ops: step.ops,
    },
    null,
    2,
  );
}

export function landedJson(doc: DemoDoc, ids: readonly string[]): string {
  const shapes = ids
    .filter((id) => doc.nodes[id])
    .map((id) => {
      const node = doc.nodes[id];
      const layer = doc.layers.find((item) => item.id === node.layerId);
      return { id: node.id, label: node.label, concept: node.concept ?? null, layer: layer?.name ?? node.layerId };
    });
  const connectors = ids
    .filter((id) => doc.edges[id])
    .map((id) => {
      const edge = doc.edges[id];
      return {
        id: edge.id,
        label: edge.label,
        from: doc.nodes[edge.source.nodeId]?.label ?? edge.source.nodeId,
        to: doc.nodes[edge.target.nodeId]?.label ?? edge.target.nodeId,
      };
    });
  return JSON.stringify({ landed: { shapes, connectors } }, null, 2);
}
