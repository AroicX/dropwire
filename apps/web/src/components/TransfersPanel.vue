<script setup lang="ts">
import { formatBytes } from '../services/files';
import type { TransferItem } from '../types';
import FilePreview from './FilePreview.vue';

defineProps<{
  transferItems: TransferItem[];
}>();
</script>

<template>
  <div v-if="transferItems.length" class="min-w-0 overflow-hidden rounded-lg border border-ink/10 bg-white p-4 shadow-panel sm:p-5 dark:border-white/10 dark:bg-white/10">
    <h2 class="text-lg font-semibold">Transfers</h2>
    <div class="mt-4 space-y-3">
      <div v-for="item in transferItems" :key="item.id" class="rounded-lg bg-mist p-3 dark:bg-black/20">
        <div class="flex items-start justify-between gap-3">
          <FilePreview :file="item" size="sm" />
          <div class="min-w-0">
            <p class="truncate font-semibold">{{ item.name }}</p>
            <p class="text-sm text-ink/60 dark:text-white/55">
              {{ item.direction }} with {{ item.peerName }} · {{ formatBytes(item.size) }} · {{ item.status }}
            </p>
          </div>
          <a v-if="item.downloadUrl" class="shrink-0 text-sm font-semibold text-river dark:text-[#7bc4b6]" :href="item.downloadUrl" :download="item.name">Download</a>
          <span v-else class="shrink-0 text-sm font-semibold text-river dark:text-[#7bc4b6]">{{ item.progress }}%</span>
        </div>
        <div class="mt-3 h-2 overflow-hidden rounded-full bg-white dark:bg-white/10">
          <div class="h-full rounded-full bg-river transition-all" :style="{ width: `${item.progress}%` }"></div>
        </div>
      </div>
    </div>
  </div>
</template>
