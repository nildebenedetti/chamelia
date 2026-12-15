/**
 * Client-side theme engine.
 *
 * A brand's `theme_config` is mapped to CSS custom properties on
 * `document.documentElement`. The same variables are mirrored onto Bootstrap 5
 * variables (`--bs-*`) so cards, links, focus rings and custom components all
 * follow the active brand without any extra fetching.
 */

const FALLBACK_THEME = {
  bg_app: '#121317',
  bg_surface: '#1B1D24',
  text_primary: '#F8FAFC',
  text_muted: '#9AA1B2',
  accent_primary: '#C4B5FD',
  camellia_flower: '#F9A8D4',
  border_subtle: '#2B2F3A',
  fonts: {
    font_body: 'Inter, sans-serif',
    font_display: '"Plus Jakarta Sans", sans-serif',
    font_mono: '"JetBrains Mono", monospace',
  },
  radii: {
    sm: '0.5rem',
    md: '0.85rem',
    lg: '1.25rem',
    pill: '999px',
  },
  shadows: {
    sm: '0 8px 24px rgba(0, 0, 0, 0.16)',
    md: '0 18px 45px rgba(0, 0, 0, 0.22)',
    lg: '0 28px 80px rgba(0, 0, 0, 0.28)',
  },
};

const TOKEN_TO_CSS_VAR = {
  bg_app: '--chamelia-bg-app',
  bg_surface: '--chamelia-bg-surface',
  text_primary: '--chamelia-text-primary',
  text_muted: '--chamelia-text-muted',
  accent_primary: '--chamelia-accent-primary',
  camellia_flower: '--chamelia-camellia-flower',
  border_subtle: '--chamelia-border-subtle',
};

const FONT_TO_CSS_VAR = {
  font_body: '--chamelia-font-body',
  font_display: '--chamelia-font-display',
  font_mono: '--chamelia-font-mono',
};

/**
 * The families loaded by `next/font` in app/layout.js. Theme values keep the
 * human-readable family name ("Inter, sans-serif"); this lookup swaps in the
 * self-hosted font variable so the brand font is actually rendered.
 */
const FONT_FAMILY_ALIASES = {
  inter: 'var(--font-inter)',
  'plus jakarta sans': 'var(--font-plus-jakarta)',
  'jetbrains mono': 'var(--font-jetbrains-mono)',
  outfit: 'var(--font-outfit)',
  'dm sans': 'var(--font-dm-sans)',
  'fira code': 'var(--font-fira-code)',
};

function resolveFontStack(value) {
  if (typeof value !== 'string') return value;

  const [first, ...rest] = value.split(',');
  const family = first.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
  const alias = FONT_FAMILY_ALIASES[family];

  if (!alias) return value;

  return [alias, ...rest.map((item) => item.trim())].join(', ');
}

/**
 * Optional design tokens supported by the theme engine. Brands can define them
 * as flat keys (`radius_md`) or as nested `radii` / `shadows` objects.
 */
const OPTIONAL_TOKEN_TO_CSS_VAR = {
  radius_sm: '--chamelia-radius-sm',
  radius_md: '--chamelia-radius-md',
  radius_lg: '--chamelia-radius-lg',
  radius_pill: '--chamelia-radius-pill',
  shadow_sm: '--chamelia-shadow-sm',
  shadow_md: '--chamelia-shadow-md',
  shadow_lg: '--chamelia-shadow-lg',
};

/**
 * Default accent treatment per mood. `mood_overrides` / `moods` on a brand's
 * theme_config always win, so a brand can supply its own palette for any mood.
 */
const MOOD_ACCENT_BLENDS = {
  neutral: null,
  proud: { token: 'camellia_flower', weight: 0.55 },
  wink: { token: 'camellia_flower', weight: 0.35 },
  curious: { token: 'text_primary', weight: 0.18 },
  grumpy: { color: '#EF4444', weight: 0.55 },
};

