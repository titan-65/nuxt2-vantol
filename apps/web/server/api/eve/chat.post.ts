import { createError, defineEventHandler, readBody } from "h3";
import type { AgentChatResponse } from "#shared/types/agent";
import { runAgent } from "../../utils/agent-runtime";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatBody {
  agentId?: unknown;
  messages?: unknown;
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === "user" || message.role === "assistant" || message.role === "system") &&
    typeof message.content === "string"
  );
}

export default defineEventHandler(async (event): Promise<AgentChatResponse> => {
  const body = (await readBody<ChatBody>(event)) ?? {};
  const messages = Array.isArray(body.messages) ? body.messages.filter(isChatMessage) : [];
  const prompt = [...messages]
    .reverse()
    .find((message) => message.role === "user")
    ?.content.trim();

  if (!prompt) {
    throw createError({ statusCode: 400, statusMessage: "No user message provided." });
  }

  const agentId = typeof body.agentId === "string" ? body.agentId : undefined;
  const result = await runAgent(event, agentId, prompt);

  return {
    role: "assistant",
    content: result.content,
    metadata: result.metadata,
  };
});
