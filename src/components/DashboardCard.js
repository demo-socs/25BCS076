import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  cardStyles,
  badgeStyles,
  opacity,
} = theme;

const VARIANT_MAP = {
  base: cardStyles.base,
  elevated: cardStyles.elevated,
  flat: cardStyles.flat,
  outlined: cardStyles.outlined,
  primaryTint: cardStyles.primaryTint,
  warmTint: cardStyles.warmTint,
  hero: cardStyles.hero,
};

export default function DashboardCard({
  variant = 'base',
  overline,
  title,
  subtitle,
  badgeText,
  badgeColor,
  badgeBackgroundColor,
  headerRight,
  onPress,
  style,
  children,
  accessibilityLabel,
}) {
  const isHero = variant === 'hero';
  const Container = onPress ? TouchableOpacity : View;
  const containerProps = onPress
    ? {
        onPress,
        activeOpacity: opacity.pressed,
        accessibilityRole: 'button',
        accessibilityLabel: accessibilityLabel || title,
      }
    : {};

  return (
    <Container
      style={[
        VARIANT_MAP[variant] || cardStyles.base,
        styles.cardBase,
        style,
      ]}
      {...containerProps}
    >
      {(overline || badgeText || headerRight) && (
        <View style={styles.metaRow}>
          <View style={styles.metaLeft}>
            {badgeText ? (
              <View
                style={[
                  styles.badge,
                  isHero && styles.heroBadge,
                  badgeBackgroundColor
                    ? { backgroundColor: badgeBackgroundColor }
                    : null,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    isHero && styles.heroBadgeText,
                    badgeColor ? { color: badgeColor } : null,
                  ]}
                >
                  {badgeText}
                </Text>
              </View>
            ) : overline ? (
              <Text style={[styles.overline, isHero && styles.heroOverline]}>
                {overline}
              </Text>
            ) : null}
          </View>
          {headerRight ? <View style={styles.metaRight}>{headerRight}</View> : null}
        </View>
      )}

      {title ? (
        <Text style={[styles.title, isHero && styles.heroTitle]}>{title}</Text>
      ) : null}
      {subtitle ? (
        <Text style={[styles.subtitle, isHero && styles.heroSubtitle]}>
          {subtitle}
        </Text>
      ) : null}

      {children}
    </Container>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    borderRadius: borderRadius.xl,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  metaLeft: {
    flexShrink: 1,
  },
  metaRight: {
    marginLeft: spacing.sm,
  },
  badge: {
    ...badgeStyles.base,
    ...badgeStyles.primary,
  },
  badgeText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  heroBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroBadgeText: {
    color: colors.textInverse,
  },
  overline: {
    ...typography.overline,
    color: colors.secondaryDark,
  },
  heroOverline: {
    color: 'rgba(255, 255, 255, 0.82)',
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  heroTitle: {
    ...typography.h2,
    color: colors.textInverse,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
});
