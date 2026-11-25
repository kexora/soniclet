export type NetworkHealthKind = 'online' | 'slow' | 'offline';

export interface NetworkConnectionSnapshot {
  kind: NetworkHealthKind;
  effectiveType?: string;
  downlinkMbps?: number;
  rttMs?: number;
  saveData?: boolean;
  reason?: string;
}

interface NavigatorNetworkInformation extends EventTarget {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

type ExtendedNavigator = Navigator & {
  connection?: NavigatorNetworkInformation;
  mozConnection?: NavigatorNetworkInformation;
  webkitConnection?: NavigatorNetworkInformation;
};

const SLOW_DOWNLINK_THRESHOLD_MBPS = 0.9;
const SLOW_RTT_THRESHOLD_MS = 650;

function getBrowserConnection(): NavigatorNetworkInformation | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as ExtendedNavigator;
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export function evaluateNetworkSnapshot(options?: {
  onLine?: boolean;
  effectiveType?: string;
  downlinkMbps?: number;
  rttMs?: number;
  saveData?: boolean;
  sustainedBuffering?: boolean;
}): NetworkConnectionSnapshot {
  const isOnline =
    typeof options?.onLine === 'boolean'
      ? options.onLine
      : typeof navigator !== 'undefined'
        ? navigator.onLine !== false
        : true;

  if (!isOnline) {
    return {
      kind: 'offline',
      effectiveType: options?.effectiveType,
      downlinkMbps: options?.downlinkMbps,
      rttMs: options?.rttMs,
      saveData: options?.saveData,
      reason: 'Browser reported offline state',
    };
  }

  const conn = getBrowserConnection();
  const effectiveType = options?.effectiveType ?? conn?.effectiveType;
  const downlinkMbps =
    typeof options?.downlinkMbps === 'number' ? options.downlinkMbps : conn?.downlink;
  const rttMs = typeof options?.rttMs === 'number' ? options.rttMs : conn?.rtt;
  const saveData = typeof options?.saveData === 'boolean' ? options.saveData : conn?.saveData;

  const isSlowEffectiveType = effectiveType === 'slow-2g' || effectiveType === '2g';
  const isLowDownlink =
    typeof downlinkMbps === 'number' &&
    downlinkMbps > 0 &&
    downlinkMbps < SLOW_DOWNLINK_THRESHOLD_MBPS;
  const isHighRtt = typeof rttMs === 'number' && rttMs >= SLOW_RTT_THRESHOLD_MS;

  if (isSlowEffectiveType || isLowDownlink || isHighRtt || options?.sustainedBuffering) {
    return {
      kind: 'slow',
      effectiveType,
      downlinkMbps,
      rttMs,
      saveData,
      reason: options?.sustainedBuffering
        ? 'Sustained stream buffering detected'
        : isSlowEffectiveType
          ? `Network type ${effectiveType}`
          : isHighRtt
            ? `High latency (${rttMs}ms)`
            : `Low bandwidth (${downlinkMbps} Mbps)`,
    };
  }

  return {
    kind: 'online',
    effectiveType,
    downlinkMbps,
    rttMs,
    saveData,
  };
}

export function subscribeToNetworkMonitor(
  onUpdate: (snapshot: NetworkConnectionSnapshot) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const emit = () => {
    onUpdate(evaluateNetworkSnapshot());
  };

  window.addEventListener('online', emit);
  window.addEventListener('offline', emit);

  const conn = getBrowserConnection();
  conn?.addEventListener?.('change', emit);

  return () => {
    window.removeEventListener('online', emit);
    window.removeEventListener('offline', emit);
    conn?.removeEventListener?.('change', emit);
  };
}
