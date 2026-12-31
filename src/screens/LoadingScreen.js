import React from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import theme from '../theme/theme';

const { colors, spacing, borderRadius, typography, shadows } = theme;

export default function LoadingScreen({
  message = 'Restoring your session...',
}) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.container} accessibilityLabel="Loading MovingMate">
        {/* Decorative ambient glow circles */}
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        {/* Brand Logo Mark */}
        <View style={styles.logoCard}>
          <View style={styles.logoRoof} />
          <View style={styles.logoHouseBody}>
            <View style={styles.logoDoor} />
          </View>
        </View>

        <Text style={styles.brandName}>MovingMate</Text>
        <Text style={styles.tagline}>Move smarter, settle in calmer.</Text>

        {/* Status Indicator */}
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.statusText}>{message}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    overflow: 'hidden',
    position: 'relative',
  },
  glowTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: borderRadius.round,
    backgroundColor: colors.primarySoft,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -90,
    left: -70,
    width: 260,
    height: 260,
    borderRadius: borderRadius.round,
    backgroundColor: colors.secondarySoft,
  },
  logoCard: {
    width: 76,
    height: 76,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  logoRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 19,
    borderRightWidth: 19,
    borderBottomWidth: 15,
    borderLeftColor: colors.transparent,
    borderRightColor: colors.transparent,
    borderBottomColor: colors.white,
    marginBottom: -1,
  },
  logoHouseBody: {
    width: 26,
    height: 19,
    backgroundColor: colors.white,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  logoDoor: {
    width: 8,
    height: 11,
    backgroundColor: colors.secondary,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  brandName: {
    ...typography.h1,
    color: colors.primaryDark,
    marginBottom: spacing.xs,
  },
  tagline: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.pill,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    ...shadows.xs,
  },
  statusText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
    marginLeft: spacing.sm + 2,
  },
});
