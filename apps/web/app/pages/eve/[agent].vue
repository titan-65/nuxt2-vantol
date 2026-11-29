<script setup lang="ts">
import { computed, ref } from "vue";
import {
  ArrowLeft,
  BookOpen,
  Code2,
  FileText,
  FolderTree,
  GitBranch,
  Wrench,
} from "lucide-vue-next";
import type { AgentDetailResponse } from "#shared/types/agent";

const route = useRoute();
const agentId = computed(() => (route.params.agent as string) || "assistant");

const { data: agentData, error } = await useFetch<AgentDetailResponse>(
  () => `/api/eve/agent?agent=${encodeURIComponent(agentId.value)}`,
);

const agent = computed(() => agentData.value?.agent);
const filesystem = computed(() => agentData.value?.filesystem);

type InspectorTab = "instructions" | "tools" | "skills" | "handoffs" | "config";
const activeTab = ref<InspectorTab>("instructions");

const tabs: Array<{ id: InspectorTab; label: string; icon: typeof FileText }> = [
  { id: "instructions", label: "Instructions", icon: FileText },
  { id: "tools", label: "Tools", icon: Wrench },
  { id: "skills", label: "Skills", icon: BookOpen },
  { id: "handoffs", label: "Handoffs", icon: GitBranch },
  { id: "config", label: "Config", icon: Code2 },
];

const runtimeConfig = useRuntimeConfig();
const canonicalUrl = computed(() => `${runtimeConfig.public.siteUrl || ""}/eve/${agentId.value}`);

useSeoMeta({
  title: () => `${agent.value?.name ?? "Agent"} Canvas | Vantol Bennett`,
  description: () =>
    agent.value?.description ??
    "Agent canvas with instructions, tools, skills, and handoff targets.",
  ogTitle: () => `${agent.value?.name ?? "Agent"} Canvas | Vantol Bennett`,
  ogDescription: () =>
    agent.value?.description ??
    "Agent canvas with instructions, tools, skills, and handoff targets.",
  ogUrl: () => canonicalUrl.value,
});
</script>

