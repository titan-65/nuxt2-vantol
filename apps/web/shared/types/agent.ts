export type AgentStatus = "active" | "idle" | "building";
export type AgentCategory = "Assistant" | "Research" | "Social" | "Coding";
export type AgentRuntime = "local-retrieval";

export interface AgentAvatar {
  seed: string;
  hue: number;
}

export interface AgentManifest {
  id: string;
  name: string;
  role: string;
  description: string;
  category: AgentCategory;
  status: AgentStatus;
  model: string;
  runtime: AgentRuntime;
  avatar: AgentAvatar;
  tools: string[];
  skills: string[];
  handoffs: string[];
  quickPrompts: string[];
  order?: number;
}

export interface AgentToolInfo {
  id: string;
  name: string;
  description: string;
}

export interface AgentSkillInfo {
  id: string;
  name: string;
  description: string;
}

export interface AgentSummary {
  id: string;
  name: string;
  role: string;
  avatar: AgentAvatar;
  status: AgentStatus;
}

export interface AgentRegistration extends AgentManifest {
  instructions: string;
  toolCatalog: AgentToolInfo[];
  skillCatalog: AgentSkillInfo[];
  handoffTargets: AgentSummary[];
}

export interface AgentStep {
  index: number;
  agentId: string;
  action: string;
  thought?: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  toolOutput?: unknown;
  timestamp: number;
}

export interface AgentToolCall {
  tool: string;
  args: Record<string, unknown>;
  result: unknown;
}

export interface AgentHandoff {
  from: AgentSummary;
  to: AgentSummary;
  reason: string;
  steps: AgentStep[];
  output: string;
}

export interface AgentRunMetadata {
  runtime: AgentRuntime;
  model: string;
  agent: AgentSummary;
  steps: AgentStep[];
  handoffs: AgentHandoff[];
  toolCalls: AgentToolCall[];
  suggestions: string[];
  timestamp: string;
}

export interface AgentChatResponse {
  role: "assistant";
  content: string;
  metadata: AgentRunMetadata;
}

export interface AgentListEntry extends Omit<AgentManifest, "handoffs"> {
  toolsCount: number;
  skillsCount: number;
  handoffs: AgentSummary[];
}

export interface AgentDetailResponse {
  agent: AgentRegistration;
  filesystem: {
    instructions: string;
    config: string;
    tools: AgentToolInfo[];
    skills: AgentSkillInfo[];
    handoffs: AgentSummary[];
  };
}
