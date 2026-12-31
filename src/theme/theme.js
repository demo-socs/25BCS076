/**
 * MovingMate Design System & Theme Tokens
 * Palette: Modern, calming home-relocation theme inspired by
 * eucalyptus sage, warm linen, soft terracotta, and sunlit honey.
 */

export const colors = {
  // Brand — Calming Sage / Eucalyptus Teal
  primary: '#2E6F65',
  primaryLight: '#4D9186',
  primaryDark: '#1F4F48',
  primarySoft: '#E8F3F1',
  primaryMuted: '#CFE3DF',

  // Secondary — Warm Home Terracotta
  secondary: '#C97B5A',
  secondaryLight: '#DF9D80',
  secondaryDark: '#A45E41',
  secondarySoft: '#FAF0EB',

  // Accent — Sunlit Honey
  accent: '#D9A441',
  accentLight: '#E8BF6E',
  accentDark: '#B38226',
  accentSoft: '#FCF6E8',

  // Neutrals — Warm Linen & Soft Slate
  background: '#F8F7F4',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EFEA',
  surfaceElevated: '#FFFFFF',
  card: '#FFFFFF',
  border: '#E5E1D8',
  borderStrong: '#CFC9BC',
  divider: '#ECE9E2',
  white: '#FFFFFF',
  black: '#141B1A',

  // Text
  textPrimary: '#1E2A28',
  textSecondary: '#556461',
  textMuted: '#7B8885',
  textDisabled: '#A3AEAB',
  textInverse: '#FFFFFF',
  textLink: '#2E6F65',

  // Semantic / Status
  success: '#2F855A',
  successSoft: '#E9F5EE',
  warning: '#C27D24',
  warningSoft: '#FDF4E5',
  error: '#C24B4B',
  errorSoft: '#FBECEC',
  info: '#3B6E9C',
  infoSoft: '#EBF2F8',

  // Relocation Workflow Categories
  categories: {
    packing: '#5C7A89',
    packingSoft: '#EDF2F4',
    movingDay: '#2E6F65',
    movingDaySoft: '#E8F3F1',
    utilities: '#C28B2C',
    utilitiesSoft: '#FCF5E6',
    essentials: '#C97B5A',
    essentialsSoft: '#FAF0EB',
    documents: '#6C6F93',
    documentsSoft: '#F0F0F6',
    completed: '#2F855A',
    completedSoft: '#E9F5EE',
  },

  // Utility
  overlay: 'rgba(30, 42, 40, 0.45)',
  shadow: '#1E2A28',
  transparent: 'transparent',
};

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  section: 56,
};

export const borderRadius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
  round: 9999,
};

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export const fontSizes = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
  display: 36,
};

export const lineHeights = {
  xs: 15,
  sm: 18,
  base: 22,
  md: 24,
  lg: 26,
  xl: 28,
  xxl: 32,
  xxxl: 38,
  display: 44,
};

export const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
  },
  fontSize: fontSizes,
  fontWeight: fontWeights,
  lineHeight: lineHeights,
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.3,
    wider: 0.8,
  },

  // Pre-composed text styles
  display: {
    fontSize: fontSizes.display,
    lineHeight: lineHeights.display,
    fontWeight: fontWeights.bold,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  h1: {
    fontSize: fontSizes.xxxl,
    lineHeight: lineHeights.xxxl,
    fontWeight: fontWeights.bold,
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  h2: {
    fontSize: fontSizes.xxl,
    lineHeight: lineHeights.xxl,
    fontWeight: fontWeights.semibold,
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  h3: {
    fontSize: fontSizes.xl,
    lineHeight: lineHeights.xl,
    fontWeight: fontWeights.semibold,
    color: colors.textPrimary,
  },
  title: {
    fontSize: fontSizes.lg,
    lineHeight: lineHeights.lg,
    fontWeight: fontWeights.semibold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: fontSizes.md,
    lineHeight: lineHeights.md,
    fontWeight: fontWeights.medium,
    color: colors.textSecondary,
  },
  body: {
    fontSize: fontSizes.base,
    lineHeight: lineHeights.base,
    fontWeight: fontWeights.regular,
    color: colors.textPrimary,
  },
  bodyMedium: {
    fontSize: fontSizes.base,
    lineHeight: lineHeights.base,
    fontWeight: fontWeights.medium,
    color: colors.textPrimary,
  },
  bodySmall: {
    fontSize: fontSizes.sm,
    lineHeight: lineHeights.sm,
    fontWeight: fontWeights.regular,
    color: colors.textSecondary,
  },
  caption: {
    fontSize: fontSizes.xs,
    lineHeight: lineHeights.xs,
    fontWeight: fontWeights.medium,
    letterSpacing: 0.2,
    color: colors.textMuted,
  },
  label: {
    fontSize: fontSizes.sm,
    lineHeight: lineHeights.sm,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.2,
    color: colors.textSecondary,
  },
  overline: {
    fontSize: fontSizes.xs,
    lineHeight: lineHeights.xs,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  button: {
    fontSize: fontSizes.base,
    lineHeight: 20,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.2,
  },
};

export const shadows = {
  none: {
    shadowColor: colors.transparent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const cardStyles = {
  base: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  elevated: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 0,
    ...shadows.md,
  },
  flat: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.divider,
    ...shadows.none,
  },
  outlined: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    ...shadows.none,
  },
  primaryTint: {
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
    ...shadows.none,
  },
  warmTint: {
    backgroundColor: colors.secondarySoft,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: '#EAD6CC',
    ...shadows.none,
  },
  compact: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.xs,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    ...shadows.md,
  },
};

export const buttonStyles = {
  base: {
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  primary: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    ...shadows.xs,
  },
  secondary: {
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  outline: {
    backgroundColor: colors.transparent,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  ghost: {
    backgroundColor: colors.transparent,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  danger: {
    backgroundColor: colors.error,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
};

export const inputStyles = {
  base: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    fontSize: fontSizes.base,
    color: colors.textPrimary,
    minHeight: 48,
  },
  focused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  error: {
    borderColor: colors.error,
    backgroundColor: colors.errorSoft,
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
};

export const badgeStyles = {
  base: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.pill,
    alignSelf: 'flex-start',
  },
  primary: {
    backgroundColor: colors.primarySoft,
  },
  secondary: {
    backgroundColor: colors.secondarySoft,
  },
  success: {
    backgroundColor: colors.successSoft,
  },
  warning: {
    backgroundColor: colors.warningSoft,
  },
  error: {
    backgroundColor: colors.errorSoft,
  },
  info: {
    backgroundColor: colors.infoSoft,
  },
};

export const layout = {
  screenPadding: spacing.base,
  cardGap: spacing.md,
  sectionGap: spacing.xl,
  headerHeight: 56,
  tabBarHeight: 64,
  maxContentWidth: 640,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
};

export const opacity = {
  disabled: 0.45,
  muted: 0.65,
  subtle: 0.8,
  pressed: 0.85,
  opaque: 1,
};

export const zIndex = {
  base: 0,
  card: 1,
  sticky: 10,
  header: 20,
  dropdown: 30,
  modal: 40,
  toast: 50,
};

export const animation = {
  fast: 150,
  normal: 250,
  slow: 400,
};

export const tokens = {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  buttonStyles,
  inputStyles,
  badgeStyles,
  layout,
  opacity,
  zIndex,
  animation,
};

export const theme = {
  name: 'MovingMate',
  ...tokens,
};

export default theme;
