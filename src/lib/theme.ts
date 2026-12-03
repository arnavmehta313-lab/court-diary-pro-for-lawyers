// Appearance themes. Colours live in index.css; this only switches data-theme on <html>.
export type ThemeId = 'warm' | 'paper' | 'navy';

export const THEMES: { id: ThemeId; name: string; note: string; swatch: [string, string, string, string] }[] = [
  { id: 'warm', name: 'Warm Dark', note: 'Charcoal, cream text, brass and green', swatch: ['#141310', '#1C1B18', '#CFA855', '#3D8160'] },
  { id: 'paper', name: 'Light Paper', note: 'Cream pages, ink text, navy and gold', swatch: ['#F3EEE4', '#FCFAF5', '#B98C33', '#213E72'] },
  { id: 'navy', name: 'Navy & Gold', note: 'Deep navy, white text, gold actions', swatch: ['#0B1222', '#111A2F', '#D4AF52', '#F4F6FA'] },
];

const KEY = 'cdp_theme_v1';

export function getTheme(): ThemeId {
  try {
    const t = localStorage.getItem(KEY) as ThemeId | null;
    return t && THEMES.some((x) => x.id === t) ? t : 'warm';
  } catch {
    return 'warm';
  }
}

export function applyTheme(t: ThemeId = getTheme()) {
  const root = document.documentElement;
  if (t === 'warm') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEMES.find((x) => x.id === t)!.swatch[0]);
}

export function setTheme(t: ThemeId) {
  try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
  applyTheme(t);
  window.dispatchEvent(new CustomEvent('cdp-theme-changed', { detail: t }));
}

export function nextTheme(t: ThemeId): ThemeId {
  const i = THEMES.findIndex((x) => x.id === t);
  return THEMES[(i + 1) % THEMES.length].id;
}
