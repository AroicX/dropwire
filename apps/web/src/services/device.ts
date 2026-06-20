export function defaultDeviceName() {
  const ua = navigator.userAgent;
  const browser = ua.includes('Edg/')
    ? 'Edge'
    : ua.includes('CriOS') || ua.includes('Chrome')
      ? 'Chrome'
      : ua.includes('Firefox')
        ? 'Firefox'
        : ua.includes('Safari')
          ? 'Safari'
          : 'Browser';
  const os = ua.includes('iPhone')
    ? 'iPhone'
    : ua.includes('iPad')
      ? 'iPad'
      : ua.includes('Android')
        ? 'Android'
        : ua.includes('Mac')
          ? 'macOS'
          : ua.includes('Windows')
            ? 'Windows'
            : 'Device';
  return `${browser} on ${os}`;
}

export async function getDeviceNameHint(current: string) {
  const userAgentData = navigator.userAgentData;
  if (!userAgentData?.getHighEntropyValues) {
    return current;
  }

  try {
    const data = await userAgentData.getHighEntropyValues(['platform', 'model']);
    const platform = data.model || data.platform || userAgentData.platform;
    if (platform) {
      return `${userAgentData.brands[0]?.brand ?? 'Browser'} on ${platform}`;
    }
  } catch {
    return current;
  }
  return current;
}
