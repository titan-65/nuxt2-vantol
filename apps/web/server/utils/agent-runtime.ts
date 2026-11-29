import { queryCollection } from "@nuxt/content/server";
import type { H3Event } from "h3";
import type {
  AgentHandoff,
  AgentRegistration,
  AgentRunMetadata,
  AgentStep,
  AgentToolCall,
} from "#shared/types/agent";
import { SITE_ROUTES } from "./agent-catalog";
import { getAgent, getDefaultAgent, listAgents, toAgentSummary } from "./agent-registry";

interface ContentDoc {
  path?: string;
  title?: string;
  description?: string;
  keywords?: string[];
  series?: string;
  order?: number;
  date?: string;
  releaseDate?: string;
  feature?: string;
}

interface SearchHit {
  collection: "blog" | "tutorials" | "projects";
  path: string;
  title: string;
  description: string;
  meta: string;
  score: number;
}

interface TutorialOutline {
  series: string;
  steps: ContentDoc[];
  selected: ContentDoc | undefined;
}

type Plan =
  | { kind: "handoff"; target: string; reason: string }
  | { kind: "tutorial"; series: string | undefined; step: number | undefined }
  | { kind: "search"; query: string }
  | { kind: "navigate"; query: string }
  | { kind: "presence" }
  | { kind: "team" };

const PRESENCE_PATTERN = /\b(guestbook|presence|sign|signed|wall|mark|marks)\b/i;
const RESEARCH_PATTERN =
  /\b(deep|research|compare|comparison|investigate|analyse|analyze|architecture|explain how)\b/i;
const TUTORIAL_PATTERN = /\b(tutorial|learn|series|step|lesson|course|module)\b/i;
const NAVIGATION_PATTERN = /\b(where|navigate|link|url|page|route|find the)\b/i;
const TEAM_PATTERN =
  /\b(who are you|your team|agent team|what can you do|list agents|registered agents)\b/i;

function tokenize(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9.+-]+/)
        .filter((term) => term.length > 2),
    ),
  );
}

function seriesFromPrompt(prompt: string): string | undefined {
  const nuxt = prompt.match(/\bnuxt\s*([0-9]+)(?:[.\s-]([0-9]+))?/i);
  if (nuxt?.[1]) return `nuxt-${nuxt[1]}${nuxt[2] ? `-${nuxt[2]}` : ""}`;

  const explicit = prompt.match(/\b((?:eve|vite-plus|layers?|nuxt)[a-z0-9-]*)\b/i)?.[1];
  return explicit?.toLowerCase();
}

