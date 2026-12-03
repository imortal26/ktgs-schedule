export type TelegramColorScheme = 'light' | 'dark';

export interface TelegramThemeParams {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
  header_bg_color?: string;
  section_bg_color?: string;
}

export interface TelegramBackButton {
  isVisible: boolean;
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

export interface TelegramHapticFeedback {
  impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  selectionChanged: () => void;
}

export interface TelegramCloudStorage {
  setItem: (
    key: string,
    value: string,
    callback?: (error: string | null, stored?: boolean) => void,
  ) => void;
  getItem: (
    key: string,
    callback: (error: string | null, value?: string) => void,
  ) => void;
}

export interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: {
    start_param?: string;
    user?: {
      id: number;
      first_name?: string;
      username?: string;
    };
  };
  version?: string;
  platform?: string;
  colorScheme?: TelegramColorScheme;
  themeParams?: TelegramThemeParams;
  isExpanded?: boolean;
  viewportHeight?: number;
  viewportStableHeight?: number;
  BackButton?: TelegramBackButton;
  HapticFeedback?: TelegramHapticFeedback;
  CloudStorage?: TelegramCloudStorage;
  ready: () => void;
  expand: () => void;
  isVersionAtLeast?: (version: string) => boolean;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
  onEvent?: (eventType: string, callback: () => void) => void;
  offEvent?: (eventType: string, callback: () => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

const SELECTED_GROUP_KEY = 'ktgs_selected_group';
const RECENT_GROUPS_KEY = 'ktgs_recent_groups';

function getTg(): TelegramWebApp | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.Telegram?.WebApp;
}

export function isInsideTelegram(): boolean {
  const tg = getTg();
  if (!tg) return false;
  return Boolean(
    (tg.initData && tg.initData.length > 0) ||
      (tg.platform && tg.platform !== 'unknown'),
  );
}

function isVersionSupported(tg: TelegramWebApp, minVersion: string): boolean {
  if (typeof tg.isVersionAtLeast === 'function') {
    return tg.isVersionAtLeast(minVersion);
  }
  return false;
}

export function applyTelegramThemeVars(theme: TelegramColorScheme): void {
  const tg = getTg();
  const root = document.documentElement;
  if (!tg || !isInsideTelegram()) {
    root.removeAttribute('data-telegram');
    return;
  }

  root.setAttribute('data-telegram', 'true');
  const params = tg.themeParams ?? {};
  if (params.button_color) {
    root.style.setProperty('--tg-accent-hint', params.button_color);
  }
  if (isVersionSupported(tg, '6.1')) {
    const bgHex = theme === 'dark' ? '#141921' : '#f2f5f9';
    const headerHex = theme === 'dark' ? '#1c232e' : '#ffffff';
    try {
      tg.setHeaderColor?.(headerHex);
      tg.setBackgroundColor?.(bgHex);
    } catch {
      // Ignore unsupported client warnings
    }
  }
}

export function initTelegramWebApp(
  onThemeChange: (scheme: TelegramColorScheme) => void,
): () => void {
  const tg = getTg();
  if (!tg) return () => {};

  try {
    tg.ready();
    tg.expand();
  } catch {
    // Ignore outside Telegram environment
  }

  const handleThemeChanged = () => {
    const scheme: TelegramColorScheme =
      tg.colorScheme === 'dark' ? 'dark' : 'light';
    applyTelegramThemeVars(scheme);
    onThemeChange(scheme);
  };

  if (isInsideTelegram()) {
    handleThemeChanged();
    tg.onEvent?.('themeChanged', handleThemeChanged);
  }

  return () => {
    tg.offEvent?.('themeChanged', handleThemeChanged);
  };
}

export function syncTelegramBackButton(
  isVisible: boolean,
  onBack: () => void,
): () => void {
  const tg = getTg();
  const backButton = tg?.BackButton;
  if (!tg || !backButton || !isInsideTelegram()) {
    return () => {};
  }

  if (isVisible) {
    backButton.onClick(onBack);
    backButton.show();
    return () => {
      backButton.offClick(onBack);
      backButton.hide();
    };
  }

  backButton.hide();
  return () => {};
}

export function hapticSelection(): void {
  const tg = getTg();
  if (!tg || !isInsideTelegram()) return;
  try {
    tg.HapticFeedback?.selectionChanged();
  } catch {
    // ignore
  }
}

export function hapticLight(): void {
  const tg = getTg();
  if (!tg || !isInsideTelegram()) return;
  try {
    tg.HapticFeedback?.impactOccurred('light');
  } catch {
    // ignore
  }
}

export function hapticSuccess(): void {
  const tg = getTg();
  if (!tg || !isInsideTelegram()) return;
  try {
    tg.HapticFeedback?.notificationOccurred('success');
  } catch {
    // ignore
  }
}

export function getInitialDeepLinkGroup(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const queryGroup = params.get('group');
    if (queryGroup && queryGroup.trim().length > 0) {
      return decodeURIComponent(queryGroup.trim());
    }
  } catch {
    // ignore
  }

  const tg = getTg();
  const startParam = tg?.initDataUnsafe?.start_param;
  if (startParam && startParam.startsWith('group_')) {
    const extracted = startParam.slice('group_'.length).trim();
    if (extracted.length > 0) {
      return extracted;
    }
  }

  return null;
}

export async function loadSavedGroupName(): Promise<string | null> {
  try {
    const localVal = window.localStorage.getItem(SELECTED_GROUP_KEY);
    if (localVal && localVal.trim().length > 0) {
      return localVal.trim();
    }
  } catch {
    // ignore
  }

  const tg = getTg();
  if (
    tg &&
    isInsideTelegram() &&
    tg.CloudStorage &&
    isVersionSupported(tg, '6.9')
  ) {
    return new Promise((resolve) => {
      const timeout = window.setTimeout(() => resolve(null), 1500);
      try {
        tg.CloudStorage?.getItem(SELECTED_GROUP_KEY, (err, value) => {
          window.clearTimeout(timeout);
          if (!err && value && value.trim().length > 0) {
            resolve(value.trim());
          } else {
            resolve(null);
          }
        });
      } catch {
        window.clearTimeout(timeout);
        resolve(null);
      }
    });
  }

  return null;
}

export async function saveGroupName(name: string): Promise<void> {
  const clean = name.trim();
  try {
    window.localStorage.setItem(SELECTED_GROUP_KEY, clean);
  } catch {
    // ignore
  }

  const tg = getTg();
  if (
    tg &&
    isInsideTelegram() &&
    tg.CloudStorage &&
    isVersionSupported(tg, '6.9')
  ) {
    try {
      tg.CloudStorage.setItem(SELECTED_GROUP_KEY, clean);
    } catch {
      // ignore
    }
  }
}

export function loadRecentGroups(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_GROUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function pushRecentGroup(name: string): string[] {
  const clean = name.trim();
  const prev = loadRecentGroups();
  const next = [
    clean,
    ...prev.filter((g) => g.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, 4);
  try {
    window.localStorage.setItem(RECENT_GROUPS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function openExternalUrl(url: string): void {
  const tg = getTg();
  if (tg && isInsideTelegram() && typeof tg.openLink === 'function') {
    tg.openLink(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
