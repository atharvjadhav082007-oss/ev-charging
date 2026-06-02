export const colors = {
  bgPrimary: '#0A0E1A',
  cardSurface: '#111827',
  cardAlt: '#1A2035',
  accentGreen: '#00FF88',
  accentOrange: '#FF6B00',
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  border: '#2D3748',
  error: '#FF0000',
  blue: '#3B82F6',
} as const;

export type ColorKey = keyof typeof colors;
