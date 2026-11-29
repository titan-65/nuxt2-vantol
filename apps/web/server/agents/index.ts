import type { AgentManifest } from "#shared/types/agent";
import assistant from "./assistant/agent.config";
import presenceConcierge from "./presence-concierge/agent.config";
import researcher from "./researcher/agent.config";

/**
 * Registration list for the filesystem-first agent folders.
 *
 * Nuxt's server bundle is Rollup-based, so it cannot use Vite's
 * `import.meta.glob` or `?raw` at runtime. Each folder still owns its manifest
 * and instructions; this file binds the manifests, and the registry reads the
 * matching instruction markdown from Nitro server assets.
 */
export const AGENT_MANIFESTS: AgentManifest[] = [assistant, researcher, presenceConcierge];
