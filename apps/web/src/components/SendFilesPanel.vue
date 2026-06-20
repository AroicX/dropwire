<script setup lang="ts">
import { formatBytes } from '../services/files';
import type { Device, SelectedFile } from '../types';
import FilePreview from './FilePreview.vue';

defineProps<{
  selectedFiles: SelectedFile[];
  selectedRecipient: string;
  otherDevices: Device[];
  isDragging: boolean;
  hasActiveTransfer: boolean;
}>();

defineEmits<{
  'update:selectedRecipient': [value: string];
  'update:isDragging': [value: boolean];
  fileSelection: [event: Event];
  dropFiles: [event: DragEvent];
  removeFile: [id: string];
  sendFiles: [];
}>();
</script>

<template>
  <div class="min-w-0 overflow-hidden rounded-lg border border-ink/10 bg-white p-4 shadow-panel sm:p-5 dark:border-white/10 dark:bg-white/10">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Send Files</h2>
        <p class="mt-1 text-sm text-ink/60 dark:text-white/60">Multiple files, 500 MB each.</p>
      </div>
      <label class="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-ink px-4 font-semibold text-white transition hover:bg-river sm:w-auto dark:bg-white dark:text-ink">
        Choose Files
        <input class="sr-only" type="file" multiple @change="$emit('fileSelection', $event)" />
      </label>
    </div>

    <div
      class="mt-5 grid min-h-36 place-items-center rounded-lg border-2 border-dashed p-5 text-center transition"
      :class="isDragging ? 'border-river bg-river/10' : 'border-ink/15 bg-mist dark:border-white/15 dark:bg-black/20'"
      @dragover.prevent="$emit('update:isDragging', true)"
      @dragleave.prevent="$emit('update:isDragging', false)"
      @drop="$emit('dropFiles', $event)"
    >
      <div>
        <p class="font-semibold">Drop files here</p>
        <p class="mt-1 text-sm text-ink/60 dark:text-white/60">Works with images, PDFs, videos, and documents.</p>
      </div>
    </div>

    <div v-if="selectedFiles.length" class="mt-5 space-y-2">
      <div
        v-for="file in selectedFiles"
        :key="file.id"
        class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg bg-mist p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] dark:bg-black/20"
      >
        <FilePreview :file="file" size="sm" />
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ file.name }}</p>
          <p class="text-sm text-ink/60 dark:text-white/55">{{ formatBytes(file.size) }}</p>
        </div>
        <button class="col-span-2 rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold sm:col-span-1 dark:border-white/15" @click="$emit('removeFile', file.id)">
          Remove
        </button>
      </div>
    </div>

    <div class="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
      <select
        :value="selectedRecipient"
        class="min-h-12 rounded-lg border border-ink/15 bg-white px-4 outline-none ring-river/30 focus:ring-4 dark:border-white/15 dark:bg-black/20"
        :disabled="otherDevices.length === 0"
        @change="$emit('update:selectedRecipient', ($event.target as HTMLSelectElement).value)"
      >
        <option value="" disabled>Choose recipient</option>
        <option v-for="device in otherDevices" :key="device.id" :value="device.id">{{ device.name }}</option>
      </select>
      <button
        class="min-h-12 rounded-lg bg-ember px-5 font-semibold text-white transition hover:bg-ink disabled:opacity-50"
        :disabled="!selectedFiles.length || !selectedRecipient"
        @click="$emit('sendFiles')"
      >
        Send Files
      </button>
    </div>
  </div>
</template>
