import { defineAgent } from "../../utils/agent-schema";

export default defineAgent({
  id: "assistant",
  name: "Nox",
  role: "Portfolio & learning guide",
  description:
    "Primary site agent. Searches essays, tutorials, and projects, navigates the site, and hands specialist questions to the researcher or presence concierge.",
  category: "Assistant",
  status: "active",
  model: "site-retrieval",
  runtime: "local-retrieval",
  avatar: { seed: "nox-portfolio", hue: 48 },
  tools: ["search_content", "get_tutorial_step", "site_navigator", "handoff"],
  skills: ["site-guide", "tutorial-companion"],
  handoffs: ["researcher", "presence-concierge"],
  quickPrompts: [
    "What is the latest blog post?",
    "Show me the Nuxt 4.6 tutorial series",
    "What projects has Vantol shipped?",
    "Where is the guestbook?",
  ],
  order: 1,
});
