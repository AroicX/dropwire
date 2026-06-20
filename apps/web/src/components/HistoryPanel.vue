<script setup lang="ts">
import { fileCategory, formatBytes } from '../services/files';
import type { HistoryRecord, HistoryType } from '../types';
import FilePreview from './FilePreview.vue';

const historyTypes: HistoryType[] = ['all', 'images', 'videos', 'pdfs', 'documents', 'other'];

defineProps<{
  historySearch: string;
  historyType: HistoryType;
  filteredHistory: HistoryRecord[];
}>();

defineEmits<{
  'update:historySearch': [value: string];
  'update:historyType': [value: HistoryType];
}>();
</script>

<template>
  <div class="min-w-0 overflow-hidden rounded-lg border border-ink/10 bg-white p-4 shadow-panel sm:p-5 dark:border-white/10 dark:bg-white/10">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h2 class="text-lg font-semibold">File History</h2>
      <input
        :value="historySearch"
        class="min-h-10 w-full rounded-lg border border-ink/15 px-3 outline-none ring-river/30 focus:ring-4 sm:w-64 dark:border-white/15 dark:bg-black/20"
        placeholder="Search files"
        @input="$emit('update:historySearch', ($event.target as HTMLInputElement).value)"
      />
    </div>
    <div class="mt-4 flex gap-2 overflow-x-auto pb-1">
      <button
        v-for="type in historyTypes"
        :key="type"
        class="rounded-lg border px-3 py-2 text-sm font-semibold capitalize"
        :class="historyType === type ? 'border-river bg-river text-white' : 'border-ink/15 dark:border-white/15'"
        @click="$emit('update:historyType', type)"
      >
        {{ type }}
      </button>
    </div>
    <div class="mt-4 space-y-2">
      <p v-if="!filteredHistory.length" class="text-sm text-ink/60 dark:text-white/55">No matching files yet.</p>
      <div v-for="item in filteredHistory" :key="item.id" class="grid grid-cols-[auto_1fr] items-center gap-3 rounded-lg bg-mist p-3 text-sm dark:bg-black/20">
        <FilePreview :file="item" size="sm" />
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ item.name }}</p>
          <p class="text-ink/60 dark:text-white/55">
            {{ item.direction }} with {{ item.peerName }} · {{ fileCategory(item) }} · {{ formatBytes(item.size) }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
