import type { AgentRegistration, AgentSummary } from "#shared/types/agent";
import { AGENT_MANIFESTS } from "../agents";
import { SKILL_CATALOG, TOOL_CATALOG } from "./agent-catalog";

let registryPromise: Promise<AgentRegistration[]> | undefined;

async function buildRegistry(): Promise<AgentRegistration[]> {
  const storage = useStorage("assets:agents");

  const agents = await Promise.all(
    AGENT_MANIFESTS.map(async (manifest) => {
      const raw = (await storage.getItem<string>(`${manifest.id}/instructions.md`)) ?? "";
      const toolCatalog = manifest.tools
        .map((toolId) => TOOL_CATALOG[toolId])
        .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
      const skillCatalog = manifest.skills
        .map((skillId) => SKILL_CATALOG[skillId])
        .filter((skill): skill is NonNullable<typeof skill> => Boolean(skill));

      return {
        ...manifest,
        instructions: raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim(),
        toolCatalog,
        skillCatalog,
        handoffTargets: [] as AgentSummary[],
      } satisfies AgentRegistration;
    }),
  );

  agents.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name));

  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  for (const agent of agents) {
    agent.handoffTargets = agent.handoffs
      .map((id) => byId.get(id))
      .filter((target): target is AgentRegistration => Boolean(target))
      .map((target) => ({
        id: target.id,
        name: target.name,
        role: target.role,
        avatar: target.avatar,
        status: target.status,
      }));
  }

  return agents;
}

export function listAgents(): Promise<AgentRegistration[]> {
  registryPromise ??= buildRegistry();
  return registryPromise;
}

export async function getAgent(id: string | undefined): Promise<AgentRegistration | undefined> {
  if (!id) return undefined;
  const agents = await listAgents();
  return agents.find((agent) => agent.id === id);
}

export async function getDefaultAgent(): Promise<AgentRegistration> {
  const agents = await listAgents();
  const fallback = agents.find((agent) => agent.id === "assistant") ?? agents[0];
  if (!fallback) throw new Error("No agents registered under server/agents.");
  return fallback;
}

export function toAgentSummary(agent: AgentRegistration): AgentSummary {
  return {
    id: agent.id,
    name: agent.name,
    role: agent.role,
    avatar: agent.avatar,
    status: agent.status,
  };
}