function choosePlan(agent: AgentRegistration, prompt: string): Plan {
  if (agent.id === "presence-concierge") {
    return { kind: "presence" };
  }
  if (agent.id === "researcher") {
    return { kind: "search", query: prompt };
  }

  if (PRESENCE_PATTERN.test(prompt) && agent.handoffs.includes("presence-concierge")) {
    return {
      kind: "handoff",
      target: "presence-concierge",
      reason: "presence and guestbook question",
    };
  }
  if (RESEARCH_PATTERN.test(prompt) && agent.handoffs.includes("researcher")) {
    return { kind: "handoff", target: "researcher", reason: "multi-source research request" };
  }
  if (TEAM_PATTERN.test(prompt)) {
    return { kind: "team" };
  }
  if (TUTORIAL_PATTERN.test(prompt)) {
    const step = Number(prompt.match(/\b(?:step|lesson|part)\s*#?\s*(\d+)\b/i)?.[1]);
    return {
      kind: "tutorial",
      series: seriesFromPrompt(prompt),
      step: Number.isFinite(step) && step > 0 ? step : undefined,
    };
  }
  if (NAVIGATION_PATTERN.test(prompt)) {
    return { kind: "navigate", query: prompt };
  }
  return { kind: "search", query: prompt };
}

async function loadCollection(
  event: H3Event,
  collection: "blog" | "tutorials" | "projects",
): Promise<ContentDoc[]> {
  return (await queryCollection(event, collection).all()) as ContentDoc[];
}

async function searchContent(event: H3Event, query: string, limit = 4): Promise<SearchHit[]> {
  const [blog, tutorials, projects] = await Promise.all([
    loadCollection(event, "blog"),
    loadCollection(event, "tutorials"),
    loadCollection(event, "projects"),
  ]);

  const terms = tokenize(query);
  const wantsLatestPost =
    /\b(latest|newest|recent)\b/i.test(query) && /\b(blog|post|article|writing)\b/i.test(query);

  if (wantsLatestPost) {
    return [...blog]
      .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime())
      .slice(0, limit)
      .map((doc) => ({
        collection: "blog" as const,
        path: doc.path ?? "/blog",
        title: doc.title ?? "Untitled",
        description: doc.description ?? "",
        meta: "Essay",
        score: 0,
      }));
  }

  const candidates: Array<
    Omit<SearchHit, "score"> & { haystack: string; titleText: string; keywordText: string }
  > = [
    ...blog.map((doc) => ({
      collection: "blog" as const,
      path: doc.path ?? "/blog",
      title: doc.title ?? "Untitled",
      description: doc.description ?? "",
      meta: "Essay",
      haystack:
        `${doc.title ?? ""} ${doc.description ?? ""} ${(doc.keywords ?? []).join(" ")}`.toLowerCase(),
      titleText: (doc.title ?? "").toLowerCase(),
      keywordText: (doc.keywords ?? []).join(" ").toLowerCase(),
    })),
    ...tutorials.map((doc) => ({
      collection: "tutorials" as const,
      path: doc.path ?? "/learn",
      title: doc.title ?? "Untitled",
      description: doc.description ?? "",
      meta: doc.series ? `${doc.series}${doc.order ? ` · step ${doc.order}` : ""}` : "Tutorial",
      haystack:
        `${doc.title ?? ""} ${doc.description ?? ""} ${doc.series ?? ""} ${(doc.keywords ?? []).join(" ")}`.toLowerCase(),
      titleText: (doc.title ?? "").toLowerCase(),
      keywordText: `${doc.series ?? ""} ${(doc.keywords ?? []).join(" ")}`.toLowerCase(),
    })),
    ...projects.map((doc) => ({
      collection: "projects" as const,
      path: doc.path ?? "/projects",
      title: doc.title ?? "Untitled",
      description: doc.description ?? "",
      meta: "Project",
      haystack: `${doc.title ?? ""} ${doc.description ?? ""}`.toLowerCase(),
      titleText: (doc.title ?? "").toLowerCase(),
      keywordText: "",
    })),
  ];

  const scored = candidates
    .map((candidate) => {
      let score = 0;
      for (const term of terms) {
        if (candidate.titleText.includes(term)) score += 5;
        if (candidate.keywordText.includes(term)) score += 3;
        if (candidate.haystack.includes(term)) score += 1;
      }
      return { ...candidate, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit);

  if (scored.length > 0) {
    return scored.map(
      ({ haystack: _haystack, titleText: _titleText, keywordText: _keywordText, ...hit }) => hit,
    );
  }

  const wantsProjects = /\bprojects?\b/i.test(query);
  const wantsPosts = /\b(blog|articles?|posts?|writing|latest)\b/i.test(query);
  const fallbackCollection = wantsProjects ? "projects" : wantsPosts ? "blog" : null;

  return fallbackCollection
    ? candidates
        .filter((candidate) => candidate.collection === fallbackCollection)
        .slice(0, limit)
        .map(
          ({ haystack: _haystack, titleText: _titleText, keywordText: _keywordText, ...hit }) => ({
            ...hit,
            score: 0,
          }),
        )
    : [];
}

async function readTutorial(
  event: H3Event,
  seriesQuery: string | undefined,
  stepNumber: number | undefined,
): Promise<TutorialOutline> {
  const tutorials = await loadCollection(event, "tutorials");
  const grouped = new Map<string, ContentDoc[]>();

  for (const doc of tutorials) {
    if (!doc.series) continue;
    const steps = grouped.get(doc.series) ?? [];
    steps.push(doc);
    grouped.set(doc.series, steps);
  }

  for (const steps of grouped.values()) {
    steps.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  const series =
    Array.from(grouped.keys()).find(
      (key) => seriesQuery && key.toLowerCase().includes(seriesQuery),
    ) ??
    Array.from(grouped.keys())[0] ??
    "tutorials";
  const steps = grouped.get(series) ?? [];
  const selected = stepNumber ? steps[stepNumber - 1] : undefined;

  return { series, steps, selected };
}

function navigate(query: string) {
  const normalized = query.toLowerCase();
  return (
    SITE_ROUTES.find(
      (route) =>
        normalized.includes(route.path) ||
        route.keywords.some((keyword) => normalized.includes(keyword)) ||
        normalized.includes(route.title.toLowerCase()),
    ) ?? null
  );
}

function addStep(
  steps: AgentStep[],
  agent: AgentRegistration,
  action: string,
  extra: Partial<Pick<AgentStep, "thought" | "toolName" | "toolInput" | "toolOutput">> = {},
): void {
  steps.push({
    index: steps.length + 1,
    agentId: agent.id,
    action,
    timestamp: Date.now(),
    ...extra,
  });
}

function renderSearch(query: string, hits: SearchHit[]): string {
  if (hits.length === 0) {
    return `I could not find a published page for **${query}**. Try the [writing index](/blog), the [tutorial index](/learn), or the [project list](/projects).`;
  }

  const lines = hits.map(
    (hit) => `- **[${hit.title}](${hit.path})** — ${hit.description} _(${hit.meta})_`,
  );
  return `Here is what I found for **${query}**:\n\n${lines.join("\n")}\n\nI can open any of these, or narrow the search if you name a series or technology.`;
}

function renderTutorial(outline: TutorialOutline): string {
  if (outline.selected) {
    return `### ${outline.selected.title}\n\n${outline.selected.description ?? ""}\n\n[Read this step](${outline.selected.path})`;
  }

  if (outline.steps.length === 0) {
    return "I could not find that tutorial series. The [learning index](/learn) lists every current series.";
  }

  const lines = outline.steps.map(
    (step, index) =>
      `${index + 1}. **[${step.title ?? `Step ${index + 1}`}](${step.path})**${step.feature ? ` — \`${step.feature}\`` : ""}`,
  );
  return `### ${outline.series}\n\n${lines.join("\n")}\n\nAsk for a step number and I will pull the full description.`;
}

function renderTeam(agents: AgentRegistration[]): string {
  const lines = agents.map((agent) => `- **${agent.name}** — ${agent.role}: ${agent.description}`);
  return `This site runs ${lines.length} registered agents:\n\n${lines.join("\n")}\n\nThe registry and each agent's filesystem live at [/eve](/eve).`;
}

async function runAgentInternal(
  event: H3Event,
  agent: AgentRegistration,
  prompt: string,
  depth: number,
): Promise<{
  content: string;
  steps: AgentStep[];
  handoffs: AgentHandoff[];
  toolCalls: AgentToolCall[];
  suggestions: string[];
}> {
  const steps: AgentStep[] = [];
  const handoffs: AgentHandoff[] = [];
  const toolCalls: AgentToolCall[] = [];

  addStep(steps, agent, `Loaded instructions for ${agent.name}`, {
    thought: `${agent.instructions.split("\n").filter(Boolean).length} instruction lines, ${agent.toolCatalog.length} tools, ${agent.skillCatalog.length} skills.`,
  });

  const preferred = choosePlan(agent, prompt);
  const plan: Plan =
    depth > 0 && preferred.kind === "handoff" ? { kind: "search", query: prompt } : preferred;

  if (plan.kind === "handoff") {
    const target = await getAgent(plan.target);
    if (target) {
      addStep(steps, agent, `Handed off to ${target.name}`, {
        thought: plan.reason,
        toolName: "handoff",
        toolInput: { agent: target.id, reason: plan.reason },
      });
      const result = await runAgentInternal(event, target, prompt, depth + 1);
      handoffs.push({
        from: toAgentSummary(agent),
        to: toAgentSummary(target),
        reason: plan.reason,
        steps: result.steps,
        output: result.content,
      });
      toolCalls.push({
        tool: "handoff",
        args: { agent: target.id, reason: plan.reason },
        result: { agent: target.id, steps: result.steps.length },
      });
      steps.push(...result.steps.map((step) => ({ ...step, index: steps.length + 1 })));
      addStep(steps, agent, `Received ${target.name}'s answer`, {
        thought: `${result.steps.length} delegated steps returned.`,
      });
      return {
        content: `I handed this to **${target.name}** (${target.role}).\n\n${result.content}`,
        steps,
        handoffs,
        toolCalls,
        suggestions: result.suggestions,
      };
    }

    addStep(steps, agent, `Could not reach ${plan.target}`, {
      thought: "The handoff target is not registered.",
      toolName: "handoff",
      toolInput: { agent: plan.target, reason: plan.reason },
    });
    return {
      content: `I tried to hand this to \`${plan.target}\`, but that agent is not registered. I can still search the site directly.`,
      steps,
      handoffs,
      toolCalls,
      suggestions: ["Search the site", "Open the agent registry"],
    };
  }

  if (plan.kind === "presence") {
    const signing = /\b(guestbook|sign|signed|wall)\b/i.test(prompt);
    addStep(
      steps,
      agent,
      signing ? "Read the guestbook route" : "Read the nuxt-presence module facts",
      {
        toolName: "site_navigator",
        toolInput: { destination: signing ? "/guestbook" : "/learn/nuxt-modules-core" },
        toolOutput: { path: signing ? "/guestbook" : "/learn/nuxt-modules-core" },
      },
    );
    toolCalls.push({
      tool: "site_navigator",
      args: { destination: signing ? "/guestbook" : "/learn/nuxt-modules-core" },
      result: { path: signing ? "/guestbook" : "/learn/nuxt-modules-core" },
    });
    addStep(steps, agent, "Composed the presence answer");

    const content = signing
      ? "### Sign the guestbook\n\nThe visitor wall is at [/guestbook](/guestbook). Add your name and a short message, and your mark is stored with the site's presence layer. The wall is deliberately ephemeral: signatures age out and a server restart empties it.\n\nPress `↑ ↑ ↓ ↓` on any page, or open the guestbook route directly."
      : "### What is nuxt-presence?\n\n`nuxt-presence` is the module behind this site's signed guestbook. It has two halves:\n\n- **The wall** — a hidden scratch board visitors can sign. It works client-only, or with a shared, server-polled list.\n- **The mark** — an ed25519 signature stamped into every page's `<head>`, proving who built that exact deploy.\n\nThe build is documented in the [module tutorial series](/learn/nuxt-modules-core), with [the capstone](/learn/nuxt-modules-capstone) covering the signed build. The site's guestbook is at [/guestbook](/guestbook).";

    return {
      content,
      steps,
      handoffs,
      toolCalls,
      suggestions: [
        "Open the guestbook",
        "Read the signed-build capstone",
        "Show the module tutorials",
      ],
    };
  }

  if (plan.kind === "team") {
    const content = renderTeam(await listAgents());
    addStep(steps, agent, "Read the agent registry");
    addStep(steps, agent, "Composed a team overview");
    return {
      content,
      steps,
      handoffs,
      toolCalls,
      suggestions: [
        "Open the agent registry",
        "What does the researcher do?",
        "How do I sign the guestbook?",
      ],
    };
  }

  if (plan.kind === "tutorial") {
    const outline = await readTutorial(event, plan.series, plan.step);
    const toolResult = {
      series: outline.series,
      steps: outline.steps.length,
      selected: outline.selected?.path ?? null,
    };
    addStep(steps, agent, `Read the ${outline.series} tutorial`, {
      toolName: "get_tutorial_step",
      toolInput: { series: plan.series, step: plan.step },
      toolOutput: toolResult,
    });
    toolCalls.push({
      tool: "get_tutorial_step",
      args: { series: plan.series, step: plan.step },
      result: toolResult,
    });
    addStep(steps, agent, "Composed the tutorial answer");
    return {
      content: renderTutorial(outline),
      steps,
      handoffs,
      toolCalls,
      suggestions: ["Show the first step", "Find the Nuxt 4.7 series", "Search for Nitro posts"],
    };
  }

  if (plan.kind === "navigate") {
    const route = navigate(plan.query);
    const result = route
      ? `**${route.title}** is at [${route.path}](${route.path}). ${route.description}`
      : "I could not match that destination. The [explore page](/explore) lists every section.";
    addStep(steps, agent, `Mapped the request to ${route?.path ?? "the site index"}`, {
      toolName: "site_navigator",
      toolInput: { query: plan.query },
      toolOutput: route,
    });
    toolCalls.push({ tool: "site_navigator", args: { query: plan.query }, result: route });
    addStep(steps, agent, "Composed the navigation answer");
    return {
      content: result,
      steps,
      handoffs,
      toolCalls,
      suggestions: [
        "Show the latest writing",
        "Open the learning index",
        "Where is the guestbook?",
      ],
    };
  }

  const hits = await searchContent(event, plan.query);
  addStep(steps, agent, `Searched site content for "${plan.query}"`, {
    toolName: "search_content",
    toolInput: { query: plan.query },
    toolOutput: { matches: hits.length, paths: hits.map((hit) => hit.path) },
  });
  toolCalls.push({
    tool: "search_content",
    args: { query: plan.query },
    result: { matches: hits.length, paths: hits.map((hit) => hit.path) },
  });
  addStep(steps, agent, "Composed the answer from the matching pages");

  return {
    content: renderSearch(plan.query, hits),
    steps,
    handoffs,
    toolCalls,
    suggestions: ["Open the latest essay", "Browse tutorial series", "What projects are featured?"],
  };
}

export async function runAgent(
  event: H3Event,
  agentId: string | undefined,
  prompt: string,
): Promise<{ agent: AgentRegistration; content: string; metadata: AgentRunMetadata }> {
  const agent = (await getAgent(agentId)) ?? (await getDefaultAgent());
  const result = await runAgentInternal(event, agent, prompt.trim(), 0);

  return {
    agent,
    content: result.content,
    metadata: {
      runtime: agent.runtime,
      model: agent.model,
      agent: toAgentSummary(agent),
      steps: result.steps,
      handoffs: result.handoffs,
      toolCalls: result.toolCalls,
      suggestions: result.suggestions,
      timestamp: new Date().toISOString(),
    },
  };
}
