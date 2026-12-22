import { useSyncExternalStore } from 'react';

const KEY = 'dietia_theme';
type Theme = 'clair' | 'sombre';
const system = matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

const chosen = (): Theme | null => {
  const value = localStorage.getItem(KEY);
  // L'ancienne version écrivait « light » et « dark ».
  return value === 'sombre' || value === 'dark' ? 'sombre' : value === 'clair' || value === 'light' ? 'clair' : null;
};
const theme = (): Theme => chosen() ?? (system.matches ? 'sombre' : 'clair');

/** À appeler avant le premier affichage, pour ne pas éblouir. */
export function applyTheme(): void {
  document.documentElement.dataset.theme = theme();
  for (const listener of listeners) listener();
}
export function toggleTheme(): void {
  localStorage.setItem(KEY, theme() === 'sombre' ? 'clair' : 'sombre');
  applyTheme();
}
system.addEventListener('change', applyTheme);

export const useTheme = (): Theme =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, theme);
