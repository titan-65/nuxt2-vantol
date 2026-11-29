<script setup lang="ts">
import { computed } from "vue";

type DotMood = "idle" | "thinking" | "waiting" | "offline";

const props = withDefaults(
  defineProps<{
    seed?: string;
    hue?: number;
    mood?: DotMood;
    size?: number;
    label?: string;
    showStatus?: boolean;
  }>(),
  {
    seed: "agent",
    hue: 48,
    mood: "idle",
    size: 40,
    label: undefined,
    showStatus: true,
  },
);

const GRID = [6, 11, 16, 21, 26] as const;
const EYES = [
  { x: 11, y: 11 },
  { x: 21, y: 11 },
] as const;

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const seedValue = computed(() => hashSeed(props.seed));
const animationDelay = computed(() => ((seedValue.value % 5000) / 1000).toFixed(2));
const variant = computed(() => seedValue.value % 3);

const texture = computed(() =>
  GRID.flatMap((y) =>
    GRID.map((x) => ({
      x,
      y,
      opacity: (hashSeed(`${props.seed}:${x}:${y}`) % 5) / 24 + 0.06,
      radius: 0.62,
    })),
  ),
);

const mouth = computed(() => {
  if (variant.value === 0) {
    return [
      { x: 11, y: 21 },
      { x: 16, y: 22.5 },
      { x: 21, y: 21 },
    ];
  }
  if (variant.value === 1) {
    return [
      { x: 11, y: 21 },
      { x: 16, y: 21 },
      { x: 21, y: 21 },
    ];
  }
  return [
    { x: 11, y: 20.5 },
    { x: 16, y: 21.5 },
    { x: 21, y: 20.5 },
    { x: 16, y: 24 },
  ];
});

const statusColor = computed(() => {
  if (props.mood === "thinking") return "hsl(48 92% 62%)";
  if (props.mood === "waiting") return "hsl(28 92% 62%)";
  if (props.mood === "offline") return "hsl(0 0% 48%)";
  return "hsl(150 62% 52%)";
});
</script>

<template>
  <span
    class="agent-dot-avatar"
    :data-mood="mood"
    :style="{
      '--dot-hue': hue,
      '--dot-delay': animationDelay,
      width: `${size}px`,
      height: `${size}px`,
    }"
    :role="label ? 'img' : undefined"
    :aria-label="label ? `${label} avatar, ${mood}` : undefined"
    :aria-hidden="label ? undefined : 'true'"
  >
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="9" class="dot-avatar-background" />
      <rect x="1" y="1" width="30" height="30" rx="9" class="dot-avatar-border" />

      <circle
        v-for="dot in texture"
        :key="`texture-${dot.x}-${dot.y}`"
        :cx="dot.x"
        :cy="dot.y"
        :r="dot.radius"
        class="dot-avatar-texture"
        :opacity="dot.opacity"
      />

      <g class="dot-avatar-eyes">
        <ellipse
          v-for="eye in EYES"
          :key="`eye-${eye.x}`"
          :cx="eye.x"
          :cy="eye.y"
          rx="2.2"
          ry="2.5"
          class="dot-avatar-face"
        />
      </g>

      <circle
        v-for="dot in mouth"
        :key="`mouth-${dot.x}-${dot.y}`"
        :cx="dot.x"
        :cy="dot.y"
        r="1.05"
        class="dot-avatar-face"
      />

      <circle cx="6" cy="21" r="0.85" class="dot-avatar-cheek" />
      <circle cx="26" cy="21" r="0.85" class="dot-avatar-cheek" />

      <circle v-if="mood === 'thinking'" cx="16" cy="16" r="13.5" class="dot-avatar-orbit" />
      <g v-if="mood === 'thinking'" class="dot-avatar-spinner">
        <circle cx="16" cy="2.5" r="1.35" class="dot-avatar-face" />
        <circle cx="29.5" cy="16" r="1" class="dot-avatar-face" opacity="0.55" />
        <circle cx="16" cy="29.5" r="0.8" class="dot-avatar-face" opacity="0.35" />
      </g>
    </svg>

    <span
      v-if="showStatus"
      class="dot-avatar-status"
      :style="{ background: statusColor }"
      aria-hidden="true"
    />
  </span>
</template>

<style scoped>
.agent-dot-avatar {
  --dot-accent: hsl(var(--dot-hue) 72% 62%);
  --dot-bg: color-mix(in oklab, var(--dot-accent) 15%, var(--surface, #18181b));
  --dot-line: color-mix(in oklab, var(--dot-accent) 42%, var(--border, #3f3f46));
  --dot-ink: color-mix(in oklab, var(--dot-accent) 82%, var(--foreground, #fafafa));
  position: relative;
  display: inline-flex;
  flex: none;
  line-height: 0;
}

.agent-dot-avatar svg {
  display: block;
  width: 100%;
  height: 100%;
}

.dot-avatar-background {
  fill: var(--dot-bg);
}

.dot-avatar-border {
  fill: none;
  stroke: var(--dot-line);
  stroke-width: 1;
}

.dot-avatar-texture {
  fill: var(--dot-ink);
}

.dot-avatar-face {
  fill: var(--dot-ink);
}

.dot-avatar-cheek {
  fill: var(--dot-ink);
  opacity: 0.55;
}

.dot-avatar-eyes {
  transform-box: view-box;
  transform-origin: 16px 11px;
  animation: dot-avatar-blink 6.4s cubic-bezier(0.77, 0, 0.175, 1) infinite;
  animation-delay: calc(var(--dot-delay) * -1s);
}

.dot-avatar-orbit {
  fill: none;
  stroke: var(--dot-ink);
  stroke-width: 1.2;
  stroke-dasharray: 2.2 4.2;
  opacity: 0.55;
  transform-box: view-box;
  transform-origin: 16px 16px;
  animation: dot-avatar-spin 3.2s linear infinite;
}

.dot-avatar-spinner {
  transform-box: view-box;
  transform-origin: 16px 16px;
  animation: dot-avatar-spin 1.8s linear infinite;
}

.dot-avatar-status {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  box-shadow: 0 0 0 2px var(--background, #09090b);
}

.agent-dot-avatar[data-mood="thinking"] .dot-avatar-eyes {
  animation:
    dot-avatar-blink 6.4s cubic-bezier(0.77, 0, 0.175, 1) infinite,
    dot-avatar-breathe 1.9s ease-in-out infinite;
}

.agent-dot-avatar[data-mood="waiting"] .dot-avatar-eyes {
  animation:
    dot-avatar-blink 4.2s cubic-bezier(0.77, 0, 0.175, 1) infinite,
    dot-avatar-wait 2.6s ease-in-out infinite;
}

.agent-dot-avatar[data-mood="offline"] {
  opacity: 0.55;
}

.agent-dot-avatar[data-mood="offline"] .dot-avatar-eyes,
.agent-dot-avatar[data-mood="offline"] .dot-avatar-orbit,
.agent-dot-avatar[data-mood="offline"] .dot-avatar-spinner {
  animation: none;
}

@keyframes dot-avatar-blink {
  0%,
  90%,
  100% {
    transform: scaleY(1);
  }
  93% {
    transform: scaleY(0.12);
  }
}

@keyframes dot-avatar-breathe {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.08);
  }
}

@keyframes dot-avatar-wait {
  0%,
  100% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(0.5px) scaleY(0.92);
  }
}

@keyframes dot-avatar-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dot-avatar-eyes,
  .dot-avatar-orbit,
  .dot-avatar-spinner {
    animation: none;
  }
}
</style>
