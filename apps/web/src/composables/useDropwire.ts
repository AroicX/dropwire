import QRCode from 'qrcode';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { defaultDeviceName, getDeviceNameHint } from '../services/device';
import { createId, inferMime, normalizeTransferFile, fileCategory } from '../services/files';
import { loadHistory, saveHistory } from '../services/history';
import type {
  Device,
  HistoryRecord,
  HistoryType,
  IncomingInvite,
  IncomingBatch,
  ReceiveState,
  SelectedFile,
  ServerMessage,
  SignalPayload,
  TransferFile,
  TransferItem,
} from '../types';

const maxFileSize = 500 * 1024 * 1024;
const chunkSize = 64 * 1024;

type PeerSession = {
  connection: RTCPeerConnection;
  channel: RTCDataChannel | null;
  sendQueue: SelectedFile[];
  receiveState: ReceiveState | null;
};

export function useDropwire() {
  const ws = ref<WebSocket | null>(null);
  const connected = ref(false);
  const deviceName = ref(defaultDeviceName());
  const joinCode = ref('');
  const roomCode = ref('');
  const deviceId = ref('');
  const devices = ref<Device[]>([]);
  const radarDevices = ref<Device[]>([]);
  const error = ref('');
  const selectedFiles = ref<SelectedFile[]>([]);
  const selectedRecipient = ref('');
  const incomingInvite = ref<IncomingInvite | null>(null);
  const incomingBatch = ref<IncomingBatch | null>(null);
  const transferItems = ref<TransferItem[]>([]);
  const historyItems = ref<HistoryRecord[]>([]);
  const historySearch = ref('');
  const historyType = ref<HistoryType>('all');
  const qrDataUrl = ref('');
  const lanOrigin = ref('');
  const signalingUrl = ref('');
  const darkMode = ref(localStorage.getItem('dropwire-theme') === 'dark');
  const isDragging = ref(false);

  const peerSessions = new Map<string, PeerSession>();
  const pendingSendQueues = new Map<string, SelectedFile[]>();

  const otherDevices = computed(() => devices.value.filter((device) => device.id !== deviceId.value));
  const availableRadarDevices = computed(() =>
    radarDevices.value.filter((device) => device.id !== deviceId.value && device.id !== selectedRecipient.value),
  );
  const hasActiveTransfer = computed(() =>
    transferItems.value.some((item) => ['waiting', 'sending', 'receiving'].includes(item.status)),
  );
  const joinUrl = computed(() => {
    if (!roomCode.value) {
      return '';
    }
    const origin = lanOrigin.value || window.location.origin;
    return `${origin}/join/${roomCode.value}`;
  });
  const filteredHistory = computed(() => {
    const query = historySearch.value.trim().toLowerCase();
    return historyItems.value.filter((item) => {
      const matchesType = historyType.value === 'all' || fileCategory(item) === historyType.value;
      const matchesQuery =
        !query || item.name.toLowerCase().includes(query) || item.peerName.toLowerCase().includes(query);
      return matchesType && matchesQuery;
    });
  });

  watch(joinUrl, async (url) => {
    qrDataUrl.value = url
      ? await QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: '#17201b', light: '#ffffff' } })
      : '';
  });

  watch(darkMode, (enabled) => {
    localStorage.setItem('dropwire-theme', enabled ? 'dark' : 'light');
  });

  onMounted(async () => {
    const routeCode = window.location.pathname.match(/\/join\/([A-Za-z0-9]+)/)?.[1];
    if (routeCode) {
      joinCode.value = routeCode.toUpperCase();
    }
    historyItems.value = await loadHistory();
    await loadLanOrigin();
    deviceName.value = await getDeviceNameHint(deviceName.value);
    connectSocket();
  });

  onUnmounted(() => {
    closeAllPeers();
    ws.value?.close();
  });

  async function loadLanOrigin() {
    try {
      const response = await fetch('/api/config');
      const config = (await response.json()) as { lanOrigin?: string; wsUrl?: string };
      if (config.lanOrigin) {
        lanOrigin.value = config.lanOrigin;
      }
      if (config.wsUrl) {
        signalingUrl.value = config.wsUrl;
      }
    } catch {
      lanOrigin.value = window.location.origin;
    }
  }

  function connectSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socketUrl = signalingUrl.value || `${protocol}://${window.location.host}/ws`;
    const socket = new WebSocket(socketUrl);
    const connectionTimer = window.setTimeout(() => {
      if (socket.readyState !== WebSocket.OPEN) {
        error.value = `Cannot reach signaling at ${socketUrl}. Use the LAN IP URL on the same Wi-Fi and make sure the server is running.`;
      }
    }, 2500);
    ws.value = socket;

    socket.addEventListener('open', () => {
      window.clearTimeout(connectionTimer);
      connected.value = true;
      error.value = '';
      send('register_device', { deviceName: deviceName.value });
    });

    socket.addEventListener('error', () => {
      window.clearTimeout(connectionTimer);
      error.value = `Cannot reach signaling at ${socketUrl}. On iPhone, open the LAN IP URL from the QR code and keep both devices on the same Wi-Fi.`;
    });

    socket.addEventListener('close', () => {
      window.clearTimeout(connectionTimer);
      connected.value = false;
      setTimeout(connectSocket, 1200);
    });

    socket.addEventListener('message', async (event) => {
      const message = JSON.parse(event.data) as ServerMessage;
      await handleServerMessage(message);
    });
  }

  async function handleServerMessage(message: ServerMessage) {
    const payload = message.payload as Record<string, unknown> | undefined;

    if (message.type === 'room_created' || message.type === 'room_joined') {
      roomCode.value = String(payload?.roomCode ?? '');
      deviceId.value = String(payload?.deviceId ?? '');
      window.history.replaceState(null, '', roomCode.value ? `/join/${roomCode.value}` : '/');
      return;
    }

    if (message.type === 'room_update') {
      devices.value = (payload?.devices ?? []) as Device[];
      if (!otherDevices.value.some((device) => device.id === selectedRecipient.value)) {
        selectedRecipient.value = otherDevices.value[0]?.id ?? '';
      }
      return;
    }

    if (message.type === 'device_registered') {
      deviceId.value = String(payload?.deviceId ?? deviceId.value);
      return;
    }

    if (message.type === 'radar_update') {
      radarDevices.value = (payload?.devices ?? []) as Device[];
      return;
    }

    if (message.type === 'invite_request' && message.from) {
      incomingInvite.value = {
        from: message.from,
        name: String(payload?.deviceName ?? recipientName(message.from)),
      };
      return;
    }

    if (message.type === 'invite_response' && message.from && !Boolean(payload?.accepted)) {
      error.value = `${recipientName(message.from)} declined the connection`;
      return;
    }

    if (message.type === 'error') {
      error.value = String(payload?.message ?? 'Something went wrong');
      return;
    }

    if (message.type === 'file_request' && message.from) {
      incomingBatch.value = {
        from: message.from,
        files: ((payload?.files as TransferFile[] | undefined) ?? []).map(normalizeTransferFile),
      };
      return;
    }

    if (message.type === 'file_response' && message.from) {
      if (!Boolean(payload?.accepted)) {
        markWaitingAs(message.from, 'declined');
        return;
      }
      await startSendingPeer(message.from);
      return;
    }

    if (message.type === 'signal' && message.from) {
      await handleSignal(message.from, payload as SignalPayload);
    }
  }

  function createRoom() {
    send('create_room', { deviceName: deviceName.value });
  }

  function inviteDevice(device: Device) {
    send('invite_request', { deviceName: deviceName.value }, device.id);
  }

  function acceptInvite() {
    if (!incomingInvite.value) {
      return;
    }
    send('invite_response', { accepted: true }, incomingInvite.value.from);
    incomingInvite.value = null;
  }

  function declineInvite() {
    if (!incomingInvite.value) {
      return;
    }
    send('invite_response', { accepted: false }, incomingInvite.value.from);
    incomingInvite.value = null;
  }

  function joinRoom(code = joinCode.value) {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      error.value = 'Enter a room code';
      return;
    }
    send('join_room', { roomCode: normalized, deviceName: deviceName.value });
  }

  function handleFileSelection(event: Event) {
    const input = event.target as HTMLInputElement;
    addFiles(input.files);
    input.value = '';
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging.value = false;
    addFiles(event.dataTransfer?.files ?? null);
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) {
      return;
    }
    let next: SelectedFile[];
    try {
      next = Array.from(files).map((file) => ({
        id: createId(),
        file,
        name: file.name,
        size: file.size,
        type: file.type || inferMime(file.name),
        previewUrl: createPreviewUrl(file),
      }));
    } catch (caught) {
      error.value = caught instanceof Error ? caught.message : 'Could not read selected files';
      return;
    }
    const oversized = next.filter((item) => item.size > maxFileSize);
    if (oversized.length) {
      error.value = 'Files must be 500 MB or smaller';
    }
    selectedFiles.value = [...selectedFiles.value, ...next.filter((item) => item.size <= maxFileSize)];
  }

  function createPreviewUrl(file: File) {
    try {
      return URL.createObjectURL(file);
    } catch {
      return undefined;
    }
  }

  function removeSelectedFile(id: string) {
    selectedFiles.value = selectedFiles.value.filter((file) => file.id !== id);
  }

  function sendFileRequest() {
    if (!selectedFiles.value.length || !selectedRecipient.value) {
      error.value = 'Choose files and a recipient';
      return;
    }

    const sendQueue = selectedFiles.value.slice();
    pendingSendQueues.set(selectedRecipient.value, sendQueue);
    const peerName = recipientName(selectedRecipient.value);
    transferItems.value = [
      ...transferItems.value,
      ...sendQueue.map((file) => ({
        ...file,
        direction: 'sent' as const,
        peerId: selectedRecipient.value,
        peerName,
        progress: 0,
        status: 'waiting' as const,
        previewUrl: file.previewUrl,
      })),
    ];

    send(
      'file_request',
      {
        files: sendQueue.map(({ id, name, size, type }) => ({ id, name, size, type })),
      },
      selectedRecipient.value,
    );
    selectedFiles.value = [];
    error.value = '';
  }

  function acceptIncoming() {
    if (!incomingBatch.value) {
      return;
    }
    const batch = incomingBatch.value;
    const peerName = recipientName(batch.from);
    transferItems.value = [
      ...transferItems.value,
      ...batch.files.map((file) => ({
        ...file,
        direction: 'received' as const,
        peerId: batch.from,
        peerName,
        progress: 0,
        status: 'receiving' as const,
      })),
    ];
    send('file_response', { accepted: true }, batch.from);
    incomingBatch.value = null;
  }

  function declineIncoming() {
    if (!incomingBatch.value) {
      return;
    }
    send('file_response', { accepted: false }, incomingBatch.value.from);
    incomingBatch.value = null;
  }

  async function startSendingPeer(peerId: string) {
    const sendQueue = pendingSendQueues.get(peerId) ?? [];
    if (!sendQueue.length) {
      return;
    }
    closePeer(peerId);
    const session = createPeerSession(peerId, sendQueue);
    const channel = session.connection.createDataChannel('files', { ordered: true });
    session.channel = channel;
    configureSenderChannel(peerId, channel);

    const offer = await session.connection.createOffer();
    await session.connection.setLocalDescription(offer);
    sendSignal(peerId, { kind: 'offer', data: offer });
  }

  async function startReceivingPeer(peerId: string, offer: RTCSessionDescriptionInit) {
    closePeer(peerId);
    const session = createPeerSession(peerId, []);
    session.connection.ondatachannel = (event) => {
      session.channel = event.channel;
      configureReceiverChannel(peerId, event.channel);
    };

    await session.connection.setRemoteDescription(offer);
    const answer = await session.connection.createAnswer();
    await session.connection.setLocalDescription(answer);
    sendSignal(peerId, { kind: 'answer', data: answer });
  }

  function createPeerSession(peerId: string, sendQueue: SelectedFile[]) {
    const connection = new RTCPeerConnection({ iceServers: [] });
    connection.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal(peerId, { kind: 'ice', data: event.candidate.toJSON() });
      }
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') {
        transferItems.value = transferItems.value.map((item) =>
          item.peerId === peerId && ['waiting', 'sending', 'receiving'].includes(item.status)
            ? { ...item, status: 'failed' }
            : item,
        );
      }
    };
    const session: PeerSession = { connection, channel: null, sendQueue, receiveState: null };
    peerSessions.set(peerId, session);
    return session;
  }

  async function handleSignal(peerId: string, signal: SignalPayload) {
    if (signal.kind === 'offer') {
      await startReceivingPeer(peerId, signal.data);
      return;
    }

    const session = peerSessions.get(peerId);
    if (!session) {
      return;
    }

    if (signal.kind === 'answer') {
      await session.connection.setRemoteDescription(signal.data);
      return;
    }

    if (signal.kind === 'ice') {
      await session.connection.addIceCandidate(signal.data);
    }
  }

  function configureSenderChannel(peerId: string, channel: RTCDataChannel) {
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = chunkSize * 8;
    channel.addEventListener('open', () => {
      void sendQueuedFiles(peerId, channel);
    });
  }

  async function sendQueuedFiles(peerId: string, channel: RTCDataChannel) {
    const session = peerSessions.get(peerId);
    if (!session) {
      return;
    }

    for (const selected of session.sendQueue) {
      updateTransfer(selected.id, { status: 'sending', progress: 0 });
      channel.send(
        JSON.stringify({ kind: 'metadata', id: selected.id, name: selected.name, size: selected.size, type: selected.type }),
      );

      let offset = 0;
      while (offset < selected.file.size && channel.readyState === 'open') {
        if (channel.bufferedAmount > chunkSize * 16) {
          await waitForBuffer(channel);
        }
        const chunk = await selected.file.slice(offset, offset + chunkSize).arrayBuffer();
        channel.send(chunk);
        offset += chunk.byteLength;
        updateTransfer(selected.id, { progress: Math.round((offset / selected.file.size) * 100) });
      }

      if (channel.readyState !== 'open') {
        updateTransfer(selected.id, { status: 'failed' });
        continue;
      }
      channel.send(JSON.stringify({ kind: 'file_complete', id: selected.id }));
      updateTransfer(selected.id, { status: 'complete', progress: 100 });
      await addHistory({
        id: selected.id,
        name: selected.name,
        size: selected.size,
        type: selected.type,
        direction: 'sent',
        peerName: recipientName(peerId),
        createdAt: Date.now(),
        previewUrl: selected.previewUrl,
      });
    }
    if (channel.readyState === 'open') {
      channel.send(JSON.stringify({ kind: 'batch_complete' }));
    }
    pendingSendQueues.delete(peerId);
    session.sendQueue = [];
  }

  function configureReceiverChannel(peerId: string, channel: RTCDataChannel) {
    channel.binaryType = 'arraybuffer';
    channel.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        void handleDataMessage(peerId, event.data);
        return;
      }
      const session = peerSessions.get(peerId);
      if (!session?.receiveState) {
        return;
      }
      session.receiveState.received += event.data.byteLength;
      session.receiveState.chunks.push(event.data);
      updateTransfer(session.receiveState.id, {
        progress: Math.round((session.receiveState.received / session.receiveState.size) * 100),
      });
    });
  }

  async function handleDataMessage(peerId: string, raw: string) {
    const session = peerSessions.get(peerId);
    if (!session) {
      return;
    }
    const data = JSON.parse(raw) as { kind: string; id?: string; name?: string; size?: number; type?: string };
    if (data.kind === 'metadata') {
      session.receiveState = {
        id: String(data.id),
        name: String(data.name ?? 'download'),
        size: Number(data.size ?? 0),
        type: String(data.type ?? 'application/octet-stream'),
        chunks: [],
        received: 0,
      };
      updateTransfer(session.receiveState.id, { status: 'receiving', progress: 0 });
      return;
    }

    if (data.kind === 'file_complete' && session.receiveState) {
      const received = session.receiveState;
      const blob = new Blob(received.chunks, { type: received.type });
      const downloadUrl = URL.createObjectURL(blob);
      downloadBlob(downloadUrl, received.name);
      updateTransfer(received.id, { status: 'complete', progress: 100, downloadUrl, previewUrl: downloadUrl });
      await addHistory({
        id: received.id,
        name: received.name,
        size: received.size,
        type: received.type,
        direction: 'received',
        peerName: transferItems.value.find((item) => item.id === received.id)?.peerName ?? recipientName(peerId),
        createdAt: Date.now(),
        previewUrl: downloadUrl,
      });
      session.receiveState = null;
    }
  }

  function updateTransfer(id: string, patch: Partial<TransferItem>) {
    transferItems.value = transferItems.value.map((item) => (item.id === id ? { ...item, ...patch } : item));
  }

  function markWaitingAs(peerId: string, status: 'declined' | 'failed') {
    transferItems.value = transferItems.value.map((item) =>
      item.peerId === peerId && item.status === 'waiting' ? { ...item, status } : item,
    );
  }

  function waitForBuffer(channel: RTCDataChannel) {
    return new Promise<void>((resolve) => {
      if (channel.bufferedAmount <= chunkSize * 8) {
        resolve();
        return;
      }
      channel.addEventListener('bufferedamountlow', () => resolve(), { once: true });
    });
  }

  function send(type: string, payload: unknown, to?: string) {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
      error.value = 'Signaling server is not connected';
      return;
    }
    ws.value.send(JSON.stringify({ type, to, payload }));
  }

  function sendSignal(to: string, payload: SignalPayload) {
    send('signal', payload, to);
  }

  function closePeer(peerId: string) {
    const session = peerSessions.get(peerId);
    session?.channel?.close();
    session?.connection.close();
    peerSessions.delete(peerId);
  }

  function closeAllPeers() {
    for (const peerId of peerSessions.keys()) {
      closePeer(peerId);
    }
  }

  function downloadBlob(url: string, filename: string) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function recipientName(id: string) {
    return devices.value.find((device) => device.id === id)?.name ?? 'Unknown device';
  }

  async function addHistory(record: HistoryRecord) {
    await saveHistory(record);
    historyItems.value = [record, ...historyItems.value.filter((item) => item.id !== record.id)];
  }

  return {
    connected,
    deviceName,
    joinCode,
    roomCode,
    deviceId,
    devices,
    radarDevices,
    error,
    selectedFiles,
    selectedRecipient,
    incomingInvite,
    incomingBatch,
    transferItems,
    historySearch,
    historyType,
    qrDataUrl,
    darkMode,
    isDragging,
    otherDevices,
    availableRadarDevices,
    hasActiveTransfer,
    joinUrl,
    filteredHistory,
    createRoom,
    joinRoom,
    inviteDevice,
    acceptInvite,
    declineInvite,
    handleFileSelection,
    handleDrop,
    removeSelectedFile,
    sendFileRequest,
    acceptIncoming,
    declineIncoming,
    recipientName,
  };
}
