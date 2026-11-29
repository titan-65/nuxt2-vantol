<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { ArrowRight, ChevronRight, CornerDownRight, Send, Sparkles, Wrench } from "lucide-vue-next";
import type { AgentChatResponse, AgentDetailResponse, AgentRunMetadata } from "#shared/types/agent";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  metadata?: AgentRunMetadata;
}

const props = withDefaults(
  defineProps<{
    agentId?: string;
    agent?: AgentDetailResponse["agent"] | null;
  }>(),
  {
    agentId: "assistant",
    agent: null,
  },
);

const messages = ref<ChatMessage[]>([]);
const input = ref("");
const isLoading = ref(false);
const chatContainer = ref<HTMLElement | null>(null);

const agentName = computed(() => props.agent?.name ?? "Nox");
const agentRole = computed(() => props.agent?.role ?? "Portfolio & learning guide");
const avatar = computed(() => props.agent?.avatar ?? { seed: "nox-portfolio", hue: 48 });
const quickPrompts = computed(
  () =>
    props.agent?.quickPrompts ?? [
      "What is the latest blog post?",
      "Show me the Nuxt 4.6 tutorial series",
      "Where is the guestbook?",
    ],
);

watch(
  () => props.agent,
  (agent) => {
    if (!agent || messages.value.length > 0) return;
    messages.value = [
      {
        id: "welcome",
        role: "assistant",
        content: `I'm **${agent.name}**, ${agent.role.toLowerCase()}. I search the site's essays, tutorials, and projects, then cite the path I used.\n\nAsk me for a page, a series, or a project. If the question belongs to another agent, I hand it off and show you the trail.`,
      },
    ];
  },
  { immediate: true },
);

