import type { AgentSkillInfo, AgentToolInfo } from "#shared/types/agent";

export const TOOL_CATALOG: Record<string, AgentToolInfo> = {
  search_content: {
    id: "search_content",
    name: "Search content",
    description:
      "Searches published essays, tutorials, and projects by title, description, and keywords.",
  },
  get_tutorial_step: {
    id: "get_tutorial_step",
    name: "Read tutorial step",
    description: "Finds a learning series and returns one step, or the full ordered outline.",
  },
  site_navigator: {
    id: "site_navigator",
    name: "Navigate site",
    description: "Maps a destination question to a known route and description.",
  },
  handoff: {
    id: "handoff",
    name: "Hand off",
    description:
      "Delegates a specialist request to another registered agent and returns its answer.",
  },
};

export const SKILL_CATALOG: Record<string, AgentSkillInfo> = {
  "site-guide": {
    id: "site-guide",
    name: "Site guide",
    description: "Knows the main sections, routes, and what each one contains.",
  },
  "tutorial-companion": {
    id: "tutorial-companion",
    name: "Tutorial companion",
    description: "Walks a reader through a learning series one step at a time.",
  },
  "research-synthesis": {
    id: "research-synthesis",
    name: "Research synthesis",
    description: "Combines findings from several essays or tutorials and cites the paths.",
  },
  "presence-guide": {
    id: "presence-guide",
    name: "Presence guide",
    description: "Explains signed marks, the guestbook, and the nuxt-presence module.",
  },
};

export const SITE_ROUTES = [
  {
    path: "/",
    title: "Home",
    description: "Latest writing and featured work.",
    keywords: ["home", "start", "landing"],
  },
  {
    path: "/about",
    title: "About",
    description: "Background, experience, and stack.",
    keywords: ["about", "bio", "skills", "experience"],
  },
  {
    path: "/blog",
    title: "Writing",
    description: "Essays and build notes.",
    keywords: ["blog", "articles", "posts", "writing"],
  },
  {
    path: "/learn",
    title: "Learn",
    description: "Hands-on tutorial series.",
    keywords: ["learn", "tutorials", "series", "course"],
  },
  {
    path: "/projects",
    title: "Projects",
    description: "Open-source packages and shipped apps.",
    keywords: ["projects", "work", "packages"],
  },
  {
    path: "/guestbook",
    title: "Guestbook",
    description: "Sign the visitor wall and read recent marks.",
    keywords: ["guestbook", "sign", "wall", "presence"],
  },
  {
    path: "/uses",
    title: "Uses",
    description: "Hardware, software, and daily tools.",
    keywords: ["uses", "setup", "tools", "hardware"],
  },
  {
    path: "/gallery",
    title: "Gallery",
    description: "Photos, screenshots, and sketches.",
    keywords: ["gallery", "photos", "screenshots"],
  },
  {
    path: "/publications",
    title: "Publications",
    description: "Books and long-form work.",
    keywords: ["publications", "books"],
  },
  {
    path: "/contact",
    title: "Contact",
    description: "Start a conversation.",
    keywords: ["contact", "email", "hire"],
  },
  {
    path: "/eve",
    title: "Agent registry",
    description: "The agents running on this site.",
    keywords: ["eve", "agents", "registry", "assistant"],
  },
] as const;
