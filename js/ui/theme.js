import { loadState, updateState } from './storage.js';

const media = () => window.matchMedia('(prefers-color-scheme: dark)');

export function resolveTheme() {
  const saved = loadState().theme;
  if (saved === 'light' || saved === 'dark') return saved;
  return media().matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const button = document.querySelector('[data-theme-toggle]');
  if (button) {
    const next = theme === 'dark' ? 'claro' : 'escuro';
    button.setAttribute('aria-label', `Ativar tema ${next}`);
    button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    button.title = `Ativar tema ${next}`;
    const label = button.querySelector('[data-theme-label]');
    if (label) label.textContent = theme === 'dark' ? 'Tema claro' : 'Tema escuro';
  }
}

export function initTheme() {
  const theme = resolveTheme();
  applyTheme(theme);
  const button = document.querySelector('[data-theme-toggle]');
  button?.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    updateState({ theme: next });
    applyTheme(next);
  });
  media().addEventListener?.('change', (event) => {
    if (!loadState().theme) applyTheme(event.matches ? 'dark' : 'light');
  });
  return theme;
}
