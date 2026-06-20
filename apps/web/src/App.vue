<script setup lang="ts">
import AppHeader from './components/AppHeader.vue';
import IncomingInviteModal from './components/IncomingInviteModal.vue';
import IncomingTransferModal from './components/IncomingTransferModal.vue';
import { useDropwire } from './composables/useDropwire';
import LandingView from './views/LandingView.vue';
import RoomView from './views/RoomView.vue';

const dropwire = useDropwire();
</script>

<template>
  <main class="w-full overflow-x-hidden" :class="{ dark: dropwire.darkMode.value }">
    <div class="min-h-screen w-full overflow-x-hidden bg-mist text-ink transition-colors dark:bg-[#111816] dark:text-white">
      <section class="mx-auto flex min-h-screen w-full max-w-6xl min-w-0 flex-col px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
        <AppHeader
          :connected="dropwire.connected.value"
          :dark-mode="dropwire.darkMode.value"
          @update:dark-mode="dropwire.darkMode.value = $event"
        />

        <LandingView
          v-if="!dropwire.roomCode.value"
          :connected="dropwire.connected.value"
          :error="dropwire.error.value"
          :device-name="dropwire.deviceName.value"
          :join-code="dropwire.joinCode.value"
          :radar-devices="dropwire.availableRadarDevices.value"
          @update:device-name="dropwire.deviceName.value = $event"
          @update:join-code="dropwire.joinCode.value = $event"
          @create="dropwire.createRoom"
          @join="dropwire.joinRoom()"
          @invite="dropwire.inviteDevice"
        />

        <RoomView
          v-else
          :room-code="dropwire.roomCode.value"
          :join-url="dropwire.joinUrl.value"
          :qr-data-url="dropwire.qrDataUrl.value"
          :devices="dropwire.devices.value"
          :device-id="dropwire.deviceId.value"
          :selected-files="dropwire.selectedFiles.value"
          :selected-recipient="dropwire.selectedRecipient.value"
          :other-devices="dropwire.otherDevices.value"
          :is-dragging="dropwire.isDragging.value"
          :has-active-transfer="dropwire.hasActiveTransfer.value"
          :transfer-items="dropwire.transferItems.value"
          :history-search="dropwire.historySearch.value"
          :history-type="dropwire.historyType.value"
          :filtered-history="dropwire.filteredHistory.value"
          :error="dropwire.error.value"
          @update:selected-recipient="dropwire.selectedRecipient.value = $event"
          @update:is-dragging="dropwire.isDragging.value = $event"
          @update:history-search="dropwire.historySearch.value = $event"
          @update:history-type="dropwire.historyType.value = $event"
          @file-selection="dropwire.handleFileSelection"
          @drop-files="dropwire.handleDrop"
          @remove-file="dropwire.removeSelectedFile"
          @send-files="dropwire.sendFileRequest"
        />
      </section>

      <IncomingTransferModal
        :incoming-batch="dropwire.incomingBatch.value"
        :recipient-name="dropwire.recipientName"
        @accept="dropwire.acceptIncoming"
        @decline="dropwire.declineIncoming"
      />
      <IncomingInviteModal
        :invite="dropwire.incomingInvite.value"
        @accept="dropwire.acceptInvite"
        @decline="dropwire.declineInvite"
      />
    </div>
  </main>
</template>
