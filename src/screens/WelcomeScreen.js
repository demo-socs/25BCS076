import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  buttonStyles,
  badgeStyles,
  layout,
  opacity,
} = theme;

/**
 * Pure React Native geometric brand mark (home roof + moving box).
 * Zero external icon/SVG dependencies required.
 */
function MovingMateLogoMark() {
  return (
    <View style={styles.logoMark}>
      <View style={styles.logoRoof} />
      <View style={styles.logoHouseBody}>
        <View style={styles.logoDoor} />
      </View>
    </View>
  );
}

/**
 * Pure React Native calming home-relocation illustration:
 * sunlit sky, clouds, new sage-and-linen home, stacked moving boxes,
 * potted plant, and a subtle road/path leading home.
 */
function MovingIllustration() {
  return (
    <View style={styles.illustrationCard} accessibilityLabel="Moving home illustration">
      {/* Sun & Clouds */}
      <View style={styles.sunOuter}>
        <View style={styles.sunInner} />
      </View>
      <View style={styles.cloudLeft}>
        <View style={styles.cloudBumpLarge} />
        <View style={styles.cloudBumpSmall} />
      </View>
      <View style={styles.cloudRight}>
        <View style={[styles.cloudBumpSmall, styles.cloudRightBump]} />
      </View>

      {/* Rolling soft hills */}
      <View style={styles.hillBack} />
      <View style={styles.hillFront} />

      {/* Main scene row */}
      <View style={styles.sceneGround}>
        {/* Cozy New Home */}
        <View style={styles.houseWrap}>
          {/* Chimney */}
          <View style={styles.chimney} />
          {/* Roof */}
          <View style={styles.roofTriangle} />
          <View style={styles.roofEave} />
          {/* House Walls */}
          <View style={styles.houseWalls}>
            <View style={styles.windowsRow}>
              <View style={styles.window}>
                <View style={styles.windowCrossH} />
                <View style={styles.windowCrossV} />
              </View>
              <View style={styles.window}>
                <View style={styles.windowCrossH} />
                <View style={styles.windowCrossV} />
              </View>
            </View>
            <View style={styles.doorWrap}>
              <View style={styles.doorArch}>
                <View style={styles.doorKnob} />
              </View>
            </View>
          </View>
        </View>

        {/* Potted Plant */}
        <View style={styles.plantWrap}>
          <View style={styles.leafLeft} />
          <View style={styles.leafCenter} />
          <View style={styles.leafRight} />
          <View style={styles.pot} />
        </View>

        {/* Stacked Moving Boxes */}
        <View style={styles.boxesWrap}>
          <View style={styles.boxTop}>
            <View style={styles.boxTape} />
            <View style={styles.boxLabel} />
          </View>
          <View style={styles.boxBottomRow}>
            <View style={styles.boxLarge}>
              <View style={styles.boxTape} />
              <View style={styles.boxArrows} />
            </View>
            <View style={styles.boxSmall}>
              <View style={styles.boxTapeSmall} />
            </View>
          </View>
        </View>
      </View>

      {/* Ground baseline */}
      <View style={styles.groundPath} />
    </View>
  );
}

const HIGHLIGHTS = ['Smart Checklists', 'Box Labels', 'Moving Day Guide'];

