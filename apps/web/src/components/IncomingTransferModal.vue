<script setup lang="ts">
import { formatBytes } from '../services/files';
import type { IncomingBatch } from '../types';

defineProps<{
  incomingBatch: IncomingBatch | null;
  recipientName: (id: string) => string;
}>();

defineEmits<{
  accept: [];
  decline: [];
}>();
</script>

<template>
  <div v-if="incomingBatch" class="fixed inset-0 z-10 grid place-items-center bg-ink/45 px-4">
    <section class="w-full max-w-md rounded-lg bg-white p-5 shadow-panel dark:bg-[#18211f]">
      <p class="text-sm font-medium uppercase text-river dark:text-[#7bc4b6]">Incoming files</p>
      <h2 class="mt-2 text-2xl font-semibold">{{ incomingBatch.files.length }} file{{ incomingBatch.files.length === 1 ? '' : 's' }}</h2>
      <p class="mt-1 text-ink/60 dark:text-white/60">From {{ recipientName(incomingBatch.from) }}</p>
      <div class="mt-4 max-h-60 space-y-2 overflow-y-auto">
        <div v-for="file in incomingBatch.files" :key="file.id" class="rounded-lg bg-mist p-3 dark:bg-black/20">
          <p class="truncate font-semibold">{{ file.name }}</p>
          <p class="text-sm text-ink/60 dark:text-white/55">{{ formatBytes(file.size) }}</p>
        </div>
      </div>
      <div class="mt-5 grid grid-cols-2 gap-3">
        <button class="min-h-11 rounded-lg border border-ink/15 font-semibold dark:border-white/15" @click="$emit('decline')">
          Decline
        </button>
        <button class="min-h-11 rounded-lg bg-river font-semibold text-white" @click="$emit('accept')">Accept</button>
      </div>
    </section>
  </div>
</template>
