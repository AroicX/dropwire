/// <reference types="vite/client" />

declare module 'qrcode' {
  const QRCode: {
    toDataURL(text: string, options?: Record<string, unknown>): Promise<string>;
  };
  export default QRCode;
}

interface NavigatorUAData {
  brands: Array<{ brand: string; version: string }>;
  platform: string;
  getHighEntropyValues(hints: string[]): Promise<{ platform?: string; model?: string }>;
}

interface Navigator {
  userAgentData?: NavigatorUAData;
}
