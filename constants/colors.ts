export const colors = {
  bgPrimary: '#F6F6F2', // Off-white cream background
  cardSurface: '#FFFFFF', // Pure white cards
  cardAlt: '#FFFFFF', // Secondary cards also white
  accentGreen: '#00C853', // Vibrant green from screenshot
  accentOrange: '#F59E0B', 
  textPrimary: '#1F2937', // Near black
  textSecondary: '#6B7280', // Gray text
  border: '#E5E7EB', // Very subtle light gray border
  error: '#EF4444',
  blue: '#3B82F6',
} as const;

export type ColorKey = keyof typeof colors;
