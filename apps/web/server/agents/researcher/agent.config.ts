import { defineAgent } from "../../utils/agent-schema";

export default defineAgent({
  id: "researcher",
  name: "Researcher",
  role: "Content & architecture researcher",
  description:
    "Specialist agent for multi-source answers. Searches essays and tutorials together, then returns a short synthesis with the sources it used.",
  category: "Research",
  status: "active",
  model: "site-retrieval",
  runtime: "local-retrieval",
  avatar: { seed: "researcher-orbit", hue: 210 },
  tools: ["search_content", "get_tutorial_step", "site_navigator"],
  skills: ["research-synthesis"],
  handoffs: [],
  quickPrompts: [
    "Compare the Nuxt 4.6 and 4.7 release notes",
    "What have I written about agent architecture?",
    "Find every post about Nitro",
  ],
  order: 2,
});
