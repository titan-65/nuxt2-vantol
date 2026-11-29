import type { AgentManifest } from "#shared/types/agent";

/**
 * Filesystem-first agent definition.
 *
 * Each folder under `server/agents/` owns an `agent.config.ts` and an
 * `instructions.md`. The registry loads both at build time, so adding an agent
 * is a file operation rather than an edit to a central list.
 */
export function defineAgent(manifest: AgentManifest): AgentManifest {
  return manifest;
}