function parseHexColor(value) {
  if (typeof value !== 'string') return null;

  const hex = value.trim().replace(/^#/, '');

  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(hex)) return null;

  const normalized =
    hex.length === 3
      ? hex
          .split('')
          .map((char) => char + char)
          .join('')
      : hex;

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }) {
  const clamp = (channel) => Math.max(0, Math.min(255, Math.round(channel)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

export function mixHexColors(first, second, weight = 0.5) {
  const a = parseHexColor(first);
  const b = parseHexColor(second);

  if (!a || !b) return null;

  const ratio = Math.max(0, Math.min(1, weight));

  return toHex({
    r: a.r + (b.r - a.r) * ratio,
    g: a.g + (b.g - a.g) * ratio,
    b: a.b + (b.b - a.b) * ratio,
  });
}

function hexToRgbTriple(value) {
  const rgb = parseHexColor(value);
  return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : null;
}

function withAlpha(value, alpha) {
  const rgb = parseHexColor(value);
  if (!rgb) return null;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function getColorMode(theme) {
  const luminance = relativeLuminance(theme.bg_app);
  return luminance > 0.5 ? 'light' : 'dark';
}

function relativeLuminance(value) {
  const rgb = parseHexColor(value);
  if (!rgb) return 0;

  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastColor(value) {
  return relativeLuminance(value) > 0.45 ? '#0B1020' : '#FFFFFF';
}

/**
 * Resolve mood-specific token overrides.
 *
 * Priority:
 * 1. `theme_config.mood_overrides[mood]` or `theme_config.moods[mood]`;
 * 2. a derived accent blend based on the brand's own palette.
 */
export function getMoodOverrides(themeConfig = {}, mood = 'neutral') {
  const explicit =
    themeConfig?.mood_overrides?.[mood] ?? themeConfig?.moods?.[mood] ?? null;

  if (explicit && typeof explicit === 'object') {
    return explicit;
  }

  const rule = MOOD_ACCENT_BLENDS[mood];
  if (!rule) return {};

  const baseAccent = themeConfig?.accent_primary ?? FALLBACK_THEME.accent_primary;
  const blendColor =
    rule.color ?? themeConfig?.[rule.token] ?? FALLBACK_THEME[rule.token];
  const accent = mixHexColors(baseAccent, blendColor, rule.weight);

  return accent ? { accent_primary: accent } : {};
}

/**
 * Build the complete CSS variable map for a brand + mood without touching the
 * DOM. Exported so it can be unit tested or used for SSR previews.
 */
export function buildThemeVariables(themeConfig = {}, moodOverrides = {}) {
  const theme = {
    ...FALLBACK_THEME,
    ...(themeConfig ?? {}),
    ...(moodOverrides ?? {}),
    fonts: {
      ...FALLBACK_THEME.fonts,
      ...(themeConfig?.fonts ?? {}),
      ...(moodOverrides?.fonts ?? {}),
    },
    radii: {
      ...FALLBACK_THEME.radii,
      ...(themeConfig?.radii ?? {}),
      ...(moodOverrides?.radii ?? {}),
    },
    shadows: {
      ...FALLBACK_THEME.shadows,
      ...(themeConfig?.shadows ?? {}),
      ...(moodOverrides?.shadows ?? {}),
    },
  };

  const accentRgb = hexToRgbTriple(theme.accent_primary);
  const flowerRgb = hexToRgbTriple(theme.camellia_flower);
  const accentStrong =
    mixHexColors(theme.accent_primary, '#000000', 0.18) ?? theme.accent_primary;
  const raisedSurface =
    mixHexColors(theme.bg_surface, theme.accent_primary, 0.08) ?? theme.bg_surface;

  const variables = {
    '--chamelia-accent-strong': accentStrong,
    '--chamelia-accent-soft': withAlpha(theme.accent_primary, 0.16) ?? theme.accent_primary,
    '--chamelia-accent-contrast': getContrastColor(theme.accent_primary),
    '--chamelia-accent-glow': withAlpha(theme.accent_primary, 0.16) ?? theme.accent_primary,
    '--chamelia-accent-line': withAlpha(theme.accent_primary, 0.45) ?? theme.accent_primary,
    '--chamelia-flower-glow': withAlpha(theme.camellia_flower, 0.12) ?? theme.camellia_flower,
    '--chamelia-bg-raised': raisedSurface,
    '--chamelia-border-soft': withAlpha(theme.border_subtle, 0.6) ?? theme.border_subtle,
    '--chamelia-radius-sm': theme.radii.sm,
    '--chamelia-radius-md': theme.radii.md,
    '--chamelia-radius-lg': theme.radii.lg,
    '--chamelia-radius-pill': theme.radii.pill,
    '--chamelia-shadow-sm': theme.shadows.sm,
    '--chamelia-shadow-md': theme.shadows.md,
    '--chamelia-shadow-lg': theme.shadows.lg,
    '--bs-body-bg': theme.bg_app,
    '--bs-body-color': theme.text_primary,
    '--bs-emphasis-color': theme.text_primary,
    '--bs-heading-color': theme.text_primary,
    '--bs-secondary-color': theme.text_muted,
    '--bs-tertiary-color': theme.text_muted,
    '--bs-secondary-bg': theme.bg_surface,
    '--bs-tertiary-bg': theme.bg_surface,
    '--bs-card-bg': theme.bg_surface,
    '--bs-border-color': theme.border_subtle,
    '--bs-border-color-translucent': withAlpha(theme.border_subtle, 0.6) ?? theme.border_subtle,
    '--bs-border-radius': theme.radii.md,
    '--bs-border-radius-sm': theme.radii.sm,
    '--bs-border-radius-lg': theme.radii.lg,
    '--bs-border-radius-pill': theme.radii.pill,
    '--bs-box-shadow': theme.shadows.md,
    '--bs-box-shadow-sm': theme.shadows.sm,
    '--bs-box-shadow-lg': theme.shadows.lg,
    '--bs-primary': theme.accent_primary,
    '--bs-link-color': theme.accent_primary,
    '--bs-link-hover-color': accentStrong,
    '--bs-focus-ring-color': withAlpha(theme.accent_primary, 0.35) ?? theme.accent_primary,
    '--bs-body-font-family': resolveFontStack(theme.fonts.font_body),
  };

  if (accentRgb) {
    variables['--chamelia-accent-rgb'] = accentRgb;
    variables['--bs-primary-rgb'] = accentRgb;
    variables['--bs-link-color-rgb'] = accentRgb;
    variables['--bs-primary-bg-subtle'] = `rgba(${accentRgb}, 0.16)`;
    variables['--bs-primary-border-subtle'] = `rgba(${accentRgb}, 0.32)`;
  }

  if (flowerRgb) {
    variables['--chamelia-flower-rgb'] = flowerRgb;
  }

  for (const [token, cssVar] of Object.entries(TOKEN_TO_CSS_VAR)) {
    if (theme[token]) variables[cssVar] = theme[token];
  }

  for (const [token, cssVar] of Object.entries(FONT_TO_CSS_VAR)) {
    if (theme.fonts[token]) {
      variables[cssVar] = resolveFontStack(theme.fonts[token]);
    }
  }

  for (const [token, cssVar] of Object.entries(OPTIONAL_TOKEN_TO_CSS_VAR)) {
    const [group, key] = token.split('_');
    const groupKey = group === 'radius' ? 'radii' : `${group}s`;
    const value = theme[token] ?? theme[groupKey]?.[key];
    if (value) variables[cssVar] = value;
  }

  return variables;
}

/**
 * Apply a brand theme to the document root.
 *
 * @param {object} themeConfig  Sanitized `theme_config` from a brand.
 * @param {object} moodOverrides Optional partial token overrides for the mood.
 * @param {{ brandId?: string, mood?: string, mode?: 'base'|'brand' }} meta
 *   Optional data attributes used by CSS for mode-specific treatment.
 * @returns {Record<string, string>|null} Applied variables (null on the server).
 */
export function applyTheme(themeConfig = {}, moodOverrides = {}, meta = {}) {
  if (typeof document === 'undefined') return null;

  const root = document.documentElement;
  const variables = buildThemeVariables(themeConfig, moodOverrides);

  for (const [name, value] of Object.entries(variables)) {
    if (value === undefined || value === null || value === '') {
      root.style.removeProperty(name);
    } else {
      root.style.setProperty(name, value);
    }
  }

  const theme = {
    ...FALLBACK_THEME,
    ...(themeConfig ?? {}),
    ...(moodOverrides ?? {}),
  };

  root.setAttribute('data-bs-theme', getColorMode(theme));

  if (meta.brandId) root.dataset.brand = meta.brandId;
  if (meta.mood) root.dataset.mood = meta.mood;
  if (meta.mode) root.dataset.mode = meta.mode;

  return variables;
}
