<script setup lang="ts">
import type { Device } from '../types';

defineProps<{
  roomCode: string;
  joinUrl: string;
  qrDataUrl: string;
  devices: Device[];
  deviceId: string;
}>();
</script>

<template>
  <aside class="grid min-w-0 gap-4 md:grid-cols-2 lg:block lg:space-y-5">
    <section class="min-w-0 overflow-hidden rounded-lg border border-ink/10 bg-white p-4 shadow-panel sm:p-5 dark:border-white/10 dark:bg-white/10">
      <p class="text-sm font-medium text-ink/60 dark:text-white/60">Room code</p>
      <p class="mt-1 break-all text-3xl font-semibold tracking-normal sm:text-4xl">{{ roomCode }}</p>
      <div class="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
        <img v-if="qrDataUrl" :src="qrDataUrl" alt="Room QR code" class="w-24 rounded-lg border border-ink/10 min-[360px]:w-28 sm:w-36 lg:w-44" />
        <p class="min-w-0 overflow-hidden break-all text-xs leading-5 text-ink/60 sm:text-sm dark:text-white/60">{{ joinUrl }}</p>
      </div>
    </section>

    <section class="min-w-0 overflow-hidden rounded-lg border border-ink/10 bg-white p-4 shadow-panel sm:p-5 dark:border-white/10 dark:bg-white/10">
      <h2 class="text-lg font-semibold">Devices</h2>
      <p class="mt-1 text-sm text-ink/60 dark:text-white/55">{{ devices.length }}/5 connected</p>
      <ul class="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <li
          v-for="device in devices"
          :key="device.id"
          class="flex min-w-0 items-center gap-2 overflow-hidden rounded-lg bg-mist px-3 py-2 text-sm font-medium dark:bg-black/20"
        >
          <span class="text-leaf">✓</span>
          <span class="min-w-0 flex-1 truncate">{{ device.name }}</span>
          <span v-if="device.id === deviceId" class="text-xs text-ink/50 dark:text-white/45">this</span>
        </li>
      </ul>
    </section>
  </aside>
</template>
