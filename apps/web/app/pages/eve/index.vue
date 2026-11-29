<script setup lang="ts">
import { computed, ref } from "vue";
import { ArrowRight, BookOpen, Search, ShieldCheck, Workflow } from "lucide-vue-next";
import type { AgentListEntry } from "#shared/types/agent";

const { data: response } = await useFetch<{
  success: boolean;
  count: number;
  agents: AgentListEntry[];
}>("/api/eve/agents");

const agents = computed(() => response.value?.agents ?? []);
const activeCount = computed(
  () => agents.value.filter((agent) => agent.status === "active").length,
);
const handoffCount = computed(() =>
  agents.value.reduce((total, agent) => total + agent.handoffs.length, 0),
);

const searchQuery = ref("");
const selectedCategory = ref<string>("All");
const categories = ["All", "Assistant", "Research", "Social", "Coding"];

const filteredAgents = computed(() => {
  const query = searchQuery.value.toLowerCase();
  return agents.value.filter((agent) => {
    const matchesSearch =
      !query ||
      agent.name.toLowerCase().includes(query) ||
      agent.description.toLowerCase().includes(query) ||
      agent.role.toLowerCase().includes(query);
    const matchesCategory =
      selectedCategory.value === "All" || agent.category === selectedCategory.value;
    return matchesSearch && matchesCategory;
  });
});

const runtimeConfig = useRuntimeConfig();
const canonicalUrl = computed(() => `${runtimeConfig.public.siteUrl || ""}/eve`);

useSeoMeta({
  title: "Agent Registry & Canvas | Vantol Bennett",
  description:
    "The filesystem-defined agents running on Vantol Bennett's site, their tools, skills, and handoffs.",
  ogTitle: "Agent Registry & Canvas | Vantol Bennett",
  ogDescription:
    "The filesystem-defined agents running on Vantol Bennett's site, their tools, skills, and handoffs.",
  ogUrl: canonicalUrl.value,
});
</script>

