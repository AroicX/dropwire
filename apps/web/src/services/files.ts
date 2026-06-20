import type { TransferFile } from '../types';

export function createId(prefix = 'file') {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  const random = globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(new Uint32Array(2)).join('')
    : Math.random().toString(36).slice(2);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function formatBytes(bytes: number) {
  if (!bytes) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function inferMime(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (/\.(png|jpe?g|gif|webp|heic|heif)$/i.test(lower)) return 'image/*';
  if (/\.(mp4|mov|webm|m4v)$/i.test(lower)) return 'video/*';
  return 'application/octet-stream';
}

export function fileCategory(file: Pick<TransferFile, 'name' | 'type'>) {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type.startsWith('image/')) return 'images';
  if (type.startsWith('video/')) return 'videos';
  if (type === 'application/pdf' || name.endsWith('.pdf')) return 'pdfs';
  if (
    type.includes('word') ||
    type.includes('document') ||
    type.includes('spreadsheet') ||
    type.includes('presentation') ||
    /\.(docx?|xlsx?|pptx?|txt|rtf|csv)$/i.test(name)
  ) {
    return 'documents';
  }
  return 'other';
}

export function normalizeTransferFile(file: TransferFile) {
  return {
    id: String(file.id || createId()),
    name: String(file.name || 'Unknown file'),
    size: Number(file.size || 0),
    type: String(file.type || inferMime(file.name || '')),
  };
}