function formatMessage(text: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  return escaped
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label: string, href: string) => {
      if (!href.startsWith("/") && !href.startsWith("https://")) return match;
      return `<a href="${href}" class="text-blue underline underline-offset-2">${label}</a>`;
    })
    .replace(
      /^### (.+)$/gm,
      '<span class="block text-sm font-semibold text-foreground mt-2 mb-1">$1</span>',
    )
    .replace(
      /^## (.+)$/gm,
      '<span class="block text-base font-semibold text-foreground mt-2 mb-1">$1</span>',
    )
    .replace(/^\s*[-*] (.+)$/gm, '<span class="block pl-3">• $1</span>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(
      /`([^`]+)`/g,
      '<code class="rounded bg-surface px-1 py-0.5 text-[11px] text-amber-300">$1</code>',
    );
}

function scrollToBottom() {
  nextTick(() => {
    if (chatContainer.value) chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
  });
}

async function sendMessage(textToSend?: string) {
  const text = (textToSend ?? input.value).trim();
  if (!text || isLoading.value) return;

  messages.value.push({ id: `user-${Date.now()}`, role: "user", content: text });
  if (!textToSend) input.value = "";
  isLoading.value = true;
  scrollToBottom();

  try {
    const response = await $fetch<AgentChatResponse>("/api/eve/chat", {
      method: "POST",
      body: {
        agentId: props.agentId,
        messages: messages.value.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      },
    });

    messages.value.push({
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: response.content,
      metadata: response.metadata,
    });
  } catch {
    messages.value.push({
      id: `assistant-error-${Date.now()}`,
      role: "assistant",
      content:
        "The agent runtime could not complete that run. Check the dev server log and try again.",
    });
  } finally {
    isLoading.value = false;
    scrollToBottom();
  }
}
</script>

<template>
  <div
    class="flex flex-col h-full min-h-[620px] bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
  >
    <div
      class="px-5 py-4 bg-surface border-b border-border flex items-center justify-between gap-3"
    >
      <div class="flex items-center gap-3">
        <AgentDotAvatar
          :seed="avatar.seed"
          :hue="avatar.hue"
          :mood="isLoading ? 'thinking' : 'idle'"
          :size="38"
          :label="agentName"
        />
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-sm font-semibold text-foreground">{{ agentName }}</h2>
            <span
              class="px-2 py-0.5 text-[10px] font-mono bg-brand/10 text-blue border border-blue/30 rounded-full font-semibold"
            >
              FILESYSTEM FIRST
            </span>
          </div>
          <p class="text-[11px] text-muted-foreground">
            {{ agentRole }} · {{ agent?.model ?? "site-retrieval" }}
          </p>
        </div>
      </div>

      <div class="hidden sm:flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
        <span
          class="w-2 h-2 rounded-full"
          :class="isLoading ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'"
        />
        <span>{{ isLoading ? "RUNNING" : "LOCAL RUNTIME" }}</span>
      </div>
    </div>

    <div ref="chatContainer" class="flex-1 overflow-y-auto p-5 space-y-6">
      <div
        v-if="messages.length === 0"
        class="h-full min-h-[320px] flex flex-col items-center justify-center text-center gap-4"
      >
        <AgentDotAvatar
          :seed="avatar.seed"
          :hue="avatar.hue"
          :mood="isLoading ? 'thinking' : 'idle'"
          :size="72"
        />
        <div>
          <p class="text-sm font-semibold text-foreground">{{ agentName }} is ready.</p>
          <p class="text-xs text-muted-foreground mt-1">Ask a question or pick a prompt below.</p>
        </div>
      </div>

      <div v-for="message in messages" :key="message.id" class="flex flex-col gap-2">
        <div v-if="message.role === 'user'" class="flex justify-end">
          <div
            class="max-w-[85%] bg-accent text-foreground rounded-2xl px-4 py-3 text-sm leading-relaxed border border-border whitespace-pre-wrap"
          >
            {{ message.content }}
          </div>
        </div>

        <div v-else class="flex gap-3 max-w-[94%]">
          <AgentDotAvatar
            :seed="avatar.seed"
            :hue="avatar.hue"
            :mood="isLoading ? 'thinking' : 'idle'"
            :size="28"
            class="mt-1"
          />

          <div class="flex-1 space-y-3 min-w-0">
            <div
              class="bg-background border border-border rounded-2xl p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap"
              v-html="formatMessage(message.content)"
            />

            <div v-if="message.metadata?.handoffs.length" class="space-y-2">
              <div
                v-for="handoff in message.metadata.handoffs"
                :key="`${handoff.from.id}-${handoff.to.id}`"
                class="flex flex-wrap items-center gap-2 border border-blue/25 bg-blue/5 rounded-xl px-3 py-2 text-[11px] text-muted-foreground"
              >
                <AgentDotAvatar
                  :seed="handoff.from.avatar.seed"
                  :hue="handoff.from.avatar.hue"
                  :size="20"
                  :show-status="false"
                />
                <span class="font-mono text-foreground">{{ handoff.from.name }}</span>
                <ArrowRight class="w-3 h-3 text-blue" />
                <AgentDotAvatar
                  :seed="handoff.to.avatar.seed"
                  :hue="handoff.to.avatar.hue"
                  :size="20"
                  :show-status="false"
                />
                <span class="font-mono text-foreground">{{ handoff.to.name }}</span>
                <span class="text-muted-foreground">· {{ handoff.reason }}</span>
              </div>
            </div>

            <details
              v-if="message.metadata?.steps.length"
              class="border border-border rounded-xl bg-surface/60 overflow-hidden"
            >
              <summary
                class="cursor-pointer px-3 py-2 text-[11px] font-mono text-muted-foreground hover:text-foreground flex items-center gap-2"
              >
                <ChevronRight class="w-3.5 h-3.5" />
                Run trace · {{ message.metadata.steps.length }} steps
              </summary>
              <ol class="px-3 pb-3 space-y-2">
                <li
                  v-for="step in message.metadata.steps"
                  :key="`${message.id}-${step.index}`"
                  class="text-[11px] font-mono border-l border-border pl-3 py-0.5"
                >
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-muted-foreground">#{{ step.index }}</span>
                    <span class="text-foreground">{{ step.action }}</span>
                    <span
                      v-if="step.toolName"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20"
                    >
                      <Wrench class="w-3 h-3" />
                      {{ step.toolName }}
                    </span>
                  </div>
                  <p v-if="step.thought" class="text-muted-foreground mt-1">{{ step.thought }}</p>
                </li>
              </ol>
            </details>

            <div v-if="message.metadata?.suggestions.length" class="flex flex-wrap gap-1.5">
              <button
                v-for="suggestion in message.metadata.suggestions"
                :key="suggestion"
                type="button"
                class="text-[11px] px-2.5 py-1 rounded-full bg-surface border border-border text-muted-foreground hover:text-foreground hover:border-blue/40 transition-colors"
                @click="sendMessage(suggestion)"
              >
                {{ suggestion }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="isLoading" class="flex items-center gap-3 text-xs text-muted-foreground font-mono">
        <AgentDotAvatar :seed="avatar.seed" :hue="avatar.hue" mood="thinking" :size="28" />
        <span>Searching the site and composing the answer…</span>
      </div>
    </div>

    <div
      v-if="messages.length <= 1"
      class="px-4 py-2 border-t border-border bg-surface/40 flex flex-wrap gap-2"
    >
      <button
        v-for="prompt in quickPrompts"
        :key="prompt"
        type="button"
        class="text-xs px-2.5 py-1 bg-accent border border-border hover:border-blue/40 rounded-full text-muted-foreground hover:text-foreground transition-all text-left"
        @click="sendMessage(prompt)"
      >
        {{ prompt }}
      </button>
    </div>

    <form
      class="p-4 bg-surface border-t border-border flex items-center gap-3"
      @submit.prevent="sendMessage()"
    >
      <div class="relative flex-1">
        <Sparkles
          class="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          v-model="input"
          type="text"
          :placeholder="`Ask ${agentName} about the site…`"
          class="w-full bg-background border border-border focus:border-blue rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground placeholder-zinc-500 focus:outline-none transition-colors"
          :disabled="isLoading"
        />
      </div>
      <button
        type="submit"
        :disabled="!input.trim() || isLoading"
        class="w-10 h-10 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-50 text-brand-foreground flex items-center justify-center transition-all shrink-0"
        aria-label="Send message"
      >
        <Send class="w-4 h-4" />
      </button>
    </form>

    <div
      class="px-4 pb-3 bg-surface flex items-center justify-between text-[10px] font-mono text-muted-foreground"
    >
      <span class="flex items-center gap-1.5">
        <CornerDownRight class="w-3 h-3" />
        deterministic retrieval · no model key required
      </span>
      <span>{{ agentId }}</span>
    </div>
  </div>
</template>
