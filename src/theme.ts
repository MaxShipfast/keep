// Light theme ("Clear blue"): soft white ground, white cards, Keep blue, orange flame for streaks.
export const colors = {
  ground: '#F5F7FB',
  surface: '#FFFFFF',
  surface2: '#EFF2F8',
  line: 'rgba(16,24,40,0.08)',
  lineStrong: 'rgba(16,24,40,0.14)',
  // Empty part of rings, bars, progress segments and page dots.
  track: 'rgba(16,24,40,0.08)',
  text: '#101828',
  text2: '#475467',
  text3: '#667085',
  blue: '#2F63EE',
  // Blue for icons and text sitting on a blue tint.
  blueText: '#2453D6',
  blueSoft: '#E8EEFF',
  green: '#0B8A57',
  greenSoft: '#E2F5EC',
  amber: '#A85A00',
  flame: '#E06A10',
  flameDeep: '#C2410C',
  flameSoft: '#FFF1E4',
  bronze: '#C27434',
  silver: '#8C9AB0',
  gold: '#D9A400',
  red: '#D93D3D',
  // The camera stays dark whatever the app theme.
  camera: '#05070B',
};

export const gradients = {
  cta: ['#4A7BFA', '#2F63EE'] as const,
  ring: ['#8FB0FF', '#2F63EE'] as const,
  flame: ['#FFB65C', '#FF6B35'] as const,
};

export const radius = { card: 16, chip: 12, pill: 100 };

export const font = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
};
