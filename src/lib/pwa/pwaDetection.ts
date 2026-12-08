export type DetectedOS = 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'other';
export type DetectedBrowser =
  | 'safari'
  | 'chrome'
  | 'edge'
  | 'firefox'
  | 'samsung'
  | 'opera'
  | 'other';

export type InstallCapability =
  | 'installed'
  | 'native_prompt'
  | 'ios_safari_manual'
  | 'ios_other_browser'
  | 'unsupported';

export interface DeviceEnvironment {
  os: DetectedOS;
  browser: DetectedBrowser;
  isMobile: boolean;
  isTablet: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isStandalone: boolean;
  supportsServiceWorker: boolean;
  supportsPushApi: boolean;
  supportsNotifications: boolean;
  iosRequiresStandaloneForPush: boolean;
}

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const BANNER_DISMISS_STORAGE_KEY = 'zapstore_pwa_install_dismissed_at';
const BANNER_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 7; // 7 dias

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;

  const displayModes = [
    '(display-mode: standalone)',
    '(display-mode: minimal-ui)',
    '(display-mode: fullscreen)',
    '(display-mode: window-controls-overlay)',
  ];

  const matchesDisplayMode = displayModes.some((query) => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  });

  const navStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  const androidTwaReferrer =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');

  return matchesDisplayMode || navStandalone || androidTwaReferrer;
}

export function detectDeviceEnvironment(): DeviceEnvironment {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      os: 'other',
      browser: 'other',
      isMobile: false,
      isTablet: false,
      isIOS: false,
      isAndroid: false,
      isStandalone: false,
      supportsServiceWorker: false,
      supportsPushApi: false,
      supportsNotifications: false,
      iosRequiresStandaloneForPush: false,
    };
  }

  const ua = navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  // iPadOS 13+ reporta MacIntel + touch points > 1
  const isIPadOS = platform === 'macintel' && maxTouchPoints > 1;
  const isIOS = /iphone|ipad|ipod/.test(uaLower) || isIPadOS;
  const isAndroid = /android/.test(uaLower);
  const isWindows = /windows|win32|win64/.test(uaLower);
  const isMacOS = !isIOS && /mac os x|macintosh/.test(uaLower);
  const isLinux = !isAndroid && /linux/.test(uaLower);

  const os: DetectedOS = isIOS
    ? 'ios'
    : isAndroid
      ? 'android'
      : isWindows
        ? 'windows'
        : isMacOS
          ? 'macos'
          : isLinux
            ? 'linux'
            : 'other';

  const isEdge = /edg|edgios|edga/.test(uaLower);
  const isOpera = /opr\/|opera/.test(uaLower);
  const isSamsung = /samsungbrowser/.test(uaLower);
  const isFirefox = /firefox|fxios/.test(uaLower);
  const isChrome = !isEdge && !isOpera && !isSamsung && /chrome|crios/.test(uaLower);
  const isSafari =
    !isChrome && !isEdge && !isOpera && !isSamsung && !isFirefox && /safari/.test(uaLower);

  const browser: DetectedBrowser = isEdge
    ? 'edge'
    : isOpera
      ? 'opera'
      : isSamsung
        ? 'samsung'
        : isFirefox
          ? 'firefox'
          : isChrome
            ? 'chrome'
            : isSafari
              ? 'safari'
              : 'other';

  const isTablet = isIPadOS || /ipad|tablet/.test(uaLower) || (isAndroid && !/mobile/.test(uaLower));
  const isMobile = !isTablet && (isIOS || isAndroid || /mobile/.test(uaLower));
  const isStandalone = detectStandaloneMode();

  const supportsServiceWorker = 'serviceWorker' in navigator;
  const supportsPushApi = 'PushManager' in window && supportsServiceWorker;
  const supportsNotifications = typeof Notification !== 'undefined';
  const iosRequiresStandaloneForPush = isIOS && !isStandalone;

  return {
    os,
    browser,
    isMobile,
    isTablet,
    isIOS,
    isAndroid,
    isStandalone,
    supportsServiceWorker,
    supportsPushApi,
    supportsNotifications,
    iosRequiresStandaloneForPush,
  };
}

export function resolveInstallCapability(
  env: DeviceEnvironment,
  hasDeferredPrompt: boolean,
  isInstalled: boolean
): InstallCapability {
  if (isInstalled || env.isStandalone) return 'installed';
  if (hasDeferredPrompt) return 'native_prompt';
  if (env.isIOS) {
    return env.browser === 'safari' ? 'ios_safari_manual' : 'ios_other_browser';
  }
  return 'unsupported';
}

export function isInstallBannerInCooldown(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(BANNER_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp < BANNER_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function markInstallBannerDismissed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BANNER_DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore restricted storage
  }
}

export async function checkRelatedAppsInstalled(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    getInstalledRelatedApps?: () => Promise<Array<{ id?: string; platform?: string }>>;
  };
  if (typeof nav.getInstalledRelatedApps !== 'function') return false;
  try {
    const apps = await nav.getInstalledRelatedApps();
    return Array.isArray(apps) && apps.length > 0;
  } catch {
    return false;
  }
}
