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
  isSafari: boolean;
  isInAppWebView: boolean;
}

export const SONICLET_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.kexora.soniclet';

export const SONICLET_ANDROID_PACKAGE_ID = 'com.kexora.soniclet';

export interface DeviceDetectionInput {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  viewportWidth?: number;
}

function detectIsSafari(lowerUa: string): boolean {
  if (!lowerUa.includes('safari')) return false;
  // Exclude Chromium, Firefox, Edge, Opera, Samsung Internet, and Android browsers that include "Safari" in UA
  if (
    /chrome|crios|crmo|fxios|edg|edgios|edga|opr|opera|samsungbrowser|ucbrowser|android/.test(
      lowerUa,
    )
  ) {
    return false;
  }
  return true;
}

function detectIsInAppWebView(lowerUa: string): boolean {
  // Android System WebView includes "; wv)" or "Version/x.x Chrome/" in UA
  if (/;\s*wv\)/.test(lowerUa)) return true;
  if (lowerUa.includes('android') && /version\/\d+\.\d+\s+chrome\//.test(lowerUa)) return true;
  // Custom native Soniclet app WebView UA token
  if (lowerUa.includes('soniclet')) return true;
  // iOS WKWebView has AppleWebKit + Mobile/ but omits Safari/
  if (
    /(iphone|ipod|ipad)/.test(lowerUa) &&
    lowerUa.includes('applewebkit') &&
    !lowerUa.includes('safari')
  ) {
    return true;
  }
  return false;
}

export function detectRuntimeInAppContainer(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as Window & {
    ReactNativeWebView?: unknown;
    Android?: unknown;
    AndroidInterface?: unknown;
    Capacitor?: unknown;
    cordova?: unknown;
    flutter_inappwebview?: unknown;
  };
  if (
    Boolean(win.ReactNativeWebView) ||
    Boolean(win.Android) ||
    Boolean(win.AndroidInterface) ||
    Boolean(win.Capacitor) ||
    Boolean(win.cordova) ||
    Boolean(win.flutter_inappwebview)
  ) {
    return true;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const source = (params.get('source') || params.get('app') || '').toLowerCase();
    if (params.get('inapp') === '1' || source === 'app' || source === 'android') {
      return true;
    }
  } catch {
    // Ignore URL parsing issues
  }
  return false;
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
  const isSafari = detectIsSafari(lowerUa);
  const isInAppWebView = detectIsInAppWebView(lowerUa);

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
        isSafari: false,
        isInAppWebView,
      };
    }
    return {
      mode: 'pwa',
      platform: 'android-tablet',
      deviceName: 'Tablet',
      deviceNameHi: 'टैबलेट',
      isIOS: false,
      isAndroidPhone: false,
      isSafari: false,
      isInAppWebView,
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
      isSafari,
      isInAppWebView,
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
      isSafari,
      isInAppWebView,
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
      isSafari: false,
      isInAppWebView,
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
      isSafari: false,
      isInAppWebView,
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
      isSafari,
      isInAppWebView,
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
      isSafari: false,
      isInAppWebView,
    };
  }

  return {
    mode: 'pwa',
    platform: 'other',
    deviceName: 'This Device',
    deviceNameHi: 'डिवाइस',
    isIOS: false,
    isAndroidPhone: false,
    isSafari,
    isInAppWebView,
  };
}

export interface InstallCtaVisibilityInput {
  deviceInfo: DetectedDeviceInstallInfo;
  isCheckingInstallState: boolean;
  isInstalled: boolean;
  isDismissed: boolean;
  isInstallable: boolean;
  isEmbeddedPreview: boolean;
}

/**
 * Determines whether the floating install / Play Store CTA should be shown.
 * Guarantees the button ONLY appears when the app is NOT already installed:
 * - Never shows while async installed-app checks are running (prevents flicker).
 * - Never shows if standalone, WebView, already installed, or dismissed.
 * - On top-level Chromium desktops/tablets, strictly requires `beforeinstallprompt`
 *   (browsers suppress `beforeinstallprompt` whenever the PWA is already installed).
 * - On Safari (iPhone/iPad/macOS), shows guided install only when not standalone or marked installed.
 * - On Android phones, shows Play Store button only when not installed/WebView/dismissed.
 */
export function shouldShowInstallCta(input: InstallCtaVisibilityInput): boolean {
  const {
    deviceInfo,
    isCheckingInstallState,
    isInstalled,
    isDismissed,
    isInstallable,
    isEmbeddedPreview,
  } = input;

  if (isCheckingInstallState) return false;
  if (isInstalled || isDismissed || deviceInfo.isInAppWebView) return false;

  if (deviceInfo.mode === 'playstore') {
    return true;
  }

  // Native beforeinstallprompt fired => browser explicitly confirmed PWA is NOT installed
  if (isInstallable) {
    return true;
  }

  // Safari (iPhone, iPad, macOS Safari) doesn't support beforeinstallprompt
  if (deviceInfo.isSafari) {
    return true;
  }

  // Allow visual preview inside AI Studio / localhost dev iframe where beforeinstallprompt cannot fire
  if (isEmbeddedPreview) {
    return true;
  }

  // On live top-level desktop/tablet Chromium or unsupported browsers, do NOT show if beforeinstallprompt didn't fire
  return false;
}

export function checkIsEmbeddedPreview(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.self === window.top) return false;
  } catch {
    // Cross-origin iframe
  }
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
}
