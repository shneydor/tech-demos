export interface ReplayStep {
  title: string;
  say: string;
  ops: readonly Record<string, unknown>[];
}

/**
 * A fixed script of Superglass operations (`applyOps`). The same objects are what the
 * CLI, the MCP server, and the HTTP API send. Nothing here calls a model.
 */
export const REPLAY: readonly ReplayStep[] = [
  {
    title: "Add an oversight layer",
    say: "The script adds a layer above People and channels.",
    ops: [
      {
        op: "addLayer",
        id: "oversight",
        name: "Oversight",
        where: "above",
        relativeTo: "People and channels",
        color: "#e0a045",
      },
    ],
  },
  {
    title: "Place a release owner",
    say: "The script places a human in the loop on that layer, east of the people row.",
    ops: [
      {
        op: "addShape",
        id: "release_owner",
        concept: "human-in-the-loop",
        label: "Release owner",
        layer: "Oversight",
        position: { x: 1200, z: -860 },
      },
    ],
  },
  {
    title: "Ask a person",
    say: "The script connects the pull request up to the release owner.",
    ops: [
      {
        op: "connect",
        id: "pr_to_owner",
        from: "n_pull_request",
        to: "release_owner",
        label: "needs a person",
        fromSide: "e",
        toSide: "w",
      },
    ],
  },
  {
    title: "Approval reaches production",
    say: "The script connects the release owner down to production.",
    ops: [
      {
        op: "connect",
        id: "owner_to_prod",
        from: "release_owner",
        to: "n_production",
        label: "approves",
        fromSide: "s",
        toSide: "e",
      },
    ],
  },
];
