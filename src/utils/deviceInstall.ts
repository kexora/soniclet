export type InstallCtaMode = 'playstore' | 'pwa';

export type DevicePlatformKind =
  | 'android-phone'
  | 'android-tablet'
  | 'windows'
  | 'macos'
  | 'linux'
  | 'chromeos'
  | 'iphone'
  | 'ipad'
  | 'other';

export interface DetectedDeviceInstallInfo {
  mode: InstallCtaMode;
  platform: DevicePlatformKind;
  deviceName: string;
  deviceNameHi: string;
  isIOS: boolean;
  isAndroidPhone: boolean;
}

export const SONICLET_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.kexora.soniclet';

export interface DeviceDetectionInput {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  viewportWidth?: number;
}

/**
 * Classifies the visitor's device so:
 * - Android phones get a direct Google Play Store download CTA.
 * - PCs, Macs, Chromebooks, Linux desktops, iPhones, iPads, and large-screen tablets
 *   get a PWA "Install on <Device Name>" floating CTA.
 */
export function detectDeviceForInstall(
  input?: DeviceDetectionInput,
): DetectedDeviceInstallInfo {
  const ua =
    input?.userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const platformStr =
    input?.platform ??
    (typeof navigator !== 'undefined'
      ? (
          navigator as Navigator & {
            userAgentData?: { platform?: string };
          }
        ).userAgentData?.platform || navigator.platform || ''
      : '');
  const maxTouchPoints =
    input?.maxTouchPoints ??
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0);
  const viewportWidth =
    input?.viewportWidth ??
    (typeof window !== 'undefined' ? window.innerWidth : 1280);

  const lowerUa = ua.toLowerCase();
  const lowerPlatform = platformStr.toLowerCase();

  // 1. Android detection: mobile phones -> Play Store; large tablets/desktops -> PWA
  if (lowerUa.includes('android')) {
    const isPhone = lowerUa.includes('mobile') || viewportWidth < 768;
    if (isPhone) {
      return {
        mode: 'playstore',
        platform: 'android-phone',
        deviceName: 'Android',
        deviceNameHi: 'एंड्रॉइड',
        isIOS: false,
        isAndroidPhone: true,
      };
    }
    return {
      mode: 'pwa',
      platform: 'android-tablet',
      deviceName: 'Tablet',
      deviceNameHi: 'टैबलेट',
      isIOS: false,
      isAndroidPhone: false,
    };
  }

  // 2. iOS / iPadOS detection (including modern iPads reporting Macintosh + touch points)
  if (/ipad/.test(lowerUa) || (lowerUa.includes('macintosh') && maxTouchPoints > 1)) {
    return {
      mode: 'pwa',
      platform: 'ipad',
      deviceName: 'iPad',
      deviceNameHi: 'iPad',
      isIOS: true,
      isAndroidPhone: false,
    };
  }

  if (/iphone|ipod/.test(lowerUa)) {
    return {
      mode: 'pwa',
      platform: 'iphone',
      deviceName: 'iPhone',
      deviceNameHi: 'iPhone',
      isIOS: true,
      isAndroidPhone: false,
    };
  }

  // 3. Desktop & Laptop platforms
  if (lowerUa.includes('cros') || lowerPlatform.includes('chrome os')) {
    return {
      mode: 'pwa',
      platform: 'chromeos',
      deviceName: 'Chromebook',
      deviceNameHi: 'Chromebook',
      isIOS: false,
      isAndroidPhone: false,
    };
  }

  if (lowerUa.includes('windows') || lowerPlatform.includes('win')) {
    return {
      mode: 'pwa',
      platform: 'windows',
      deviceName: 'Windows PC',
      deviceNameHi: 'Windows PC',
      isIOS: false,
      isAndroidPhone: false,
    };
  }

  if (lowerUa.includes('mac os') || lowerUa.includes('macintosh') || lowerPlatform.includes('mac')) {
    return {
      mode: 'pwa',
      platform: 'macos',
      deviceName: 'Mac',
      deviceNameHi: 'Mac',
      isIOS: false,
      isAndroidPhone: false,
    };
  }

  if (lowerUa.includes('linux') || lowerPlatform.includes('linux')) {
    return {
      mode: 'pwa',
      platform: 'linux',
      deviceName: 'Linux PC',
      deviceNameHi: 'Linux PC',
      isIOS: false,
      isAndroidPhone: false,
    };
  }

  return {
    mode: 'pwa',
    platform: 'other',
    deviceName: 'This Device',
    deviceNameHi: 'डिवाइस',
    isIOS: false,
    isAndroidPhone: false,
  };
}
