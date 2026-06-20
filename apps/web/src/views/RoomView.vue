<script setup lang="ts">
import HistoryPanel from '../components/HistoryPanel.vue';
import RoomSidebar from '../components/RoomSidebar.vue';
import SendFilesPanel from '../components/SendFilesPanel.vue';
import TransfersPanel from '../components/TransfersPanel.vue';
import type { Device, HistoryRecord, HistoryType, SelectedFile, TransferItem } from '../types';

defineProps<{
  roomCode: string;
  joinUrl: string;
  qrDataUrl: string;
  devices: Device[];
  deviceId: string;
  selectedFiles: SelectedFile[];
  selectedRecipient: string;
  otherDevices: Device[];
  isDragging: boolean;
  hasActiveTransfer: boolean;
  transferItems: TransferItem[];
  historySearch: string;
  historyType: HistoryType;
  filteredHistory: HistoryRecord[];
  error: string;
}>();

defineEmits<{
  'update:selectedRecipient': [value: string];
  'update:isDragging': [value: boolean];
  'update:historySearch': [value: string];
  'update:historyType': [value: HistoryType];
  fileSelection: [event: Event];
  dropFiles: [event: DragEvent];
  removeFile: [id: string];
  sendFiles: [];
}>();
</script>

<template>
  <div class="grid min-w-0 gap-5 py-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:py-6">
    <RoomSidebar :room-code="roomCode" :join-url="joinUrl" :qr-data-url="qrDataUrl" :devices="devices" :device-id="deviceId" />

    <section class="min-w-0 space-y-5">
      <SendFilesPanel
        :selected-files="selectedFiles"
        :selected-recipient="selectedRecipient"
        :other-devices="otherDevices"
        :is-dragging="isDragging"
        :has-active-transfer="hasActiveTransfer"
        @update:selected-recipient="$emit('update:selectedRecipient', $event)"
        @update:is-dragging="$emit('update:isDragging', $event)"
        @file-selection="$emit('fileSelection', $event)"
        @drop-files="$emit('dropFiles', $event)"
        @remove-file="$emit('removeFile', $event)"
        @send-files="$emit('sendFiles')"
      />

      <TransfersPanel :transfer-items="transferItems" />

      <HistoryPanel
        :history-search="historySearch"
        :history-type="historyType"
        :filtered-history="filteredHistory"
        @update:history-search="$emit('update:historySearch', $event)"
        @update:history-type="$emit('update:historyType', $event)"
      />

      <p v-if="error" class="rounded-lg bg-ember/10 px-4 py-3 text-sm font-medium text-ember">{{ error }}</p>
    </section>
  </div>
</template>
