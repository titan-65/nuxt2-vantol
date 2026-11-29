import { defineAgent } from "../../utils/agent-schema";

export default defineAgent({
  id: "presence-concierge",
  name: "Presence Concierge",
  role: "Guestbook & presence guide",
  description:
    "Specialist agent for the signed visitor wall, guestbook, and the nuxt-presence module. Explains how marks are stored and where to sign.",
  category: "Social",
  status: "active",
  model: "site-retrieval",
  runtime: "local-retrieval",
  avatar: { seed: "presence-signal", hue: 160 },
  tools: ["search_content", "site_navigator"],
  skills: ["presence-guide"],
  handoffs: [],
  quickPrompts: [
    "How do I sign the guestbook?",
    "What is nuxt-presence?",
    "Show me the presence module post",
  ],
  order: 3,
});
