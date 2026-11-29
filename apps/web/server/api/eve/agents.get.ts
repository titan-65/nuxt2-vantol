import { defineEventHandler } from "h3";
import type { AgentListEntry } from "#shared/types/agent";
import { listAgents } from "../../utils/agent-registry";

export default defineEventHandler(async () => {
  const registered = await listAgents();
  const agents: AgentListEntry[] = registered.map((agent) => ({
    id: agent.id,
    name: agent.name,
    role: agent.role,
    description: agent.description,
    category: agent.category,
    status: agent.status,
    model: agent.model,
    runtime: agent.runtime,
    avatar: agent.avatar,
    tools: agent.tools,
    skills: agent.skills,
    quickPrompts: agent.quickPrompts,
    order: agent.order,
    toolsCount: agent.toolCatalog.length,
    skillsCount: agent.skillCatalog.length,
    handoffs: agent.handoffTargets,
  }));

  return {
    success: true,
    count: agents.length,
    agents,
  };
});
