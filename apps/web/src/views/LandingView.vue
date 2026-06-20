<script setup lang="ts">
import RadarPanel from '../components/RadarPanel.vue';
import type { Device } from '../types';

defineProps<{
  connected: boolean;
  error: string;
  deviceName: string;
  joinCode: string;
  radarDevices: Device[];
}>();

defineEmits<{
  'update:deviceName': [value: string];
  'update:joinCode': [value: string];
  create: [];
  join: [];
  invite: [device: Device];
}>();
</script>

<template>
  <div class="grid flex-1 items-center gap-6 py-8 lg:grid-cols-[1fr_420px]">
    <section class="space-y-5">
      <div>
        <p class="text-sm font-medium uppercase text-river dark:text-[#7bc4b6]">No account. No install.</p>
        <h2 class="mt-2 max-w-xl text-4xl font-semibold leading-tight tracking-normal sm:text-5xl">
          Move files between Mac, Android, and iOS browsers.
        </h2>
      </div>
      <label class="block max-w-md">
        <span class="text-sm font-medium text-ink/75 dark:text-white/70">Device name</span>
        <input
          :value="deviceName"
          class="mt-2 w-full rounded-lg border border-ink/15 bg-white px-4 py-3 outline-none ring-river/30 focus:ring-4 dark:border-white/15 dark:bg-white/10"
          maxlength="48"
          @input="$emit('update:deviceName', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <button
        class="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-ink px-5 py-3 font-semibold text-white shadow-panel transition hover:bg-river disabled:opacity-50 sm:w-auto dark:bg-white dark:text-ink"
        :disabled="!connected"
        @click="$emit('create')"
      >
        Create Room
      </button>
    </section>

    <div class="space-y-5">
      <RadarPanel :devices="radarDevices" @invite="$emit('invite', $event)" />

      <section class="rounded-lg border border-ink/10 bg-white p-5 shadow-panel dark:border-white/10 dark:bg-white/10">
        <h2 class="text-xl font-semibold">Join Room</h2>
        <div class="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            :value="joinCode"
            class="min-h-12 flex-1 rounded-lg border border-ink/15 px-4 text-lg font-semibold uppercase tracking-normal outline-none ring-river/30 focus:ring-4 dark:border-white/15 dark:bg-black/20"
            placeholder="AB7K92"
            maxlength="6"
            @input="$emit('update:joinCode', ($event.target as HTMLInputElement).value)"
            @keyup.enter="$emit('join')"
          />
          <button
            class="min-h-12 rounded-lg bg-river px-5 font-semibold text-white transition hover:bg-ink disabled:opacity-50"
            :disabled="!connected"
            @click="$emit('join')"
          >
            Join
          </button>
        </div>
        <p v-if="error" class="mt-4 rounded-lg bg-ember/10 px-4 py-3 text-sm font-medium text-ember">
          {{ error }}
        </p>
      </section>
    </div>
  </div>
</template>
