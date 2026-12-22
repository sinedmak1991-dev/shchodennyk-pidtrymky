export type ThemeMode = 'light' | 'dark';

export type AccentKey = 'sage' | 'indigo' | 'ocean' | 'amber' | 'lavender';

export type FontKey = 'onest' | 'manrope' | 'geologica';

export type ScaleKey = 90 | 100 | 110 | 125;

export const THEME_STORAGE_KEY = 'inclusive_journal_theme';
export const ACCENT_STORAGE_KEY = 'support_diary_accent';
export const FONT_STORAGE_KEY = 'app_font';
export const SCALE_STORAGE_KEY = 'app_scale';

export const DEFAULT_ACCENT: AccentKey = 'indigo';
export const DEFAULT_FONT: FontKey = 'onest';
export const DEFAULT_SCALE: ScaleKey = 100;

export interface AccentOption {
  key: AccentKey;
  label: string;
  swatch: string;
}

export interface FontOption {
  key: FontKey;
  label: string;
  family: string;
}

export interface ScaleOption {
  key: ScaleKey;
  label: string;
  rootFontSizePx: number;
}

export const ACCENT_OPTIONS: readonly AccentOption[] = [
  { key: 'sage', label: 'Шавлія', swatch: '#4A7C59' },
  { key: 'indigo', label: 'Індиго', swatch: '#4F46E5' },
  { key: 'ocean', label: 'Океан', swatch: '#0284C7' },
  { key: 'amber', label: 'Бурштин', swatch: '#D97706' },
  { key: 'lavender', label: 'Лаванда', swatch: '#6D5BD0' },
] as const;

export const FONT_OPTIONS: readonly FontOption[] = [
  {
    key: 'onest',
    label: 'Onest',
    family: "'Onest', system-ui, -apple-system, sans-serif",
  },
  {
    key: 'manrope',
    label: 'Manrope',
    family: "'Manrope', system-ui, -apple-system, sans-serif",
  },
  {
    key: 'geologica',
    label: 'Geologica',
    family: "'Geologica', system-ui, -apple-system, sans-serif",
  },
] as const;

export const SCALE_OPTIONS: readonly ScaleOption[] = [
  { key: 90, label: '90%', rootFontSizePx: 14.4 },
  { key: 100, label: '100%', rootFontSizePx: 16 },
  { key: 110, label: '110%', rootFontSizePx: 17.6 },
  { key: 125, label: '125%', rootFontSizePx: 20 },
] as const;

export function isValidAccent(value: string | null): value is AccentKey {
  return (
    value === 'sage' ||
    value === 'indigo' ||
    value === 'ocean' ||
    value === 'amber' ||
    value === 'lavender'
  );
}

export function isValidFont(value: string | null): value is FontKey {
  return value === 'onest' || value === 'manrope' || value === 'geologica';
}

export function isValidScale(value: number): value is ScaleKey {
  return value === 90 || value === 100 || value === 110 || value === 125;
}

export function loadStoredThemeMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function loadStoredAccent(): AccentKey {
  try {
    const stored = window.localStorage.getItem(ACCENT_STORAGE_KEY);
    if (isValidAccent(stored)) return stored;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_ACCENT;
}

export function loadStoredFont(): FontKey {
  try {
    const stored = window.localStorage.getItem(FONT_STORAGE_KEY);
    if (isValidFont(stored)) return stored;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_FONT;
}

export function loadStoredScale(): ScaleKey {
  try {
    const raw = window.localStorage.getItem(SCALE_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : NaN;
    if (isValidScale(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SCALE;
}

export function applyThemeToDocument(
  mode: ThemeMode,
  accent: AccentKey,
  font: FontKey,
  scale: ScaleKey = DEFAULT_SCALE
): void {
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.dataset.accent = accent;
  root.dataset.font = font;
  root.dataset.scale = String(scale);
  root.style.fontSize = `${(16 * scale) / 100}px`;
  root.classList.toggle('dark', mode === 'dark');

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    const accentSwatch = ACCENT_OPTIONS.find((opt) => opt.key === accent)?.swatch || '#4F46E5';
    themeColorMeta.content = mode === 'dark' ? '#0f172a' : accentSwatch;
  }
}
