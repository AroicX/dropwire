<script setup lang="ts">
defineProps<{
  connected: boolean;
  darkMode: boolean;
}>();

defineEmits<{
  'update:darkMode': [value: boolean];
}>();
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4 dark:border-white/10">
    <div>
      <h1 class="text-2xl font-semibold tracking-normal sm:text-3xl">DropWire</h1>
      <p class="mt-1 text-sm text-ink/65 dark:text-white/60">Direct browser file transfer for nearby devices.</p>
    </div>
    <div class="flex flex-wrap items-center gap-3">
      <button
        class="min-h-10 rounded-lg border border-ink/15 px-3 text-sm font-semibold dark:border-white/15"
        @click="$emit('update:darkMode', !darkMode)"
      >
        {{ darkMode ? 'Light' : 'Dark' }}
      </button>
      <div class="flex items-center gap-2 text-sm text-ink/70 dark:text-white/70">
        <span class="h-2.5 w-2.5 rounded-full" :class="connected ? 'bg-leaf' : 'bg-ember'"></span>
        {{ connected ? 'Signaling online' : 'Connecting' }}
      </div>
    </div>
  </header>
</template>
