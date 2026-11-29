import { createError, defineEventHandler, getQuery } from "h3";
import type { AgentDetailResponse } from "#shared/types/agent";
import { getAgent, getDefaultAgent } from "../../utils/agent-registry";

export default defineEventHandler(async (event): Promise<AgentDetailResponse> => {
  const query = getQuery(event);
  const requested = typeof query.agent === "string" ? query.agent : undefined;
  const agent = (await getAgent(requested)) ?? (requested ? undefined : await getDefaultAgent());

  if (!agent) {
    throw createError({
      statusCode: 404,
      statusMessage: `Agent "${requested}" is not registered.`,
    });
  }

  return {
    agent,
    filesystem: {
      instructions: agent.instructions,
      config: JSON.stringify(
        {
          id: agent.id,
          name: agent.name,
          role: agent.role,
          model: agent.model,
          runtime: agent.runtime,
          tools: agent.tools,
          skills: agent.skills,
          handoffs: agent.handoffs,
        },
        null,
        2,
      ),
      tools: agent.toolCatalog,
      skills: agent.skillCatalog,
      handoffs: agent.handoffTargets,
    },
  };
});
