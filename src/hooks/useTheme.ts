import { useEffect, useState } from 'react';
import {
  applyTelegramThemeVars,
  initTelegramWebApp,
  isInsideTelegram,
  type TelegramColorScheme,
} from '../services/telegram';

const THEME_STORAGE_KEY = 'ktgs_theme';

function getInitialTheme(): TelegramColorScheme {
  if (isInsideTelegram()) {
    const tgScheme = window.Telegram?.WebApp?.colorScheme;
    if (tgScheme === 'dark' || tgScheme === 'light') {
      return tgScheme;
    }
  }

  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore
  }

  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }

  return 'light';
}

export function useTheme() {
  const [theme, setTheme] = useState<TelegramColorScheme>(() =>
    getInitialTheme(),
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    applyTelegramThemeVars(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const cleanup = initTelegramWebApp((tgScheme) => {
      setTheme(tgScheme);
    });
    return cleanup;
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return {
    theme,
    setTheme,
    toggleTheme,
    isTelegram: isInsideTelegram(),
  };
}
