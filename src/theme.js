// ─── Color palette ───────────────────────────────────────────
export const colors = {
  // Backgrounds
  bg:       '#0F0F13',
  surface:  '#1A1A22',
  surface2: '#222230',
  surface3: '#2C2C3E',

  // Borders
  border:      '#272736',
  borderLight: '#363650',

  // Text
  text:  '#F0F0F8',
  text2: '#8888A8',
  text3: '#484868',

  // Brand (purple — Obsidian)
  primary:    '#7C3AED',
  primaryLight: '#A78BFA',
  primaryDim: 'rgba(124,58,237,0.15)',

  // Priority
  urgent: '#F43F5E',
  high:   '#FB923C',
  normal: '#60A5FA',
  low:    '#52525B',
  done:   '#34D399',

  // Priority dim backgrounds
  urgentDim: 'rgba(244,63,94,0.12)',
  highDim:   'rgba(251,146,60,0.12)',
  normalDim: 'rgba(96,165,250,0.12)',
  lowDim:    'rgba(82,82,91,0.12)',
  doneDim:   'rgba(52,211,153,0.12)',
};

// Priority → color mappings
export const PRIORITY_COLORS = {
  urgent: colors.urgent,
  high:   colors.high,
  normal: colors.normal,
  medium: colors.normal,
  low:    colors.low,
};

export const PRIORITY_DIM = {
  urgent: colors.urgentDim,
  high:   colors.highDim,
  normal: colors.normalDim,
  medium: colors.normalDim,
  low:    colors.lowDim,
};

export const PRIORITY_LABELS = {
  urgent: '🔺 Urgent',
  high:   '⏫ High',
  normal: 'Normal',
  medium: '🔼 Med',
  low:    '🔽 Low',
};

// ─── Spacing ──────────────────────────────────────────────────
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 36,
};

// ─── Border radius ────────────────────────────────────────────
export const radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  full: 999,
};

// ─── Typography ───────────────────────────────────────────────
export const fontSize = {
  xs:   11,
  sm:   12,
  base: 14,
  md:   16,
  lg:   18,
  xl:   22,
  xxl:  28,
};
