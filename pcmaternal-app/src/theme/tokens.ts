export const COLORS = {
  // Core brand colors (Section 3 of specification)
  primary: '#17224d',
  primaryPressed: '#1f2e66',
  secondary: '#4b7c94',
  secondaryPressed: '#3d687d',

  // Chrome & surfaces
  chromeBg: '#f6f8fe',
  chromeBorder: '#e5e9f5',
  chromeDivider: '#d8dfee',
  surfaceBg: '#f4f6fd',
  badgeBg: '#eef1fa',
  cardBg: '#ffffff',
  inputBorder: '#d5dceb',

  // Typography
  textPrimary: '#17224d',
  textMuted: '#66718e',
  textSubtle: '#6b7694',
  textPlaceholder: '#8c96b0',

  // Patient Auth diagonal mesh gradient stops
  authGradient: ['#2e4869', '#8fb1c4', '#c7e4e7', '#edeff4'] as const,

  // Calm status accents (no flashing red hijacks)
  amberBg: '#fffbeb',
  amberBorder: '#fcd34d',
  amberText: '#92400e',
  amberButton: '#d97706',

  emeraldBg: '#ecfdf5',
  emeraldBorder: '#a7f3d0',
  emeraldText: '#065f46',

  urgentSoftBg: '#fef2f2',
  urgentSoftText: '#991b1b',
} as const;

export const RADII = {
  card: 20,
  listItem: 16,
  panel: 12,
  input: 8,
  badge: 6,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: '#17224d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  modal: {
    shadowColor: '#17224d',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;
