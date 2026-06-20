<script setup lang="ts">
import type { IncomingInvite } from '../types';

defineProps<{
  invite: IncomingInvite | null;
}>();

defineEmits<{
  accept: [];
  decline: [];
}>();
</script>

<template>
  <div v-if="invite" class="fixed inset-0 z-10 grid place-items-center bg-ink/45 px-4">
    <section class="w-full max-w-sm rounded-lg bg-white p-5 shadow-panel dark:bg-[#18211f]">
      <p class="text-sm font-medium uppercase text-river dark:text-[#7bc4b6]">Connection request</p>
      <h2 class="mt-2 text-2xl font-semibold">{{ invite.name }}</h2>
      <p class="mt-1 text-ink/60 dark:text-white/60">Wants to connect and create a DropWire room.</p>
      <div class="mt-5 grid grid-cols-2 gap-3">
        <button class="min-h-11 rounded-lg border border-ink/15 font-semibold dark:border-white/15" @click="$emit('decline')">
          Decline
        </button>
        <button class="min-h-11 rounded-lg bg-river font-semibold text-white" @click="$emit('accept')">Accept</button>
      </div>
    </section>
  </div>
</template>