<template>
  <div class="min-h-screen bg-background text-foreground font-sans overflow-x-hidden">
    <div class="max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
      <div
        class="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5"
      >
        <div class="flex items-center gap-4">
          <NuxtLink
            to="/eve"
            class="px-3 py-1.5 rounded-xl bg-accent border border-border text-xs font-semibold text-foreground transition-colors flex items-center gap-1.5 hover:border-blue/40"
          >
            <ArrowLeft class="w-3.5 h-3.5" />
            <span>Registry</span>
          </NuxtLink>

          <div class="h-4 w-px bg-border" />

          <AgentDotAvatar
            :seed="agent?.avatar.seed ?? 'agent'"
            :hue="agent?.avatar.hue ?? 48"
            :mood="agent?.status === 'active' ? 'idle' : 'waiting'"
            :size="46"
            :label="agent?.name"
          />

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-mono text-[10px] font-bold uppercase"
              >
                Agent canvas
              </span>
              <span class="text-xs text-muted-foreground font-mono">/eve/{{ agentId }}</span>
            </div>
            <h1 class="text-2xl font-bold text-foreground mt-0.5">
              {{ agent?.name ?? "Loading agent" }}
            </h1>
            <p class="text-xs text-muted-foreground font-mono">
              {{ agent?.role ?? "Filesystem-defined agent" }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span class="px-3 py-1.5 rounded-xl border border-border bg-card text-muted-foreground">
            {{ agent?.runtime ?? "local-retrieval" }}
          </span>
          <span
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border"
            :class="
              agent?.status === 'active'
                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                : 'text-amber-400 bg-amber-500/10 border-amber-500/30'
            "
          >
            <span class="w-2 h-2 rounded-full bg-current" />
            {{ agent?.status ?? "loading" }}
          </span>
        </div>
      </div>

      <div v-if="error" class="border border-red-500/30 bg-red-500/5 p-6 rounded-2xl">
        <p class="text-sm text-foreground">
          That agent is not registered.
          <NuxtLink to="/eve" class="text-blue underline">Return to the registry</NuxtLink>.
        </p>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[720px]">
        <div class="lg:col-span-7 h-full flex flex-col">
          <EveAgentChat :agent-id="agentId" :agent="agent" />
        </div>

        <div class="lg:col-span-5 flex flex-col">
          <div
            class="bg-card border border-border rounded-2xl overflow-hidden shadow-2xl flex-1 flex flex-col min-h-[420px]"
          >
            <div
              class="px-5 py-3.5 bg-surface border-b border-border flex items-center justify-between"
            >
              <div class="flex items-center gap-2 text-xs font-semibold text-foreground">
                <FolderTree class="w-4 h-4 text-blue" />
                <span>Agent filesystem</span>
              </div>
              <span class="text-[10px] font-mono text-muted-foreground"
                >server/agents/{{ agentId }}/</span
              >
            </div>

            <div
              class="flex items-center gap-1 p-2 bg-background border-b border-border overflow-x-auto text-xs font-mono"
            >
              <button
                v-for="tab in tabs"
                :key="tab.id"
                class="px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
                :class="
                  activeTab === tab.id
                    ? 'bg-brand text-brand-foreground font-bold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                "
                @click="activeTab = tab.id"
              >
                <component :is="tab.icon" class="w-3.5 h-3.5" />
                <span>{{ tab.label }}</span>
              </button>
            </div>

            <div
              class="flex-1 p-5 bg-background font-mono text-xs text-foreground overflow-y-auto leading-relaxed"
            >
              <div v-if="activeTab === 'instructions'" class="space-y-2">
                <p class="text-[10px] text-muted-foreground border-b border-border pb-2">
                  instructions.md · {{ filesystem?.instructions ? "loaded" : "empty" }}
                </p>
                <pre class="text-foreground whitespace-pre-wrap font-sans leading-relaxed">{{
                  filesystem?.instructions
                }}</pre>
              </div>

              <div v-else-if="activeTab === 'tools'" class="space-y-3">
                <p class="text-[10px] text-muted-foreground border-b border-border pb-2">
                  Model-callable tools · {{ filesystem?.tools.length ?? 0 }}
                </p>
                <div
                  v-for="tool in filesystem?.tools"
                  :key="tool.id"
                  class="border border-border bg-card rounded-xl p-3 space-y-1"
                >
                  <p class="text-blue font-bold">{{ tool.id }}</p>
                  <p class="text-muted-foreground font-sans leading-relaxed">
                    {{ tool.description }}
                  </p>
                </div>
              </div>

              <div v-else-if="activeTab === 'skills'" class="space-y-3">
                <p class="text-[10px] text-muted-foreground border-b border-border pb-2">
                  Loaded skills · {{ filesystem?.skills.length ?? 0 }}
                </p>
                <div
                  v-for="skill in filesystem?.skills"
                  :key="skill.id"
                  class="border border-border bg-card rounded-xl p-3 space-y-1"
                >
                  <p class="text-emerald-400 font-bold">{{ skill.name }}</p>
                  <p class="text-muted-foreground font-sans leading-relaxed">
                    {{ skill.description }}
                  </p>
                </div>
              </div>

              <div v-else-if="activeTab === 'handoffs'" class="space-y-3">
                <p class="text-[10px] text-muted-foreground border-b border-border pb-2">
                  Delegation targets · {{ filesystem?.handoffs.length ?? 0 }}
                </p>
                <div v-if="!filesystem?.handoffs.length" class="text-muted-foreground font-sans">
                  This agent answers directly. Handoffs are opt-in per agent.
                </div>
                <NuxtLink
                  v-for="target in filesystem?.handoffs"
                  :key="target.id"
                  :to="`/eve/${target.id}`"
                  class="flex items-center gap-3 border border-border bg-card rounded-xl p-3 hover:border-blue/40 transition-colors"
                >
                  <AgentDotAvatar
                    :seed="target.avatar.seed"
                    :hue="target.avatar.hue"
                    :size="30"
                    :show-status="false"
                  />
                  <div>
                    <p class="text-foreground font-bold">{{ target.name }}</p>
                    <p class="text-muted-foreground font-sans">{{ target.role }}</p>
                  </div>
                </NuxtLink>
              </div>

              <div v-else class="space-y-2">
                <p class="text-[10px] text-muted-foreground border-b border-border pb-2">
                  agent.config.ts
                </p>
                <pre class="text-amber-300 whitespace-pre-wrap">{{ filesystem?.config }}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
