export type Device = {
  id: string;
  name: string;
};

export type TransferFile = {
  id: string;
  name: string;
  size: number;
  type: string;
};

export type SelectedFile = TransferFile & {
  file: File;
  previewUrl?: string;
};

export type TransferItem = TransferFile & {
  direction: 'sent' | 'received';
  peerId: string;
  peerName: string;
  progress: number;
  status: 'waiting' | 'sending' | 'receiving' | 'complete' | 'declined' | 'failed';
  downloadUrl?: string;
  previewUrl?: string;
};

export type HistoryRecord = TransferFile & {
  direction: 'sent' | 'received';
  peerName: string;
  createdAt: number;
  previewUrl?: string;
};

export type IncomingBatch = {
  from: string;
  files: TransferFile[];
};

export type IncomingInvite = {
  from: string;
  name: string;
};

export type SignalPayload =
  | { kind: 'offer'; data: RTCSessionDescriptionInit }
  | { kind: 'answer'; data: RTCSessionDescriptionInit }
  | { kind: 'ice'; data: RTCIceCandidateInit };

export type ServerMessage = {
  type: string;
  from?: string;
  payload?: unknown;
};

export type ReceiveState = TransferFile & {
  chunks: BlobPart[];
  received: number;
};

export type HistoryType = 'all' | 'images' | 'videos' | 'pdfs' | 'documents' | 'other';
