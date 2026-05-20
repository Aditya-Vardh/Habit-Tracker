export type ThemePreference = 'dark' | 'light' | 'system';

const STORAGE_KEY = 'habitflow:theme';

export function getSystemTheme(): 'dark' | 'light' {
  try {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'dark';
  }
}

export function applyTheme(pref: ThemePreference) {
  try {
    const root = document.documentElement;
    const resolved = pref === 'system' ? getSystemTheme() : pref;

    // Light mode in this app is controlled by `.light-mode` (see `src/index.css`)
    if (resolved === 'light') root.classList.add('light-mode');
    else root.classList.remove('light-mode');

    // Keep Tailwind's `.dark` available for any `dark:` utilities (safe no-op if unused)
    if (resolved === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  } catch {
    // ignore (no document)
  }
}

export function getStoredTheme(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'dark' || raw === 'light' || raw === 'system') return raw;
  } catch {
    // ignore
  }
  return 'dark';
}

export function setStoredTheme(pref: ThemePreference) {
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // ignore
  }
}

