<script setup lang="ts">
import { computed } from 'vue';
import { fileCategory } from '../services/files';
import type { TransferFile } from '../types';

const props = defineProps<{
  file: Pick<TransferFile, 'name' | 'type'> & { previewUrl?: string };
  size?: 'sm' | 'md';
}>();

const category = computed(() => fileCategory(props.file));
const label = computed(() => {
  if (category.value === 'images') return 'IMG';
  if (category.value === 'videos') return 'VID';
  if (category.value === 'pdfs') return 'PDF';
  if (category.value === 'documents') return 'DOC';
  return 'FILE';
});
const frameClass = computed(() => (props.size === 'sm' ? 'h-12 w-12' : 'h-16 w-16'));
</script>

<template>
  <div
    class="grid shrink-0 place-items-center overflow-hidden rounded-lg border border-ink/10 bg-white text-xs font-bold text-river dark:border-white/10 dark:bg-white/10 dark:text-[#7bc4b6]"
    :class="frameClass"
  >
    <img
      v-if="file.previewUrl && category === 'images'"
      :src="file.previewUrl"
      :alt="file.name"
      class="h-full w-full object-cover"
      loading="lazy"
    />
    <video
      v-else-if="file.previewUrl && category === 'videos'"
      :src="file.previewUrl"
      class="h-full w-full object-cover"
      muted
      playsinline
      preload="metadata"
    ></video>
    <span v-else>{{ label }}</span>
  </div>
</template>
