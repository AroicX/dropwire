<script setup lang="ts">
import type { Device } from '../types';

defineProps<{
  devices: Device[];
}>();

defineEmits<{
  invite: [device: Device];
}>();
</script>

<template>
  <section class="rounded-lg border border-ink/10 bg-white p-5 shadow-panel dark:border-white/10 dark:bg-white/10">
    <div class="flex items-center justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Radar</h2>
        <p class="mt-1 text-sm text-ink/60 dark:text-white/60">Devices with DropWire open on this network.</p>
      </div>
      <span class="grid h-10 w-10 place-items-center rounded-full bg-river/10 text-river dark:bg-white/10 dark:text-[#7bc4b6]">
        ●
      </span>
    </div>

    <div class="mt-5 space-y-2">
      <p v-if="!devices.length" class="rounded-lg bg-mist px-3 py-3 text-sm text-ink/60 dark:bg-black/20 dark:text-white/55">
        No other online devices yet.
      </p>
      <div
        v-for="device in devices"
        :key="device.id"
        class="grid grid-cols-[1fr_auto] items-center gap-3 rounded-lg bg-mist px-3 py-3 dark:bg-black/20"
      >
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ device.name }}</p>
          <p class="text-sm text-ink/60 dark:text-white/55">Online now</p>
        </div>
        <button class="rounded-lg bg-river px-3 py-2 text-sm font-semibold text-white" @click="$emit('invite', device)">
          Connect
        </button>
      </div>
    </div>
  </section>
</template>