<template>
  <div class="min-h-screen bg-background text-foreground font-sans overflow-x-hidden">
    <div class="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
      <header
        class="mb-10 border-b border-border pb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-6"
      >
        <div>
          <div class="flex flex-wrap items-center gap-3 mb-3">
            <span
              class="px-3 py-1 bg-brand text-brand-foreground text-[10px] font-bold uppercase tracking-widest rounded-lg"
            >
              Agent Registry
            </span>
            <span class="text-xs text-muted-foreground font-mono">local retrieval · v2</span>
            <span class="flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              {{ activeCount }} agents operational
            </span>
          </div>

          <h1 class="text-3xl md:text-5xl font-bold tracking-tight text-foreground">
            A small team, one filesystem.
          </h1>
          <p
            class="text-muted-foreground text-sm md:text-base mt-3 max-w-2xl font-light leading-relaxed"
          >
            Each agent owns a folder with its instructions, tools, skills, and handoff targets. Nox
            handles the front door, then delegates specialist work instead of guessing.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <NuxtLink
            to="/learn"
            class="inline-flex items-center gap-2 px-5 py-3 bg-brand hover:bg-brand-hover text-brand-foreground text-xs font-bold rounded-xl transition-all shadow-lg shadow-[#f5c542]/20"
          >
            <BookOpen class="w-4 h-4" />
            <span>Read the agent tutorials</span>
          </NuxtLink>
        </div>
      </header>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <div class="border border-border bg-card p-4 flex items-center gap-3">
          <Workflow class="w-4 h-4 text-blue" />
          <div>
            <p class="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              Handoffs
            </p>
            <p class="text-xl font-semibold">{{ handoffCount }}</p>
          </div>
        </div>
        <div class="border border-border bg-card p-4 flex items-center gap-3">
          <ShieldCheck class="w-4 h-4 text-emerald-400" />
          <div>
            <p class="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              Runtime
            </p>
            <p class="text-xl font-semibold">Deterministic</p>
          </div>
        </div>
        <div class="border border-border bg-card p-4 flex items-center gap-3">
          <Search class="w-4 h-4 text-amber-400" />
          <div>
            <p class="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              Sources
            </p>
            <p class="text-xl font-semibold">Essays · Tutorials · Projects</p>
          </div>
        </div>
      </div>

      <div
        class="mb-8 p-4 bg-card border border-border rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div class="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 font-mono text-xs">
          <button
            v-for="category in categories"
            :key="category"
            class="px-4 py-2 rounded-xl transition-all font-semibold"
            :class="
              selectedCategory === category
                ? 'bg-foreground/10 text-foreground border border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
            "
            @click="selectedCategory = category"
          >
            {{ category }}
          </button>
        </div>

        <div class="relative min-w-[260px]">
          <Search
            class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search agents by name, role, or skill..."
            class="w-full bg-surface border border-border focus:border-blue rounded-xl pl-10 pr-4 py-2 text-xs text-foreground placeholder-zinc-500 focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <article
          v-for="agent in filteredAgents"
          :key="agent.id"
          class="group relative bg-card border border-border hover:border-blue/50 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#f5c542]/10 flex flex-col justify-between"
        >
          <div>
            <div class="flex items-start justify-between gap-3 mb-4">
              <AgentDotAvatar
                :seed="agent.avatar.seed"
                :hue="agent.avatar.hue"
                :mood="agent.status === 'active' ? 'idle' : 'waiting'"
                :size="54"
                :label="agent.name"
              />
              <span
                class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border"
                :class="
                  agent.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                "
              >
                {{ agent.status }}
              </span>
            </div>

            <h2 class="text-lg font-bold text-foreground group-hover:text-blue transition-colors">
              {{ agent.name }}
            </h2>
            <p class="text-xs text-amber-400/90 font-mono mt-0.5">{{ agent.role }}</p>
            <p class="text-xs text-muted-foreground font-light mt-3 leading-relaxed">
              {{ agent.description }}
            </p>
          </div>

          <div class="mt-6 pt-4 border-t border-border space-y-4">
            <div class="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
              <div class="p-2 bg-background rounded-xl border border-border">
                <span class="text-muted-foreground block text-[9px] uppercase">Model</span>
                <span class="text-foreground font-bold truncate block">{{ agent.model }}</span>
              </div>
              <div class="p-2 bg-background rounded-xl border border-border">
                <span class="text-muted-foreground block text-[9px] uppercase">Tools</span>
                <span class="text-amber-400 font-bold block">{{ agent.toolsCount }}</span>
              </div>
              <div class="p-2 bg-background rounded-xl border border-border">
                <span class="text-muted-foreground block text-[9px] uppercase">Skills</span>
                <span class="text-emerald-400 font-bold block">{{ agent.skillsCount }}</span>
              </div>
            </div>

            <div v-if="agent.handoffs.length" class="space-y-2">
              <p class="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                Hands off to
              </p>
              <div class="flex flex-wrap gap-2">
                <NuxtLink
                  v-for="target in agent.handoffs"
                  :key="target.id"
                  :to="`/eve/${target.id}`"
                  class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border bg-surface text-[11px] text-muted-foreground hover:text-foreground hover:border-blue/40 transition-colors"
                >
                  <AgentDotAvatar
                    :seed="target.avatar.seed"
                    :hue="target.avatar.hue"
                    :size="18"
                    :show-status="false"
                  />
                  {{ target.name }}
                </NuxtLink>
              </div>
            </div>

            <NuxtLink
              :to="`/eve/${agent.id}`"
              class="w-full py-2.5 px-4 bg-accent group-hover:bg-brand text-foreground group-hover:text-brand-foreground font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <span>Open agent canvas</span>
              <ArrowRight class="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </NuxtLink>
          </div>
        </article>
      </div>

      <div
        v-if="!filteredAgents.length"
        class="py-20 text-center border border-dashed border-border rounded-2xl"
      >
        <p class="text-sm text-muted-foreground">No agent matches that filter.</p>
      </div>
    </div>
  </div>
</template>