export default function WelcomeScreen({
  navigation,
  onLoginPress,
  onRegisterPress,
}) {
  const handleLogin = () => {
    if (onLoginPress) {
      onLoginPress();
    } else if (navigation?.navigate) {
      navigation.navigate('Login');
    }
  };

  const handleRegister = () => {
    if (onRegisterPress) {
      onRegisterPress();
    } else if (navigation?.navigate) {
      navigation.navigate('Register');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Top Branding Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <MovingMateLogoMark />
            <View>
              <Text style={styles.brandName}>MovingMate</Text>
              <Text style={styles.brandSub}>YOUR RELOCATION COMPANION</Text>
            </View>
          </View>
          <View style={styles.betaBadge}>
            <Text style={styles.betaBadgeText}>Home Ready</Text>
          </View>
        </View>

        {/* Moving Illustration */}
        <View style={styles.illustrationSection}>
          <MovingIllustration />
        </View>

        {/* Tagline & Intro Copy */}
        <View style={styles.copySection}>
          <Text style={styles.overline}>STRESS-FREE RELOCATION</Text>
          <Text style={styles.headline}>
            Move smarter,{'\n'}settle in calmer.
          </Text>
          <Text style={styles.tagline}>
            Organize every box, room checklist, utility switch, and moving-day
            milestone in one peaceful space.
          </Text>

          {/* Subtle Feature Pills */}
          <View style={styles.pillsRow}>
            {HIGHLIGHTS.map((item) => (
              <View key={item} style={styles.pill}>
                <View style={styles.pillDot} />
                <Text style={styles.pillText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.registerButton}
            activeOpacity={opacity.pressed}
            onPress={handleRegister}
            accessibilityRole="button"
            accessibilityLabel="Register for MovingMate"
          >
            <Text style={styles.registerButtonText}>Register</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginButton}
            activeOpacity={opacity.pressed}
            onPress={handleLogin}
            accessibilityRole="button"
            accessibilityLabel="Login to MovingMate"
          >
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>

          <Text style={styles.footerNote}>
            Built to make moving day feel like coming home.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.base,
    paddingBottom: spacing.xl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },

  // Header Branding
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoMark: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    ...shadows.xs,
  },
  logoRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 11,
    borderRightWidth: 11,
    borderBottomWidth: 9,
    borderLeftColor: colors.transparent,
    borderRightColor: colors.transparent,
    borderBottomColor: colors.white,
    marginBottom: -1,
  },
  logoHouseBody: {
    width: 16,
    height: 12,
    backgroundColor: colors.white,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  logoDoor: {
    width: 5,
    height: 7,
    backgroundColor: colors.secondary,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  brandName: {
    ...typography.title,
    color: colors.primaryDark,
    letterSpacing: -0.2,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: typography.fontWeight.semibold,
    letterSpacing: 0.9,
    color: colors.textMuted,
    marginTop: 1,
  },
  betaBadge: {
    ...badgeStyles.base,
    ...badgeStyles.primary,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
  },
  betaBadgeText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },

  // Illustration
  illustrationSection: {
    marginBottom: spacing.xl,
  },
  illustrationCard: {
    ...cardStyles.elevated,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
    borderRadius: borderRadius.xl,
    height: 256,
    padding: 0,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  sunOuter: {
    position: 'absolute',
    top: 24,
    right: 32,
    width: 56,
    height: 56,
    borderRadius: borderRadius.round,
    backgroundColor: 'rgba(217, 164, 65, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunInner: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.round,
    backgroundColor: colors.accentLight,
  },
  cloudLeft: {
    position: 'absolute',
    top: 38,
    left: 28,
    width: 64,
    height: 18,
    borderRadius: borderRadius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  cloudBumpLarge: {
    position: 'absolute',
    bottom: 6,
    left: 12,
    width: 24,
    height: 24,
    borderRadius: borderRadius.round,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  cloudBumpSmall: {
    position: 'absolute',
    bottom: 5,
    right: 12,
    width: 18,
    height: 18,
    borderRadius: borderRadius.round,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  cloudRight: {
    position: 'absolute',
    top: 76,
    right: 88,
    width: 42,
    height: 12,
    borderRadius: borderRadius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  cloudRightBump: {
    bottom: 4,
    right: 10,
    width: 16,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  hillBack: {
    position: 'absolute',
    bottom: -44,
    left: -40,
    width: 290,
    height: 130,
    borderRadius: 150,
    backgroundColor: colors.primaryMuted,
  },
  hillFront: {
    position: 'absolute',
    bottom: -56,
    right: -50,
    width: 270,
    height: 120,
    borderRadius: 140,
    backgroundColor: '#D6E5DF',
  },
  sceneGround: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    zIndex: 2,
    marginBottom: 14,
  },

  // House
  houseWrap: {
    alignItems: 'center',
    marginRight: spacing.md,
    position: 'relative',
  },
  chimney: {
    position: 'absolute',
    top: 10,
    right: 20,
    width: 14,
    height: 28,
    backgroundColor: colors.secondaryDark,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    zIndex: 0,
  },
  roofTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 72,
    borderRightWidth: 72,
    borderBottomWidth: 52,
    borderLeftColor: colors.transparent,
    borderRightColor: colors.transparent,
    borderBottomColor: colors.primary,
    zIndex: 1,
  },
  roofEave: {
    width: 152,
    height: 8,
    backgroundColor: colors.primaryDark,
    borderRadius: borderRadius.xs,
    marginTop: -2,
    zIndex: 2,
  },
  houseWalls: {
    width: 128,
    height: 86,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    ...shadows.xs,
  },
  windowsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 88,
  },
  window: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.accentSoft,
    borderWidth: 2,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  windowCrossH: {
    position: 'absolute',
    width: '100%',
    height: 1.5,
    backgroundColor: colors.primaryLight,
  },
  windowCrossV: {
    position: 'absolute',
    height: '100%',
    width: 1.5,
    backgroundColor: colors.primaryLight,
  },
  doorWrap: {
    alignItems: 'center',
  },
  doorArch: {
    width: 28,
    height: 36,
    backgroundColor: colors.secondary,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 5,
  },
  doorKnob: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accentLight,
  },

  // Plant
  plantWrap: {
    alignItems: 'center',
    marginRight: spacing.md,
    position: 'relative',
  },
  leafCenter: {
    width: 14,
    height: 28,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    marginBottom: -4,
  },
  leafLeft: {
    position: 'absolute',
    top: 8,
    left: -8,
    width: 12,
    height: 20,
    borderRadius: 8,
    backgroundColor: colors.primary,
    transform: [{ rotate: '-28deg' }],
  },
  leafRight: {
    position: 'absolute',
    top: 8,
    right: -8,
    width: 12,
    height: 20,
    borderRadius: 8,
    backgroundColor: colors.primary,
    transform: [{ rotate: '28deg' }],
  },
  pot: {
    width: 22,
    height: 20,
    backgroundColor: colors.secondaryLight,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderTopWidth: 4,
    borderTopColor: colors.secondary,
  },

  // Moving Boxes
  boxesWrap: {
    alignItems: 'flex-start',
  },
  boxTop: {
    width: 46,
    height: 36,
    backgroundColor: '#E3B998',
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: '#CE9F7B',
    marginLeft: 10,
    marginBottom: -2,
    alignItems: 'center',
    position: 'relative',
    ...shadows.xs,
  },
  boxBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  boxLarge: {
    width: 62,
    height: 48,
    backgroundColor: '#D6A47E',
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: '#BE8B66',
    alignItems: 'center',
    position: 'relative',
  },
  boxSmall: {
    width: 30,
    height: 30,
    backgroundColor: '#C99672',
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: '#B5815D',
    marginLeft: -6,
    alignItems: 'center',
  },
  boxTape: {
    width: 12,
    height: 11,
    backgroundColor: 'rgba(255, 250, 240, 0.72)',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  boxTapeSmall: {
    width: 8,
    height: 8,
    backgroundColor: 'rgba(255, 250, 240, 0.72)',
  },
  boxLabel: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 16,
    height: 10,
    borderRadius: 2,
    backgroundColor: colors.surface,
  },
  boxArrows: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    width: 12,
    height: 8,
    borderTopWidth: 2,
    borderTopColor: 'rgba(122, 76, 48, 0.5)',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(122, 76, 48, 0.5)',
  },
  groundPath: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: '#C5DDD7',
    zIndex: 1,
  },

  // Copy Section
  copySection: {
    marginBottom: spacing.xl,
  },
  overline: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.sm,
  },
  headline: {
    ...typography.h1,
    fontSize: 32,
    lineHeight: 39,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  tagline: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 23,
    marginBottom: spacing.base,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: spacing.sm - 2,
  },
  pillText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },

  // Actions
  actionsSection: {
    gap: spacing.md,
  },
  registerButton: {
    ...buttonStyles.primary,
    minHeight: 54,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  registerButtonText: {
    ...typography.button,
    color: colors.textInverse,
    fontSize: typography.fontSize.md,
  },
  loginButton: {
    ...buttonStyles.outline,
    minHeight: 54,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surface,
  },
  loginButtonText: {
    ...typography.button,
    color: colors.primary,
    fontSize: typography.fontSize.md,
  },
  footerNote: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
